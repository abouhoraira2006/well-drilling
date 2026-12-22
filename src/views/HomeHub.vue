<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import {
  Activity,
  AlertCircle,
  BookOpen,
  Box,
  Cpu,
  FolderOpen,
  Layers,
  LayoutGrid,
  Play,
  Plus,
  Settings,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-vue-next";
import PetroleumIcon from "../components/icons/PetroleumIcon.vue";
import { useSim3dStore } from "../stores/sim3dStore";
import { checkWdrEntryExists, isTauriRuntime } from "../core/workspaceStorage";
import type { RecentProjectEntry } from "../types/workspace";
import { fmtDepth } from "../utils/units";
import {
  SUITE_MODULES,
  type SuiteModuleId,
  type SuiteModuleMeta,
} from "../modules/registry";
import pkg from "../../package.json";

const emit = defineEmits<{
  (e: "select-module", id: SuiteModuleId): void;
  (e: "open-project", projectId: string): void;
  (e: "open-dialog"): void;
  (e: "open-example"): void;
  (e: "open-file", file: File): void;
}>();

const { t, locale } = useI18n();
const { s3d, removeRecentProjectEntry, deleteProjectFileEntry } = useSim3dStore();
const currentVersion = pkg.version;
const fileInputRef = ref<HTMLInputElement | null>(null);
const missingFiles = ref<Record<string, boolean>>({});
const pendingDelete = ref<RecentProjectEntry | null>(null);
const deletingFile = ref(false);

async function refreshFileExistence() {
  const entries = s3d.recentProjects;
  const next: Record<string, boolean> = {};
  await Promise.all(
    entries.map(async (entry) => {
      if (entry.isSeeded) return;
      const exists = await checkWdrEntryExists(entry);
      if (!exists) {
        next[entry.projectId] = true;
      }
    })
  );
  missingFiles.value = next;
}

onMounted(() => {
  void refreshFileExistence();
});

watch(
  () => s3d.recentProjects,
  () => {
    void refreshFileExistence();
  }
);

function triggerOpenWdr() {
  if (isTauriRuntime()) {
    emit("open-dialog");
    return;
  }
  fileInputRef.value?.click();
}

function requestDeleteFile(entry: RecentProjectEntry) {
  if (entry.isSeeded || entry.filePath) return;
  pendingDelete.value = entry;
}

function cancelDeleteFile() {
  pendingDelete.value = null;
}

async function confirmDeleteFile() {
  const target = pendingDelete.value;
  if (!target || deletingFile.value) return;
  deletingFile.value = true;
  try {
    await deleteProjectFileEntry(target);
    pendingDelete.value = null;
  } finally {
    deletingFile.value = false;
  }
}

function handleFileInput(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  emit("open-file", file);
}

function modeLabel(activeModule: "well-drilling" | "well-control" | "well-completion"): string {
  if (activeModule === "well-control") return t("modules.well-control.title");
  if (activeModule === "well-completion") return t("modules.well-completion.title");
  return t("modules.well-drilling.title");
}

function formatUpdatedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(locale.value === "ar" ? "ar-DZ" : locale.value, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 16).replace("T", " ");
  }
}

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

        <input
          ref="fileInputRef"
          type="file"
          accept=".wdr,.json,application/json"
          class="hidden-file-input"
          @change="handleFileInput"
        />
        <button
          type="button"
          class="rail-cta"
          @click="triggerOpenWdr"
        >
          <FolderOpen :size="14" />
          <span class="rail-cta-lbl">{{ t("workspace.openFile") }}</span>
        </button>

        <button
          type="button"
          class="rail-cta"
          @click="emit('open-example')"
        >
          <BookOpen :size="14" />
          <span class="rail-cta-lbl">{{ t("hub.openExampleBtn") }}</span>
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
          <button
            v-for="mod in readyModules"
            :key="mod.id"
            type="button"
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
          </button>
        </div>
      </section>

      <!-- Recent & Saved Campaigns Table -->
      <section class="hub-section recent-section">
        <div class="sec-hdr">
          <h2>{{ t("hub.recentTitle") }}</h2>
          <button class="hdr-open-btn" @click="triggerOpenWdr">
            <FolderOpen :size="13" />
            <span>{{ t("workspace.openFile") }}</span>
          </button>
        </div>

        <div class="recent-box">
          <div class="recent-cols">
            <span>{{ t("hub.recentColName") }}</span>
            <span>{{ t("hub.recentColDepth") }}</span>
            <span>{{ t("hub.recentColMode") }}</span>
            <span>{{ t("hub.recentColUpdated") }}</span>
            <span class="col-actions">{{ t("hub.recentColActions") }}</span>
          </div>

          <div v-if="s3d.recentProjects.length > 0" class="recent-list" role="list">
            <div
              v-for="entry in s3d.recentProjects"
              :key="entry.projectId"
              class="recent-row"
              :class="{ missing: missingFiles[entry.projectId] }"
              role="listitem"
            >
              <button
                type="button"
                class="recent-row-main"
                :disabled="Boolean(missingFiles[entry.projectId])"
                @click="emit('open-project', entry.projectId)"
              >
                <div class="recent-name-cell">
                  <span class="recent-name">{{ entry.name }}</span>
                  <span v-if="entry.isSeeded" class="example-tag">{{ t("workspace.exampleBadge") }}</span>
                  <span v-if="missingFiles[entry.projectId]" class="missing-tag">
                    <AlertCircle :size="11" />
                    <span>{{ t("workspace.fileMissing") }}</span>
                  </span>
                </div>
                <span class="mono recent-depth">
                  {{ fmtDepth(entry.currentDepthM, s3d.unitSystem, 0) }} / {{ fmtDepth(entry.targetDepthM, s3d.unitSystem, 0) }}
                </span>
                <span class="recent-mode">{{ modeLabel(entry.activeModule) }}</span>
                <span class="mono recent-date">{{ formatUpdatedAt(entry.updatedAt) }}</span>
              </button>
              <div class="recent-row-actions">
                <button
                  type="button"
                  class="row-act-btn primary"
                  :disabled="Boolean(missingFiles[entry.projectId])"
                  :title="t('workspace.open')"
                  @click="emit('open-project', entry.projectId)"
                >
                  <Play :size="12" />
                  <span>{{ t("workspace.open") }}</span>
                </button>
                <button
                  type="button"
                  class="row-act-btn"
                  :title="t('hub.removeRecent')"
                  :aria-label="t('hub.removeRecent')"
                  @click="removeRecentProjectEntry(entry.projectId)"
                >
                  <X :size="12" />
                </button>
                <button
                  v-if="!entry.isSeeded && !entry.filePath"
                  type="button"
                  class="row-act-btn danger"
                  :title="t('hub.deleteProjectFile')"
                  :aria-label="t('hub.deleteProjectFile')"
                  @click="requestDeleteFile(entry)"
                >
                  <Trash2 :size="12" />
                </button>
              </div>
            </div>
          </div>

          <div v-else class="recent-empty">
            <FolderOpen :size="15" />
            <span>{{ t("hub.recentEmpty") }}</span>
            <button type="button" class="empty-open-btn" @click="triggerOpenWdr">
              {{ t("workspace.openFile") }}
            </button>
            <button type="button" class="empty-open-btn secondary" @click="emit('open-example')">
              {{ t("hub.openExampleBtn") }}
            </button>
          </div>
        </div>

        <!-- Delete File Confirmation Bar -->
        <div v-if="pendingDelete" class="delete-confirm-bar" role="alertdialog" aria-modal="false">
          <span class="delete-confirm-msg">
            {{ t("hub.deleteConfirmMsg", { name: pendingDelete.name }) }}
          </span>
          <div class="delete-confirm-actions">
            <button type="button" class="row-act-btn" @click="cancelDeleteFile">
              {{ t("workspace.cancel") }}
            </button>
            <button
              type="button"
              class="row-act-btn danger solid"
              :disabled="deletingFile"
              @click="confirmDeleteFile"
            >
              <Trash2 :size="12" />
              <span>{{ t("hub.deleteConfirmBtn") }}</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Upcoming Engineering Modules -->
      <section class="hub-section">
        <div class="sec-hdr">
          <h2>{{ t("hub.upcomingSection") }}</h2>
        </div>

        <div class="upcoming-grid">
          <button
            v-for="mod in upcomingModules"
            :key="mod.id"
            type="button"
            class="up-tile"
            @click="emit('select-module', mod.id)"
          >
            <component :is="iconFor(mod.icon)" :size="14" class="up-ico" />
            <span class="up-title">{{ t(mod.titleKey) }}</span>
            <span class="up-soon">{{ t("app.soonBadge") }}</span>
          </button>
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
  text-align: start;
  font-family: var(--font-sans);
  width: 100%;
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

