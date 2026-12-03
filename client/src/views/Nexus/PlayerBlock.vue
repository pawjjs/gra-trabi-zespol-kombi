<script setup>
import { computed } from 'vue';

const props = defineProps({
  user: {
    type: Object,
    required: true,
  },
  lastCheck: {
    type: Number,
    default: () => Date.now(),
  },
});

const ONLINE_THRESHOLD = 15 * 60 * 1000; // 15 min
const SLEEP_THRESHOLD = 5 * 60 * 1000; // 5 min

const getPingMillis = (ping) => {
  if (!ping) return null;
  if (typeof ping.toMillis === 'function') return ping.toMillis();
  if (typeof ping.seconds === 'number') return ping.seconds * 1000;
  return null;
};

const isUserAsleep = (ping) => {
  const millis = getPingMillis(ping);
  if (!millis) return false;
  const timeDifference = props.lastCheck - millis;
  return timeDifference > SLEEP_THRESHOLD && timeDifference < ONLINE_THRESHOLD;
};

const isUserOnline = (ping) => {
  const millis = getPingMillis(ping);
  if (!millis) return false;
  const timeDifference = props.lastCheck - millis;
  return timeDifference < ONLINE_THRESHOLD;
};

const statusClass = computed(() => {
  const ping = props.user?.ping;
  if (!ping || !props.user?.online) return 'redOffline'; // User is straight away offline if either ping is missing or online flag is false
  if (isUserAsleep(ping)) return 'yellowSleep';
  if (isUserOnline(ping)) return 'greenOnline';
  return 'redOffline';
});

const formattedPing = computed(() => {
  const ping = props.user?.ping;
  if (!ping) return null;
  const seconds = ping.seconds ?? (typeof ping.toMillis === 'function' ? Math.floor(ping.toMillis() / 1000) : null);
  if (!seconds) return null;

  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(seconds * 1000);
});
</script>

<style scoped>
.PlayerBlock {
  display: flex;
  flex-direction: row;
  cursor:cell;
  align-items: center;
  gap: 16px;
  padding: 2px 16px;
  background: #666;
  border: 1px solid #333;
  color: #333;
}

.PlayerBlock:hover {
  background: #888;
  border-color: orange;
}

.status-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  flex-shrink: 0;
  transition: background-color 0.3s ease, box-shadow 0.3s ease;
}

.greenOnline {
  background-color: #00e676;
  box-shadow: 0 0 10px #00e676, 0 0 8px rgba(0, 230, 118, 0.7);
}

.yellowSleep {
  background-color: #ffd600;
  box-shadow: 0 0 10px #ffd600, 0 0 8px rgba(255, 214, 0, 0.7);
}

.redOffline {
  background-color: #ff3344;
  box-shadow: 0 0 10px #ff3344, 0 0 8px rgba(255, 51, 68, 0.7);
}

.player-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
  flex: 1;
  overflow: hidden;
}

.player-nick {
  font-size: 14px;
  color: #eee;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.player-ping {
  font-size: 12px;
  color: #ddd;
}

.empty-message {
  text-align: center;
  color: #555;
  font-size: 12px;
  padding: 4px;
}

.skeleton {
  display: inline-block;
}

.skeleton-nick {
  height: 14px;
}

.skeleton-ping {
  height: 12px;
}
</style>

<template>
  <div class="PlayerBlock">
    <div :class="[`lastCheck-${lastCheck}`, 'status-dot', statusClass]"></div>
    <div class="player-info">
      <b class="player-nick">
        <template v-if="user?.playerNick">{{ user.playerNick }}</template>
        <span v-else class="skeleton skeleton-nick"></span>
      </b>
      <div class="player-ping">
        Last Ping:
        <template v-if="formattedPing">{{ formattedPing }}</template>
        <span v-else class="skeleton skeleton-ping"></span>
      </div>
    </div>
  </div>
</template>

