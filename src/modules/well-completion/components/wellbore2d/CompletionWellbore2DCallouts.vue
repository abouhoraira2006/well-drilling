<script setup lang="ts">

import type { CompletionWellbore2DSvgCtx } from "./svgContext";

defineProps<{ ctx: CompletionWellbore2DSvgCtx }>();
</script>

<template>
          <g v-if="ctx.showInfo" class="callout-layer">
            <g
              v-for="c in ctx.callouts"
              :key="`callout-${c.key}`"
              class="callout-group"
              :class="{ selected: ctx.selectedItemId === c.key }"
              @click="ctx.selectTool(c.key)"
              @mouseenter="ctx.setHoverItemId(c.key)"
              @mouseleave="ctx.setHoverItemId(null)"
            >
              <!-- Leader Line -->
              <polyline
                :points="`${c.anchorX},${c.anchorY} 448,${c.anchorY} 458,${c.pillY} 468,${c.pillY}`"
                fill="none"
                :stroke="ctx.selectedItemId === c.key ? 'var(--accent-gold)' : 'var(--border-strong)'"
                :stroke-width="ctx.selectedItemId === c.key ? 1.5 : 1"
              />
              <circle
                :cx="c.anchorX"
                :cy="c.anchorY"
                r="2.2"
                :fill="ctx.selectedItemId === c.key ? 'var(--accent-gold)' : 'var(--text-secondary)'"
              />

              <!-- Callout Pill -->
              <rect
                x="468"
                :y="c.pillY - 11"
                width="164"
                height="22"
                rx="3"
                class="callout-pill"
              />
              <text x="474" :y="c.pillY + 3" class="svg-callout-name">
                {{ c.label }}
              </text>
              <text
                :x="ctx.isDesigning ? 592 : 626"
                :y="c.pillY + 3"
                text-anchor="end"
                class="svg-callout-depth"
              >
                {{ c.depthText }}
              </text>

              <!-- Quick Edit & Delete buttons inside pill when designing -->
              <g
                v-if="ctx.isDesigning"
                class="callout-quick-actions"
                @click.stop="ctx.focusDepthEditor(c.key)"
              >
                <rect x="596" :y="c.pillY - 8" width="14" height="16" rx="2" class="qa-btn" />
                <text x="603" :y="c.pillY + 3" text-anchor="middle" class="qa-icon">✎</text>
              </g>
              <g
                v-if="ctx.isDesigning"
                class="callout-quick-actions danger"
                @click.stop="ctx.removeTool(c.item, c.key)"
              >
                <rect x="613" :y="c.pillY - 8" width="15" height="16" rx="2" class="qa-btn-del" />
                <text x="620.5" :y="c.pillY + 3.5" text-anchor="middle" class="qa-icon-del">×</text>
              </g>
            </g>
          </g>
</template>

<style scoped src="./calloutLayer.css"></style>
