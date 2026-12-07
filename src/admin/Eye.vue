<script setup>
import { computed, inject } from "vue";
import { previewLink } from "./where";

const props = defineProps({ at: { type: Object, default: null } });
const flush = inject("flush");
const href = computed(() => props.at && previewLink(props.at));
</script>

<template>
  <a v-if="href" class="eye" :href="href" target="biorost-preview" title="Показати на сайті" aria-label="Показати на сайті" @click="flush">
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  </a>
</template>
