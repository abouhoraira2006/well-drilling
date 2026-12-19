<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  Activity,
  Box,
  Cpu,
  FolderOpen,
  Layers,
  LayoutGrid,
  Plus,
  Settings,
  ShieldAlert,
} from "lucide-vue-next";
import PetroleumIcon from "../components/icons/PetroleumIcon.vue";
import { useSim3dStore } from "../stores/sim3dStore";
import {
  SUITE_MODULES,
  type SuiteModuleId,
  type SuiteModuleMeta,
} from "../modules/registry";
import pkg from "../../package.json";

const emit = defineEmits<{
  (e: "select-module", id: SuiteModuleId): void;
}>();

const { t } = useI18n();
const { s3d } = useSim3dStore();
const currentVersion = pkg.version;

const readyModules = computed(() =>
  SUITE_MODULES.filter((m) => m.status === "active" || m.status === "beta")
);

const upcomingModules = computed(() =>
  SUITE_MODULES.filter((m) => m.status === "coming-soon")
);

function iconFor(name: string) {
  switch (name) {
    case "shield-alert":
      return ShieldAlert;
    case "box":
      return Box;
    case "layers":
      return Layers;
    case "activity":
      return Activity;
    case "cpu":
      return Cpu;
    default:
      return LayoutGrid;
  }
}

function statusBadgeLabel(mod: SuiteModuleMeta): string {
  if (mod.status === "active") return t("app.readyBadge");
  if (mod.status === "beta") return t("app.betaBadge");
  return t("app.soonBadge");
}
</script>

<template>
  <main class="hub-page">
    <!-- Edge-to-Edge Docked Project Browser -->
    <aside class="launch-rail">
      <div class="rail-brand">
        <div class="rail-logo">
          <PetroleumIcon name="rig-derrick" :size="18" />
        </div>
        <div class="rail-brand-text">
          <strong>{{ t("app.title") }}</strong>
          <span class="mono ltr-inline">v{{ currentVersion }}</span>
        </div>
      </div>

      <div class="rail-actions">
        <button
          class="rail-cta primary"
          @click="emit('select-module', 'well-drilling')"
        >
          <Plus :size="14" />
          <span class="rail-cta-lbl">{{ t("hub.newCampaignBtn") }}</span>
          <kbd class="rail-kbd mono">Ctrl+N</kbd>
        </button>

        <button
          class="rail-cta"
          @click="emit('select-module', 'well-control')"
        >
          <ShieldAlert :size="14" />
          <span class="rail-cta-lbl">{{ t("hub.newControlBtn") }}</span>
        </button>

        <button
          class="rail-cta"
          @click="emit('select-module', 'equipment-library')"
        >
          <Box :size="14" />
          <span class="rail-cta-lbl">{{ t("modules.equipment-library.title") }}</span>
        </button>
      </div>

      <div class="rail-spacer"></div>

      <button
        class="rail-foot-btn"
        @click="s3d.showSettingsPage = true"
      >
        <Settings :size="14" />
        <span class="rail-cta-lbl">{{ t("app.settings") }}</span>
        <kbd class="rail-kbd mono">Ctrl+,</kbd>
      </button>
    </aside>

    <!-- Main Docked Workspace Pane -->
    <div class="launch-main">
      <!-- Workspace Templates -->
      <section class="hub-section">
        <div class="sec-hdr">
          <h2>{{ t("hub.templatesTitle") }}</h2>
          <span class="sec-meta mono ltr-inline">0 – 3,500 m TVD</span>
        </div>

        <div class="tpl-grid">
          <article
            v-for="mod in readyModules"
            :key="mod.id"
            class="tpl-tile"
            @click="emit('select-module', mod.id)"
          >
            <div class="tpl-top">
              <div class="tpl-title-row">
                <PetroleumIcon v-if="mod.icon === 'drill'" name="tricone-bit" :size="16" class="tpl-ico" />
                <component :is="iconFor(mod.icon)" v-else :size="16" class="tpl-ico" />
                <h3>{{ t(mod.titleKey) }}</h3>
              </div>
              <span class="status-dot-lbl">
                <span class="s-dot" :class="mod.status"></span>
                <span>{{ statusBadgeLabel(mod) }}</span>
              </span>
            </div>
            <p>{{ t(mod.descriptionKey) }}</p>
          </article>
        </div>
      </section>

      <!-- Recent & Saved Campaigns Table -->
      <section class="hub-section recent-section">
        <div class="sec-hdr">
          <h2>{{ t("hub.recentTitle") }}</h2>
        </div>

        <div class="recent-box">
          <div class="recent-cols">
            <span>{{ t("hub.recentColName") }}</span>
            <span>{{ t("hub.recentColDepth") }}</span>
            <span>{{ t("hub.recentColMode") }}</span>
          </div>
          <div class="recent-empty">
            <FolderOpen :size="15" />
            <span>{{ t("hub.recentEmpty") }}</span>
          </div>
        </div>
      </section>

      <!-- Upcoming Engineering Modules -->
      <section class="hub-section">
        <div class="sec-hdr">
          <h2>{{ t("hub.upcomingSection") }}</h2>
        </div>

        <div class="upcoming-grid">
          <div
            v-for="mod in upcomingModules"
            :key="mod.id"
            class="up-tile"
            @click="emit('select-module', mod.id)"
          >
            <component :is="iconFor(mod.icon)" :size="14" class="up-ico" />
            <span class="up-title">{{ t(mod.titleKey) }}</span>
            <span class="up-soon">{{ t("app.soonBadge") }}</span>
          </div>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.hub-page {
  flex: 1;
  min-height: 0;
  width: 100%;
  background: var(--bg-primary);
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  overflow: hidden;
}

