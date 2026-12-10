<script setup>
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue';
import { storeToRefs } from 'pinia';
import { doc, getDoc, onSnapshot, setDoc, arrayUnion } from 'firebase/firestore';
import { useFirebase } from '../store/firebase.js';

const props = defineProps({
  /**
   * Display style:
   * - 'block': regular in-flow <div>
   * - 'fixed': position: fixed overlay pinned to the viewport
   */
  mode: {
    type: String,
    default: 'block',
    validator: (value) => ['block', 'fixed'].includes(value),
  },
  /**
   * Screen corner when mode === 'fixed'
   */
  position: {
    type: String,
    default: 'bottom-left',
    validator: (value) =>
      ['bottom-left', 'bottom-right', 'top-left', 'top-right'].includes(value),
  },
  /**
   * Key inside the Firestore chat document (e.g. 'global', 'party1', 'party2')
   */
  channel: {
    type: String,
    default: 'global',
  },
  /**
   * Firestore collection name holding the chat document
   */
  collectionName: {
    type: String,
    default: 'Chat',
  },
  /**
   * Firestore document ID holding all channel arrays
   */
  documentId: {
    type: String,
    default: 'messages',
  },
  /**
   * Allow collapsing the chat window (enabled by default in fixed mode)
   */
  collapsible: {
    type: Boolean,
    default: null,
  },
  maxLength: {
    type: Number,
    default: 300,
  },
});

const firebase = useFirebase();
const { isAuthenticated, user, userSnapshot } = storeToRefs(firebase);

const messages = ref([]);
const messageInput = ref('');
const isLoading = ref(true);
const isSending = ref(false);
const errorMessage = ref('');
const isCollapsed = ref(false);
const unreadCount = ref(0);
const fetchedNick = ref('');
const messagesListRef = ref(null);

let unsubscribeChat = null;

const isFixed = computed(() => props.mode === 'fixed');
const canCollapse = computed(() =>
  props.collapsible !== null ? props.collapsible : isFixed.value
);

const currentUserNick = computed(() => {
  return (
    userSnapshot.value?.playerNick ||
    fetchedNick.value ||
    user.value?.displayName ||
    user.value?.email ||
    'Unknown'
  );
});

const ensureUserNick = async () => {
  if (userSnapshot.value?.playerNick || !user.value?.uid) return;
  try {
    const userSnap = await getDoc(doc(firebase.db, 'Users', user.value.uid));
    if (userSnap.exists() && userSnap.data()?.playerNick) {
      fetchedNick.value = userSnap.data().playerNick;
    }
  } catch (err) {
    console.warn('Failed to obtain user nickname:', err);
  }
};

const scrollToBottom = async () => {
  await nextTick();
  const el = messagesListRef.value;
  if (el) {
    el.scrollTop = el.scrollHeight;
  }
};

const stopListening = () => {
  if (unsubscribeChat) {
    unsubscribeChat();
    unsubscribeChat = null;
  }
};

const startListening = () => {
  stopListening();

  if (!isAuthenticated.value || !user.value) {
    messages.value = [];
    isLoading.value = false;
    return;
  }

  isLoading.value = true;
  errorMessage.value = '';
  const chatDocRef = doc(firebase.db, props.collectionName, props.documentId);

  unsubscribeChat = onSnapshot(
    chatDocRef,
    (docSnap) => {
      const previousLength = messages.value.length;
      if (docSnap.exists()) {
        const data = docSnap.data();
        const channelMessages = data?.[props.channel];
        messages.value = Array.isArray(channelMessages) ? channelMessages : [];
      } else {
        messages.value = [];
      }

      if (isCollapsed.value && !isLoading.value && messages.value.length > previousLength) {
        unreadCount.value += messages.value.length - previousLength;
      }

      isLoading.value = false;
      if (!isCollapsed.value) {
        scrollToBottom();
      }
    },
    (error) => {
      console.error('FS connection error:', error);
      errorMessage.value = 'Failed to connect to chat.';
      isLoading.value = false;
    }
  );
};

watch(
  [isAuthenticated, user, () => props.channel, () => props.collectionName, () => props.documentId],
  ([authed]) => {
    if (authed) {
      ensureUserNick();
      startListening();
    } else {
      stopListening();
      messages.value = [];
      fetchedNick.value = '';
      unreadCount.value = 0;
      errorMessage.value = '';
      isLoading.value = false;
    }
  },
  { immediate: true }
);

