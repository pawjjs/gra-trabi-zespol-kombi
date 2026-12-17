<script setup>
import { onBeforeUnmount, onMounted, onUnmounted, shallowRef, ref, watch , watchEffect} from 'vue';
import { useLoop , useTres} from '@tresjs/core';
import * as THREE from 'three';
import {useMouse} from '@vueuse/core';
import { Html } from '@tresjs/cientos';
import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three';
import { EventEmitter } from 'eventemitter3';
import { storeToRefs } from "pinia";

import { useWS } from '../../store/websocket.js';
import StaticModel from './StaticModel.vue';
import CollisionShape3D from './CollisionShape3D.vue';
//----------------------------------------------------------------------------------------------
const props = defineProps({
  playerLabel: {type: String, default: ""},
  playerData : {type: Object, default: null},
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

let CAM_DISTANCE = 3.5;
const CAM_HEIGHT = 2;
const CAM_LOOK_HEIGHT = 1.45;
const CAM_SMOOTH = 100;

const desired = new THREE.Vector3();
const lookTarget = new THREE.Vector3();


const { x, y, sourceType } = useMouse({ type: 'movement' });
const CameraRotationX = ref(-Math.PI/2);
const CameraRotationY = ref(-Math.PI/2);

const playerLabel = shallowRef();
const playerRef = shallowRef();
const cameraRef = shallowRef();
let cameraReady = false;
const FOV = 45;

const MOVE_SPEED = 2.1;
const SPRINT_MULT = 4.8;
const TURN_SPEED = 3.6;

const JUMP_SPEED = 8.7;
const GRAVITY = 20;
let velocityY = 0;
let grounded = true;

//<WebSockets>:
const websocket = useWS();
const { ws , socketEmit } = websocket;
//<Keys>:
const keys = {};// Array which keys are pressed <boolean>
const isEmptyOrAllFalse = obj => Object.values(obj).every(v => !v);
let DeltaSocketRequired = 0;

EventEmitter.defaultMaxListeners = 25;
let EE = new EventEmitter();

function emitted() {
  const playerObject = props.playerData;
  socketEmit("Player key action", 
    {keys:keys}, //keyboard W[true] A[false] ....
    playerObject,// Player.js
    Object.entries(playerRef.value.position),//Player.vue position
    playerRef.value.rotation.y, //Player.vue rotation
  );
}
EE.on('delta-event', emitted);

//set key[Event.code] = true
const onKeyDown = (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
  }
  keys[e.code] = true;
}
//set key[Event.code] = false
const onKeyUp = (e) => {
  keys[e.code] = false;
}
//set all keys[Event.code] = false
const releaseAll = () => {
  for (const k in keys) {
    keys[k] = false;
  }
}
//mouse events
const onMouseClick = (e) => {
  if(e.button === 1){
    console.log("Srodkowy");
    socketEmit("Środkowy",props.playerLabel,props.playerData.playerID);
  }
  if(e.button === 0){
    console.log("lewy");
    socketEmit("Lewy",props.playerLabel,props.playerData.playerID);
  }
  if(e.button === 2){
    console.log("prawy");
    socketEmit("Prawy",props.playerLabel,props.playerData.playerID);
  }
};
// scrolling - close up/down
const scroll = (e) => {
  if(e.deltaY < 0 && CAM_DISTANCE>1.3){
    CAM_DISTANCE -= 0.1;
  }
  if(e.deltaY > 0 && CAM_DISTANCE<5){
    CAM_DISTANCE += 0.1;
  }
}



onMounted(() => {
  window.addEventListener('wheel',scroll);
  window.addEventListener('mousedown',onMouseClick);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', releaseAll);//An element loses focus

  //starting position
  playerRef.value.position.x = props.position[0];
  playerRef.value.position.y = props.position[1];
  playerRef.value.position.z = props.position[2];

  //socket.open = true;
})

/*ws.addEventListener('message', function open(dataFromServer) {
    const realData = JSON.parse(dataFromServer.data);
    const wsType = realDatatype;
    if(wsType == 'Player key action')
    {
        const auth = realData.auth;
        players.value[auth].position.x = realData.newPos.x;
        players.value[auth].position.y = realData.newPos.y;
        players.value[auth].position.z = realData.newPos.z;
    }
});*/

const { onBeforeRender } = useLoop();

//elapsed - time since the begin
onBeforeRender(({ delta,elapsed }) => {
  DeltaSocketRequired += delta;
  const player = playerRef.value;
  const camera = cameraRef.value;
  const label = playerLabel.value;
  if (!player || !camera) {
    return;
  }
  if (ws.readyState !== WebSocket.OPEN) {
    return;
  }
  if(!isEmptyOrAllFalse(keys) && DeltaSocketRequired >= 0.05){ //6.9
    EE.emit('delta-event');
    DeltaSocketRequired = 0;
  }
  // Controls variables
  const dt = Math.min(delta, 0.07);
  const speed = MOVE_SPEED * (keys.ShiftLeft ? SPRINT_MULT : 1);
  let inputZ = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0); // +1 forward; -1 backward
  let inputX = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0); // +1 left;    -1 right
  const hypotenuse = Math.hypot(inputX, inputZ);// AND = 1.41 , NAND = 1

  //Rotation
  if(inputZ != 0 || inputX != 0){
    player.rotation.y = CameraRotationX.value + Math.atan2(inputX,inputZ) + Math.PI*0.5;
  }

  const yaw = player.rotation.y;
  //console.log(yaw);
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

  //camera
  desired.set(
    player.position.x + Math.cos(CameraRotationX.value)* CAM_DISTANCE,
    player.position.y - Math.cos(CameraRotationY.value)*2 + CAM_HEIGHT,
    player.position.z - Math.sin(CameraRotationX.value)* CAM_DISTANCE,
  );
  if (!cameraReady) {
    camera.position.copy(desired);
    cameraReady = true;
  } else {
    camera.position.lerp(desired, 1 - Math.exp(-CAM_SMOOTH * dt));
  }
  lookTarget.set(
    player.position.x, 
    player.position.y + CAM_LOOK_HEIGHT,
    player.position.z
  );
  camera.lookAt(lookTarget);

  //console.log(label.instance.position);
  label.instance.position.set(
    player.position.x,
    player.position.y + CAM_HEIGHT ,
    player.position.z
  );
})

//watch cursor pos
watch([x, y],
  ([newX, newY], [oldX, oldY]) => {
    CameraRotationX.value += -newX * TURN_SPEED * 0.0005;
    CameraRotationY.value += -newY * TURN_SPEED * 0.0005;
    if(CameraRotationY.value >= 0){
      CameraRotationY.value = 0;
    }
    if(CameraRotationY.value <= -3){
      CameraRotationY.value = -3;
    }
  }
)

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('blur', releaseAll);
  window.removeEventListener('wheel',scroll);
  window.removeEventListener('mousedown',onMouseClick);
});

onUnmounted(() => {
  //ws.close();
});
</script>

<template>
  <TresPerspectiveCamera ref="cameraRef" :fov="FOV" make-default />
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