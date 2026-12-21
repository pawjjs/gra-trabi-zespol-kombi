<script setup>
import { onMounted, onUnmounted, shallowRef} from 'vue';
import { Html  } from '@tresjs/cientos';
import { useLoop } from '@tresjs/core';
import * as THREE from 'three';

import StaticModel from './StaticModel.vue';

const props = defineProps({ 
  path: {type: String},
  npcLabel: {type: String, default: "undefined"},
  npcData : {type: Object, default: null}
}) ;

const npcRef = shallowRef();

const { onBeforeRender } = useLoop();
const desiredPosition = new THREE.Vector3();

//elapsed - time since the begin
onBeforeRender(({ delta,elapsed }) => {
  const npc = npcRef.value;
  if(!npc){
    return;
  }

  desiredPosition.set(
    npc.position.x,
    npc.position.y,
    npc.position.z
  );

  npc.position.lerp(desiredPosition, 1 - Math.exp(-100 * delta));
});

</script>

<template>
  <TresGroup ref="npcRef">
    <!--TODO : if "your player" is futher than "other player", decrease the font and size of label-->
    <Html ref="npcLabel" :position="[0,2,0]" :occlude="true" :center="true" :sprite="true">
      <div class="my-label" >
          <p>{{props.npcLabel}}</p>
      </div>
    </Html>
    <StaticModel :path="path" cast-shadow/>
  </TresGroup>
</template>

<style scoped>

.my-label p{
  background-color: white;
  color: rgb(56, 56, 0);
  padding: 0.14vw;

  border: ridge 0.3vw yellow;
  font-family: 'Lucida Sans', 'Lucida Sans Regular', 'Lucida Grande', 'Lucida Sans Unicode', Geneva, Verdana, sans-serif;
  font-weight: 500;
}

.my-label {
  overflow: none;
}
</style>