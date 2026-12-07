<script setup>
import { computed, onMounted, provide, ref, shallowReactive, toRaw, watch } from "vue";
import Field from "./Field.vue";
import Colors from "./Colors.vue";
import Eye from "./Eye.vue";
import { where } from "./where";
import { readability } from "../js/theme";
import { SECTIONS } from "./schema";
import { FILES } from "./files";
import { bundled } from "./content";
import { loadDraft, saveDraft, clearDraft } from "./store";
import { changes, same } from "./diff";
import { client, publish, readLive, changedSections, usedImages, REPO, BRANCH } from "./github";
import { validate } from "../js/validate";
import { prepare, refusal, LIMITS } from "./image";
import { clean, cleanContent } from "./html";
import { waitForSite } from "./deploy";

const WORD = "ОПУБЛІКУВАТИ";
// On this computer nothing is ever sent to GitHub.
const testMode = ["localhost", "127.0.0.1"].includes(location.hostname);
const copy = (v) => JSON.parse(JSON.stringify(v));
const complete = (content) => {
  for (const name of Object.keys(FILES)) content[name] ??= copy(bundled[name]);
  return content;
};

const base = ref(null);
const data = ref(null);
const images = shallowReactive({});
const urls = new Map();
const section = ref(SECTIONS[0]);
const status = ref("");
const failed = ref(false);
const notice = ref("");
const otherTab = ref(false);
// Kept in memory only: the site shares this address, so a stored token could be
// read by anything that ever got to run on a page.
const token = ref("");
localStorage.removeItem("biorost-admin-token"); // stored by earlier versions

const imageUrl = (path) => {
  const blob = images[path];
  if (!blob) return path;
  if (!urls.has(blob)) urls.set(blob, URL.createObjectURL(blob));
  return urls.get(blob);
};
function keep(folder, blob, extension, suffix = "") {
  const path = `/assets/${folder}/u-${Date.now().toString(36)}${suffix}.${extension}`;
  images[path] = blob;
  return path;
}
async function upload(file, { folder, wide, small }) {
  const { blob, extension, warning, summary, copy: lighter } = await prepare(file, { wide, small });
  const path = keep(folder, blob, extension);
  if (lighter) data.value.small[path] = keep(folder, lighter, extension, "-sm");
  return { path, warning, summary };
}
// The editor's own picture for phones, e.g. a vertical crop of a wide photo.
async function uploadSmall(file, { folder, small }, path) {
  const { blob, extension, summary } = await prepare(file, { side: small });
  data.value.small[path] = keep(folder, blob, extension, "-sm");
  return { summary };
}
const smallOf = (path) => data.value?.small[path];
provide("images", { imageUrl, upload, uploadSmall, smallOf });

const list = computed(() => (data.value ? changes(base.value, data.value) : []));
const edited = computed(() => (data.value ? changedSections(base.value, data.value) : []));
const errors = computed(() => {
  if (!data.value) return [];
  const published = JSON.stringify(base.value);
  return validate(data.value, (path) => path in images || published.includes(JSON.stringify(path)));
});

// ---- autosave -------------------------------------------------------------
let timer = null;
async function save() {
  clearTimeout(timer);
  timer = null;
  try {
    await saveDraft({ base: copy(base.value), data: copy(data.value), images: { ...toRaw(images) }, savedAt: Date.now() });
    failed.value = false;
    status.value = `Збережено в браузері о ${new Date().toLocaleTimeString("uk-UA")}`;
  } catch {
    failed.value = true;
    status.value = "Не вдалося зберегти! Скачайте чернетку у файл.";
  }
}
function schedule() {
  status.value = "Зберігаю…";
  clearTimeout(timer);
  timer = setTimeout(save, 300);
}
const flush = () => timer && save();
provide("flush", flush);

