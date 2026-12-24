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
    <!-- Cased wellbore -->
    <path d="M8 2.8v18.4M16 2.8v18.4" />
    <!-- Central tubing string -->
    <path d="M10.8 2.8v7.6M13.2 2.8v7.6" />
    <path d="M10.8 13.4v4.8M13.2 13.4v4.8" opacity="0.85" />
    <!-- Twin packer seal wedges -->
    <path d="M8 10.4l2.8 1.5L8 13.4z" />
    <path d="M16 10.4l-2.8 1.5 2.8 1.5z" />
    <!-- Perforation arrows entering reservoir -->
    <path d="M7.4 18.2H3.6M5.2 16.6l-1.7 1.6 1.7 1.6" />
    <path d="M16.6 18.2h3.8M18.8 16.6l1.7 1.6-1.7 1.6" />
    <!-- Reservoir top marker -->
    <path d="M3.2 21.2h17.6" stroke-dasharray="1.8 2.2" opacity="0.45" />
  </svg>
</template>
