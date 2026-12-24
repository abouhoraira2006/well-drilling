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

<style scoped src="./homehub.css"></style>