// ---- start ----------------------------------------------------------------
async function freshSource() {
  if (token.value && !testMode) {
    try {
      return (await readLive(client(token.value))).content;
    } catch (e) {
      notice.value = `Не вдалося прочитати сайт з GitHub: ${e.message}`;
    }
  }
  return copy(bundled);
}

async function start() {
  const draft = await loadDraft();
  if (draft && changedSections(draft.base, draft.data).length) {
    base.value = complete(draft.base);
    data.value = complete(draft.data);
    Object.assign(images, draft.images);
    status.value = `Відновлено чернетку від ${new Date(draft.savedAt).toLocaleString("uk-UA")}`;
  } else {
    const source = await freshSource();
    base.value = source;
    data.value = copy(source);
  }
  await save();
  watch(data, schedule, { deep: true });
  addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", flush);
  // Ask the browser not to evict the draft when disk space runs low.
  navigator.storage?.persist?.();
}

onMounted(() => {
  // Two open editors would overwrite each other's draft.
  navigator.locks.request("biorost-admin", { ifAvailable: true }, async (lock) => {
    if (!lock) return (otherTab.value = true);
    await start();
    await new Promise(() => {});
  });
});

// ---- publishing -----------------------------------------------------------
const dialog = ref(null);
const step = ref(1);
const word = ref("");
const tokenInput = ref("");
const sending = ref(false);
const looked = ref(false);
const risky = computed(() => ["texts", "theme", "images"].filter((n) => edited.value.includes(n)));
const hardToRead = computed(() => (edited.value.includes("theme") ? readability(data.value.theme) : []));
const problem = ref("");
const result = ref(null);
const clash = ref(null);

function review() {
  step.value = 1;
  word.value = "";
  looked.value = false;
  problem.value = "";
  result.value = null;
  clash.value = null;
  dialog.value.showModal();
}

async function send() {
  if (word.value.trim().toUpperCase() !== WORD || sending.value || errors.value.length) return;
  problem.value = "";
  if (testMode) {
    const sections = changedSections(base.value, data.value);
    result.value = {
      test: true,
      files: [...sections.map((n) => FILES[n]), ...usedImages(data.value, images, sections).map((p) => `public${p}`)],
    };
    step.value = 3;
    return;
  }
  const key = token.value || tokenInput.value.trim();
  if (!key) return (problem.value = "Введіть токен GitHub.");
  sending.value = true;
  try {
    const draft = copy(data.value);
    const { content, commit } = await publish(client(key), {
      base: copy(base.value),
      data: cleanContent(copy(draft), JSON.stringify(base.value)),
      images: { ...toRaw(images) },
    });
    token.value = key;
    tokenInput.value = "";
    base.value = content;
    // Anything typed while sending stays in the draft as a new change.
    for (const name of Object.keys(FILES))
      if (same(data.value[name], draft[name])) data.value[name] = copy(content[name]);
    await save();
    if (commit) follow(commit);
    result.value = { commit };
    step.value = 3;
  } catch (e) {
    if (e.sections) clash.value = { sections: e.sections, live: e.live };
    else if (e.status === 422) problem.value = "Сайт змінився під час відправки. Натисніть ще раз.";
    else problem.value = e.message === "Failed to fetch" ? "Немає зв'язку з GitHub." : e.message;
    if (e.status === 401) forget();
  }
  sending.value = false;
}

const label = (name) => SECTIONS.find((s) => s.name === name).label;

// The site changed while the draft was being written: the editor decides.
function resolve(keepMine) {
  for (const name of clash.value.sections) {
    base.value[name] = copy(clash.value.live[name]);
    if (!keepMine) data.value[name] = copy(clash.value.live[name]);
  }
  clash.value = null;
  step.value = 1;
  word.value = "";
  schedule();
}

function forget() {
  token.value = "";
}

// "Sent to GitHub" is not yet "on the site": watch for the new build.
const deploy = ref("");
async function follow(commit) {
  deploy.value = "building";
  deploy.value = (await waitForSite(commit)) ? "live" : "late";
}

