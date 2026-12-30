<script setup >
import { OrbitControls, useGLTF  } from '@tresjs/cientos';
import { TresCanvas } from '@tresjs/core';
import { shallowRef, watchEffect, ref, computed } from 'vue';
import { storeToRefs } from "pinia";
import { useRouter } from 'vue-router';
import { MeshStandardMaterial } from 'three';
import { toast } from 'vue3-toastify';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

import { useFirebase } from '../../../store/firebase.js';
//import { useApiRequest } from '../../../hooks/useRequest.js';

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
const topColor = ref('#af0f0a');
const topMaterial = new MeshStandardMaterial({
    roughness: 0.6, 
    metalness: 0
});
// <Bottom>:
const bottomCollection = ['Bottom_1', 'Bottom_2', 'Bottom_3'];
const bottomIndex = ref(1);
const bottomSelected = computed(() => {
    return 'Bottom_' + bottomIndex.value;
});
const bottomColor = ref('#00af0a');
const bottomMaterial = new MeshStandardMaterial({
    roughness: 0.6, 
    metalness: 0
});
// <Skirt>:
const skirtCollection = ['Skirt_1', 'Skirt_2','Skirt_3'];
const skirtIndex = ref(3);
const skirtSelected = computed(() => {
    return 'Skirt_' + skirtIndex.value;
});
const skirtColor = ref('#00afff');
const skirtMaterial = new MeshStandardMaterial({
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
const shapeValues = ref(Array(shapeKeys.length).fill(0.0));
const characterClass = ref("");
//-----------------------------------------------------------------------------------------------
state.value.scene.traverse((child) => {
  if (!child.isMesh) {
    //on loading : mesh if doenst loaded
    return;
  }
  if (child.name.startsWith('Hair_')) {
    return;
  }
  if (child.name.startsWith('eyeBand_')) {
    child.material = new MeshStandardMaterial({
        color: 0x101010, roughness: 0.7, metalness: 0 
    })
    return;
  }
  if (child.name.startsWith('Top00')) {
    return;
  }
  if (child.name.startsWith('Bottom_')) {
    return;
  }
  if (child.name.startsWith('Skirt_')) {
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
  //hair
  customHairMaterial.color.set(hairColor.value);
  const custom = enableCustomHairMaterial.value;
  for (const name of hairCollection) {
    const mesh = scene.value.getObjectByName(name);
    if (mesh) {
        mesh.visible = name === hairSelected.value;//visible
        mesh.material = custom ? customHairMaterial : hairsMaterials[hairIndex.value-1];//colored
    }
  }
  //top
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
  //bottom
  bottomMaterial.color.set(bottomColor.value);
  for (const name of bottomCollection) {
    const mesh = scene.value.getObjectByName(name);
    if (mesh) {
        mesh.visible = name === bottomSelected.value;//visible
        mesh.traverse((child) => {
            if (child.isMesh){ 
                child.material = bottomMaterial;
            }
        });
    }
  }
  //skirt
  skirtMaterial.color.set(skirtColor.value);
  for (const name of skirtCollection) {
    const mesh = scene.value.getObjectByName(name);
    if (mesh) {
        mesh.visible = name === skirtSelected.value;//visible
        mesh.traverse((child) => {
            if (child.isMesh){ 
                child.material = skirtMaterial;
            }
        });
    }
  }
})

defineExpose({
    hairSelected,
    topSelected ,
    bottomSelected,
    skirtSelected
});

const onSlide = (indexParam,e) => {
    scene.value.traverse((child) => {
        if (child.isMesh && child.morphTargetDictionary) {
            const mesh = child;
            const index = indexParam;
            mesh.morphTargetInfluences[index] = e.target.value;
            shapeValues.value[index] = Number(mesh.morphTargetInfluences[index]);
            //console.log( Object.keys(mesh.morphTargetDictionary)[index] + ":" + mesh.morphTargetInfluences[index]);
        }
    });
};
const onIndexHair   = (e) => {hairIndex.value = e.target.value;};
const onIndexTop    = (e) => {topIndex.value = e.target.value;};
const onIndexBottom = (e) => {bottomIndex.value = e.target.value;};
const onIndexSkirt  = (e) => {skirtIndex.value = e.target.value;};
//-----------------------------------------------------------------------------------------------
//<Attributes>:

const availablePoints = ref(25);
const attributePoints = ref({
    INT: 0,STR: 0,DEX: 0,
    ARM: 0,SR: 0
});

const onIncreaseAttribute = (attribute) => {
    if (availablePoints.value > 0) {
        attributePoints.value[attribute]++;
        availablePoints.value--;
    }
};
const onDecreaseAttribute = (attribute) => {
    if(availablePoints.value < 25) {
        if (attributePoints.value[attribute] > 0) {
            attributePoints.value[attribute]--;
            availablePoints.value++;
        }
    }
};

//-----------------------------------------------------------------------------------------------
const handleSaveCharacter = async (e) => {
    e.preventDefault();
    try{
        if(characterClass.value === ""){
            throw new Error("Class not selected");
        }
        if(availablePoints.value > 0) {
            throw new Error("You must allocate all available points before saving your character.");
        }
        const shapesTable = [];
        shapeValues.value.forEach(element => {
            shapesTable.push(element);
        });
        const characterData = {
            id : firebase.user.uid,
            level: 1,
            exp: 0,
            skinColor: skinColor.value,
            skinRoughness: skinRoughness.value,
            skinMetalic: skinMetalic.value,
            hairIndex: hairIndex.value,
            enableCustomHairMaterial: enableCustomHairMaterial.value,
            hairColor: hairColor.value,
            topIndex: topIndex.value,
            topColor: topColor.value,
            bottomIndex: bottomIndex.value,
            bottomColor: bottomColor.value,
            skirtIndex: skirtIndex.value,
            skirtColor: skirtColor.value,
            attributePoints: {
                INT: attributePoints.value.INT,
                STR: attributePoints.value.STR,
                DEX: attributePoints.value.DEX,
                ARM: attributePoints.value.ARM,
                SR: attributePoints.value.SR
            },
            shapes : shapesTable,
            characterClass: characterClass.value
        };

        const response = await fetch('/api/firebase/createCharacter', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(characterData), 
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) 
        {
            throw data.message || response.statusText;
        }
        toastNotify("Character Created!");
        router.push('/home');
        /**
         * await firebase.login(email.value ,password.value);
             const jsonResponse = await useApiRequest('POST', '/api/firebase-claim-token', { x: 8 })
             .catch((err) => { throw err }) 
             
         */
    }
    catch (error) 
    {
        const message = (error.message) ? error.message : error;
        toastNotify(message);
    }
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
                    <SelectableDetails label="Hair" :indexFunction="(e) => onIndexHair(e)" :max="5"/>
                    <div class="flexCenter">
                        <p>Enable Custom Hair Material</p>
                        <input type="checkbox" v-model="enableCustomHairMaterial" />
                    </div>
                    <div class="flexCenter">
                        <label for="hairColor">Choose a color:</label>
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
                        <SelectableDetails label="Top" :indexFunction="(e) => onIndexTop(e)" :max="3"/>
                        <label for="topColor">Choose a color:</label>
                        <input id="topColor" type="color" v-model="topColor" />
                    </div>
                    <div class="flexCenter">
                        <SelectableDetails label="Bottom" :indexFunction="(e) => onIndexBottom(e)" :max="3"/>
                        <label for="bottomColor">Choose a color:</label>
                        <input id="bottomColor" type="color" v-model="bottomColor" />
                    </div>
                    <div class="flexCenter">
                        <SelectableDetails label="Skirt" :indexFunction="(e) => onIndexSkirt(e)" :max="3" :valuex="3"/>
                        <label for="skirtColor">Choose a color:</label>
                        <input id="skirtColor" type="color" v-model="skirtColor" />
                    </div>
                </div>

                <br/><br/><h2 class="detH">Stats</h2>
                <hr/>
                <div class="flexCenter">
                    <h1>Avaible points: <b class="CC_points">
                        {{ availablePoints }} / 25
                    </b></h1>
                </div>
                <hr/>
                <div class="flexWrap space" style="margin-top: 1vw; gap: 0.23vw;">
                    <div class="CCst _hpBar">HP <i class="valueCC">{{ 100+ 3*attributePoints.STR }}</i></div>
                    <div class="CCst _mpBar">MP <i class="valueCC">{{ 50 + 2 * attributePoints.INT }}</i></div>
                    <div class="CCst _mv">Move Speed <i class="valueCC">2.1</i></div>
                    <div class="CCst _adMIN">Attack Min: <i class="valueCC">{{ 10 + attributePoints.STR }}</i></div>
                    <div class="CCst _adMAX">Attack Max: <i class="valueCC">{{ 15 + attributePoints.STR }}</i></div>
                    <div class="CCst _critB">
                        <div class="flexCenter">
                            Critical Hit Bonus: 
                            <i class="valueCC">{{ 120 + attributePoints.DEX*0.02 }}</i>  
                        </div>
                    </div>
                    <div class="CCst _critC">
                        <div class="flexCenter">
                            Critical Hit Chance: <i class="valueCC">{{ 10 + attributePoints.DEX*0.01 }}</i>
                        </div>
                    </div>
                    <div class="CCst _SP">
                        <div class="flexCenter">
                            Spark Power: <i class="valueCC">{{ 5 + attributePoints.INT*2 }}</i>
                        </div>
                    </div>

                    <div class="CCst _INT">
                        Inteligence: <i class="valueCC">{{ attributePoints.INT }}</i>
                        <button class="cButton flexCenter" style="width: 1vw; height: 1vw;" @click="onIncreaseAttribute('INT')">+</button>
                        <button class="cButton flexCenter" style="width: 1vw; height: 1vw;" @click="onDecreaseAttribute('INT')">-</button>
                    </div>
                    <div class="CCst _STR">
                        Strength: <i class="valueCC">{{ attributePoints.STR }}</i>
                        <button class="cButton flexCenter" style="width: 1vw; height: 1vw;" @click="onIncreaseAttribute('STR')">+</button>
                        <button class="cButton flexCenter" style="width: 1vw; height: 1vw;" @click="onDecreaseAttribute('STR')">-</button>
                    </div>
                    <div class="CCst _DEX">
                        Dexterity: <i class="valueCC">{{ attributePoints.DEX }}</i>
                        <button class="cButton flexCenter" style="width: 1vw; height: 1vw;" @click="onIncreaseAttribute('DEX')">+</button>
                        <button class="cButton flexCenter" style="width: 1vw; height: 1vw;" @click="onDecreaseAttribute('DEX')">-</button>
                    </div>
                    <div class="CCst _ARM">
                        Armor: <i class="valueCC">{{ attributePoints.ARM }}</i>
                        <button class="cButton flexCenter" style="width: 1vw; height: 1vw;" @click="onIncreaseAttribute('ARM')">+</button>
                        <button class="cButton flexCenter" style="width: 1vw; height: 1vw;" @click="onDecreaseAttribute('ARM')">-</button>
                    </div>
                    <div class="CCst _SR">
                        Spark Resistance: <i class="valueCC">{{ attributePoints.SR }}</i>
                        <button class="cButton flexCenter" style="width: 1vw; height: 1vw;" @click="onIncreaseAttribute('SR')">+</button>
                        <button class="cButton flexCenter" style="width: 1vw; height: 1vw;" @click="onDecreaseAttribute('SR')">-</button>
                    </div>
                </div>
                <br/>
                <hr/>
                <div class="flexCenter">
                    <label for="class">
                        <h1>Select class</h1>
                    </label>
                    <select id="class" name="class" class="CCClassSelect" v-model="characterClass">
                        <option value="" disabled selected>-- Select --</option>
                        <option value="Sparkbender">Sparkbender</option>
                        <option value="Battle Machine">Battle Machine</option>
                        <option value="Scanner">Scanner</option>
                    </select>
                </div>
                
            </div>

            
            
            <button class="cButton" @click="handleSaveCharacter">
                Save Character
            </button>
            <button class="cButton" @click="(e) => {
                router.push('/home')
            }">
                Cancel
            </button>
        </div>
    </nav>
</template>
<style scoped>
.CCClassSelect{
    border: 0.3vw ridge yellow;
    padding: 1vw;
    font-size: 1.7vw;
    background-color: aquamarine;
}
.valueCC{
    color: rgb(255, 255, 255);
    text-shadow: 0.1vw 0.1vw 0.5vw rgb(0, 0, 0);
    font-weight: bold;
    font-size: 1.2vw;
}
.CCst{border: 0.3vw ridge rgb(179, 161, 0)}
._hpBar , ._mpBar{
    width: 48%;
    height: 2vw;
    box-sizing: border-box;
    color: rgb(0, 0, 0);
    display: flex;
    align-items: center;
    justify-content: center;
}
._INT{
    color: rgb(255, 255, 255);text-shadow: 0.1vw 0.1vw 0.1vw black;
    background-color: rgb(20, 20, 200);
    padding: 0.2vw;
}
._STR{
    color: rgb(255, 255, 255);text-shadow: 0.1vw 0.1vw 0.1vw black;
    background-color: rgb(200, 20, 20);
    padding: 0.2vw;
}
._DEX{
    color: rgb(255, 255, 255);
    text-shadow: 0.1vw 0.1vw 0.1vw black;
    background-color: rgb(20, 200, 20);padding: 0.2vw;
}
._mv,._adMIN,._adMAX,._critB,._critC,._SP,._ARM,._SR{
    background-color: rgb(200, 200, 200);
    padding: 0.1vw;
}
._hpBar{background-color: rgb(255, 198, 113);}
._mpBar{background-color: rgb(170, 170, 170);}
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
.CC_points{
    color: rgb(0, 26, 255);
    text-shadow: 0.1vw 0.1vw 0.1vw black;
}
</style>