<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 18 });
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
    <!-- Isometric reservoir block -->
    <path d="M3.5 9.5 12 4.5l8.5 5-8.5 5-8.5-5z" />
    <path d="M3.5 9.5v4.2l8.5 5 8.5-5V9.5M12 14.5v4.2" opacity="0.85" />
    <path d="M3.5 11.6 12 16.6l8.5-5" opacity="0.35" />
    <!-- 3x3 corner-point grid -->
    <path
      d="M6.3 11.2 14.8 6.2M9.2 12.8 17.7 7.8M6.3 7.8l8.5 5M9.2 6.2l8.5 5"
      opacity="0.55"
    />
    <!-- Vertical well node intersecting grid -->
    <path d="M12 2.6v14.2" />
    <circle cx="12" cy="9.5" r="2.4" opacity="0.45" />
    <circle cx="12" cy="9.5" r="1.2" fill="currentColor" stroke="none" />
  </svg>
</template>