// ---- backup ---------------------------------------------------------------
const readAsDataUrl = (blob) =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });

async function download() {
  const photos = {};
  for (const [path, blob] of Object.entries(images)) photos[path] = await readAsDataUrl(blob);
  const file = new Blob([JSON.stringify({ base: base.value, data: data.value, images: photos })], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = `biorost-чернетка-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}

async function restore(event) {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file || !confirm("Замінити поточну чернетку вмістом файлу?")) return;
  try {
    const saved = JSON.parse(await file.text(), (key, value) =>
      (key === "content" || key === "description") && typeof value === "string" && value.includes("<")
        ? clean(value)
        : value,
    );
    if (!saved.base?.products || !saved.data?.products) throw new Error();
    complete(saved.base);
    complete(saved.data);
    for (const [path, url] of Object.entries(saved.images || {})) {
      const blob = await (await fetch(url)).blob();
      // A backup file edited by hand must not get around the photo limits.
      if (blob.size <= LIMITS.wideOutput && !refusal(new File([blob], path, { type: blob.type }))) images[path] = blob;
    }
    base.value = saved.base;
    data.value = saved.data;
    schedule();
  } catch {
    alert("Це не файл чернетки.");
  }
}

async function reset() {
  if (!confirm("Видалити ВСІ неопубліковані зміни? Це не можна скасувати.")) return;
  clearTimeout(timer);
  await clearDraft();
  location.reload();
}
</script>

<template>
  <p v-if="otherTab" class="blocked">Редактор уже відкритий в іншій вкладці. Закрийте її та оновіть цю сторінку.</p>
  <p v-else-if="!data" class="blocked">Завантаження…</p>
  <div v-else class="admin">
    <header>
      <strong>Біорост · редактор</strong>
      <span class="status" :class="{ danger: failed }">{{ status }}</span>
      <a class="button" href="/?preview=1" target="biorost-preview" @click="flush">Переглянути сайт</a>
      <button type="button" class="primary" :disabled="!list.length" @click="review">
        Опублікувати{{ list.length ? ` (${list.length})` : "" }}
      </button>
    </header>

    <p class="banner banner--limit">
      ⚠ Кожна публікація витрачає обмежені ресурси безкоштовного хостингу. Тому публікуйте тільки
      коли всі необхідні зміни внесені.
    </p>
    <p v-if="notice" class="banner">{{ notice }}</p>
    <p v-if="deploy" class="banner" :class="{ 'banner--limit': deploy === 'late' }">
      {{
        deploy === "live"
          ? "✓ Опубліковані зміни вже на сайті."
          : deploy === "late"
            ? "⚠ Сайт досі не оновився. Перевірте Netlify → Deploys."
            : "Триває збірка сайту, не закривайте вкладку, щоб дочекатися результату."
      }}
    </p>

    <nav>
      <button
        v-for="s in SECTIONS.filter((item) => !item.hidden)"
        :key="s.name"
        type="button"
        :class="{ active: s.name === section.name }"
        :aria-current="s.name === section.name ? 'page' : undefined"
        @click="section = s"
      >
        {{ s.label }}<i v-if="edited.includes(s.name)" title="Є зміни" />
      </button>
      <button v-if="token" type="button" @click="forget">Забути токен</button>
      <!-- Rarely needed: folded away so a stray click does nothing. -->
      <details class="backup" :open="failed || undefined">
        <summary>Дії з чернеткою</summary>
        <button type="button" @click="download">Скачати чернетку</button>
        <label class="button">Відкрити з файлу<input type="file" accept="application/json" hidden @change="restore" /></label>
        <button type="button" class="danger" :disabled="!list.length" @click="reset">Скинути чернетку</button>
      </details>
    </nav>

    <main>
      <p class="section-eye">{{ section.label }} <Eye :at="where([section.name])" /></p>
      <p v-if="section.warning" class="warning">⚠ {{ section.warning }}</p>
      <Colors v-if="section.type === 'theme'" :theme="data.theme" />
      <Field v-else :key="section.name" :field="section" :target="data" :trail="[section.name]" />
    </main>

    <dialog ref="dialog" @cancel="sending && $event.preventDefault()">
      <template v-if="clash">
        <h2>Сайт змінили, поки ви редагували</h2>
        <p>Розділи: {{ clash.sections.map(label).join(", ") }}. Нічого не відправлено.</p>
        <div class="actions">
          <button type="button" @click="resolve(false)">Взяти версію з сайту</button>
          <button type="button" class="danger" @click="resolve(true)">Залишити мою і перевірити ще раз</button>
        </div>
      </template>

      <template v-else-if="step === 1">
        <h2>Крок 1 з 2. Перевірте зміни</h2>
        <ul class="changes">
          <li v-for="(c, i) in list" :key="i" :class="c.kind">{{ c.text }} <Eye v-if="c.at" :at="where(c.at, c.value)" /></li>
        </ul>
        <div v-if="errors.length" class="errors">
          <b>Спочатку виправте:</b>
          <ul><li v-for="e in errors" :key="e">{{ e }}</li></ul>
        </div>
        <div v-if="risky.length" class="warning warning--big">
          <b>⚠ Ви змінюєте оформлення сайту: {{ risky.map(label).join(", ") }}.</b>
          <ul v-if="hardToRead.length"><li v-for="p in hardToRead" :key="p">{{ p }}</li></ul>
          <label><input v-model="looked" type="checkbox" /> Я переглянув сайт із цими змінами</label>
        </div>
        <div class="actions">
          <button type="button" @click="dialog.close()">Повернутися</button>
          <button type="button" class="primary" :disabled="!!errors.length || !list.length || (!!risky.length && !looked)" @click="step = 2">
            Все вірно, далі
          </button>
        </div>
      </template>

      <form v-else-if="step === 2" @submit.prevent="send">
        <h2>Крок 2 з 2. Підтвердіть публікацію</h2>
        <p>Зміни ({{ list.length }}) побачать усі відвідувачі biorost.ua.</p>
        <label v-if="!token && !testMode" class="field">
          <span class="field__label">Токен GitHub для {{ REPO }}, гілка {{ BRANCH }}</span>
          <input v-model="tokenInput" type="password" autocomplete="current-password" />
        </label>
        <label class="field">
          <span class="field__label">Напишіть {{ WORD }}</span>
          <input v-model="word" type="text" autocomplete="off" />
        </label>
        <p v-if="problem" class="errors">{{ problem }}</p>
        <div class="actions">
          <button type="button" :disabled="sending" @click="step = 1">Назад</button>
          <button type="submit" class="primary" :disabled="sending || word.trim().toUpperCase() !== WORD">
            {{ sending ? "Відправляю…" : testMode ? "Опублікувати (тест)" : "Опублікувати на сайт" }}
          </button>
        </div>
      </form>

      <template v-else>
        <template v-if="result?.test">
          <h2>Тест пройдено, нічого не відправлено</h2>
          <p>На сайті ці файли пішли б одним коммітом:</p>
          <ul><li v-for="f in result.files" :key="f">{{ f }}</li></ul>
        </template>
        <template v-else>
          <h2>Опубліковано</h2>
          <p v-if="deploy === 'live'">Сайт уже оновився.</p>
          <p v-else-if="deploy === 'late'" class="errors">
            Сайт досі не оновився. Збірка могла впасти або скінчилися хвилини: перевірте Netlify → Deploys.
          </p>
          <p v-else>Зміни відправлені, триває збірка сайту. Це кілька хвилин.</p>
        </template>
        <div class="actions"><button type="button" @click="dialog.close()">Закрити</button></div>
      </template>
    </dialog>
  </div>
</template>
