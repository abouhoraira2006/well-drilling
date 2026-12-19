<script setup lang="ts">
import { markRaw, onMounted, ref, shallowRef, toRaw } from "vue";
import { useI18n } from "vue-i18n";
import { Download, ExternalLink, Loader2, RefreshCw, X } from "lucide-vue-next";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { openUrl } from "@tauri-apps/plugin-opener";
import pkg from "../../package.json";

const props = defineProps<{ autoCheck?: boolean }>();

const { t } = useI18n();
const isTauri =
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

const currentVersion = pkg.version;
const checking = ref(false);
const installing = ref(false);
const showModal = ref(false);
const pendingUpdate = shallowRef<Update | null>(null);
const availableVersion = ref("");
const releaseNotes = ref("");
const renderedNotesHtml = ref("");
const statusMsg = ref<string | null>(null);
const statusKind = ref<"ok" | "err" | "info">("info");
const installError = ref<string | null>(null);

const downloadedBytes = ref(0);
const totalBytes = ref(0);
const progressPct = ref(0);

function formatMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(2);
}

async function checkForUpdates(silent = false) {
  if (!isTauri) {
    if (!silent) {
      statusKind.value = "info";
      statusMsg.value = t("updater.browserOnly");
      setTimeout(() => (statusMsg.value = null), 3500);
    }
    return;
  }

  checking.value = true;
  if (!silent) statusMsg.value = null;

  try {
    const update = await check();
    if (update) {
      pendingUpdate.value = markRaw(update);
      availableVersion.value = update.version;
      releaseNotes.value = update.body || "Performance improvements and bug fixes.";
      const { renderMarkdownDocument } = await import("../utils/markdown");
      renderedNotesHtml.value = renderMarkdownDocument(releaseNotes.value);
      installError.value = null;
      showModal.value = true;
    } else if (!silent) {
      statusKind.value = "ok";
      statusMsg.value = t("updater.upToDate", { version: currentVersion });
      setTimeout(() => (statusMsg.value = null), 3500);
    }
  } catch (err) {
    if (!silent) {
      statusKind.value = "err";
      statusMsg.value = t("updater.offlineErr");
      setTimeout(() => (statusMsg.value = null), 4500);
    }
    console.warn("Updater check failed:", err);
  } finally {
    checking.value = false;
  }
}

async function installUpdate() {
  const rawUpdate = pendingUpdate.value ? toRaw(pendingUpdate.value) : null;
  if (!rawUpdate || installing.value) return;
  installing.value = true;
  installError.value = null;
  downloadedBytes.value = 0;
  totalBytes.value = 0;
  progressPct.value = 0;

  try {
    await rawUpdate.downloadAndInstall((event) => {
      if (event.event === "Started") {
        totalBytes.value = event.data.contentLength ?? 0;
      } else if (event.event === "Progress") {
        downloadedBytes.value += event.data.chunkLength;
        if (totalBytes.value > 0) {
          progressPct.value = Math.min(
            100,
            Math.round((downloadedBytes.value / totalBytes.value) * 100)
          );
        }
      } else if (event.event === "Finished") {
        progressPct.value = 100;
      }
    });
    await relaunch();
  } catch (err) {
    installing.value = false;
    statusKind.value = "err";
    statusMsg.value = t("updater.installErr");
    const detail = err instanceof Error ? err.message : String(err);
    installError.value = detail
      ? `${t("updater.installErr")} (${detail})`
      : t("updater.installErr");
    console.error("Update install failed:", err);
  }
}

