<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 22 });
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.65"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <!-- Isometric subsurface strata slab -->
    <path d="M3 12.5 12 7.5l9 5-9 5-9-5z" />
    <path d="M3 12.5v2.8l9 5 9-5v-2.8M12 17.5v5" opacity="0.6" />
    <path d="M7.2 12.9 12 15.6l4.8-2.7" opacity="0.4" />
    <!-- Deviated well trajectory across layers -->
    <path d="M5 4.5c5.5 0 4.5 6 7.5 9s5.5 3.5 6 5.5" />
    <!-- Live simulation nodes and pulse response -->
    <circle cx="5" cy="4.5" r="1.25" fill="currentColor" stroke="none" />
    <circle cx="12.5" cy="13.5" r="1.35" fill="currentColor" stroke="none" />
    <circle cx="18.5" cy="19" r="1.1" fill="currentColor" stroke="none" />
    <path d="M14.8 9.7h1.1l.9-1.7 1.3 3.1.9-1.4h1.3" opacity="0.55" />
  </svg>
</template>
