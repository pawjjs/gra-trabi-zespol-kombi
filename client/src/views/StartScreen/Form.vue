<script setup>
import { computed, reactive, ref, watch, onMounted , watchEffect} from 'vue';
import { useRouter } from 'vue-router';
import validator from 'validator';
import { toast } from 'vue3-toastify';
import 'vue3-toastify/dist/index.css';

import { useApiRequest } from '../../hooks/useRequest.js';
import { useFirebase  } from '../../store/firebase.js';
import InputField from './InputField.vue';
//-----------------------------------------------------------------------------
const props = defineProps
({
  type: { type: String, default: 'L' },
});

const isRegister = computed(() => props.type === 'R');
const nick = ref('');
const email = ref('');
const password = ref('');
const avatarFile = ref(null);

const router = useRouter();
const firebase = useFirebase();

watchEffect(async () => {
  if(firebase.isAuthenticated)
  {
    router.push('/home');
  }
})

const errors = reactive({
  emailValid : '',
  isPasswordStrong: '',
  avatarValid: ''
});

const toastNotify = (textArgument) => {
  toast(textArgument,
  {
    autoClose: 1500,
    type: 'warning',
    theme: "dark",
    position: "bottom-center", 
    transition: "slide"
  }); 
}

const handleFileAvatar = (event) => {
  const file = event.target.files[0];
  if (!file) {
    avatarFile.value = null;
    errors.avatarValid = '';
    return;
  }
  if (file.type.split('/')[0] === 'image') {
    avatarFile.value = file;
    errors.avatarValid = '';
  } else {
    avatarFile.value = null;
    errors.avatarValid = 'File Validate Error';
  }
};

const handleSubmitRegister = async (e) => {
  e.preventDefault();
  try 
  {
    if(!nick.value || !email.value || !password.value)
    {
      throw 'Fill up all fields';
    }
    if (nick.value.length < 6) {
      throw 'Nickname too short';
    }
    if(nick.value.length > 20){
      throw 'Nickname too long';
    }
    if (!validator.isEmail(email.value)) {
      const invalid = 'Invalid email';
      errors.emailValid = invalid;
      throw invalid;
    }
    errors.emailValid = '';
    if (!validator.isStrongPassword(password.value))
    {
      const invalid = 'Password not strong enought';
      errors.isPasswordStrong = invalid;
      throw invalid
    }
    errors.isPasswordStrong = '';
    if (errors.avatarValid) {
      throw errors.avatarValid;
    }
    const form = e.target;
    const formData = new FormData(form);
    const values = Object.fromEntries(formData.entries());
    const response = await fetch('/api/firebase/register', 
    {
      method: form.method.toUpperCase(),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values), 
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) 
    {
      throw data.message || response.statusText;
    }
    
    if (avatarFile.value) {
      const body = new FormData();
      body.append('userId', data.uid);
      body.append('avatar', avatarFile.value);

      const uploadRes = await fetch('/api/upload', { method: 'POST', body });
      const uploadData = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok) {
        throw uploadData.error || uploadRes.statusText;
      }
    }

    toastNotify("Register Success");
    await firebase.login(email.value ,password.value);
    const jsonResponse = await useApiRequest('POST', '/api/firebase-claim-token', { x: 8 })
    .catch((err) => { throw err }) 
    router.push('/home');
  } 
  catch (error) 
  {
    const message = (error.message) ? error.message : error;
    toastNotify(message);
  }
}

const handleSubmitLogin = async (e) => {
  e.preventDefault();
  try 
  {
    const form = e.target;
    const formData = new FormData(form);
    const values = Object.fromEntries(formData.entries());
    const email = values.form_email;
    const password = values.form_password;

    await firebase.login(email ,password);

    const jsonResponse = await useApiRequest('POST', '/api/firebase-claim-token', { x: 8 })
    .catch((err) => { throw err }) 
    
    console.log("Login Success");
    router.push('/home');
  } 
  catch (error) 
  {
    toastNotify(error);
  }
}
</script>

<template>
  <div class="auth">
    <h2 class="form-label">{{ isRegister ? 'Register' : 'Login' }}</h2>
    <div v-if="isRegister">
      <form method="POST" enctype='multipart/form-data' novalidate @submit.prevent="handleSubmitRegister">
        <InputField label-name="Nickname" small="Glory to Mankind">
          <template #body>
            <input 
              type="text" 
              name="form_nick"
              placeholder="Enter you name" 
              v-model="nick"
            />
          </template>
        </InputField>
        <InputField label-name="Email" :error="errors.emailValid">
        <template #body>
          <input
            type="email"
            name="form_email"
            placeholder="Enter address email"
            v-model="email"
          />
        </template>
      </InputField>
      <InputField label-name="Avatar" :error="errors.avatarValid">
        <template #body>
          <input
            type="file"
            name="form_avatar"
            accept="image/png, image/jpeg"
            @change="handleFileAvatar"
          />
        </template>
      </InputField>
      <InputField label-name="Password" :error="errors.isPasswordStrong">
        <template #body>
          <input 
            type="password" 
            name="form_password"
            placeholder="********" 
            v-model="password"
          />
        </template>
      </InputField>
      <button type="submit">Sign up</button>
      </form>
    </div>
    <!--//////////////////////////////////////////////////////////////////////////////////////////////-->
    <div v-else>
      <form method="POST" novalidate @submit.prevent="handleSubmitLogin">
          <InputField label-name="Email" >
          <template #body>
            <input
              type="email"
              name="form_email"
              placeholder="Enter address email"
              v-model="email"
            />
          </template>
        </InputField>

        <InputField label-name="Password">
          <template #body>
            <input 
              type="password" 
              name="form_password"
              placeholder="********" 
              v-model="password"
            />
          </template>
        </InputField>
        <button type="submit">Sign in</button>
      </form>
    </div>
    <nav>
      <RouterLink v-if="isRegister" to="/login">Log in</RouterLink>
      <RouterLink v-else to="/register">Create an account</RouterLink>
    </nav>
  </div>
</template>

<style scoped>
.auth {
  max-width: 40vw;
  margin: 0 auto;
  padding: 1vw 1vw;
  color: #222;
}
h2.form-label {
  margin: 0 0 1vw;
  font-size: 2vw;
  text-align: center;
  color: white;
  text-shadow: 0.1vw 0.1vw rgb(95, 95, 0), 0.2vw 0.2vw 0.3vw #000000;
}
nav {
  margin-top: 0.77vw;
  text-align: center;
  font-size: 1vw;
}
nav a {
  color: rgb(0, 0, 0);
  text-decoration: underline;
  padding: 0.2vw;
  transition: color 0.5s;
}
nav a:hover{
  color: rgb(94, 116, 17);
}
form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
button {
  margin-top: 0.2vw;
  padding: 0.44vw;
  font-size: 1vw;
  font-weight: 700;
  color: #000;
  background: #ffeb00;
  border: 0.2vw solid #000;
  border-radius: 1vw;

  cursor: pointer;
}
button:hover {
  background: #fff35c;
}
::placeholder{
  text-align: center; 
}
input {
  padding: 0.251vw 1vw;
  font-size: 0.88vw;
  color: #111;
  background: #fff;
  border: 1px solid #bbb;
  border-radius: 1vw;
}
input:focus {
  outline: 0.1vw solid #ffeb00;
  border-color: #111;
}
</style>