const toggleCollapse = () => {
  if (!canCollapse.value) return;
  isCollapsed.value = !isCollapsed.value;
  if (!isCollapsed.value) {
    unreadCount.value = 0;
    scrollToBottom();
  }
};

const sendMessage = async () => {
  if (!isAuthenticated.value || !user.value || isSending.value) return;

  const trimmed = messageInput.value.trim();
  if (!trimmed) return;

  isSending.value = true;
  errorMessage.value = '';

  const entry = {
    who: currentUserNick.value,
    timestamp: new Date().toISOString(),
    message: trimmed.slice(0, props.maxLength),
  };

  try {
    const chatDocRef = doc(firebase.db, props.collectionName, props.documentId);
    await setDoc(
      chatDocRef,
      {
        [props.channel]: arrayUnion(entry),
      },
      { merge: true }
    );
    messageInput.value = '';
    await scrollToBottom();
  } catch (error) {
    console.error('Error sending message:', error);
    errorMessage.value = 'Failed to send message.';
  } finally {
    isSending.value = false;
  }
};

const formatTimestamp = (ts) => {
  if (!ts) return '';

  let date = null;
  if (typeof ts === 'string' || typeof ts === 'number') {
    const parsed = new Date(ts);
    if (!Number.isNaN(parsed.getTime())) {
      date = parsed;
    } else {
      return String(ts);
    }
  } else if (typeof ts?.toDate === 'function') {
    date = ts.toDate();
  } else if (typeof ts?.seconds === 'number') {
    date = new Date(ts.seconds * 1000);
  }

  if (!date) return '';

  return new Intl.DateTimeFormat('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

onBeforeUnmount(() => {
  stopListening();
});
</script>

<template>
  <div
    class="global-chat"
    :class="[
      isFixed ? 'global-chat--fixed' : 'global-chat--block',
      isFixed ? `global-chat--${position}` : '',
      { 'global-chat--collapsed': isCollapsed && canCollapse },
    ]"
    @keydown.stop
    @keyup.stop
    @mousedown.stop
    @wheel.stop
  >
    <div class="chat-header" :class="{ 'chat-header--clickable': canCollapse }" @click="toggleCollapse">
      <div class="chat-title-group">
        <span class="chat-title">CHAT</span>
        <span class="chat-channel">#{{ channel }}</span>
        <span v-if="isCollapsed && unreadCount > 0" class="chat-unread">
          {{ unreadCount }}
        </span>
      </div>
      <button
        v-if="canCollapse"
        type="button"
        class="chat-toggle-btn"
        :aria-label="isCollapsed ? 'Expand chat' : 'Collapse chat'"
      >
        {{ isCollapsed ? '+' : '−' }}
      </button>
    </div>

    <template v-if="!isCollapsed || !canCollapse">
      <div v-if="!isAuthenticated" class="chat-auth-required">
        Chat requires authentication. Please log in to talk.
      </div>

      <template v-else>
        <div ref="messagesListRef" class="chat-messages">
          <div v-if="isLoading" class="chat-status">Loading messages...</div>
          <div v-else-if="messages.length === 0" class="chat-status">
            Channel #{{ channel }} has no messages.
          </div>
          <div
            v-else
            v-for="(msg, index) in messages"
            :key="`${msg.timestamp}-${msg.who}-${index}`"
            class="chat-message"
            :class="{ 'chat-message--own': msg.who === currentUserNick }"
          >
            <div class="chat-message-meta">
              <span class="chat-author">{{ msg.who }}</span>
              <span v-if="msg.timestamp" class="chat-time">
                {{ formatTimestamp(msg.timestamp) }}
              </span>
            </div>
            <p class="chat-text">{{ msg.message }}</p>
          </div>
        </div>

        <div v-if="errorMessage" class="chat-error">{{ errorMessage }}</div>

        <form class="chat-form" @submit.prevent="sendMessage">
          <input
            v-model="messageInput"
            type="text"
            class="chat-input"
            :maxlength="maxLength"
            placeholder="Say something..."
            :disabled="isSending"
            autocomplete="off"
            @keydown.esc="$event.target.blur()"
          />
          <button
            type="submit"
            class="chat-send-btn"
            :disabled="isSending || !messageInput.trim()"
          >
            Send
          </button>
        </form>
      </template>
    </template>
  </div>
</template>

<style scoped>
.global-chat {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  font-family: 'Arial Narrow', Arial, sans-serif;
  color: #f2f2f2;
  background: rgba(24, 24, 28, 0.92);
  border: 4px ridge #ecdd00;
  overflow: hidden;
}

.global-chat--block {
  position: relative;
  width: 100%;
  height: 320px;
}

.global-chat--fixed {
  position: fixed;
  z-index: 1000;
  width: 340px;
  max-width: calc(100vw - 32px);
  height: 300px;
  background: rgba(18, 18, 22, 0.84);
  backdrop-filter: blur(6px);
}

.global-chat--collapsed {
  height: auto;
}

.global-chat--bottom-left {
  bottom: 16px;
  left: 16px;
}

.global-chat--bottom-right {
  bottom: 16px;
  right: 16px;
}

.global-chat--top-left {
  top: 16px;
  left: 16px;
}

.global-chat--top-right {
  top: 16px;
  right: 16px;
}

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  background: rgba(0, 0, 0, 0.65);
  border-bottom: 2px solid #c4b300;
  user-select: none;
}

