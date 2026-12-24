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
    <!-- Drill string and BHA stabilizer -->
    <path d="M12 2.5v4" />
    <rect x="9.4" y="6.5" width="5.2" height="2.4" rx="0.8" />
    <!-- Stepped PDC bit body -->
    <path d="M8.6 10.2h6.8v1.8l-1.1 2.3-2.3 1.9-2.3-1.9-1.1-2.3v-1.8z" />
    <path d="M8.9 12h-1.4M15.1 12h1.4" opacity="0.7" />
    <!-- PDC cutter teeth -->
    <circle cx="10.1" cy="11.1" r="0.65" fill="currentColor" stroke="none" />
    <circle cx="12" cy="13.2" r="0.65" fill="currentColor" stroke="none" />
    <circle cx="13.9" cy="11.1" r="0.65" fill="currentColor" stroke="none" />
    <!-- Layered rock strata -->
    <path d="M2.8 17.2c1.9-.9 3.8-.9 5.6 0s3.7.9 5.6 0 3.8-.9 5.6 0" opacity="0.85" />
    <path d="M2.8 20.2c1.9-.9 3.8-.9 5.6 0s3.7.9 5.6 0 3.8-.9 5.6 0" opacity="0.45" />
  </svg>
</template>
