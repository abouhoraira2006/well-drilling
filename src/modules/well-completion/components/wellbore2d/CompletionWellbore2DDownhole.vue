<script setup lang="ts">

import type { CompletionWellbore2DSvgCtx } from "./svgContext";

defineProps<{ ctx: CompletionWellbore2DSvgCtx }>();
</script>

<template>
  <g class="downhole-layer">
          <g
            v-for="{ item, key } in ctx.downholeItems"
            :key="key"
            class="tool-node"
            :class="{
              selected: ctx.selectedItemId === key,
              hovered: ctx.hoverItemId === key,
            }"
            @click="ctx.selectTool(key)"
            @mouseenter="ctx.setHoverItemId(key)"
            @mouseleave="ctx.setHoverItemId(null)"
          >
            <!-- Hitbox -->
            <rect
              :x="ctx.CX - 36"
              :y="ctx.toolY(key, item.depth_m) - 16"
              width="72"
              height="32"
              fill="transparent"
            />

            <!-- SCSSV / SSCSV -->
            <template v-if="item.model_key === 'scssv_valve' || item.model_key === 'storm_choke_sscsv'">
              <rect
                :x="ctx.CX - ctx.tubingHalfW - 4"
                :y="ctx.toolY(key, item.depth_m) - 12"
                :width="(ctx.tubingHalfW + 4) * 2"
                height="24"
                rx="2"
                fill="var(--completion-metal-dark)"
                stroke="var(--accent-gold)"
                stroke-width="1.5"
              />
              <!-- Flapper Gate (vertical = open, horizontal = closed) -->
              <line
                v-if="ctx.state?.scssv_open"
                :x1="ctx.CX - ctx.tubingHalfW + 2"
                :y1="ctx.toolY(key, item.depth_m) - 8"
                :x2="ctx.CX - ctx.tubingHalfW + 2"
                :y2="ctx.toolY(key, item.depth_m) + 8"
                stroke="var(--status-safe)"
                stroke-width="2.5"
              />
              <line
                v-else
                :x1="ctx.CX - ctx.tubingHalfW + 1"
                :y1="ctx.toolY(key, item.depth_m)"
                :x2="ctx.CX + ctx.tubingHalfW - 1"
                :y2="ctx.toolY(key, item.depth_m)"
                stroke="var(--status-danger)"
                stroke-width="2.8"
              />
            </template>

            <!-- SPM (Side-Pocket Gas Lift Mandrel) - Supports multiple -->
            <template v-else-if="item.model_key === 'spm_gas_lift'">
              <!-- Eccentric side pocket bulge on right side -->
              <path
                :d="`M ${ctx.CX + ctx.tubingHalfW} ${ctx.toolY(key, item.depth_m) - 15} L ${ctx.CX + ctx.tubingHalfW + 13} ${ctx.toolY(key, item.depth_m) - 9} L ${ctx.CX + ctx.tubingHalfW + 13} ${ctx.toolY(key, item.depth_m) + 9} L ${ctx.CX + ctx.tubingHalfW} ${ctx.toolY(key, item.depth_m) + 15} Z`"
                fill="var(--completion-copper)"
                stroke="var(--completion-machined)"
                stroke-width="1.3"
              />
              <!-- Seated Gas-Lift Valve inside pocket -->
              <rect
                :x="ctx.CX + ctx.tubingHalfW + 3"
                :y="ctx.toolY(key, item.depth_m) - 6"
                width="6"
                height="12"
                rx="1"
                fill="var(--completion-injection)"
                stroke="var(--completion-bore)"
                stroke-width="0.8"
              />
              <!-- Injection arrow when gas lift active -->
              <path
                v-if="ctx.isProducing && (ctx.output?.gas_lift_rate_m3_d ?? 0) > 0"
                :d="`M ${ctx.CX + ctx.tubingHalfW + 24} ${ctx.toolY(key, item.depth_m)} L ${ctx.CX + ctx.tubingHalfW + 14} ${ctx.toolY(key, item.depth_m)}`"
                stroke="var(--completion-injection)"
                stroke-width="1.6"
              />
            </template>

            <!-- SSD (Sliding Sleeve) -->
            <template v-else-if="item.model_key === 'ssd_sleeve'">
              <rect
                :x="ctx.CX - ctx.tubingHalfW - 4"
                :y="ctx.toolY(key, item.depth_m) - 11"
                :width="(ctx.tubingHalfW + 4) * 2"
                height="22"
                fill="var(--completion-metal)"
                stroke="var(--completion-machined)"
                stroke-width="1.3"
              />
              <!-- Circulation Ports -->
              <rect
                :x="ctx.CX - ctx.tubingHalfW - 4"
                :y="ctx.toolY(key, item.depth_m) - 3"
                width="5"
                height="6"
                fill="var(--completion-bore)"
              />
              <rect
                :x="ctx.CX + ctx.tubingHalfW - 1"
                :y="ctx.toolY(key, item.depth_m) - 3"
                width="5"
                height="6"
                fill="var(--completion-bore)"
              />
            </template>

            <!-- X / XN Landing Nipple - Supports multiple -->
            <template v-else-if="item.model_key === 'landing_nipple'">
              <rect
                :x="ctx.CX - ctx.tubingHalfW - 3"
                :y="ctx.toolY(key, item.depth_m) - 8"
                :width="(ctx.tubingHalfW + 3) * 2"
                height="16"
                fill="var(--completion-metal-dark)"
                stroke="var(--status-info)"
                stroke-width="1.4"
              />
              <!-- Internal Locking Profile / No-Go shoulder for XN -->
              <line
                :x1="ctx.CX - ctx.tubingHalfW + 1"
                :y1="ctx.toolY(key, item.depth_m) - 2"
                :x2="ctx.CX - ctx.tubingHalfW + 4"
                :y2="ctx.toolY(key, item.depth_m) - 2"
                stroke="var(--status-info)"
                stroke-width="2"
              />
              <line
                :x1="ctx.CX + ctx.tubingHalfW - 4"
                :y1="ctx.toolY(key, item.depth_m) - 2"
                :x2="ctx.CX + ctx.tubingHalfW - 1"
                :y2="ctx.toolY(key, item.depth_m) - 2"
                stroke="var(--status-info)"
                stroke-width="2"
              />
              <line
                v-if="item.variant === 'XN'"
                :x1="ctx.CX - ctx.tubingHalfW + 1"
                :y1="ctx.toolY(key, item.depth_m) + 5"
                :x2="ctx.CX + ctx.tubingHalfW - 1"
                :y2="ctx.toolY(key, item.depth_m) + 5"
                stroke="var(--accent-gold)"
                stroke-width="1.5"
                stroke-dasharray="2 2"
              />
            </template>

            <!-- Production Packer (Permanent / Retrievable / Swellable) -->
            <template v-else-if="item.slot === 'packer'">
              <!-- Opposing Slips contacting 7" casing wall -->
              <polygon
                :points="`${ctx.CX - 34},${ctx.toolY(key, item.depth_m) - 13} ${ctx.CX - ctx.tubingHalfW - 2},${ctx.toolY(key, item.depth_m) - 9} ${ctx.CX - 34},${ctx.toolY(key, item.depth_m) - 5}`"
                fill="var(--completion-machined)"
              />
              <polygon
                :points="`${ctx.CX + 34},${ctx.toolY(key, item.depth_m) - 13} ${ctx.CX + ctx.tubingHalfW + 2},${ctx.toolY(key, item.depth_m) - 9} ${ctx.CX + 34},${ctx.toolY(key, item.depth_m) - 5}`"
                fill="var(--completion-machined)"
              />
              <!-- Elastomer Seal Elements -->
              <rect
                :x="ctx.CX - 34"
                :y="ctx.toolY(key, item.depth_m) - 5"
                :width="34 - ctx.tubingHalfW"
                height="12"
                fill="var(--completion-elastomer)"
                :stroke="ctx.state?.packer_set ? 'var(--status-safe)' : 'var(--completion-machined)'"
                stroke-width="1.5"
              />
              <rect
                :x="ctx.CX + ctx.tubingHalfW"
                :y="ctx.toolY(key, item.depth_m) - 5"
                :width="34 - ctx.tubingHalfW"
                height="12"
                fill="var(--completion-elastomer)"
                :stroke="ctx.state?.packer_set ? 'var(--status-safe)' : 'var(--completion-machined)'"
                stroke-width="1.5"
              />
              <!-- Bottom Slips -->
              <polygon
                :points="`${ctx.CX - 34},${ctx.toolY(key, item.depth_m) + 14} ${ctx.CX - ctx.tubingHalfW - 2},${ctx.toolY(key, item.depth_m) + 10} ${ctx.CX - 34},${ctx.toolY(key, item.depth_m) + 7}`"
                fill="var(--completion-machined)"
              />
              <polygon
                :points="`${ctx.CX + 34},${ctx.toolY(key, item.depth_m) + 14} ${ctx.CX + ctx.tubingHalfW + 2},${ctx.toolY(key, item.depth_m) + 10} ${ctx.CX + 34},${ctx.toolY(key, item.depth_m) + 7}`"
                fill="var(--completion-machined)"
              />
            </template>

            <!-- Lower Completion: Slotted Liner / Wire-Wrapped Screen -->
            <template
              v-else-if="item.model_key === 'slotted_liner' || item.model_key === 'wire_wrapped_screen'"
            >
              <rect
                :x="ctx.CX - ctx.tubingHalfW - 4"
                :y="ctx.toolY(key, item.depth_m) - 18"
                :width="(ctx.tubingHalfW + 4) * 2"
                height="36"
                fill="var(--completion-metal-dark)"
                stroke="var(--completion-machined)"
                stroke-width="1.3"
              />
              <template v-if="item.model_key === 'slotted_liner'">
                <line
                  v-for="s in 4"
                  :key="`slot-${s}`"
                  :x1="ctx.CX - ctx.tubingHalfW + (s - 1) * 4.5"
                  :y1="ctx.toolY(key, item.depth_m) - 12"
                  :x2="ctx.CX - ctx.tubingHalfW + (s - 1) * 4.5"
                  :y2="ctx.toolY(key, item.depth_m) + 12"
                  stroke="var(--completion-production)"
                  stroke-width="1.4"
                  stroke-dasharray="4 3"
                />
              </template>
              <template v-else>
                <line
                  v-for="w in 7"
                  :key="`wire-${w}`"
                  :x1="ctx.CX - ctx.tubingHalfW - 4"
                  :y1="ctx.toolY(key, item.depth_m) - 14 + (w - 1) * 4.5"
                  :x2="ctx.CX + ctx.tubingHalfW + 4"
                  :y2="ctx.toolY(key, item.depth_m) - 14 + (w - 1) * 4.5"
                  stroke="var(--accent-gold)"
                  stroke-width="1.1"
                />
              </template>
            </template>

            <!-- Lower Completion: Perforating Gun -->
            <template v-else-if="item.model_key === 'perforating_gun'">
              <rect
                :x="ctx.CX - ctx.tubingHalfW - 3"
                :y="ctx.toolY(key, item.depth_m) - 16"
                :width="(ctx.tubingHalfW + 3) * 2"
                height="32"
                fill="var(--completion-metal-dark)"
                stroke="var(--accent-orange)"
                stroke-width="1.4"
              />
              <circle
                v-for="c in 4"
                :key="`charge-${c}`"
                :cx="ctx.CX + (c % 2 === 0 ? -4 : 4)"
                :cy="ctx.toolY(key, item.depth_m) - 10 + (c - 1) * 7"
                r="2.2"
                fill="var(--accent-orange)"
              />
            </template>

            <!-- Lower Completion: Mule Shoe (Beveled Guide) -->
            <template v-else-if="item.model_key === 'mule_shoe'">
              <polygon
                :points="`${ctx.CX - ctx.tubingHalfW - 2},${ctx.toolY(key, item.depth_m) - 8} ${ctx.CX + ctx.tubingHalfW + 2},${ctx.toolY(key, item.depth_m) - 8} ${ctx.CX + ctx.tubingHalfW + 2},${ctx.toolY(key, item.depth_m) + 12} ${ctx.CX - ctx.tubingHalfW - 2},${ctx.toolY(key, item.depth_m) + 2}`"
                fill="var(--completion-metal)"
                stroke="var(--completion-machined)"
                stroke-width="1.4"
              />
            </template>
          </g>
  </g>
</template>

<style scoped src="./toolNode.css"></style>
