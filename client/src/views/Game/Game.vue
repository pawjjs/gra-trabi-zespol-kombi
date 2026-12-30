<script setup>
import { 
    onMounted,onUnmounted,ref,computed, 
    watch,watchEffect,useTemplateRef,
    shallowRef}                                    from 'vue';
import { usePointerLock }                          from '@vueuse/core';
import * as THREE                                  from 'three';
import { TresCanvas, useLoader , useTres}          from '@tresjs/core';
import { EffectComposer, UnrealBloom }             from '@tresjs/post-processing';
import { Html, GLTFModel , useAnimations,StatsGl } from '@tresjs/cientos';
import { useFirebase } from '../../store/firebase.js';
import { doc, getDoc } from 'firebase/firestore';
import { storeToRefs } from "pinia";
import { useRouter } from 'vue-router';
import { io } from "socket.io-client";

import { useWS } from '../../store/websocket.js';
import Player from '../../components/Tres3D/Player.vue';
import NPC from '../../components/Tres3D/NPC.vue';
import StaticModel from '../../components/Tres3D/StaticModel.vue';
import CollisionShape3D from '../../components/Tres3D/CollisionShape3D.vue';
import GlobalChat from '../../components/GlobalChat.vue';
//-----------------------------------------------------------------------------------------------
const firebase = useFirebase();
const router = useRouter();
watchEffect(async () => {
    if(!firebase.isAuthenticated){
        router.push('/');
    }    
});
const { user } = storeToRefs(firebase);
const userDetails = ref(null);
const fetchUserData = async () => {
    const docRef = doc(firebase.db, "Users", user.value.uid);
    const docSnap = await getDoc(docRef);
    if(docSnap.exists()){
        userDetails.value = docSnap.data();
    }
};
const characterDetails = ref(null);
const fetchCharacterData = async () => {
    const docRef = doc(firebase.db, "Characters",user.value.uid);
    const docSnap = await getDoc(docRef);
    if(docSnap.exists()){
        characterDetails.value = docSnap.data();
    }
};
//-----------------------------------------------------------------------------------------------
const players = ref({});

const websocket = useWS();
const { ws , socketEmit } = websocket;

const socket = io("http://localhost:3001", {
    auth: { userID: user.value.uid }
});

socket.on('get players', (allPlayers)=>{
    players.value = allPlayers;
});

socket.on('entered world', (player) => {
    if(!players.value[player.playerID]){
        players.value[player.playerID] = player;
    }
});

socket.on('player left', (k) => {
    if(k !== socket.auth.userID){
        delete players.value[k];
    }
});

onMounted(async () => {
    await fetchUserData();
    await fetchCharacterData();
    socket.emit('fetch players'); 
    socket.emit('enter world', socket.auth.userID, userDetails.value.playerNick);
});

onUnmounted(() => {
    delete players.value[socket.auth.userID];
    socket?.close();
});

ws.addEventListener('message', function open(dataFromServer) {
    const realData = JSON.parse(dataFromServer.data);
    const wsType = realData.type;
    if(wsType == 'Player key action'){
        const auth = realData.auth;
        //console.log(realData.auth   +" : OldPos("+players.value[auth].position.x+")");
        players.value[auth].position.x = realData.newPos.x;
        players.value[auth].position.y = realData.newPos.y;
        players.value[auth].position.z = realData.newPos.z;
        //console.log(realData.auth   +" : NewPos("+players.value[auth].position.x+")");

        players.value[auth].rotation.y = realData.newYaw;

        //TODO : if "your player" is futher than "other player", decrease the font and size of label
    }
});

//https://terraprinter.com/#lat=52.59115&lon=22.14536&z=16.08&p=35&b=-7&tool=pan&tm=single&mr=2&mc=2&bm=esri&sa=315&sl=45&hx=1&flt=0&tc=5b8a3a&d=1&sz=200&ve=1.1&bs=5&slm=0&rs=60&sm=0&st=1&sh=1&ec=1&sd=elevation&bth=0&pvb=1&pb=0&ts=realistic&mcb=4&mcn=120&mcs=0.08&mco=0.68&mcw=0.88&pzp=25&pzg=0.24&pze=classic&pzl=grid&tre=0&lmk=1&trs=20&trh=8&frm=0&frw=8&frh=3&lbl=0&lbc=1&con=0&coi=50&coh=0.7&losm=012345&pl=012345&fc=ffffff%2C5cb3e8%2C7bb867%2C6b6f76%2C8a6342%2C2c2c2c&fe2=1.0%2C1.0%2C1.0%2C1.0%2C1.0%2C1.0&fw2=1.0%2C1.0%2C1.0&surf=0&scc=f5f9ff%2Ccfe6f2%2C2f6b34%2C7bb867%2C8c8378%2Ce7d9a8%2C5cb3e8&sce=1111110&scsrc=lc&scn=6&scrs=1&scrd=38&scmp=2.5&scmx=4&sel=rect%3A22.13526%2C52.59661%2C22.15388%2C52.58975

const canvasContainer = useTemplateRef("canvas_container");
const canvas = computed(() => { return canvasContainer.value?.firstElementChild;});
const mouseHover = ref(0);
const {lock} = usePointerLock(canvas);

const skyColor = 0x6693A6;
const groundColor = 0xA0101;
</script>

<template>
    <div class="canvas-window" ref="canvas_container"
    @mouseleave="() => {mouseHover = 0;}"
    @mousemove="() => {mouseHover = 1;}"
    >
        <TresCanvas clear-color="#abfbff" @mousedown.capture="lock">
            <StatsGl />
            <TresAmbientLight :intensity="1" :color="'white'" cast-shadow />
            <TresHemisphereLight :args="[skyColor, groundColor, 10]" :position="[0,100,0]"/>
            
            <TresDirectionalLight :position="[-51, 60, -57]" :intensity="11.5" :color="'orange'" ref="sunLight" >
            <CollisionShape3D :scale="[1,1,1]" :position="[0,0,0]"/>

            </TresDirectionalLight>
            <GLTFModel 
                path="/glbModels/City2/KosowLacki.glb" 
                :position="[0,-24,0]"
                :scale="[4,4,4]"
                :rotation="[-Math.PI/2,0,0]"/>

            <template v-for="player in players" :key="player.playerID">
                <Player 
                :CharDet="characterDetails"
                :playerLabel="player.name"
                :playerData="player"
                v-if="player.playerID === socket.auth.userID"
                :hover="mouseHover"
                :position="[player.position.x,player.position.y,player.position.z]"/>

                <NPC v-else
                    path="/glbModels/2b_low_poly.glb" 
                    :position="[player.position.x,player.position.y,player.position.z]"
                    :scale="[1,1,1]"
                    :npcLabel="player.name"
                    :rotation="[0,player.rotation.y+Math.PI,0]"
                    cast-shadow>
                </NPC>
            </template>

            
            <StaticModel :path="'/glbModels/City2//Buildings/building04/building04.gltf'" :position="[64,-12,3]" cast-shadow/>
        </TresCanvas>
    </div>
    <GlobalChat mode="fixed" position="bottom-left" />
</template>

<style lang="css" scoped>
h1{
    color: yellow;
}
.canvas-window{
    position: relative;
    width: 99.4%;
    height: 98%;
    padding: 0.3vw;
    overflow: clip;
}

.light-html{
    background: wheat;
    border: 2px black solid;
}
</style>