.hidden-file-input {
  display: none;
}

.hdr-open-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-secondary);
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.7rem;
  font-weight: 600;
}

.hdr-open-btn:hover {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.recent-cols {
  display: grid;
  grid-template-columns: minmax(180px, 2fr) minmax(110px, 1fr) minmax(120px, 1.2fr) minmax(120px, 1fr) auto;
  gap: 10px;
  align-items: center;
  padding: 7px 12px;
  font-size: 0.69rem;
  font-weight: 700;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-elevated);
}

.col-actions {
  text-align: end;
}

.recent-list {
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.recent-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px 4px 4px;
  border-bottom: 1px solid var(--border-subtle);
  font-size: 0.74rem;
  color: var(--text-secondary);
  transition: background 0.12s ease;
}

.recent-row:last-child {
  border-bottom: none;
}

.recent-row:hover {
  background: var(--bg-elevated);
}

.recent-row.missing {
  opacity: 0.72;
}

.recent-row-main {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(160px, 2fr) minmax(105px, 1fr) minmax(110px, 1.2fr) minmax(110px, 1fr);
  gap: 10px;
  align-items: center;
  padding: 5px 8px;
  background: transparent;
  border: none;
  color: inherit;
  font-family: var(--font-sans);
  font-size: inherit;
  text-align: start;
  cursor: pointer;
}

