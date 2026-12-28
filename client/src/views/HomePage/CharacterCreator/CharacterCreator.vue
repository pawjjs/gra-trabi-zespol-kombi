<script setup >
import { OrbitControls, useGLTF  } from '@tresjs/cientos';
import { TresCanvas } from '@tresjs/core';
import { shallowRef, watchEffect, ref, computed } from 'vue';
import { storeToRefs } from "pinia";
import { useRouter } from 'vue-router';
import { MeshStandardMaterial } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

import { useFirebase } from '../../../store/firebase.js';

import MorphTargetSlider from './MorphTargetSlider.vue';
import SelectableDetails from './SelectableDetails.vue';
import SkinButton from './SkinButton.vue';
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
const { state } = await useGLTF("/glbModels/DefaultCharacter/FemaleCharacter.glb" , { draco: true });
// <Skin>:
const skinMaterial = new MeshStandardMaterial({ flatShading: true });
const skinColor = shallowRef('#ffedd8')
const skinColors = ["#ffedd8","#f5c6a5","#e0a899","#8d5524","#ffdbac","#332b22","#ffba60"];
const skinRoughness = shallowRef(0);
const skinMetalic = shallowRef(0);
// <Hair>:
const hairCollection = ['Hair_1', 'Hair_2', 'Hair_3','Hair_4','Hair_5'];
const hairIndex = ref(1);
const hairSelected = computed(() => {
    return 'Hair_' + hairIndex.value;
});
const hairsMaterials = [];
state.value.scene.traverse((child) => {
    if (child.name.startsWith('Hair_')) {
        hairsMaterials.push(child.material);
    }
});
const enableCustomHairMaterial = ref(false);
const hairColor = ref('#ff0000');
const customHairMaterial = new MeshStandardMaterial({
    roughness: 0.6, 
    metalness: 0
});
// <Top>:
const topCollection = ['Top_1', 'Top_2', 'Top_3'];
const topIndex = ref(1);
const topSelected = computed(() => {
    return 'Top_' + topIndex.value;
});
const topColor = ref('#0f0f0a');
const topMaterial = new MeshStandardMaterial({
    roughness: 0.6, 
    metalness: 0
});
// <Body Shapes>:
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

state.value.scene.traverse((child) => {
  if (!child.isMesh) {
    //on loading : mesh if doenst loaded
    return;
  }
  console.log(child.name)
  if (child.name.startsWith('Hair_')) {
    return;
  }
  if (child.name.startsWith('eyeBand_')) {
    return;
  }
  
  if (child.name.startsWith('Top00')) {
    return;
  }
  //Add re-do UV Mapping and add Material
  const g = child.geometry
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  g.deleteAttribute('tangent')
  delete g.morphAttributes.normal
  delete g.morphAttributes.tangent
  child.geometry = mergeVertices(g)
  child.geometry.computeVertexNormals()
  child.material = skinMaterial
})

const scene = shallowRef(state.value.scene);

watchEffect(() => {
  //skin
  skinMaterial.color.set(skinColor.value)
  skinMaterial.roughness = skinRoughness.value;
  skinMaterial.metalness = skinMetalic.value;

  customHairMaterial.color.set(hairColor.value);
  const custom = enableCustomHairMaterial.value;
  for (const name of hairCollection) {
    const mesh = scene.value.getObjectByName(name);
    if (mesh) {
        mesh.visible = name === hairSelected.value;//visible
        mesh.material = custom ? customHairMaterial : hairsMaterials[hairIndex.value-1];//colored
    }
  }

  topMaterial.color.set(topColor.value);
  for (const name of topCollection) {
    const mesh = scene.value.getObjectByName(name);
    if (mesh) {
        mesh.visible = name === topSelected.value;//visible
        mesh.traverse((child) => {
            if (child.isMesh){ 
                child.material = topMaterial;
            }
        });
    }
  }
})

defineExpose({ hairSelected , topSelected });


