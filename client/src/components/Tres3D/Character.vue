<script setup>
import { onMounted,shallowRef,ref} from 'vue';
import { storeToRefs } from "pinia";
import { doc, getDoc } from 'firebase/firestore';
import { useGLTF, useAnimations } from '@tresjs/cientos';
import { MeshStandardMaterial } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { useFirebase } from '../../store/firebase.js';

const props = defineProps({ 
    CharDet : {type: Object},
    dracoParam: {type: Boolean, default: false},//Whether to enable Draco compression
});
const characterDetails = props.CharDet;

const { state, isLoading , isReady, error } = await useGLTF("/glbModels/DefaultCharacter/FemaleCharacter.glb", { draco: props.dracoParam });
const scene = shallowRef(state.value.scene);
const animations = shallowRef(state.value.animations);
const { actions } = useAnimations(animations, scene)



const skinMaterial = new MeshStandardMaterial({ 
    flatShading: true,
    metalness: characterDetails.characterData.skinMetalic,
    color:     characterDetails.characterData.skinColor,
    roughness: characterDetails.characterData.skinRoughness
});

state.value.scene.traverse((child) => {
  if (!child.isMesh) {
    //on loading : mesh if doenst loaded
    return;
  }
  if(child.name.startsWith('Hair_'+characterDetails.characterData.hairIndex)){
    if(characterDetails.characterData.enableCustomHairMaterial){
        child.material = new MeshStandardMaterial({
            roughness: 0.6, 
            metalness: 0,
            color: characterDetails.characterData.hairColor
        });
    }
    return;
  }
  if (child.name.startsWith('Hair_')) {
    child.visible = false;
    return;
  }
  if (child.name.startsWith('eyeBand_')) {
    child.material = new MeshStandardMaterial({
        color: 0x101010, roughness: 0.7, metalness: 0 
    })
    return;
  }
  if(child.name.startsWith('Top00'+characterDetails.characterData.topIndex)){
    child.material = new MeshStandardMaterial({
            roughness: 0.6, 
            metalness: 0,
            color: characterDetails.characterData.topColor
    });
    const mesh = child;
    characterDetails.characterData.shapes.forEach((element,index,table) => {
        mesh.morphTargetInfluences[index] = element;
    });
    return;
  }
  if (child.name.startsWith('Top00')) {
    child.visible = false;
    return;
  }
  if(child.name.startsWith('Bottom_'+characterDetails.characterData.bottomIndex)){
    child.material = new MeshStandardMaterial({
            roughness: 0.6, 
            metalness: 0,
            color: characterDetails.characterData.bottomColor
    });
    const mesh = child;
    characterDetails.characterData.shapes.forEach((element,index,table) => {
        mesh.morphTargetInfluences[index] = element;
    });
    return;
  }
  if (child.name.startsWith('Bottom_')) {
    child.visible = false;
    return;
  }
  if(child.name.startsWith('Skirt_'+characterDetails.characterData.skirtIndex)){
    child.material = new MeshStandardMaterial({
            roughness: 0.6, 
            metalness: 0,
            color: characterDetails.characterData.skirtColor
    });
    const mesh = child;
    characterDetails.characterData.shapes.forEach((element,index,table) => {
        mesh.morphTargetInfluences[index] = element;
    });
    return;
  }
  if (child.name.startsWith('Skirt_')) {
    child.visible = false;
    return;
  }
  //Add re-do UV Mapping and add Material
  const g = child.geometry;
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g.deleteAttribute('tangent');
  delete g.morphAttributes.normal;
  delete g.morphAttributes.tangent;
  child.geometry = mergeVertices(g);
  child.geometry.computeVertexNormals();
  child.material = skinMaterial;

  if (child.isMesh && child.morphTargetDictionary) {
        const mesh = child;
        characterDetails.characterData.shapes.forEach((element,index,table) => {
            mesh.morphTargetInfluences[index] = element;
        });
  }
})


</script>

<template>
  <TresGroup v-if="scene">
    <primitive :object="scene" cast-shadow :position="[0,8,0]"/>
  </TresGroup>
</template>