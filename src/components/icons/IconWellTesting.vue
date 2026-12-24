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
    <!-- P vs delta-t axes -->
    <path d="M4 3.8v16.4h16.4" />
    <path d="M3 5.2 4 3.8l1 1.4M18.9 18.9 20.4 20.2l-1.5 1" opacity="0.7" />
    <!-- Pressure buildup curve -->
    <path d="M6.2 16.6c2.4 0 3.1-4.6 5.2-7.3s4.2-2.8 7.2-2.8" />
    <!-- Dashed stabilization pressure -->
    <path d="M14.4 6.5h6" stroke-dasharray="1.8 2.2" opacity="0.55" />
    <!-- Subtle drawdown response -->
    <path d="M6.2 7.2c2.4 0 3.1 4.2 5.2 6.6s4.2 2.6 6.6 2.6" opacity="0.32" />
  </svg>
</template>
