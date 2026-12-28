<script setup>
const props = defineProps({ 
  color: {type: String},
  function: {type: Function}
});
</script>
<template>
    <button class="skinButton" :style="{backgroundColor: props.color}" @click="props.function"></button>
</template>
<style scoped>
.skinButton {
    width: 50px;
    height: 50px;
    border: 0.31vw ridge #807300;
    cursor: pointer;
}
</style>