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
    <!-- Isometric cutaway packer sleeve -->
    <ellipse cx="14" cy="7.4" rx="3.3" ry="1.5" />
    <path d="M10.7 7.4v8.7c0 1.1 1.5 2 3.3 2s3.3-.9 3.3-2V7.4" />
    <ellipse cx="14" cy="7.4" rx="1.5" ry="0.65" opacity="0.55" />
    <path d="M10.7 10.6c0 1.1 1.5 2 3.3 2s3.3-.9 3.3-2" opacity="0.7" />
    <path d="M14 10.9v3.8" opacity="0.5" />
    <!-- Subtle isometric X/Y/Z triad -->
    <g opacity="0.55">
      <path d="M5.2 19.2h2.6M5.2 19.2v-2.6M5.2 19.2 3.4 20.3" />
      <path
        d="M7.8 19.2l-.8-.55M7.8 19.2l-.8.55M5.2 16.6l-.55.8M5.2 16.6l.55.8"
        stroke-width="1.1"
      />
      <text x="8.5" y="20.2" font-size="2.7" fill="currentColor" stroke="none" font-family="monospace">X</text>
      <text x="3.2" y="16" font-size="2.7" fill="currentColor" stroke="none" font-family="monospace">Z</text>
      <text x="1.6" y="22.2" font-size="2.7" fill="currentColor" stroke="none" font-family="monospace">Y</text>
    </g>
  </svg>
</template>
