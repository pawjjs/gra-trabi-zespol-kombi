<script setup>
const props = defineProps({ 
  label: {type: String},
  function: {type: Function}
});
</script>
<template>
    <div class="sliderContainer">
        <h2 class="h2label">{{ label }}</h2>
        <input class="slider" type="range" min="0" max="1" step="0.01" value="0" @input="props.function"/>
    </div>
</template>
<style scoped>
.sliderContainer{
    padding: 0.21vw;
}
.h2label{
    font-size: 1.2vw;
}
.slider{
    width: 32vw;
    color: yellow;
}
.slider:hover{
    cursor: pointer;
}
input.slider[type=range]::-ms-track {
  width: 100%;
}





/*WebKit/Blink */
input.slider[type=range]::-webkit-slider-thumb {
 -webkit-appearance: none !important;
  border: 0.6vw solid #000000;
  border-radius: 50%;
  height: 36px;
  width: 16px;
  background: red;
  cursor: pointer;
}

/*Firefox */
input.slider[type=range]::-moz-range-thumb {
  -webkit-appearance: none !important;
  border: 0.6vw solid #000000;
  border-radius: 50%;
  height: 36px;
  width: 16px;
  background: red;
  cursor: pointer;
}

/*IE */
input.slider[type=range]::-ms-thumb {
  -webkit-appearance: none !important;
  border: 0.6vw solid #000000;
  border-radius: 50%;
  height: 36px;
  width: 16px;
   background: red;
  cursor: pointer;
}
</style>