<script setup lang="ts">
import { computed } from "vue";
import type { EquipmentSpec } from "../../../types/physics";

const props = defineProps<{
  equipment: EquipmentSpec;
}>();

const schematicType = computed(() => {
  const id = props.equipment.id;
  if (id === "shale_shaker" || id === "possum_belly") return "shaker";
  if (id === "desander" || id === "desilter") return "hydrocyclone";
  if (id === "centrifuge") return "centrifuge";
  if (id === "vacuum_degasser") return "degasser";
  if (id === "mud_pumps" || id === "standpipe_rotary_hose") return "mud_pump";
  if (id === "drill_bits") return "drill_bit";
  if (props.equipment.category === "well_control") return "bop_stack";
  if (props.equipment.category === "hoisting") return "hoisting";
  if (props.equipment.category === "rotating") return "top_drive";
  return "mud_tank";
});
</script>

<template>
  <div class="schematic-card">
    <div class="schematic-header">
      <span class="schematic-title">مخطط هندسي توضيحي | Engineering Schematic</span>
      <span class="mono schematic-api">{{ equipment.api_standard }}</span>
    </div>

    <!-- HOISTING SCHEMATIC -->
    <svg
      v-if="schematicType === 'hoisting'"
      viewBox="0 0 360 170"
      class="schematic-svg"
    >
      <defs>
        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.08)" stroke-width="1" />
        </pattern>
      </defs>
      <rect width="360" height="170" fill="url(#grid)" />
      <!-- Mast lattice -->
      <polygon points="150,15 210,15 235,155 125,155" fill="none" stroke="#475569" stroke-width="2" />
      <line x1="145" y1="50" x2="215" y2="50" stroke="#475569" stroke-width="1.5" />
      <line x1="138" y1="90" x2="222" y2="90" stroke="#475569" stroke-width="1.5" />
      <line x1="132" y1="130" x2="228" y2="130" stroke="#475569" stroke-width="1.5" />
      <!-- Crown Block -->
      <rect x="162" y="12" width="36" height="12" rx="2" fill="#f59e0b" />
      <!-- Traveling Block -->
      <rect x="166" y="64" width="28" height="24" rx="4" fill="#ea580c" stroke="#fed7aa" stroke-width="1.5" />
      <!-- Wirelines -->
      <line x1="170" y1="24" x2="170" y2="64" stroke="#94a3b8" stroke-width="1.5" />
      <line x1="180" y1="24" x2="180" y2="64" stroke="#94a3b8" stroke-width="1.5" />
      <line x1="190" y1="24" x2="190" y2="64" stroke="#94a3b8" stroke-width="1.5" />
      <line x1="195" y1="24" x2="255" y2="140" stroke="#f59e0b" stroke-width="1.8" stroke-dasharray="4 2" />
      <!-- Hook & Pipe -->
      <path d="M180 88 L180 105 Q180 113 173 113" fill="none" stroke="#e2e8f0" stroke-width="3" />
      <rect x="177" y="114" width="6" height="42" fill="#06b6d4" />
      <!-- Drawworks -->
      <rect x="245" y="132" width="46" height="24" rx="4" fill="#1e293b" stroke="#f59e0b" stroke-width="1.5" />
      <circle cx="268" cy="144" r="7" fill="#f59e0b" opacity="0.8" />
      <!-- Labels -->
      <text x="18" y="24" fill="#f59e0b" font-size="10">Crown Block</text>
      <line x1="88" y1="21" x2="160" y2="19" stroke="#f59e0b" stroke-width="0.8" stroke-dasharray="2 2" />
      <text x="18" y="79" fill="#fed7aa" font-size="10">Traveling Block</text>
      <line x1="100" y1="76" x2="164" y2="76" stroke="#ea580c" stroke-width="0.8" stroke-dasharray="2 2" />
      <text x="242" y="124" fill="#94a3b8" font-size="10">Drawworks</text>
    </svg>

    <!-- TOP DRIVE / ROTATING SCHEMATIC -->
    <svg
      v-else-if="schematicType === 'top_drive'"
      viewBox="0 0 360 170"
      class="schematic-svg"
    >
      <rect width="360" height="170" fill="rgba(15,23,42,0.5)" />
      <!-- Guide rails -->
      <line x1="145" y1="10" x2="145" y2="160" stroke="#334155" stroke-width="3" />
      <line x1="215" y1="10" x2="215" y2="160" stroke="#334155" stroke-width="3" />
      <!-- Bail & Swivel -->
      <path d="M165 20 Q180 5 195 20" fill="none" stroke="#94a3b8" stroke-width="3" />
      <!-- TDS Motor Housing -->
      <rect x="155" y="25" width="50" height="44" rx="6" fill="#ea580c" stroke="#fed7aa" stroke-width="1.5" />
      <rect x="163" y="33" width="34" height="14" rx="2" fill="#0b1120" />
      <text x="180" y="44" text-anchor="middle" fill="#f59e0b" font-size="9" font-weight="bold">TDS-11SA</text>
      <!-- Mud Gooseneck -->
      <path d="M120 45 Q140 25 162 45" fill="none" stroke="#06b6d4" stroke-width="4" />
      <!-- IBOP & Pipe -->
      <rect x="172" y="69" width="16" height="18" fill="#f59e0b" />
      <rect x="175" y="87" width="10" height="70" fill="#94a3b8" />
      <!-- Rotation arrows -->
      <path d="M158 118 A 24 8 0 1 0 202 118" fill="none" stroke="#10b981" stroke-width="1.8" />
      <text x="18" y="44" fill="#06b6d4" font-size="10">Rotary Hose</text>
      <text x="230" y="50" fill="#fed7aa" font-size="10">AC Drive Motor</text>
      <text x="230" y="82" fill="#f59e0b" font-size="10">IBOP Safety Valve</text>
      <text x="230" y="122" fill="#10b981" font-size="10">Drill String (5" G-105)</text>
    </svg>

    <!-- DRILL BIT SCHEMATIC -->
    <svg
      v-else-if="schematicType === 'drill_bit'"
      viewBox="0 0 360 170"
      class="schematic-svg"
    >
      <rect width="360" height="170" fill="rgba(15,23,42,0.5)" />
      <!-- Bit Shank -->
      <rect x="155" y="14" width="50" height="28" fill="#64748b" stroke="#cbd5e1" stroke-width="1.5" />
      <!-- PDC Body & Blades -->
      <path d="M142 42 L218 42 L226 95 Q180 124 134 95 Z" fill="#b45309" stroke="#f59e0b" stroke-width="2" />
      <!-- PDC Cutters -->
      <circle cx="152" cy="88" r="5" fill="#e2e8f0" stroke="#0b1120" />
      <circle cx="166" cy="98" r="5" fill="#e2e8f0" stroke="#0b1120" />
      <circle cx="180" cy="103" r="5" fill="#e2e8f0" stroke="#0b1120" />
      <circle cx="194" cy="98" r="5" fill="#e2e8f0" stroke="#0b1120" />
      <circle cx="208" cy="88" r="5" fill="#e2e8f0" stroke="#0b1120" />
      <!-- Mud Jets -->
      <line x1="168" y1="108" x2="156" y2="148" stroke="#06b6d4" stroke-width="2.5" stroke-dasharray="5 3" />
      <line x1="192" y1="108" x2="204" y2="148" stroke="#06b6d4" stroke-width="2.5" stroke-dasharray="5 3" />
      <text x="20" y="34" fill="#cbd5e1" font-size="10">API Pin Connection</text>
      <text x="20" y="92" fill="#f59e0b" font-size="10">PDC Diamond Cutters</text>
      <text x="234" y="132" fill="#06b6d4" font-size="10">High-Velocity Mud Jets</text>
    </svg>

    <!-- BOP STACK SCHEMATIC -->
    <svg
      v-else-if="schematicType === 'bop_stack'"
      viewBox="0 0 360 170"
      class="schematic-svg"
    >
      <rect width="360" height="170" fill="rgba(15,23,42,0.5)" />
      <!-- Drill pipe center -->
      <rect x="174" y="8" width="12" height="154" fill="#94a3b8" />
      <!-- Annular BOP -->
      <rect x="148" y="18" width="64" height="28" rx="6" fill="#dc2626" stroke="#fca5a5" stroke-width="1.5" />
      <text x="180" y="36" text-anchor="middle" fill="#fff" font-size="9" font-weight="bold">ANNULAR</text>
      <!-- Pipe Rams -->
      <rect x="135" y="54" width="90" height="24" rx="3" fill="#b91c1c" stroke="#fca5a5" stroke-width="1.5" />
      <text x="180" y="70" text-anchor="middle" fill="#fff" font-size="9" font-weight="bold">PIPE RAMS</text>
      <!-- Blind/Shear Rams -->
      <rect x="135" y="86" width="90" height="24" rx="3" fill="#991b1b" stroke="#fca5a5" stroke-width="1.5" />
      <text x="180" y="102" text-anchor="middle" fill="#fff" font-size="9" font-weight="bold">SHEAR RAMS</text>
      <!-- Choke & Kill Lines -->
      <line x1="90" y1="118" x2="148" y2="118" stroke="#f59e0b" stroke-width="4" />
      <line x1="212" y1="118" x2="270" y2="118" stroke="#06b6d4" stroke-width="4" />
      <!-- Wellhead spool -->
      <rect x="145" y="122" width="70" height="32" fill="#334155" stroke="#94a3b8" stroke-width="1.5" />
      <text x="20" y="114" fill="#f59e0b" font-size="10">Choke Line</text>
      <text x="275" y="114" fill="#06b6d4" font-size="10">Kill Line</text>
      <text x="234" y="35" fill="#fca5a5" font-size="10">10,000 psi Stack</text>
    </svg>

    <!-- MUD PUMP SCHEMATIC -->
    <svg
      v-else-if="schematicType === 'mud_pump'"
      viewBox="0 0 360 170"
      class="schematic-svg"
    >
      <rect width="360" height="170" fill="rgba(15,23,42,0.5)" />
      <!-- Power End -->
      <rect x="45" y="55" width="110" height="75" rx="6" fill="#334155" stroke="#94a3b8" stroke-width="1.5" />
      <circle cx="95" cy="92" r="24" fill="#1e293b" stroke="#f59e0b" stroke-width="2" />
      <line x1="95" y1="92" x2="180" y2="92" stroke="#cbd5e1" stroke-width="6" />
      <!-- Fluid End -->
      <rect x="175" y="65" width="85" height="55" rx="4" fill="#0284c7" opacity="0.8" stroke="#7dd3fc" stroke-width="1.5" />
      <!-- Pulsation Dampener -->
      <ellipse cx="220" cy="36" rx="18" ry="22" fill="#ea580c" stroke="#fed7aa" stroke-width="1.5" />
      <line x1="220" y1="58" x2="220" y2="65" stroke="#cbd5e1" stroke-width="4" />
      <!-- Discharge Line -->
      <line x1="260" y1="92" x2="330" y2="92" stroke="#06b6d4" stroke-width="5" />
      <text x="62" y="45" fill="#94a3b8" font-size="10">Power End (1600 HP)</text>
      <text x="246" y="34" fill="#fed7aa" font-size="10">Pulsation Dampener</text>
      <text x="266" y="82" fill="#06b6d4" font-size="10">High-P Discharge</text>
    </svg>

    <!-- SHALE SHAKER SCHEMATIC -->
    <svg
      v-else-if="schematicType === 'shaker'"
      viewBox="0 0 360 170"
      class="schematic-svg"
    >
      <rect width="360" height="170" fill="rgba(15,23,42,0.5)" />
      <!-- Possum Belly -->
      <rect x="40" y="35" width="55" height="45" fill="#78350f" stroke="#f59e0b" stroke-width="1.5" />
      <!-- Inclined Vibrating Screen -->
      <line x1="95" y1="70" x2="265" y2="95" stroke="#10b981" stroke-width="4" stroke-dasharray="6 3" />
      <!-- Vibrator Motor -->
      <circle cx="180" cy="52" r="14" fill="#ea580c" stroke="#fed7aa" stroke-width="1.5" />
      <!-- Clean Mud Underflow -->
      <rect x="95" y="105" width="150" height="42" fill="#78350f" opacity="0.6" stroke="#94a3b8" />
      <!-- Cuttings Discharge -->
      <circle cx="282" cy="112" r="4" fill="#f59e0b" />
      <circle cx="294" cy="126" r="5" fill="#f59e0b" />
      <circle cx="286" cy="140" r="4" fill="#f59e0b" />
      <text x="35" y="25" fill="#f59e0b" font-size="10">Possum Belly</text>
      <text x="135" y="28" fill="#fed7aa" font-size="10">7.5G Vibrator</text>
      <text x="125" y="130" fill="#cbd5e1" font-size="10">Recovered Mud (&lt;74 µm)</text>
      <text x="270" y="88" fill="#f59e0b" font-size="10">Cuttings Out</text>
    </svg>

    <!-- HYDROCYCLONE (DESANDER / DESILTER) -->
    <svg
      v-else-if="schematicType === 'hydrocyclone'"
      viewBox="0 0 360 170"
      class="schematic-svg"
    >
      <rect width="360" height="170" fill="rgba(15,23,42,0.5)" />
      <!-- Cyclone Cone -->
      <rect x="150" y="28" width="60" height="24" fill="#0284c7" stroke="#7dd3fc" stroke-width="1.5" />
      <polygon points="150,52 210,52 186,135 174,135" fill="#0369a1" stroke="#7dd3fc" stroke-width="1.5" />
      <!-- Tangential Feed -->
      <line x1="75" y1="40" x2="150" y2="40" stroke="#06b6d4" stroke-width="5" />
      <!-- Overflow Vortex Finder -->
      <line x1="180" y1="28" x2="180" y2="8" stroke="#10b981" stroke-width="5" />
      <!-- Underflow Apex -->
      <line x1="180" y1="135" x2="180" y2="158" stroke="#f59e0b" stroke-width="3" stroke-dasharray="3 3" />
      <text x="28" y="32" fill="#06b6d4" font-size="10">Tangential Feed (35 psi)</text>
      <text x="195" y="18" fill="#10b981" font-size="10">Clean Mud Overflow</text>
      <text x="195" y="152" fill="#f59e0b" font-size="10">Sand/Silt Underflow</text>
    </svg>

    <!-- CENTRIFUGE / DEGASSER / MUD TANK -->
    <svg
      v-else
      viewBox="0 0 360 170"
      class="schematic-svg"
    >
      <rect width="360" height="170" fill="rgba(15,23,42,0.5)" />
      <rect x="70" y="45" width="220" height="80" rx="10" fill="#1e293b" stroke="#06b6d4" stroke-width="2" />
      <path d="M90 85 L270 85" stroke="#f59e0b" stroke-width="3" stroke-dasharray="8 4" />
      <circle cx="130" cy="85" r="18" fill="none" stroke="#10b981" stroke-width="2" />
      <circle cx="230" cy="85" r="18" fill="none" stroke="#10b981" stroke-width="2" />
      <text x="180" y="34" text-anchor="middle" fill="#06b6d4" font-size="11" font-weight="bold">
        {{ equipment.name_en }}
      </text>
      <text x="180" y="148" text-anchor="middle" fill="#94a3b8" font-size="10">
        {{ equipment.dimensions_capacity }}
      </text>
    </svg>
  </div>
</template>

<style scoped>
.schematic-card {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  overflow: hidden;
}

.schematic-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: rgba(30, 41, 59, 0.7);
  border-bottom: 1px solid var(--border-subtle);
  font-size: 0.78rem;
}

.schematic-title {
  color: var(--text-secondary);
  font-weight: 600;
}

.schematic-api {
  color: var(--oil-gold);
  font-size: 0.75rem;
}

.schematic-svg {
  width: 100%;
  height: 165px;
  display: block;
}
</style>
