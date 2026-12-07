<script setup>
import { computed, inject, ref, watch } from "vue";
import RichText from "./RichText.vue";
import Eye from "./Eye.vue";
import { where } from "./where";
import { itemTitle } from "./schema";

defineOptions({ name: "Field" });
const props = defineProps({
  field: { type: Object, required: true },
  target: { type: Object, required: true },
  // Path down to this field, used to find it on the site.
  trail: { type: Array, required: true },
});
// Eyes on single fields only where a field is its own spot on a page.
const ownSpot = computed(() => {
  const [section] = props.trail;
  const inItem = props.trail.some((s) => typeof s === "object");
  return ["texts", "images", "contacts", "about"].includes(section) && !inItem;
});
const spot = computed(() => (ownSpot.value ? where(props.trail, value.value) : null));
// Rows of a product table in a crop stage are found through their stage.
const itemSpot = (item) =>
  props.trail.includes("stages") && props.field.name === "products" ? null : where([...props.trail, item]);

const { imageUrl, upload, uploadSmall, smallOf } = inject("images");
const value = computed(() => props.target[props.field.name]);
const set = (v) => (props.target[props.field.name] = v);

// One phone per line. The typed text is kept apart so Enter is not swallowed.
const toLines = (text) => text.split("\n").map((s) => s.trim()).filter(Boolean);
const typed = ref("");
watch(
  value,
  (v) => {
    if (props.field.type === "lines" && toLines(typed.value).join() !== (v || []).join())
      typed.value = (v || []).join("\n");
  },
  { immediate: true },
);
function lines(event) {
  typed.value = event.target.value;
  set(toLines(typed.value));
}

function toggle(id, on) {
  const chosen = new Set(value.value || []);
  on ? chosen.add(id) : chosen.delete(id);
  set(props.field.options.map((o) => o.id).filter((o) => chosen.has(o)));
}

const opened = ref(new Set());
function add() {
  if (!value.value) set([]);
  value.value.push(props.field.create());
  opened.value.add(value.value[value.value.length - 1]);
}
function remove(index) {
  if (confirm(`Видалити «${itemTitle(value.value[index])}»?`)) value.value.splice(index, 1);
}
function move(index, step) {
  const [item] = value.value.splice(index, 1);
  value.value.splice(index + step, 0, item);
}
function onToggle(event, item) {
  event.target.open ? opened.value.add(item) : opened.value.delete(item);
}

// Only the big page photos let you pick the phone version by hand: it may need a
// different crop. Other lighter copies are made silently.
const ownSmall = computed(() => props.field.small && props.field.folder === "bg-images");

const busy = ref(false);
const note = ref(null);
async function pick(event) {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  busy.value = true;
  note.value = null;
  try {
    const { path, warning, summary } = await upload(file, props.field);
    set(path);
    note.value = { problem: !!warning, text: warning || `Фото оптимізовано: ${summary}` };
  } catch (e) {
    note.value = { problem: true, text: e.message };
  }
  busy.value = false;
}
async function pickSmall(event) {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  busy.value = true;
  try {
    const { summary } = await uploadSmall(file, props.field, value.value);
    note.value = { problem: false, text: `Версію для телефонів замінено: ${summary}` };
  } catch (e) {
    note.value = { problem: true, text: e.message };
  }
  busy.value = false;
}
</script>

<template>
  <fieldset v-if="field.type === 'group'" class="group">
    <legend>{{ field.label }}</legend>
    <Field v-for="f in field.fields" :key="f.name" :field="f" :target="value" :trail="[...trail, f.name]" />
  </fieldset>

  <div v-else-if="field.type === 'list'" class="list">
    <h3>{{ field.label }} <small>{{ (value || []).length }}</small></h3>
    <details
      v-for="(item, i) in value"
      :key="i"
      class="item"
      :open="opened.has(item)"
      @toggle="onToggle($event, item)"
    >
      <summary>
        <img v-if="item.frontImage || item.image" :src="imageUrl(item.frontImage || item.image)" alt="" />
        <span>{{ itemTitle(item) }}</span>
        <span class="item__tools">
          <Eye :at="itemSpot(item)" />
          <button type="button" :disabled="i === 0" title="Вище" @click.prevent="move(i, -1)">↑</button>
          <button type="button" :disabled="i === value.length - 1" title="Нижче" @click.prevent="move(i, 1)">↓</button>
          <button type="button" class="danger" @click.prevent="remove(i)">Видалити</button>
        </span>
      </summary>
      <div v-if="opened.has(item)" class="item__body">
        <Field v-for="f in field.fields" :key="f.name" :field="f" :target="item" :trail="[...trail, item, f.name]" />
      </div>
    </details>
    <button type="button" class="add" @click="add">+ {{ field.add }}</button>
  </div>

  <div v-else-if="field.type === 'checks'" class="field">
    <span class="field__label">{{ field.label }} <Eye :at="spot" /></span>
    <div class="checks">
      <label v-for="o in field.options" :key="o.id">
        <input type="checkbox" :checked="value?.includes(o.id)" @change="toggle(o.id, $event.target.checked)" />
        {{ o.name }}
      </label>
    </div>
  </div>

  <div v-else-if="field.type === 'image'" class="field">
    <span class="field__label">{{ field.label }} <Eye :at="spot" /></span>
    <div class="photo">
      <img v-if="value" :src="imageUrl(value)" alt="" />
      <label class="button">
        {{ busy ? "Обробка…" : value ? "Замінити фото" : "Обрати фото" }}
        <input type="file" accept="image/jpeg,image/png,image/webp" hidden @change="pick" />
      </label>
    </div>
    <p v-if="note" class="photo__note" :class="{ problem: note.problem }">{{ note.text }}</p>
    <p v-else class="photo__note">JPG, PNG або WEBP. Великі фото стискаються автоматично.</p>
    <div v-if="ownSmall && value" class="photo__small">
      <img v-if="smallOf(value)" :src="imageUrl(smallOf(value))" alt="" />
      <span>
        <b>Версія для телефонів</b>
        <small>{{ smallOf(value) ? "Робиться сама. Замініть, якщо потрібен інший кадр." : "Не потрібна: фото невелике." }}</small>
      </span>
      <label class="button">
        Замінити
        <input type="file" accept="image/jpeg,image/png,image/webp" hidden @change="pickSmall" />
      </label>
    </div>
  </div>

  <div v-else-if="field.type === 'html'" class="field">
    <span class="field__label">{{ field.label }} <Eye :at="spot" /></span>
    <RichText :value="value" @update="set" />
  </div>

  <label v-else class="field">
    <span class="field__label">{{ field.label }} <Eye :at="spot" /></span>
    <textarea v-if="field.type === 'lines'" rows="3" :value="typed" @input="lines" />
    <textarea v-else-if="field.type === 'text'" rows="4" :value="value" @input="set($event.target.value)" />
    <input
      v-else-if="field.type === 'number'"
      type="number"
      :value="value"
      @input="set(Number($event.target.value))"
    />
    <input v-else type="text" :value="value" @input="set($event.target.value)" />
  </label>
</template>
