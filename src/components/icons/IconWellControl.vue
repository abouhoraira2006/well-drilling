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
    <!-- Pressure gauge arc and needle -->
    <path d="M7.6 6.8a4.7 4.7 0 0 1 8.8 0" />
    <path d="M12 6.4l2.1-1.8" />
    <circle cx="12" cy="6.4" r="0.95" fill="currentColor" stroke="none" />
    <!-- Gauge stem to BOP stack -->
    <path d="M12 8.4v2.4" />
    <!-- Wellbore pipe -->
    <path d="M10.4 9.8v11.4M13.6 9.8v11.4" />
    <!-- Opposing BOP rams sealing around pipe -->
    <rect x="3.2" y="11.2" width="7.2" height="4.6" rx="1.3" />
    <rect x="13.6" y="11.2" width="7.2" height="4.6" rx="1.3" />
    <path d="M5.6 13.5h2.6M15.8 13.5h2.6" opacity="0.6" />
    <!-- Well flow indicator -->
    <path d="M12 17.4l1.4 1.4-1.4 1.4-1.4-1.4 1.4-1.4z" opacity="0.55" />
  </svg>
</template>
