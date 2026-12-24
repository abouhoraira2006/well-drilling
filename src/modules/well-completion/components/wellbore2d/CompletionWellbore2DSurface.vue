<script setup lang="ts">

import type { CompletionWellbore2DSvgCtx } from "./svgContext";

defineProps<{ ctx: CompletionWellbore2DSvgCtx }>();
</script>

<template>
          <g class="surface-assembly">
            <!-- Wellhead Spool (Casing Head + Tubing Head + Hanger) -->
            <g
              v-if="ctx.hasWellheadSpool"
              class="tool-node"
              :class="{
                selected: ctx.surfaceItems.some((s) => s.item.model_key === 'wellhead_spool' && s.key === ctx.selectedItemId),
              }"
              @click="ctx.selectTool(ctx.surfaceItems.find((s) => s.item.model_key === 'wellhead_spool')!.key)"
            >
              <!-- Casing Head Flange -->
              <rect
                :x="ctx.CX - 34"
                :y="ctx.Y_SURFACE - 8"
                width="68"
                height="8"
                fill="var(--completion-metal-dark)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
              <!-- Tubing Head Spool -->
              <rect
                :x="ctx.CX - 22"
                :y="ctx.Y_SURFACE - 22"
                width="44"
                height="14"
                fill="var(--completion-metal)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
              <!-- Tubing Hanger -->
              <polygon
                :points="`${ctx.CX - 14},${ctx.Y_SURFACE - 22} ${ctx.CX + 14},${ctx.Y_SURFACE - 22} ${ctx.CX + ctx.tubingHalfW},${ctx.Y_SURFACE} ${ctx.CX - ctx.tubingHalfW},${ctx.Y_SURFACE}`"
                fill="var(--completion-copper)"
                stroke="var(--completion-machined)"
                stroke-width="1"
              />
            </g>

            <!-- X-mas Tree (Master Valve + Kill Wing Left + Prod Wing + Choke + Bent Flowline Right) -->
            <g
              v-if="ctx.hasXmasTree"
              class="tool-node"
              :class="{
                selected: ctx.surfaceItems.some((s) => s.item.model_key === 'xmas_tree' && s.key === ctx.selectedItemId),
              }"
              @click="ctx.selectTool(ctx.surfaceItems.find((s) => s.item.model_key === 'xmas_tree')!.key)"
            >
              <!-- Lower & Upper Master Valves -->
              <rect
                :x="ctx.CX - 12"
                :y="ctx.Y_SURFACE - 48"
                width="24"
                height="26"
                fill="var(--completion-metal-dark)"
                stroke="var(--completion-machined)"
                stroke-width="1.3"
              />
              <!-- Flow Cross / Tee -->
              <rect
                :x="ctx.CX - 14"
                :y="ctx.Y_SURFACE - 66"
                width="28"
                height="18"
                fill="var(--completion-metal)"
                stroke="var(--completion-machined)"
                stroke-width="1.3"
              />
              <!-- Swab Valve & Tree Cap -->
              <rect
                :x="ctx.CX - 10"
                :y="ctx.Y_SURFACE - 84"
                width="20"
                height="18"
                fill="var(--completion-metal-dark)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
              <rect
                :x="ctx.CX - 13"
                :y="ctx.Y_SURFACE - 90"
                width="26"
                height="6"
                rx="1"
                fill="var(--completion-machined)"
              />

              <!-- KILL WING (Left: Straight Wing Valve + Kill Flange) -->
              <line
                :x1="ctx.CX - 14"
                :y1="ctx.Y_SURFACE - 57"
                :x2="ctx.CX - 54"
                :y2="ctx.Y_SURFACE - 57"
                stroke="var(--completion-metal)"
                stroke-width="5"
              />
              <!-- Kill Wing Gate Valve -->
              <rect
                :x="ctx.CX - 42"
                :y="ctx.Y_SURFACE - 65"
                width="16"
                height="16"
                fill="var(--completion-metal-dark)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
              <line
                :x1="ctx.CX - 34"
                :y1="ctx.Y_SURFACE - 65"
                :x2="ctx.CX - 34"
                :y2="ctx.Y_SURFACE - 73"
                stroke="var(--completion-machined)"
                stroke-width="2"
              />
              <line
                :x1="ctx.CX - 40"
                :y1="ctx.Y_SURFACE - 73"
                :x2="ctx.CX - 28"
                :y2="ctx.Y_SURFACE - 73"
                stroke="var(--status-danger)"
                stroke-width="2"
              />
              <!-- Kill Blind Flange -->
              <line
                :x1="ctx.CX - 55"
                :y1="ctx.Y_SURFACE - 64"
                :x2="ctx.CX - 55"
                :y2="ctx.Y_SURFACE - 50"
                stroke="var(--completion-machined)"
                stroke-width="3"
              />
              <text v-if="ctx.showInfo" :x="ctx.CX - 60" :y="ctx.Y_SURFACE - 54" text-anchor="end" class="svg-mono" fill="var(--text-muted)">
                Kill
              </text>

              <!-- PRODUCTION WING (Right: Wing Valve + Choke + Bent Downward Flowline Elbow) -->
              <line
                :x1="ctx.CX + 14"
                :y1="ctx.Y_SURFACE - 57"
                :x2="ctx.CX + 46"
                :y2="ctx.Y_SURFACE - 57"
                stroke="var(--completion-metal)"
                stroke-width="5"
              />
              <!-- Prod Wing Valve -->
              <rect
                :x="ctx.CX + 22"
                :y="ctx.Y_SURFACE - 65"
                width="16"
                height="16"
                fill="var(--completion-metal-dark)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
              <circle
                :cx="ctx.CX + 30"
                :cy="ctx.Y_SURFACE - 71"
                r="4"
                :fill="ctx.state?.tree_wing_open ? 'var(--status-safe)' : 'var(--status-danger)'"
              />
              <!-- Angled/Bent Downward Flowline Elbow -->
              <path
                :d="`M ${ctx.CX + 62} ${ctx.Y_SURFACE - 57} L ${ctx.CX + 80} ${ctx.Y_SURFACE - 57} Q ${ctx.CX + 90} ${ctx.Y_SURFACE - 57} ${ctx.CX + 90} ${ctx.Y_SURFACE - 47} L ${ctx.CX + 90} ${ctx.Y_SURFACE - 16}`"
                fill="none"
                stroke="var(--completion-metal)"
                stroke-width="5"
              />
              <!-- Flowline Production Arrow when producing -->
              <path
                v-if="ctx.isProducing"
                :d="`M ${ctx.CX + 90} ${ctx.Y_SURFACE - 40} L ${ctx.CX + 90} ${ctx.Y_SURFACE - 22} M ${ctx.CX + 86} ${ctx.Y_SURFACE - 27} L ${ctx.CX + 90} ${ctx.Y_SURFACE - 22} L ${ctx.CX + 94} ${ctx.Y_SURFACE - 27}`"
                fill="none"
                stroke="var(--completion-production)"
                stroke-width="2"
              />
            </g>

            <!-- Production Choke (on Production Wing) -->
            <g
              v-if="ctx.hasProdChoke"
              class="tool-node"
              :class="{
                selected: ctx.surfaceItems.some((s) => s.item.model_key === 'prod_choke' && s.key === ctx.selectedItemId),
              }"
              @click="ctx.selectTool(ctx.surfaceItems.find((s) => s.item.model_key === 'prod_choke')!.key)"
            >
              <polygon
                :points="`${ctx.CX + 46},${ctx.Y_SURFACE - 65} ${ctx.CX + 64},${ctx.Y_SURFACE - 57} ${ctx.CX + 46},${ctx.Y_SURFACE - 49}`"
                fill="var(--accent-gold)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
              <line
                :x1="ctx.CX + 55"
                :y1="ctx.Y_SURFACE - 61"
                :x2="ctx.CX + 55"
                :y2="ctx.Y_SURFACE - 73"
                stroke="var(--completion-machined)"
                stroke-width="2"
              />
              <rect
                :x="ctx.CX + 49"
                :y="ctx.Y_SURFACE - 76"
                width="12"
                height="4"
                fill="var(--accent-gold)"
              />
            </g>

            <!-- BPV Wellhead Plug -->
            <g
              v-if="ctx.hasBpv"
              class="tool-node"
              :class="{
                selected: ctx.surfaceItems.some((s) => s.item.model_key === 'bpv_wellhead_plug' && s.key === ctx.selectedItemId),
              }"
              @click="ctx.selectTool(ctx.surfaceItems.find((s) => s.item.model_key === 'bpv_wellhead_plug')!.key)"
            >
              <rect
                :x="ctx.CX - 6"
                :y="ctx.Y_SURFACE - 18"
                width="12"
                height="12"
                rx="2"
                fill="var(--status-info)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
            </g>
          </g>
</template>

<style scoped src="./toolNode.css"></style>
