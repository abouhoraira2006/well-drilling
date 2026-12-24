<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { fmtPressure } from "../../../../utils/units";
import { SLOT_LABEL_KEYS } from "../../catalogMap";
import type { CompletionWellbore2DSvgCtx } from "./svgContext";

defineProps<{ ctx: CompletionWellbore2DSvgCtx }>();
const { t } = useI18n();
</script>

<template>
  <g class="svg-well-layer">
          <defs>
            <!-- Diagonal Cement Hatching -->
            <pattern
              id="wc-cement-hatch"
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="8" height="8" fill="var(--bg-panel-elevated)" />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="8"
                stroke="var(--border-strong)"
                stroke-width="1.6"
                stroke-opacity="0.75"
              />
            </pattern>

            <!-- Geological Formation Background -->
            <pattern id="wc-formation-strata" width="40" height="24" patternUnits="userSpaceOnUse">
              <line
                x1="0"
                y1="12"
                x2="40"
                y2="12"
                stroke="var(--border-subtle)"
                stroke-width="0.7"
                stroke-dasharray="6 4"
                stroke-opacity="0.55"
              />
            </pattern>

            <!-- Reservoir Sandstone Stippling -->
            <pattern id="wc-reservoir-stipple" width="16" height="14" patternUnits="userSpaceOnUse">
              <rect width="16" height="14" fill="var(--accent-gold)" fill-opacity="0.14" />
              <circle cx="3" cy="4" r="1.1" fill="var(--accent-gold)" fill-opacity="0.45" />
              <circle cx="11" cy="3" r="0.9" fill="var(--accent-orange)" fill-opacity="0.4" />
              <circle cx="7" cy="10" r="1.1" fill="var(--accent-gold)" fill-opacity="0.45" />
              <circle cx="14" cy="11" r="0.8" fill="var(--accent-orange)" fill-opacity="0.35" />
            </pattern>
          </defs>

          <!-- 1. FORMATION & RESERVOIR LAYER -->
          <rect
            x="124"
            :y="ctx.Y_SURFACE"
            width="332"
            :height="ctx.Y_TD - ctx.Y_SURFACE + 42"
            fill="url(#wc-formation-strata)"
          />

          <!-- Ground / Surface Datum Line -->
          <line
            x1="108"
            :y1="ctx.Y_SURFACE"
            x2="462"
            :y2="ctx.Y_SURFACE"
            stroke="var(--border-strong)"
            stroke-width="2"
          />
          <text v-if="ctx.showInfo" x="128" :y="ctx.Y_SURFACE - 6" class="svg-mono" fill="var(--text-muted)">
            GL / 0 m
          </text>

          <!-- Reservoir Formation Band -->
          <rect
            x="124"
            :y="ctx.reservoirTopY"
            width="332"
            :height="ctx.Y_TD - ctx.reservoirTopY + 42"
            fill="url(#wc-reservoir-stipple)"
            stroke="var(--accent-orange)"
            stroke-opacity="0.5"
            stroke-width="1"
          />
          <template v-if="ctx.showInfo">
            <text x="130" :y="ctx.Y_TD + 18" class="svg-tag" fill="var(--accent-gold)">
              {{ t("completion.schematic.productionZone") }}
            </text>
            <text x="130" :y="ctx.Y_TD + 32" class="svg-mono" fill="var(--text-secondary)">
              Pr: {{ ctx.profile ? fmtPressure(ctx.profile.reservoir_pressure_bar, ctx.unitSystem, 0) : "—" }} · TD:
              {{ ctx.depthLabel(ctx.targetDepth) }}
            </text>
          </template>

          <!-- 2. TELESCOPING CASINGS & CEMENT SHEATHS -->
          <!-- 2a. Surface Casing 13-3/8" (0 to ctx.surfaceShoeY) -->
          <rect
            :x="ctx.CX - 76"
            :y="ctx.Y_SURFACE"
            width="12"
            :height="ctx.surfaceShoeY - ctx.Y_SURFACE"
            fill="url(#wc-cement-hatch)"
          />
          <rect
            :x="ctx.CX + 64"
            :y="ctx.Y_SURFACE"
            width="12"
            :height="ctx.surfaceShoeY - ctx.Y_SURFACE"
            fill="url(#wc-cement-hatch)"
          />
          <line
            :x1="ctx.CX - 64"
            :y1="ctx.Y_SURFACE"
            :x2="ctx.CX - 64"
            :y2="ctx.surfaceShoeY"
            stroke="var(--completion-metal)"
            stroke-width="4"
          />
          <line
            :x1="ctx.CX + 64"
            :y1="ctx.Y_SURFACE"
            :x2="ctx.CX + 64"
            :y2="ctx.surfaceShoeY"
            stroke="var(--completion-metal)"
            stroke-width="4"
          />
          <!-- Surface Casing Shoe Triangles -->
          <polygon
            :points="`${ctx.CX - 66},${ctx.surfaceShoeY - 10} ${ctx.CX - 66},${ctx.surfaceShoeY} ${ctx.CX - 76},${ctx.surfaceShoeY}`"
            fill="var(--completion-machined)"
          />
          <polygon
            :points="`${ctx.CX + 66},${ctx.surfaceShoeY - 10} ${ctx.CX + 66},${ctx.surfaceShoeY} ${ctx.CX + 76},${ctx.surfaceShoeY}`"
            fill="var(--completion-machined)"
          />
          <text v-if="ctx.showInfo" :x="ctx.CX - 82" :y="ctx.surfaceShoeY - 4" text-anchor="end" class="svg-casing-lbl">
            13-3/8"
          </text>

          <!-- 2b. Intermediate Casing 9-5/8" (0 to ctx.interShoeY) -->
          <rect
            :x="ctx.CX - 58"
            :y="ctx.Y_SURFACE"
            width="10"
            :height="ctx.interShoeY - ctx.Y_SURFACE"
            fill="url(#wc-cement-hatch)"
          />
          <rect
            :x="ctx.CX + 48"
            :y="ctx.Y_SURFACE"
            width="10"
            :height="ctx.interShoeY - ctx.Y_SURFACE"
            fill="url(#wc-cement-hatch)"
          />
          <line
            :x1="ctx.CX - 48"
            :y1="ctx.Y_SURFACE"
            :x2="ctx.CX - 48"
            :y2="ctx.interShoeY"
            stroke="var(--completion-metal)"
            stroke-width="3.5"
          />
          <line
            :x1="ctx.CX + 48"
            :y1="ctx.Y_SURFACE"
            :x2="ctx.CX + 48"
            :y2="ctx.interShoeY"
            stroke="var(--completion-metal)"
            stroke-width="3.5"
          />
          <!-- Intermediate Casing Shoe Triangles -->
          <polygon
            :points="`${ctx.CX - 50},${ctx.interShoeY - 10} ${ctx.CX - 50},${ctx.interShoeY} ${ctx.CX - 59},${ctx.interShoeY}`"
            fill="var(--completion-machined)"
          />
          <polygon
            :points="`${ctx.CX + 50},${ctx.interShoeY - 10} ${ctx.CX + 50},${ctx.interShoeY} ${ctx.CX + 59},${ctx.interShoeY}`"
            fill="var(--completion-machined)"
          />
          <text v-if="ctx.showInfo" :x="ctx.CX - 64" :y="ctx.interShoeY - 4" text-anchor="end" class="svg-casing-lbl">
            9-5/8"
          </text>

          <!-- 2c. Production Casing 7" (0 to ctx.prodShoeY) -->
          <rect
            :x="ctx.CX - 44"
            :y="ctx.Y_SURFACE"
            width="9"
            :height="ctx.prodShoeY - ctx.Y_SURFACE"
            fill="url(#wc-cement-hatch)"
          />
          <rect
            :x="ctx.CX + 35"
            :y="ctx.Y_SURFACE"
            width="9"
            :height="ctx.prodShoeY - ctx.Y_SURFACE"
            fill="url(#wc-cement-hatch)"
          />
          <!-- Wellbore inner fluid / annulus background -->
          <rect
            :x="ctx.CX - 34"
            :y="ctx.Y_SURFACE"
            width="68"
            :height="ctx.prodShoeY - ctx.Y_SURFACE"
            fill="var(--svg-plot-bg)"
          />
          <!-- Annulus Pressure Warning Tint -->
          <rect
            v-if="ctx.output && ctx.output.annulus_pressure_bar > 0"
            :x="ctx.CX - 33"
            :y="ctx.Y_SURFACE + 2"
            width="66"
            :height="Math.max(0, (ctx.packerItem ? ctx.depthToY(ctx.packerItem.item.depth_m) : ctx.prodShoeY) - ctx.Y_SURFACE - 4)"
            fill="var(--status-danger)"
            fill-opacity="0.18"
          />
          <line
            :x1="ctx.CX - 35"
            :y1="ctx.Y_SURFACE"
            :x2="ctx.CX - 35"
            :y2="ctx.prodShoeY"
            stroke="var(--completion-metal-dark)"
            stroke-width="3.5"
          />
          <line
            :x1="ctx.CX + 35"
            :y1="ctx.Y_SURFACE"
            :x2="ctx.CX + 35"
            :y2="ctx.prodShoeY"
            stroke="var(--completion-metal-dark)"
            stroke-width="3.5"
          />
          <!-- Production Casing Shoe Triangles -->
          <polygon
            :points="`${ctx.CX - 37},${ctx.prodShoeY - 10} ${ctx.CX - 37},${ctx.prodShoeY} ${ctx.CX - 46},${ctx.prodShoeY}`"
            fill="var(--accent-gold)"
          />
          <polygon
            :points="`${ctx.CX + 37},${ctx.prodShoeY - 10} ${ctx.CX + 37},${ctx.prodShoeY} ${ctx.CX + 46},${ctx.prodShoeY}`"
            fill="var(--accent-gold)"
          />
          <text v-if="ctx.showInfo" :x="ctx.CX - 50" :y="ctx.prodShoeY - 4" text-anchor="end" class="svg-casing-lbl" fill="var(--accent-gold)">
            7"
          </text>

          <!-- 2d. Lower Section: Open Hole OR 4-1/2" Production Liner -->
          <template v-if="ctx.isOpenHole">
            <rect
              :x="ctx.CX - 25"
              :y="ctx.prodShoeY"
              width="50"
              :height="ctx.Y_TD - ctx.prodShoeY"
              fill="var(--svg-plot-bg)"
              fill-opacity="0.7"
            />
            <path
              :d="ctx.openHolePaths.leftD"
              fill="none"
              stroke="var(--accent-orange)"
              stroke-width="2.5"
            />
            <path
              :d="ctx.openHolePaths.rightD"
              fill="none"
              stroke="var(--accent-orange)"
              stroke-width="2.5"
            />
            <text v-if="ctx.showInfo" :x="ctx.CX - 32" :y="ctx.Y_TD - 6" text-anchor="end" class="svg-casing-lbl">
              Open Hole
            </text>
          </template>
          <template v-else>
            <!-- Liner Cement Sheath -->
            <rect
              :x="ctx.CX - 31"
              :y="ctx.prodShoeY"
              width="7"
              :height="ctx.Y_TD - ctx.prodShoeY"
              fill="url(#wc-cement-hatch)"
            />
            <rect
              :x="ctx.CX + 24"
              :y="ctx.prodShoeY"
              width="7"
              :height="ctx.Y_TD - ctx.prodShoeY"
              fill="url(#wc-cement-hatch)"
            />
            <rect
              :x="ctx.CX - 23"
              :y="ctx.prodShoeY"
              width="46"
              :height="ctx.Y_TD - ctx.prodShoeY"
              fill="var(--svg-plot-bg)"
            />
            <!-- Liner Hanger overlap inside 7" shoe -->
            <rect
              :x="ctx.CX - 33"
              :y="ctx.prodShoeY - 26"
              width="8"
              height="16"
              fill="var(--completion-elastomer)"
              stroke="var(--completion-machined)"
              stroke-width="1"
            />
            <rect
              :x="ctx.CX + 25"
              :y="ctx.prodShoeY - 26"
              width="8"
              height="16"
              fill="var(--completion-elastomer)"
              stroke="var(--completion-machined)"
              stroke-width="1"
            />
            <!-- 4-1/2" Liner Walls -->
            <line
              :x1="ctx.CX - 24"
              :y1="ctx.prodShoeY - 28"
              :x2="ctx.CX - 24"
              :y2="ctx.Y_TD"
              stroke="var(--completion-metal)"
              stroke-width="3"
            />
            <line
              :x1="ctx.CX + 24"
              :y1="ctx.prodShoeY - 28"
              :x2="ctx.CX + 24"
              :y2="ctx.Y_TD"
              stroke="var(--completion-metal)"
              stroke-width="3"
            />
            <!-- Liner Shoe Triangles -->
            <polygon
              :points="`${ctx.CX - 25},${ctx.Y_TD - 8} ${ctx.CX - 25},${ctx.Y_TD} ${ctx.CX - 32},${ctx.Y_TD}`"
              fill="var(--completion-machined)"
            />
            <polygon
              :points="`${ctx.CX + 25},${ctx.Y_TD - 8} ${ctx.CX + 25},${ctx.Y_TD} ${ctx.CX + 32},${ctx.Y_TD}`"
              fill="var(--completion-machined)"
            />
            <text v-if="ctx.showInfo" :x="ctx.CX - 35" :y="ctx.Y_TD - 4" text-anchor="end" class="svg-casing-lbl">
              4-1/2"
            </text>
          </template>

          <!-- 3. PERFORATIONS & PRODUCTION FLOW ARROWS -->
          <g v-if="ctx.isPerforated" class="perf-tunnels">
            <g v-for="(py, idx) in ctx.perfLevelsY" :key="`perf-${idx}`">
              <!-- Left lateral perforation tunnel -->
              <polygon
                :points="`${ctx.CX - 22},${py - 2} ${ctx.CX - 54},${py} ${ctx.CX - 22},${py + 2}`"
                fill="var(--status-safe)"
                fill-opacity="0.85"
              />
              <!-- Right lateral perforation tunnel -->
              <polygon
                :points="`${ctx.CX + 22},${py - 2} ${ctx.CX + 54},${py} ${ctx.CX + 22},${py + 2}`"
                fill="var(--status-safe)"
                fill-opacity="0.85"
              />
              <!-- Inflow arrows ONLY while phase === 'producing' -->
              <template v-if="ctx.isProducing">
                <path
                  :d="`M ${ctx.CX - 66} ${py} L ${ctx.CX - 56} ${py} M ${ctx.CX - 60} ${py - 3} L ${ctx.CX - 56} ${py} L ${ctx.CX - 60} ${py + 3}`"
                  fill="none"
                  stroke="var(--completion-production)"
                  stroke-width="1.5"
                />
                <path
                  :d="`M ${ctx.CX + 66} ${py} L ${ctx.CX + 56} ${py} M ${ctx.CX + 60} ${py - 3} L ${ctx.CX + 56} ${py} L ${ctx.CX + 60} ${py + 3}`"
                  fill="none"
                  stroke="var(--completion-production)"
                  stroke-width="1.5"
                />
              </template>
            </g>
          </g>

          <!-- 4. DEPTH RULER (LEFT) -->
          <g v-if="ctx.showInfo" class="depth-ruler">
            <line
              x1="104"
              :y1="ctx.Y_SURFACE"
              x2="104"
              :y2="ctx.Y_TD"
              stroke="var(--border-strong)"
              stroke-width="1.2"
            />
            <g v-for="tick in ctx.rulerTicks" :key="`tick-${tick.depth}`">
              <line
                x1="95"
                :y1="tick.y"
                x2="106"
                :y2="tick.y"
                stroke="var(--border-strong)"
                stroke-width="1.2"
              />
              <text
                x="91"
                :y="tick.y + 3"
                text-anchor="end"
                class="svg-mono"
                fill="var(--text-secondary)"
              >
                {{ ctx.depthLabel(tick.depth) }}
              </text>
            </g>
            <!-- Key Engineering Depth Markers -->
            <g v-for="(mk, idx) in ctx.keyMarkers" :key="`mk-${idx}`">
              <line
                x1="99"
                :y1="mk.y"
                x2="112"
                :y2="mk.y"
                :stroke="mk.color"
                stroke-width="1.4"
                stroke-dasharray="2 2"
              />
              <text
                x="91"
                :y="mk.y + 3"
                text-anchor="end"
                class="svg-marker-lbl"
                :fill="mk.color"
              >
                {{ mk.label }} · {{ mk.depth }}m
              </text>
            </g>
          </g>

          <!-- 5. CONTINUOUS PRODUCTION TUBING STRING -->
          <g class="continuous-tubing">
            <!-- Tubing Bore -->
            <rect
              :x="ctx.CX - ctx.tubingHalfW"
              :y="ctx.Y_SURFACE"
              :width="ctx.tubingHalfW * 2"
              :height="ctx.tubingBottomY - ctx.Y_SURFACE"
              :fill="ctx.isProducing ? 'var(--completion-production)' : 'var(--completion-bore)'"
              :fill-opacity="ctx.isProducing ? 0.22 : 0.9"
            />
            <!-- Tubing Walls -->
            <line
              :x1="ctx.CX - ctx.tubingHalfW"
              :y1="ctx.Y_SURFACE"
              :x2="ctx.CX - ctx.tubingHalfW"
              :y2="ctx.tubingBottomY"
              stroke="var(--completion-machined)"
              stroke-width="2.4"
            />
            <line
              :x1="ctx.CX + ctx.tubingHalfW"
              :y1="ctx.Y_SURFACE"
              :x2="ctx.CX + ctx.tubingHalfW"
              :y2="ctx.tubingBottomY"
              stroke="var(--completion-machined)"
              stroke-width="2.4"
            />
            <!-- Upward Production Flow Arrows inside Tubing -->
            <g v-if="ctx.isProducing" class="tubing-flow-arrows">
              <path
                v-for="frac in [0.22, 0.45, 0.68, 0.88]"
                :key="`flow-${frac}`"
                :d="`M ${ctx.CX} ${ctx.Y_SURFACE + frac * (ctx.tubingBottomY - ctx.Y_SURFACE) + 8} L ${ctx.CX} ${ctx.Y_SURFACE + frac * (ctx.tubingBottomY - ctx.Y_SURFACE) - 8} M ${ctx.CX - 3} ${ctx.Y_SURFACE + frac * (ctx.tubingBottomY - ctx.Y_SURFACE) - 3} L ${ctx.CX} ${ctx.Y_SURFACE + frac * (ctx.tubingBottomY - ctx.Y_SURFACE) - 8} L ${ctx.CX + 3} ${ctx.Y_SURFACE + frac * (ctx.tubingBottomY - ctx.Y_SURFACE) - 3}`"
                fill="none"
                stroke="var(--completion-production)"
                stroke-width="1.6"
              />
            </g>
          </g>

          <!-- SCSSV Hydraulic Control Line (runs from SCSSV up to Surface Wellhead) -->
          <path
            v-if="ctx.scssvItem"
            :d="`M ${ctx.CX - ctx.tubingHalfW - 6} ${ctx.toolY(ctx.scssvItem.key, ctx.scssvItem.item.depth_m)} L ${ctx.CX - ctx.tubingHalfW - 8} ${ctx.Y_SURFACE + 4} L ${ctx.CX - 22} ${ctx.Y_SURFACE - 6}`"
            fill="none"
            stroke="var(--accent-gold)"
            stroke-width="1.4"
            stroke-dasharray="4 3"
          />

          <!-- 6. DROP ZONES (Visible/highlighted during dragover) -->
          <g
            v-for="dz in ctx.DROP_ZONES"
            :key="`dz-${dz.slot}`"
            class="drop-zone-group"
            :class="{
              'dz-active': Boolean(ctx.draggingEntry) && ctx.slotCompatible(dz.slot),
              'dz-hover': ctx.hoverDropSlot === dz.slot,
            }"
            @dragover="ctx.onDragOver($event, dz.slot)"
            @dragleave="ctx.onDragLeave(dz.slot)"
            @drop="ctx.onDrop($event, dz.slot)"
          >
            <rect
              x="160"
              :y="dz.yTop"
              width="260"
              :height="dz.yBottom - dz.yTop"
              rx="3"
              class="dz-rect"
            />
            <text
              v-if="Boolean(ctx.draggingEntry) && ctx.slotCompatible(dz.slot)"
              :x="ctx.CX"
              :y="(dz.yTop + dz.yBottom) / 2"
              text-anchor="middle"
              class="dz-hint"
            >
              {{ t(SLOT_LABEL_KEYS[dz.slot]) }} — {{ t("completion.schematic.dropHere") }}
            </text>
          </g>
  </g>
</template>

<style scoped src="./baseLayer.css"></style>