@media (max-width: 860px) {
  .hub-page {
    grid-template-columns: 1fr;
    overflow-y: auto;
  }
}

.launch-rail {
  background: var(--bg-secondary);
  border-inline-end: 1px solid var(--border-subtle);
  padding: 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
}

@media (max-width: 860px) {
  .launch-rail {
    border-inline-end: none;
    border-bottom: 1px solid var(--border-subtle);
  }
}

.rail-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-subtle);
}

.rail-logo {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  display: grid;
  place-items: center;
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: var(--oil-gold);
  flex-shrink: 0;
}

.rail-brand-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.rail-brand-text strong {
  font-size: 0.8rem;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rail-brand-text span {
  font-size: 0.68rem;
  color: var(--text-muted);
}

.rail-actions {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.rail-cta {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 0.76rem;
  font-weight: 600;
  text-align: start;
  transition: border-color 0.12s ease, background 0.12s ease;
}

.rail-cta:hover {
  border-color: var(--border-strong);
  background: var(--bg-elevated);
}

.rail-cta.primary {
  background: var(--oil-gold);
  border-color: var(--oil-gold);
  color: #111113;
  font-weight: 700;
}

.rail-cta.primary:hover {
  filter: brightness(1.06);
}

.rail-cta-lbl {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rail-kbd {
  font-size: 0.62rem;
  opacity: 0.72;
  padding: 1px 4px;
  border-radius: var(--radius-xs);
  border: 1px solid currentColor;
  flex-shrink: 0;
}

.rail-spacer {
  flex: 1;
}

.rail-foot-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-primary);
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.75rem;
  font-weight: 600;
}

.rail-foot-btn:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.launch-main {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.hub-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.recent-section {
  flex: 1;
  min-height: 110px;
}

.sec-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--border-subtle);
}

.sec-hdr h2 {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text-secondary);
}

.sec-meta {
  font-size: 0.7rem;
  color: var(--text-muted);
}

.tpl-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 10px;
}

.tpl-tile {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: pointer;
  transition: border-color 0.12s ease, background 0.12s ease;
}

.tpl-tile:hover {
  border-color: var(--oil-gold);
  background: var(--bg-elevated);
}

.tpl-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.tpl-title-row {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.tpl-ico {
  color: var(--oil-gold);
  flex-shrink: 0;
}

.tpl-tile h3 {
  margin: 0;
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--text-primary);
}

.tpl-tile p {
  margin: 0;
  font-size: 0.73rem;
  line-height: 1.45;
  color: var(--text-secondary);
}

.status-dot-lbl {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.66rem;
  color: var(--text-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.s-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.s-dot.active {
  background: var(--safe-emerald);
}

.s-dot.beta {
  background: var(--info-cyan);
}

.recent-box {
  flex: 1;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.recent-cols {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  padding: 7px 12px;
  font-size: 0.69rem;
  font-weight: 700;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-elevated);
}

.recent-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 20px 14px;
  font-size: 0.74rem;
  color: var(--text-muted);
}

.upcoming-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 8px;
}

.up-tile {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-secondary);
  color: var(--text-secondary);
  font-size: 0.73rem;
  cursor: pointer;
}

.up-tile:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.up-ico {
  flex-shrink: 0;
  color: var(--text-muted);
}

.up-title {
  flex: 1;
  font-weight: 600;
  white-space: normal;
  word-break: break-word;
  line-height: 1.3;
}

.up-soon {
  font-size: 0.63rem;
  color: var(--text-muted);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  padding: 1px 5px;
  flex-shrink: 0;
}
</style>
