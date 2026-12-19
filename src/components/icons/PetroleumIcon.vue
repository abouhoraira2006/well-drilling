<script setup lang="ts">
export type PetroleumIconName =
  | "rig-derrick"
  | "tricone-bit"
  | "drill-kelly"
  | "pipe-stand"
  | "casing-cement"
  | "lot-curve"
  | "bop-stack"
  | "mud-weight"
  | "pump-spm"
  | "tripping"
  | "shale-shaker"
  | "mud-pits"
  | "choke-manifold"
  | "top-drive";

withDefaults(
  defineProps<{
    name: PetroleumIconName;
    size?: number;
  }>(),
  { size: 16 }
);
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    class="petro-svg-icon"
    aria-hidden="true"
  >
    <!-- Oil Rig Derrick Tower -->
    <template v-if="name === 'rig-derrick'">
      <path d="M9.5 3h5" />
      <path d="M10 3L6.5 21M14 3L17.5 21" />
      <path d="M4 21h16" />
      <path d="M8.5 9h7M7.5 15h9" />
      <path d="M8.5 9l8 6M15.5 9l-8 6" />
      <path d="M12 3v18" />
    </template>

    <!-- 3-Cone Tricone Drill Bit -->
    <template v-if="name === 'tricone-bit'">
      <rect x="9" y="2.5" width="6" height="3.5" rx="1" />
      <path d="M8 6h8l1.5 4.5H6.5L8 6z" />
      <path d="M6.5 10.5L10 20l2-5.5" />
      <path d="M17.5 10.5L14 20l-2-5.5" />
      <path d="M10 11.5l2 8.5 2-8.5" />
      <circle cx="8.6" cy="14" r="0.8" fill="currentColor" />
      <circle cx="15.4" cy="14" r="0.8" fill="currentColor" />
      <circle cx="12" cy="15.5" r="0.8" fill="currentColor" />
    </template>

    <!-- Rotary Drilling Stem & Bit -->
    <template v-else-if="name === 'drill-kelly'">
      <path d="M12 2.5v10" />
      <path d="M9.5 5.5l5 2M9.5 9.5l5 2" />
      <path d="M8.5 12.5h7l-3.5 7-3.5-7z" />
      <path d="M4.5 21h15" />
    </template>

    <!-- Drill Pipe Connection / Stand -->
    <template v-else-if="name === 'pipe-stand'">
      <rect x="10" y="2" width="4" height="6" rx="0.8" />
      <path d="M8.5 8h7v3h-7z" />
      <path d="M8.5 13h7v3h-7z" />
      <rect x="10" y="16" width="4" height="6" rx="0.8" />
      <path d="M4 12h3" />
      <path d="M17 12h3" />
    </template>

    <!-- Casing & Cementing Wellbore -->
    <template v-else-if="name === 'casing-cement'">
      <path d="M5 3v18" />
      <path d="M19 3v18" />
      <path d="M8.5 3v16.5l3.5 2 3.5-2V3" />
      <path d="M5.2 8l3 2M18.8 8l-3 2" />
      <path d="M5.2 14l3 2M18.8 14l-3 2" />
    </template>

    <!-- Leak-Off Test (LOT) Pressure Curve -->
    <template v-else-if="name === 'lot-curve'">
      <path d="M3.5 3.5v17h17" />
      <path d="M5.5 17.5L13 7.5l3.5 1.8 3 3.2" />
      <circle cx="13" cy="7.5" r="1.4" fill="currentColor" />
    </template>

    <!-- BOP Stack -->
    <template v-else-if="name === 'bop-stack'">
      <rect x="7" y="4" width="10" height="16" rx="1.5" />
      <path d="M3 8h4M17 8h4" />
      <path d="M3 12h4M17 12h4" />
      <path d="M3 16h4M17 16h4" />
      <path d="M10 12h4" />
    </template>

    <!-- Mud Weight / Density -->
    <template v-else-if="name === 'mud-weight'">
      <path d="M12 3.5C9 7.5 6.5 10.6 6.5 14a5.5 5.5 0 0 0 11 0c0-3.4-2.5-6.5-5.5-10.5z" />
      <path d="M10 15.2a2.5 2.5 0 0 0 3.6 1.2" />
    </template>

    <!-- Triplex Mud Pump (SPM) -->
    <template v-else-if="name === 'pump-spm'">
      <circle cx="12" cy="12" r="7.5" />
      <path d="M12 4.5v3M12 16.5v3M4.5 12h3M16.5 12h3" />
      <circle cx="12" cy="12" r="2.5" />
    </template>

    <!-- Tripping Speed -->
    <template v-else-if="name === 'tripping'">
      <path d="M12 3v18" />
      <path d="M8.5 6.5L12 3l3.5 3.5" />
      <path d="M8.5 17.5L12 21l3.5-3.5" />
      <path d="M5 12h14" />
    </template>

    <!-- Shale Shaker -->
    <template v-else-if="name === 'shale-shaker'">
      <path d="M3 10l14 4v3H3v-7z" />
      <path d="M6 12l2 1M10 13l2 1" />
      <path d="M5 17v3M15 17v3" />
      <circle cx="19" cy="11" r="2" />
      <path d="M17 17h4" />
    </template>

    <!-- Active Mud Pits & Agitators -->
    <template v-else-if="name === 'mud-pits'">
      <rect x="3" y="8" width="18" height="12" rx="1.5" />
      <path d="M3 13c2.5-1.5 4.5 1.5 7 0s4.5-1.5 7 0 2.5 1 4 0" />
      <path d="M8 4v11M16 4v11" />
      <path d="M6 4h4M14 4h4" />
    </template>

    <!-- Choke Manifold -->
    <template v-else-if="name === 'choke-manifold'">
      <path d="M3 14h18" />
      <path d="M7 9v10M17 9v10" />
      <circle cx="7" cy="6.5" r="2" />
      <circle cx="17" cy="6.5" r="2" />
      <circle cx="12" cy="10" r="2" />
      <path d="M12 12v2" />
    </template>

    <!-- Top Drive & Traveling Block -->
    <template v-else-if="name === 'top-drive'">
      <rect x="8" y="2.5" width="8" height="4.5" rx="1" />
      <path d="M9.5 7v4M14.5 7v4" />
      <rect x="7" y="11" width="10" height="5.5" rx="1" />
      <path d="M12 16.5V22" />
    </template>
  </svg>
</template>

<style scoped>
.petro-svg-icon {
  flex-shrink: 0;
  display: inline-block;
}
</style>
