<script setup>
import { TEL, PHONE, EMAIL, ADDRESS, INSTAGRAM_URL } from "../js/contacts";
import { ref, watch, nextTick, onMounted, onUnmounted } from "vue";
import { items } from "../js/data";
import maps from "../content/maps.json";
import vacancies from "../content/vacancies.json";
import { useRoute } from "vue-router";
import SearchComponent from "./SearchComponent.vue";

const MAP_URL = "https://maps.app.goo.gl/B4SRqeFBW5ZKHrT6A";
const INSTAGRAM = INSTAGRAM_URL;

// The second line of each phone menu entry comes from the content, so it stays
// true after edits in /admin.
const forms = { one: "препарат", few: "препарати", many: "препаратів", other: "препарату" };
const products = `${items.length} ${forms[new Intl.PluralRules("uk").select(items.length)]}`;

const links = [
  {
    text: "Продукція",
    to: "/products",
    note: products,
    icon: "M7 20h10M12 20c0-6 0-8 0-9M12 11C12 7 9 5 5 5c0 4 3 6 7 6zM12 13c0-3 2.500-5 7-5 0 3.500-3 5-7 5z",
  },
  {
    text: "Карти внесення",
    to: "/maps",
    note: maps.crops.map((c) => c.name).join(", "),
    icon: "M4 5h16v14H4zM4 10h16M4 14.500h16M10 10v9",
  },
  {
    text: "Про нас",
    to: "/about",
    note: vacancies.length ? "Команда, сертифікати, вакансії" : "Команда та сертифікати",
    icon: "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.500 2.700-5.500 6-5.500s6 2 6 5.500M16 4.500a3.500 3.500 0 0 1 0 6.500M17.500 14.800c2.100.700 3.500 2.500 3.500 5.200",
  },
  {
    text: "Новини",
    to: "/news",
    note: "Статті та поради",
    icon: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5",
  },
  {
    text: "Контакти",
    to: "/contacts",
    note: "Телефони та форма заявки",
    icon: "M4 5h16v14H4zM4 7l8 6 8-6",
  },
];

const open = ref(false);
const scrolled = ref(false);
const route = useRoute();

const onScroll = () => (scrolled.value = window.scrollY > 8);
const onKey = (e) => e.key === "Escape" && (open.value = false);

const burger = ref(null);
const closeButton = ref(null);
const drawer = ref(null);

watch(open, async (v) => {
  document.body.style.overflow = v ? "hidden" : "";
  // Keyboard and screen readers follow the menu in and back out.
  if (v) {
    await nextTick();
    closeButton.value?.focus({ preventScroll: true });
  } else if (drawer.value?.contains(document.activeElement)) {
    burger.value?.focus({ preventScroll: true });
  }
});
// Also covers a link to the page already open, where the address stays the same.
const closeOnLink = (event) => event.target.closest("a") && (open.value = false);
watch(
  () => route.fullPath,
  () => (open.value = false),
);

onMounted(() => {
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("keydown", onKey);
});
onUnmounted(() => {
  window.removeEventListener("scroll", onScroll);
  window.removeEventListener("keydown", onKey);
  document.body.style.overflow = "";
});
</script>