async function openManualDownload() {
  const url = "https://github.com/abouhoraira2006/well-drilling/releases/latest";
  try {
    if (isTauri) {
      await openUrl(url);
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

onMounted(() => {
  if (isTauri && props.autoCheck) {
    setTimeout(() => {
      void checkForUpdates(true);
    }, 2500);
  }
});
</script>

<template>
  <div class="updater-wrap">
    <template v-if="!autoCheck">
      <button
        class="upd-check-btn"
        :disabled="checking"
        :title="t('updater.checkBtn')"
        @click="checkForUpdates(false)"
      >
        <span v-if="checking" class="ico-row"><Loader2 :size="14" class="spin" /> {{ t("updater.checking") }}</span>
        <span v-else class="ico-row"><RefreshCw :size="14" /> {{ t("updater.checkBtn") }}</span>
      </button>

      <span v-if="statusMsg" class="upd-toast" :class="statusKind">
        {{ statusMsg }}
      </span>
    </template>

    <Teleport to="body">
      <div v-if="showModal && pendingUpdate" class="upd-backdrop">
        <div class="upd-modal">
          <div class="upd-hdr">
            <div>
              <h3>{{ t("updater.modalTitle") }}</h3>
              <p class="upd-ver mono ltr-inline">
                v{{ currentVersion }} → v{{ availableVersion }}
              </p>
            </div>
            <button
              v-if="!installing"
              class="upd-close"
              @click="showModal = false"
            >
              <X :size="16" />
            </button>
          </div>

          <div class="upd-body">
            <p class="upd-label">{{ t("updater.releaseNotes") }}</p>
            <div
              class="upd-notes md-content"
              dir="ltr"
              v-html="renderedNotesHtml"
            ></div>

            <div v-if="installing" class="upd-progress-box">
              <div class="upd-progress-meta mono ltr-inline">
                <span>{{ t("updater.downloading") }}</span>
                <span>
                  {{ progressPct }}%
                  <template v-if="totalBytes > 0">
                    ({{ formatMb(downloadedBytes) }} / {{ formatMb(totalBytes) }} MB)
                  </template>
                </span>
              </div>
              <div class="upd-progress-track">
                <div
                  class="upd-progress-fill"
                  :style="{ width: `${progressPct}%` }"
                ></div>
              </div>
            </div>
            <div v-if="installError" class="upd-error-box">
              {{ installError }}
            </div>
          </div>

          <div class="upd-actions">
            <button
              class="upd-btn primary ico-row-center"
              :disabled="installing"
              @click="installUpdate"
            >
              <Download v-if="!installing" :size="15" />
              <Loader2 v-else :size="15" class="spin" />
              <span>{{ installing ? t("updater.updating") : t("updater.updateNow") }}</span>
            </button>
            <button
              v-if="installError"
              class="upd-btn manual ico-row-center"
              :disabled="installing"
              @click="openManualDownload"
            >
              <ExternalLink :size="14" />
              <span>{{ t("updater.downloadManual") }}</span>
            </button>
            <button
              class="upd-btn secondary"
              :disabled="installing"
              @click="showModal = false"
            >
              {{ t("updater.later") }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.updater-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.upd-check-btn {
  background: var(--bg-elevated);
  color: var(--text-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 7px 14px;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}

.upd-check-btn:hover:not(:disabled) {
  border-color: #f59e0b;
  color: #f59e0b;
}

.upd-check-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.upd-toast {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 6px 12px;
  font-size: 0.74rem;
  white-space: nowrap;
}

.upd-toast.ok {
  border-color: #10b981;
  color: #34d399;
}

.upd-toast.err {
  border-color: #ef4444;
  color: #fca5a5;
}

.upd-toast.info {
  border-color: #f59e0b;
  color: #fcd34d;
}

.upd-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.78);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 90;
  padding: 16px;
}

.upd-modal {
  width: min(540px, 100%);
  background: var(--bg-primary);
  border: 1px solid var(--oil-gold);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}

.upd-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-subtle);
}

.upd-hdr h3 {
  margin: 0;
  font-size: 0.95rem;
  color: var(--text-primary);
}

.upd-ver {
  margin: 3px 0 0;
  font-size: 0.8rem;
  color: #10b981;
  font-weight: 700;
}

.upd-close {
  background: transparent;
  border: none;
  color: #94a3b8;
  font-size: 1rem;
  cursor: pointer;
}

.upd-body {
  padding: 16px 18px;
}

.upd-label {
  margin: 0 0 8px;
  font-size: 0.78rem;
  color: #94a3b8;
  font-weight: 700;
}

.upd-notes {
  margin: 0;
  padding: 12px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  color: var(--text-secondary);
  font-family: "JetBrains Mono", monospace;
  font-size: 0.75rem;
  line-height: 1.55;
  max-height: 220px;
  overflow-y: auto;
  white-space: pre-wrap;
  direction: ltr;
  text-align: left;
}

.upd-progress-box {
  margin-top: 14px;
}

.upd-progress-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  color: #fcd34d;
  margin-bottom: 6px;
}

.upd-progress-track {
  height: 8px;
  background: #1e293b;
  border-radius: 999px;
  overflow: hidden;
}

.upd-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #f59e0b, #10b981);
  transition: width 0.15s ease;
}

.upd-error-box {
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.45);
  color: #fecaca;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 0.76rem;
  line-height: 1.45;
  word-break: break-word;
}

.upd-actions {
  display: flex;
  gap: 10px;
  padding: 12px 18px;
  background: #111827;
  border-top: 1px solid #1e293b;
}

.upd-btn {
  flex: 1;
  padding: 9px 14px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 0.82rem;
  cursor: pointer;
  border: none;
}

.upd-btn.primary {
  background: #10b981;
  color: #052e16;
}

.upd-btn.manual {
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid #f59e0b;
  color: #f59e0b;
}

.upd-btn.secondary {
  background: #1e293b;
  color: #cbd5e1;
}

.upd-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.ico-row,
.ico-row-center {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.ico-row-center {
  justify-content: center;
}

.spin {
  animation: upd-spin 1s linear infinite;
}

@keyframes upd-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