const onSlide = (indexParam,e) => {
    scene.value.traverse((child) => {
        if (child.isMesh && child.morphTargetDictionary) {
            const mesh = child;
            const index = indexParam;
            mesh.morphTargetInfluences[index] = e.target.value;
            //console.log( Object.keys(mesh.morphTargetDictionary)[index] + ":" + mesh.morphTargetInfluences[index]);
        }
    });
};
const onIndexHair = (e) => {
    hairIndex.value = e.target.value;
};
const onIndexTop = (e) => {
    topIndex.value = e.target.value;
};

const handleSaveCharacter = () => {

};

</script>
<template>
    <nav class="mainCCContainer">
        <div class="canvas-window">
            <TresCanvas clear-color="black">
                <TresAmbientLight :intensity="1" cast-shadow />
                <OrbitControls minDistance="3" maxDistance="18"  />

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
            <p style="color: gray;">Left click to rotate view. Scroll/Middle to zoom. Hold right click to pan. </p>
            <div style="width:90%;">
                <hr style="background-color: yellow;" />
            </div>

            <div class="model-details">

                <h2 class="detH">Sliders</h2>
                <template v-for="shape in shapeKeys">
                    <MorphTargetSlider :label="shape.name" :function="(e) => onSlide(shape.index,e)"/>
                </template>

                <br/><br/><h2 class="detH">Hair</h2>
                <div class="flexWrap space">
                    <SelectableDetails label="Hair" :indexFunction="(e) => onIndexHair(e)" max="5"/>
                    <div class="flexCenter">
                        <p>Enable Custom Hair Material</p>
                        <input type="checkbox" v-model="enableCustomHairMaterial" />
                    </div>
                    <div class="flexCenter">
                        <label for="color">Choose a color:</label>
                        <input id="hairColor" type="color" v-model="hairColor" :disabled="!enableCustomHairMaterial" />
                    </div>
                </div>
                <br/><br/><h2 class="detH">Skin</h2>
                <div class="flexWrap">
                    <h2 class="h2label" style="width: 100%;"> Skin color </h2>
                    <div class="flexWrap">
                        <template v-for="skin in skinColors">
                            <SkinButton :color="skin" :function="() => skinColor = skin"/>
                        </template>   
                    </div>
                    <MorphTargetSlider label="Rought" :function="(e) => skinRoughness = e.target.value"/>
                    <MorphTargetSlider label="Metalic":function="(e) => skinMetalic = e.target.value"/>
                </div>
                <br/><br/><h2 class="detH">Clothes</h2>
                <div class="flexWrap">
                    <div class="flexCenter">
                        <SelectableDetails label="Eye Band"/>
                        <input id="eyeColor" type="color" />
                    </div>
                    <div class="flexCenter">
                        <SelectableDetails label="Top" :indexFunction="(e) => onIndexTop(e)" max="3"/>
                        <input id="topColor" type="color" v-model="topColor" />
                    </div>
                    <div class="flexCenter">
                        <SelectableDetails label="Gloves"/>
                        <input id="gloveColor" type="color" />
                    </div>
                    <div class="flexCenter">
                        <SelectableDetails label="Bottom"/>
                        <input id="bottomColor" type="color" />
                    </div>
                    <div class="flexCenter">
                        <SelectableDetails label="Skirt"/>
                        <input id="skirtColor" type="color" />
                    </div>
                    <div class="flexCenter">
                        <SelectableDetails label="Boots"/>
                        <input id="bootsColor" type="color" />
                    </div>
                </div>
            </div>

            
            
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

    
}

.CCForm div.model-details{
    margin-top: 1vw;
    overflow-y: scroll;
    border: 2px black solid;
    background-color: rgb(184, 255, 251);
    padding: 0.5vw;
}

.detH{
    font-family: Verdana, Geneva, Tahoma, sans-serif;
    color: rgb(37, 0, 204);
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

.flexWrap{
    display: flex;
    flex-wrap: wrap;
    
}
.space{
    justify-content: space-between;
}
.flexCenter{
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
}

.h2label{
    font-size: 1.2vw;
}
</style>