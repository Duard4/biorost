<script setup>
import { computed } from "vue";
import { COLORS, readability } from "../js/theme";

const props = defineProps({ theme: { type: Object, required: true } });
const problems = computed(() => readability(props.theme));
const changed = computed(() => COLORS.some((c) => props.theme[c.key]));

function set(color, value) {
  if (value.toLowerCase() === color.initial) delete props.theme[color.key];
  else props.theme[color.key] = value.toLowerCase();
}
function resetAll() {
  if (confirm("Повернути всі стандартні кольори?"))
    for (const c of COLORS) delete props.theme[c.key];
}
</script>

<template>
  <div>
    <div class="warning warning--big">
      <b>⚠ Увага! Кольори змінюють вигляд УСЬОГО сайту.</b>
      <p>
        Невдалий вибір робить текст нечитабельним і псує вигляд компанії. Не змінюйте без потреби.
        Перед публікацією обов'язково натисніть «Переглянути сайт» і пройдіть усі сторінки.
      </p>
    </div>
    <button type="button" class="reset" :disabled="!changed" @click="resetAll">
      ↺ Повернути стандартні кольори
    </button>
    <div v-if="problems.length" class="errors">
      <b>Погана читабельність:</b>
      <ul><li v-for="p in problems" :key="p">{{ p }}</li></ul>
    </div>
    <div v-for="c in COLORS" :key="c.key" class="color">
      <input type="color" :value="theme[c.key] || c.initial" :aria-label="c.label" @input="set(c, $event.target.value)" />
      <span>{{ c.label }}</span>
      <small>{{ theme[c.key] || "стандартний" }}</small>
      <button v-if="theme[c.key]" type="button" @click="delete theme[c.key]">Стандартний</button>
    </div>
  </div>
</template>
