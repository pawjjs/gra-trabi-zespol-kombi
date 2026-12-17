<script setup>
import { onBeforeUnmount, onMounted, onUnmounted, shallowRef, ref, watch , watchEffect} from 'vue';
import { useLoop , useTres} from '@tresjs/core';
import * as THREE from 'three';
import {useMouse} from '@vueuse/core';
import { Html } from '@tresjs/cientos';
import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three';
import { EventEmitter } from 'eventemitter3';

import StaticModel from './StaticModel.vue';
import CollisionShape3D from './CollisionShape3D.vue';
//----------------------------------------------------------------------------------------------
const props = defineProps({
  npcLabel: {type: String, default: ""},
  npcData : {type: Object, default: null},
  path: {type: String},
  scale: {type: Number, default: 1},
  position: {type:Array, default: [0,0,0]},
  modelYaw: {type:Number, default: Math.PI},
  /**            Math.PI
  * 
  *-Math.PI/2      X       Math.PI/2
  * 
  *                0                 */
 hover: {type: Number, default: 1},
 limit: {type: Number, default: 24}//limit area
});
//-----------------------------------------------------------------------------------------------
//https://stemkoski.github.io/Three.js/Collision-Detection.html
//https://schteppe.github.io/cannon.js/
//https://stemkoski.github.io/Three.js/#model-animation-control

//const { scene, renderer, camera, sizes, invalidate, advance } = useTres();


const desired = new THREE.Vector3();
const lookTarget = new THREE.Vector3();


const npcLabel = shallowRef();
const npcRef = shallowRef();

const MOVE_SPEED = 2.1;
const SPRINT_MULT = 4.8;
const TURN_SPEED = 3.6;

const JUMP_SPEED = 8.7;
const GRAVITY = 20;
let velocityY = 0;
let grounded = true;

const ws = new WebSocket('http://localhost:3000');
const socket = {
  emit: function(...params){
    ws.send(JSON.stringify(params));
  },
  auth : {token: props.playerLabel},
  //on: new EventTarget()

  //on.addEventListener()
  //on.dispatchEvent(new Event("x"))
  //MDN EventTarget
  //queue: []
}



ws.addEventListener('message', function open(dataFromServer) {
  console.log("dataFromSerwer "+dataFromServer.data);
  //if

  //if

  //if

  //if
});

onMounted(() => {

  //starting position
  playerRef.value.position.x = props.position[0];
  playerRef.value.position.y = props.position[1];
  playerRef.value.position.z = props.position[2];

  //socket.open = true;
})



const { onBeforeRender } = useLoop();

//elapsed - time since the begin
onBeforeRender(({ delta,elapsed }) => {
  const player = playerRef.value;
  const label = playerLabel.value;
  if (!player) {
    return;
  }

  const dt = Math.min(delta, 0.05);
  const speed = MOVE_SPEED * (keys.ShiftLeft ? SPRINT_MULT : 1);

  let inputZ = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0); // +1 forward; -1 backward
  let inputX = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0); // +1 left;    -1 right
  const hypotenuse = Math.hypot(inputX, inputZ);// AND = 1.41 , NAND = 1

  if(inputZ != 0 || inputX != 0)
  {
    player.rotation.y = CameraRotationX.value + Math.atan2(inputX,inputZ) + Math.PI*0.5;
  }

  const yaw = player.rotation.y;
  if (hypotenuse > 0) 
  {
    const dirZ = -Math.cos(yaw);
    const dirX = -Math.sin(yaw);
    player.position.z += speed*dt * dirZ;
    player.position.x += speed*dt * dirX;
  }

  // jump + gravity
  //if (keys.Space && grounded) 
  if (keys.Space)
  {
    velocityY = JUMP_SPEED;
    //grounded = false;
    //if (socket?.readyState === WebSocket.OPEN) 
    //{
    //  socket.send("Hop"); // -> "message"
    //}
  }
  velocityY -= GRAVITY * dt;
  player.position.y += velocityY * dt;
  player.position.y = THREE.MathUtils.clamp(player.position.y, 24.2, 100);
  if (player.position.y <= 24.2)
  {
  //  player.position.y = 0;
    velocityY = 0;
    //grounded = true;
  }

  // space limit
  player.position.x = THREE.MathUtils.clamp(player.position.x, -props.limit, props.limit);
  player.position.z = THREE.MathUtils.clamp(player.position.z, -props.limit, props.limit);


  //console.log(label.instance.position);
  label.instance.position.set(
    player.position.x,
    player.position.y + CAM_HEIGHT ,
    player.position.z
  );
})


onBeforeUnmount(() => {
});

onUnmounted(() => {
  ws.close();
});
</script>

<template>
  <TresGroup ref="playerRef">
    <TresGroup :rotation="[0, modelYaw, 0]" :scale="[scale, scale, scale]" cast-shadow>
      <StaticModel :path="path" cast-shadow/>
    </TresGroup>
  </TresGroup>
  <Html ref="playerLabel">
    <div class="my-label">
        <p>{{props.playerLabel}}</p>
    </div>
  </Html>
</template>

<style scoped>
.my-label p{
  background-color: white;
  color: rgb(56, 56, 0);
  padding: 0.1vw;
}

/**<CollisionShape3D 
        :position="[0,playerRef?.position?.y+1+25.2,0]"
        :scale="[0.55,1.9,0.55]"
      /> */
</style>