<template>
  <!-- Thin utility strip: location + contact -->
  <div class="topbar">
    <div class="container topbar__inner">
      <a
        class="topbar__item topbar__loc"
        :href="MAP_URL"
        target="_blank"
        rel="noopener"
      >
        <svg width="16" height="16" aria-hidden="true">
          <use href="/assets/icons.svg#icon-location" />
        </svg>
        <span class="topbar__loc-full">{{ ADDRESS.street }}, {{ ADDRESS.city }}</span>
        <span class="topbar__loc-short">Запоріжжя</span>
      </a>
      <div class="topbar__contacts">
        <span class="topbar__item topbar__since">Виробництво з 2013 року</span>
        <a class="topbar__item" :href="`tel:${TEL}`">
          <svg width="16" height="16" aria-hidden="true">
            <use href="/assets/icons.svg#icon-phone" />
          </svg>
          <span>{{ PHONE }}</span>
        </a>
        <a
          class="topbar__item topbar__icon"
          :href="INSTAGRAM"
          target="_blank"
          rel="noopener"
          aria-label="Instagram"
        >
          <svg width="16" height="16" aria-hidden="true">
            <use href="/assets/icons.svg#icon-instagram" />
          </svg>
        </a>
      </div>
    </div>
  </div>

  <!-- Main sticky nav -->
  <nav
    class="navbar"
    :class="{ 'is-scrolled': scrolled }"
    aria-label="Головна навігація"
  >
    <div class="container navbar__inner">
      <router-link
        class="navbar__logo"
        to="/"
        aria-label="Біорост – на головну"
      >
        <img
          src="/assets/content-images/logo.webp"
          alt="Біорост"
          width="150"
          height="40"
        />
      </router-link>

      <ul class="navbar__links">
        <li v-for="link in links" :key="link.to">
          <router-link class="navbar__link" :to="link.to">{{
            link.text
          }}</router-link>
        </li>
      </ul>

      <div class="navbar__actions">
        <SearchComponent class="navbar__search" />
        <router-link class="navbar__cta" to="/contacts#form"
          >Замовити</router-link
        >
        <button
          ref="burger"
          type="button"
          class="burger"
          :class="{ 'is-open': open }"
          :aria-expanded="open"
          aria-controls="mobile-drawer"
          aria-label="Меню"
          @click="open = !open"
        >
          <span></span><span></span><span></span>
        </button>
      </div>
    </div>
  </nav>

  <!-- Mobile drawer -->
  <div
    class="drawer-backdrop"
    :class="{ show: open }"
    @click="open = false"
  ></div>
  <aside
    id="mobile-drawer"
    ref="drawer"
    class="drawer"
    :class="{ open }"
    :inert="open ? null : ''"
    aria-label="Меню"
    @click="closeOnLink"
  >
    <div class="drawer__head">
      <img
        class="drawer__logo"
        src="/assets/content-images/logo.webp"
        alt="Біорост"
        width="120"
        height="32"
      />
      <button
        ref="closeButton"
        type="button"
        class="drawer__close"
        aria-label="Закрити меню"
        @click="open = false"
      >
        <svg width="22" height="22" aria-hidden="true">
          <use href="/assets/icons.svg#icon-close" />
        </svg>
      </button>
    </div>

    <SearchComponent class="drawer__search" @select="open = false" />

    <nav class="drawer__nav" aria-label="Розділи сайту">
      <router-link
        v-for="(link, i) in links"
        :key="link.to"
        class="drawer__link"
        :style="{ '--i': i }"
        :to="link.to"
      >
        <span class="drawer__icon">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
              :d="link.icon"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </span>
        <span class="drawer__label">
          {{ link.text }}
          <small>{{ link.note }}</small>
        </span>
        <svg
          class="drawer__chevron"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M9 6l6 6-6 6"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </router-link>
    </nav>

    <div class="drawer__foot">
      <router-link class="drawer__cta" to="/contacts#form"
        >Замовити продукцію</router-link
      >
      <address class="drawer__contacts">
        <a :href="MAP_URL" target="_blank" rel="noopener">
          <svg width="18" height="18" aria-hidden="true">
            <use href="/assets/icons.svg#icon-location" />
          </svg>
          {{ ADDRESS.street }}, {{ ADDRESS.city }}
        </a>
        <a :href="`tel:${TEL}`">
          <svg width="18" height="18" aria-hidden="true">
            <use href="/assets/icons.svg#icon-phone" />
          </svg>
          {{ PHONE }}
        </a>
        <a :href="`mailto:${EMAIL}`">
          <svg width="18" height="18" aria-hidden="true">
            <use href="/assets/icons.svg#icon-email" />
          </svg>
          {{ EMAIL }}
        </a>
      </address>
    </div>
  </aside>
</template>

<style scoped>
/* ── Utility strip ─────────────────────────────────────────── */
.topbar {
  background: var(--soil);
  color: var(--on-soil);
  font-size: var(--text-sm);
}
.topbar__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  min-height: 40px;
  padding-block: var(--space-1);
}
.topbar__item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: color-mix(in oklch, var(--on-soil) 88%, transparent);
  text-decoration: none;
  white-space: nowrap;
}
.topbar__item:hover {
  color: var(--spark);
}
.topbar__item svg {
  fill: currentColor;
  flex: none;
}
.topbar__contacts {
  display: flex;
  align-items: center;
  gap: var(--space-5);
}
.topbar__loc-full {
  display: none;
}
/* The address, phone and Instagram do not fit a 320px screen with wide gaps. */
@media (max-width: 360px) {
  .topbar__inner,
  .topbar__contacts {
    gap: var(--space-3);
  }
}
.topbar__since {
  display: none;
  color: var(--spark);
  font-weight: 600;
}

