<script setup>
import { ref, watch, onMounted, nextTick } from "vue";
import { clean } from "./html";

const props = defineProps({ value: { type: String, default: "" } });
const emit = defineEmits(["update"]);
const box = ref(null);
const source = ref(false);
let last = null;

// Writing innerHTML on every keystroke would move the cursor to the start.
function show() {
  if (box.value && props.value !== last) box.value.innerHTML = clean(props.value);
}
function changed() {
  last = box.value.innerHTML;
  emit("update", box.value.textContent.trim() ? last : "");
}
function command(name, arg) {
  box.value.focus();
  document.execCommand(name, false, arg);
  changed();
}
function link() {
  const url = prompt("Адреса посилання (https://…)");
  if (url && /^https?:\/\//.test(url)) command("createLink", url);
}
// Pasting from Word or a website would bring its styles along; keep the text.
function paste(event) {
  document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
}
async function toggle() {
  source.value = !source.value;
  last = null;
  await nextTick();
  show();
}
onMounted(show);
watch(() => props.value, show);
</script>

<template>
  <div class="rich">
    <div class="rich__bar">
      <template v-if="!source">
        <button type="button" @mousedown.prevent @click="command('bold')"><b>Ж</b></button>
        <button type="button" @mousedown.prevent @click="command('italic')"><i>К</i></button>
        <button type="button" @mousedown.prevent @click="command('formatBlock', 'h3')">Підзаголовок</button>
        <button type="button" @mousedown.prevent @click="command('formatBlock', 'p')">Абзац</button>
        <button type="button" @mousedown.prevent @click="command('insertUnorderedList')">Список</button>
        <button type="button" @mousedown.prevent @click="link">Посилання</button>
      </template>
      <button type="button" class="rich__source" @click="toggle">{{ source ? "Звичайний вигляд" : "HTML" }}</button>
    </div>
    <textarea v-if="source" rows="12" :value="value" @input="emit('update', $event.target.value)" />
    <div v-else ref="box" class="rich__box" contenteditable="true" @input="changed" @paste.prevent="paste" />
  </div>
</template>
