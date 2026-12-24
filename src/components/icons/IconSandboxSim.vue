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
    <!-- Blueprint engineering grid -->
    <g opacity="0.35">
      <path d="M9 3.5v17M15 3.5v17M3.5 9h17M3.5 15h17" stroke-dasharray="1.6 2.2" />
    </g>
    <!-- Connected modular project nodes -->
    <path d="M6.5 16.8 10.4 10.8l3.6 4 3.4-6.2" />
    <circle cx="6.5" cy="16.8" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="10.4" cy="10.8" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="14" cy="14.8" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="17.4" cy="8.6" r="1.5" fill="currentColor" stroke="none" />
    <!-- Freeform build construction line -->
    <path d="M10.4 10.8V6.2h4.2" stroke-dasharray="1.6 2" opacity="0.45" />
  </svg>
</template>
