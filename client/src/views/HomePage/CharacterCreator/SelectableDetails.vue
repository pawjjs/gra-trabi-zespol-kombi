<script setup>
const props = defineProps({ 
  label: { type: String },
  indexFunction: { type: Function },
  max: { type: Number, default: 5 },
  valuex: {type: Number, default: 1}
  //:valuex="3"
});

function handleInput(event) {
  const input = event.target;
  input.value = Math.min(props.max, Math.max(1, Number(input.value)));
  props.indexFunction?.(event);
}
</script>

<template>
  <div class="sliderContainer">
    <h2 class="h2label">{{ label }}</h2>
    <input
      type="number"
      class="numPad"
      min="1"
      :max="max"
      step="1"
      :value="valuex"
      @input="handleInput"
    />
  </div>
</template>
<style scoped>
.sliderContainer{
    padding: 0.21vw;
}
.h2label{
    font-size: 1.2vw;
}
.numPad{
    width: 32vw;
    color: rgb(0, 0, 0);
    font-size: 50px;
    width: 100px;
}
.numPad:hover{
    cursor: pointer;
}
</style>