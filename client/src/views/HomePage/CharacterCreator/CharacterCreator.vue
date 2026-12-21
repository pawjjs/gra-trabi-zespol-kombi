<script setup >
import { OrbitControls, useGLTF  } from '@tresjs/cientos';
import { TresCanvas } from '@tresjs/core';
import { shallowRef, watchEffect} from 'vue';
import { storeToRefs } from "pinia";
import { useRouter } from 'vue-router';

import { useFirebase } from '../../../store/firebase.js';
import MorphTargetSlider from './MorphTargetSlider.vue';
//----------------------------------------------------------------------------------------------
const firebase = useFirebase();
const { userSnapshot } = storeToRefs(firebase);

const router = useRouter();
watchEffect(async () => {
    if(!firebase.isAuthenticated){
        router.push('/login');
    }    
});
//-----------------------------------------------------------------------------------------------
const shapeKeys = [
    {name:"Ears Inflate 1",index:0},
    {name:"Ears Inflate 2",index:1},
    {name:"Ears Inflate 3",index:2},
    {name:"Muscles",index:3},
    {name:"Nose Pointer",index:4},
    {name:"Nose Shape",index:5},
    {name:"Nose Forward",index:6},
    {name:"Nose Width",index:7},
    {name:"Nose Slimmer",index:8},
    {name:"Mouth Size",index:9},
    {name:"Mouth Width",index:10},
    {name:"Chin Width",index:11},
    {name:"Chin Height",index:12},
    {name:"Cheek Deep",index:13},
    {name:"Cheek Inflate",index:14},
    {name:"Cheek Forward",index:15},
    {name:"Under Chin",index:16},
    {name:"Chest",index:17},
    {name:"Short",index:18},
    {name:"Legs Width",index:19},
    {name:"Bottom",index:20},
    {name:"Arm-width",index:21},
];

const { state, isReady, error } = await useGLTF("/glbModels/DefaultCharacter/FemaleCharacter.glb" , { draco: true });
const scene = shallowRef(state.value.scene);

const onSlide = (indexParam,e) => {
    scene.value.traverse((child) => {
        if (child.isMesh && child.morphTargetDictionary) {
            const mesh = child;
            
            //console.log('Shape keys map:', mesh.morphTargetDictionary)
            //console.log('Influences array:', mesh.morphTargetInfluences)
            
            const index = indexParam;
            mesh.morphTargetInfluences[index] = e.target.value;

            console.log( Object.keys(mesh.morphTargetDictionary)[index] + ":" + mesh.morphTargetInfluences[index]);

            console.log();
        }
    });
}

const handleSaveCharacter = () => {

};

</script>
<template>
    <nav class="mainCCContainer">
        <div class="canvas-window">
            <TresCanvas clear-color="black">
                <TresAmbientLight :intensity="1" cast-shadow />
                <OrbitControls minDistance="8" maxDistance="18" :enable-pan="false" />

                <TresPerspectiveCamera :position="[0,15,38]" make-default />

                <TresDirectionalLight :position="[0, 8, 10]" :intensity="3.5" />
                <TresDirectionalLight :position="[0, 8, -10]" :intensity="3.5" />
                <TresDirectionalLight :position="[-10, 8, 0]" :intensity="3.5" />
                <TresDirectionalLight :position="[10, 8, 0]" :intensity="3.5" />
                
                <TresGridHelper :args="[20, 20]" :position="[0, -9, 0]" />

                <TresGroup v-if="scene">
                    <primitive :object="scene" cast-shadow />
                </TresGroup>
            </TresCanvas>
        </div>
        <div class="CCForm">
            <h1>Welcome {{ firebase.user ? userSnapshot?.playerNick : 'Not logged in' }}!</h1>
            <b style="color: blue;">Character editor:</b>
            <p style="color: gray;">Left click to rotate view. Scroll/Middle to zoom. Right click to pan. </p>
            <div style="width:90%;">
                <hr style="background-color: yellow;" />
            </div>

            <template v-for="shape in shapeKeys">
                <MorphTargetSlider :label="shape.name" :function="(e) => onSlide(shape.index,e)"/>
            </template>
            
            <button class="cButton" @click="">
                Save Character
            </button>
            <button class="cButton">
                Cancel
            </button>
        </div>
    </nav>
</template>
<style scoped>
.mainCCContainer{
    width: 98%;
    height: 98%;
    padding: 0.3vw;

    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 1vw;
}

.canvas-window{
    width: 50.4%;
    height: 98%;
    border: 0.6vw dotted rgb(161, 161, 142);
    box-sizing: border-box;
}

.CCForm{
    border: 14px rgb(223, 226, 9) ridge;
    box-shadow: 0.1vw 0.11vw 1.8vw yellow;
    background-color: rgb(248, 255, 185);
    width: 40.4%;
    height: 30vw;
    display: flex;
    flex-direction: column;
    align-items: center;

    overflow-y: scroll;
}

.CCForm h1{
    font-size: 2vw;
    text-shadow: 0.2vw 0.1vw 0.3vw rgb(83, 83, 0);
}

.cButton{
    background-color: rgb(119, 139, 0);
    color: white;
    padding: 0.2vw;
    margin: 0.3vw;
}
</style>