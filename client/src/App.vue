<script setup>
import './style.css';

import { useEventListener } from '@vueuse/core';
import { onMounted } from 'vue';
import firebaseLoader from './firebaseLoader.vue';
import { ambient,ambientState } from './store/firebase.js';

useEventListener(document, 'mousedown', (evt) => {
  if(ambientState.value == 0)
  {
    //ambient.play();
    //ambientState.value = 1;
  }
})


</script>

<template>
  <Suspense>
    <firebaseLoader />
    <template #fallback>
      <!--Loading-->
    <div class="screen-wrapper">
      <div class="screen-menu"> 
      </div>
      <div class="screen-background">
        <div class="skylight-container">
          <div class="skylight"></div>
          <div class="skylight"></div>
          <div class="skylight"></div>
          <div class="skylight"></div>
          <div class="skylight"></div>
          <div class="skylight"></div>
        </div>
      </div>
    </div>
    </template>
  </Suspense>
</template>