/* ── Sticky nav ────────────────────────────────────────────── */
.navbar {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  background: color-mix(in oklch, var(--surface) 88%, transparent);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--line);
  transition: box-shadow var(--dur) var(--ease-out-quart);
}
.navbar.is-scrolled {
  box-shadow: var(--shadow-1);
}
.navbar__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  min-height: 66px;
}
.navbar__logo {
  display: inline-flex;
  flex: none;
}
.navbar__logo img {
  height: 36px;
  width: auto;
  display: block;
}

.navbar__links {
  display: none;
}
.navbar__actions {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}
.navbar__search {
  display: none;
}
.navbar__cta {
  display: none;
}

/* ── Burger ────────────────────────────────────────────────── */
.burger {
  display: inline-flex;
  flex-direction: column;
  justify-content: center;
  gap: 5px;
  width: 44px;
  height: 44px;
  padding: 10px;
  border: none;
  background: transparent;
  cursor: pointer;
}
.burger span {
  height: 2.5px;
  width: 100%;
  border-radius: 2px;
  background: var(--brand-ink);
  transition:
    transform var(--dur) var(--ease-out-quart),
    opacity var(--dur) var(--ease-out-quart);
}
.burger.is-open span:nth-child(1) {
  transform: translateY(7.5px) rotate(45deg);
}
.burger.is-open span:nth-child(2) {
  opacity: 0;
}
.burger.is-open span:nth-child(3) {
  transform: translateY(-7.5px) rotate(-45deg);
}
.burger:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--radius-sm);
}

/* ── Drawer ────────────────────────────────────────────────── */
.drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-backdrop);
  background: oklch(0.22 0.04 45 / 0.5);
  backdrop-filter: blur(3px);
  opacity: 0;
  visibility: hidden;
  transition:
    opacity var(--dur) var(--ease-out-quart),
    visibility var(--dur);
}
.drawer-backdrop.show {
  opacity: 1;
  visibility: visible;
}

.drawer {
  position: fixed;
  top: 0;
  right: 0;
  z-index: var(--z-modal);
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  width: min(88vw, 380px);
  height: 100dvh;
  padding: var(--space-5);
  background: var(--surface);
  box-shadow: -24px 0 60px oklch(0.2 0.04 45 / 0.28);
  transform: translateX(105%);
  transition: transform var(--dur-slow) var(--ease-out-expo);
  overflow-y: auto;
}
.drawer.open {
  transform: translateX(0);
}

.drawer__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.drawer__logo {
  height: 30px;
  width: auto;
  display: block;
}
.drawer__close {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--line);
  background: var(--surface);
  border-radius: var(--radius-full);
  color: var(--brand-ink);
  cursor: pointer;
  transition: background var(--dur) var(--ease-out-quart);
}
.drawer__close:hover {
  background: var(--surface-sunk);
}
.drawer__close svg {
  fill: currentColor;
}
.drawer__close:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 2px;
}

.drawer__nav {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
/* Same rows as the application maps on phones. */
.drawer__link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  font-family: var(--font-body);
  font-size: var(--text-base);
  font-weight: 600;
  line-height: 1.3;
  color: var(--ink);
  text-decoration: none;
  opacity: 0;
  transform: translateX(16px);
  transition:
    opacity var(--dur) var(--ease-out-quart),
    transform var(--dur) var(--ease-out-quart),
    border-color var(--dur) var(--ease-out-quart);
}
.drawer__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--brand-wash);
  color: var(--brand-ink);
}
.drawer__label {
  flex: 1;
  min-width: 0;
}
.drawer__label small {
  display: block;
  font-size: 13px;
  font-weight: 400;
  color: var(--muted);
}
.drawer.open .drawer__link {
  opacity: 1;
  transform: none;
  transition-delay: calc(var(--i) * 45ms + 120ms);
}
.drawer__link:hover,
.drawer__link.router-link-active {
  border-color: var(--brand);
}
.drawer__link.router-link-active .drawer__icon {
  background: var(--brand);
  color: var(--on-brand);
}
.drawer__link:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 2px;
}
.drawer__chevron {
  flex: none;
  color: var(--brand);
  transition: transform var(--dur) var(--ease-out-quart);
}
.drawer__link:hover .drawer__chevron {
  transform: translateX(4px);
}