.chat-header--clickable {
  cursor: pointer;
}

.chat-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.chat-title {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.2em;
  color: #ffeb00;
}

.chat-channel {
  font-size: 12px;
  color: #cfcfcf;
  background: rgba(255, 235, 0, 0.14);
  border: 1px solid rgba(255, 235, 0, 0.35);
  padding: 1px 6px;
  border-radius: 3px;
}

.chat-unread {
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: #ffeb00;
  color: #000;
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.chat-toggle-btn {
  width: 24px;
  height: 24px;
  border: 1px solid #c4b300;
  background: #2b2b2b;
  color: #ffeb00;
  font-size: 16px;
  line-height: 1;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.chat-toggle-btn:hover {
  background: #ffeb00;
  color: #000;
}

.chat-auth-required {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  text-align: center;
  font-size: 14px;
  color: #ffeb00;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.chat-messages::-webkit-scrollbar {
  width: 6px;
}

.chat-messages::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.35);
}

.chat-messages::-webkit-scrollbar-thumb {
  background: #c4b300;
  border-radius: 3px;
}

.chat-status {
  margin: auto;
  font-size: 13px;
  color: #aaa;
  text-align: center;
}

.chat-message {
  padding: 6px 8px;
  background: rgba(255, 255, 255, 0.06);
  border-left: 3px solid #777;
  border-radius: 2px;
  word-break: break-word;
}

.chat-message--own {
  background: rgba(255, 235, 0, 0.12);
  border-left-color: #ffeb00;
}

.chat-message-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 2px;
}

.chat-author {
  font-size: 12px;
  font-weight: 700;
  color: #ffeb00;
}

.chat-time {
  font-size: 11px;
  color: #a8a8a8;
  flex-shrink: 0;
}

.chat-text {
  font-size: 13px;
  line-height: 1.35;
  color: #f4f4f4;
  white-space: pre-wrap;
}

.chat-error {
  padding: 4px 10px;
  font-size: 12px;
  color: #ff8a8a;
  background: rgba(180, 20, 20, 0.3);
  border-top: 1px solid rgba(255, 100, 100, 0.35);
}

.chat-form {
  display: flex;
  gap: 6px;
  padding: 8px;
  background: rgba(0, 0, 0, 0.6);
  border-top: 1px solid rgba(196, 179, 0, 0.5);
}

.chat-input {
  flex: 1;
  min-width: 0;
  padding: 6px 10px;
  font-size: 13px;
  color: #fff;
  background: rgba(40, 40, 46, 0.95);
  border: 1px solid #666;
  border-radius: 4px;
  outline: none;
}

.chat-input::placeholder {
  color: #9a9a9a;
}

.chat-input:focus {
  border-color: #ffeb00;
}

.chat-send-btn {
  padding: 6px 12px;
  font-size: 13px;
  font-weight: 700;
  color: #000;
  background: #ffeb00;
  border: 2px solid #000;
  border-radius: 4px;
  cursor: pointer;
  flex-shrink: 0;
}

.chat-send-btn:hover:not(:disabled) {
  background: #fff35c;
}

.chat-send-btn:disabled {
  background: #777;
  color: #333;
  cursor: not-allowed;
}
</style>