.recent-row-main:disabled {
  cursor: not-allowed;
}

.recent-row-main:focus-visible,
.tpl-tile:focus-visible,
.up-tile:focus-visible,
.row-act-btn:focus-visible {
  outline: 2px solid var(--oil-gold);
  outline-offset: -2px;
}

.recent-name-cell {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.recent-name {
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.example-tag {
  font-size: 0.62rem;
  font-weight: 700;
  color: var(--info-cyan);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  padding: 1px 5px;
  flex-shrink: 0;
}

.missing-tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 0.62rem;
  font-weight: 700;
  color: var(--gas-red);
  border: 1px solid var(--gas-red);
  border-radius: var(--radius-xs);
  padding: 1px 5px;
  flex-shrink: 0;
}

.recent-depth,
.recent-date {
  font-size: 0.71rem;
  color: var(--text-secondary);
}

.recent-mode {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.recent-row-actions {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.row-act-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-primary);
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.69rem;
  font-weight: 700;
}

.row-act-btn.primary:hover {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.row-act-btn.danger:hover {
  border-color: var(--gas-red);
  color: var(--gas-red);
}

.row-act-btn.danger.solid {
  background: var(--gas-red);
  border-color: var(--gas-red);
  color: #ffffff;
}

.row-act-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.delete-confirm-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--gas-red);
  background: var(--bg-elevated);
  font-size: 0.73rem;
  color: var(--text-primary);
}

.delete-confirm-msg {
  font-weight: 600;
}

.delete-confirm-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.empty-open-btn.secondary {
  border-color: var(--border-strong);
  color: var(--text-secondary);
}

.empty-open-btn {
  padding: 4px 10px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--oil-gold);
  background: transparent;
  color: var(--oil-gold);
  font-family: var(--font-sans);
  font-size: 0.71rem;
  font-weight: 700;
}

@media (max-width: 960px) {
  .recent-cols {
    grid-template-columns: minmax(140px, 1.8fr) minmax(95px, 1fr) auto;
  }

  .recent-row-main {
    grid-template-columns: minmax(140px, 1.8fr) minmax(95px, 1fr);
  }

  .recent-cols span:nth-child(3),
  .recent-cols span:nth-child(4),
  .recent-mode,
  .recent-date {
    display: none;
  }
}

.recent-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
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
  font-family: var(--font-sans);
  font-size: 0.73rem;
  text-align: start;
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