.drawer__foot {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.drawer__cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 50px;
  border-radius: var(--radius-full);
  background: var(--accent-strong);
  color: var(--on-accent);
  font-weight: 700;
  text-decoration: none;
  box-shadow: var(--shadow-1);
  transition: filter var(--dur) var(--ease-out-quart);
}
.drawer__cta:hover {
  filter: brightness(1.05);
}
.drawer__cta:focus-visible {
  outline: 3px solid var(--brand);
  outline-offset: 2px;
}

.drawer__contacts {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  font-style: normal;
}
.drawer__contacts a {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  color: var(--ink);
  text-decoration: none;
  font-size: var(--text-sm);
}
.drawer__contacts a:hover {
  color: var(--brand);
}
.drawer__contacts svg {
  fill: var(--brand);
  flex: none;
}

/* Search field styling */
:deep(.search-wrapper) {
  position: relative;
  width: 100%;
}
:deep(.search-field) {
  width: 100%;
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  padding: 10px 40px 10px 16px;
  font-family: var(--font-body);
  font-size: var(--text-sm);
  color: var(--ink);
  background: var(--surface-sunk);
}
:deep(.search-field:focus) {
  outline: none;
  border-color: var(--brand);
  box-shadow: 0 0 0 3px color-mix(in oklch, var(--brand) 22%, transparent);
}
:deep(.search-icon) {
  position: absolute;
  top: 50%;
  right: 14px;
  transform: translateY(-50%);
  fill: var(--muted);
  pointer-events: none;
}
:deep(.search-results) {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: var(--z-dropdown);
  list-style: none;
  margin: 0;
  padding: var(--space-1);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-2);
  max-height: 60vh;
  overflow-y: auto;
}
:deep(.search-results li) {
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  cursor: pointer;
  color: var(--ink);
}
:deep(.search-results li:hover) {
  background: var(--surface-sunk);
}

/* ── Desktop ───────────────────────────────────────────────── */
/* 1080px (not 1000): below this the logo + 5 nav links + search + CTA are too
   cramped to sit on one line, which forced link labels to wrap. The 1000–1080
   band uses the mobile drawer instead. */
@media (min-width: 1080px) {
  .topbar__loc-full {
    display: inline;
  }
  .topbar__loc-short {
    display: none;
  }
  .topbar__since {
    display: inline-flex;
  }

  .navbar__logo img {
    height: 42px;
  }
  .navbar__links {
    display: flex;
    align-items: center;
    gap: var(--space-5);
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .navbar__link {
    position: relative;
    font-weight: 600;
    color: var(--brand-ink);
    text-decoration: none;
    padding: var(--space-2) 0;
    white-space: nowrap;
    transition: color var(--dur) var(--ease-out-quart);
  }
  .navbar__link::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: -4px;
    height: 2px;
    background: var(--accent);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform var(--dur) var(--ease-out-quart);
  }
  .navbar__link:hover {
    color: var(--brand);
  }
  .navbar__link:hover::after,
  .navbar__link.router-link-active::after {
    transform: scaleX(1);
  }
  .navbar__link.router-link-active {
    color: var(--brand);
  }
  .navbar__search {
    display: block;
    width: 180px;
  }
  .navbar__cta {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 var(--space-5);
    border-radius: var(--radius-full);
    background: var(--accent-strong);
    color: var(--on-accent);
    font-weight: 700;
    text-decoration: none;
    transition:
      background var(--dur) var(--ease-out-quart),
      transform var(--dur) var(--ease-out-quart);
  }
  .navbar__cta:hover {
    background: var(--accent);
    transform: translateY(-1px);
  }
  .burger {
    display: none;
  }
  .drawer,
  .drawer-backdrop {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .navbar,
  .burger span,
  .drawer,
  .drawer-backdrop,
  .navbar__link,
  .drawer__link,
  .drawer__chevron,
  .drawer__cta,
  .drawer__close {
    transition: none;
  }
  .drawer__link {
    opacity: 1;
    transform: none;
  }
}
</style>
