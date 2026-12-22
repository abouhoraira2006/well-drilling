<script setup lang="ts">
withDefaults(
  defineProps<{
    modelKey: string;
    size?: number;
  }>(),
  { size: 18 }
);
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    class="wc-tool-svg"
    aria-hidden="true"
  >
    <!-- X-mas Tree -->
    <template v-if="modelKey === 'xmas_tree'">
      <path d="M12 3v18M8 21h8" />
      <path d="M5 10h14M7 6h10" />
      <circle cx="5" cy="10" r="1.4" fill="currentColor" />
      <circle cx="19" cy="10" r="1.4" fill="currentColor" />
      <rect x="9.5" y="13" width="5" height="4" rx="0.8" />
    </template>

    <!-- Wellhead Spool / Tubing Head -->
    <template v-else-if="modelKey === 'wellhead_spool'">
      <path d="M6 5h12M6 19h12" />
      <rect x="8" y="5" width="8" height="14" rx="1" />
      <path d="M4 12h4M16 12h4" />
      <circle cx="12" cy="12" r="1.8" />
    </template>

    <!-- Production Choke -->
    <template v-else-if="modelKey === 'prod_choke'">
      <path d="M3 12h6M15 12h6" />
      <path d="M9 7l6 10M15 7l-6 10" />
      <path d="M12 3v4M9 3h6" />
    </template>

    <!-- BPV Wellhead Plug -->
    <template v-else-if="modelKey === 'bpv_wellhead_plug'">
      <rect x="8" y="4" width="8" height="14" rx="1.5" />
      <path d="M9.5 8h5M9.5 12h5" />
      <path d="M10 18l2 3 2-3" />
    </template>

    <!-- SCSSV / DHSV Safety Valve -->
    <template v-else-if="modelKey === 'scssv_valve'">
      <rect x="7.5" y="3" width="9" height="18" rx="1.2" />
      <path d="M10 9l4 4" />
      <circle cx="12" cy="11" r="2.2" />
      <path d="M5 7v10" stroke-dasharray="2 2" />
    </template>

    <!-- Storm Choke (SSCSV) -->
    <template v-else-if="modelKey === 'storm_choke_sscsv'">
      <rect x="7.5" y="3" width="9" height="18" rx="1.2" />
      <path d="M9 8h6l-3 5-3-5z" />
      <path d="M10 16h4" />
    </template>

    <!-- SPM Gas Lift Mandrel -->
    <template v-else-if="modelKey === 'spm_gas_lift'">
      <path d="M8 3v18M14 3v5l3 2v6l-3 2v3" />
      <rect x="13" y="10.5" width="3.5" height="5" rx="0.8" />
      <path d="M19 13h-2" />
    </template>

    <!-- SSD Sliding Sleeve -->
    <template v-else-if="modelKey === 'ssd_sleeve'">
      <rect x="7.5" y="3" width="9" height="18" rx="1" />
      <path d="M5 9h2.5M16.5 9H19M5 15h2.5M16.5 15H19" />
      <rect x="9.5" y="8" width="5" height="8" rx="0.5" />
    </template>

    <!-- Landing Nipple (X / XN) -->
    <template v-else-if="modelKey === 'landing_nipple'">
      <path d="M8 3v18M16 3v18" />
      <path d="M8 8l2 1.5-2 1.5M16 8l-2 1.5 2 1.5" />
      <path d="M8 14h2.5M13.5 14H16" />
    </template>

    <!-- Mule Shoe -->
    <template v-else-if="modelKey === 'mule_shoe'">
      <path d="M8 3v13l8 5V3" />
      <path d="M8 8h8" />
    </template>

    <!-- Permanent / Retrievable / Swellable Packer -->
    <template v-else-if="modelKey === 'permanent_packer' || modelKey === 'retrievable_packer' || modelKey === 'swellable_packer'">
      <path d="M10 3v18M14 3v18" />
      <rect x="5" y="7" width="14" height="10" rx="1.5" />
      <path d="M5 10.5h14M5 13.5h14" />
    </template>

    <!-- Slotted Liner -->
    <template v-else-if="modelKey === 'slotted_liner'">
      <rect x="7" y="3" width="10" height="18" rx="1" />
      <path d="M10 6v3M14 6v3M10 11v3M14 11v3M10 16v3M14 16v3" />
    </template>

    <!-- Wire-Wrapped Screen -->
    <template v-else-if="modelKey === 'wire_wrapped_screen'">
      <rect x="7" y="3" width="10" height="18" rx="1" />
      <path d="M7 6h10M7 9h10M7 12h10M7 15h10M7 18h10" />
    </template>

    <!-- Perforating Gun -->
    <template v-else-if="modelKey === 'perforating_gun'">
      <rect x="8.5" y="3" width="7" height="18" rx="1" />
      <circle cx="12" cy="7.5" r="1" fill="currentColor" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
      <circle cx="12" cy="16.5" r="1" fill="currentColor" />
      <path d="M5 7.5h2M17 12h2M5 16.5h2" />
    </template>

    <!-- Fallback / Production Tubing -->
    <template v-else>
      <path d="M8.5 3v18M15.5 3v18" />
      <path d="M7 6h10M7 18h10" />
    </template>
  </svg>
</template>

<style scoped>
.wc-tool-svg {
  flex-shrink: 0;
  display: inline-block;
}
</style>
