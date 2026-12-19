<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Printer,
  RotateCcw,
  ShieldAlert,
  X,
} from "lucide-vue-next";
import { useSim3dStore } from "../stores/sim3dStore";
import { fmtDepth } from "../utils/units";

const { t } = useI18n();
const { s3d, st, isBlowout, isCompleted, restartCampaignFromScratch } = useSim3dStore();

const statusLabel = computed(() => {
  if (isBlowout.value) return t("report.statusFail");
  if (isCompleted.value) return t("report.statusDone");
  return t("report.statusRunning");
});

const statusClass = computed(() => {
  if (isBlowout.value) return "fail";
  if (isCompleted.value) return "done";
  return "run";
});

function formatTime(sec: number): string {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(Math.floor(sec % 60)).padStart(2, "0");
  return `${m}:${s}`;
}

function printReport() {
  window.print();
}

function exportCsv() {
  const rows = [
    ["Time(s)", "Depth(m)", "Type", "Title", "Detail"],
    ...s3d.campaignLog.map((e) => [
      String(e.timeSec),
      String(e.depthM),
      e.kind,
      `"${e.title.replace(/"/g, '""')}"`,
      `"${e.detail.replace(/"/g, '""')}"`,
    ]),
  ];
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `well-campaign-report-${Math.round(st.value?.tvd_m ?? 0)}m.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="s3d.reportModalOpen"
      class="rep-backdrop"
      @click.self="s3d.reportModalOpen = false"
    >
      <div class="rep-modal">
        <div class="rep-hdr">
          <div class="rep-title">
            <div class="rep-ico">
              <FileText :size="18" />
            </div>
            <div>
              <h3>{{ t("report.title") }}</h3>
              <p>{{ t("report.subtitle") }}</p>
            </div>
          </div>
          <button class="rep-close" @click="s3d.reportModalOpen = false">
            <X :size="16" />
          </button>
        </div>

        <div class="rep-body">
          <!-- Executive Summary -->
          <div class="rep-summary">
            <div class="sum-card status" :class="statusClass">
              <ShieldAlert v-if="isBlowout" :size="18" />
              <CheckCircle2 v-else :size="18" />
              <strong>{{ statusLabel }}</strong>
            </div>
            <div class="sum-card">
              <span>{{ t("report.finalDepth") }}</span>
              <strong class="mono">{{ fmtDepth(st?.tvd_m ?? 50, s3d.unitSystem, 0) }}</strong>
            </div>
            <div class="sum-card">
              <span>{{ t("report.elapsed") }}</span>
              <strong class="mono">{{ formatTime(s3d.autoBuildElapsedSec) }}</strong>
            </div>
            <div class="sum-card">
              <span>{{ t("report.hazards") }}</span>
              <strong class="mono">{{ s3d.hazardCount }} / {{ s3d.mitigatedCount }}</strong>
            </div>
            <div class="sum-card">
              <span>{{ t("report.bitSwaps") }}</span>
              <strong class="mono">{{ s3d.bitSwapCount }}</strong>
            </div>
          </div>

          <!-- Chronological Log -->
          <div v-if="s3d.campaignLog.length === 0" class="rep-empty">
            {{ t("report.empty") }}
          </div>
          <div v-else class="rep-table-wrap">
            <table class="rep-table">
              <thead>
                <tr>
                  <th>{{ t("report.colTime") }}</th>
                  <th>{{ t("report.colDepth") }}</th>
                  <th>{{ t("report.colEvent") }}</th>
                  <th>{{ t("report.colDetail") }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="entry in s3d.campaignLog" :key="entry.id" :class="entry.kind">
                  <td class="mono ltr-inline">{{ formatTime(entry.timeSec) }}</td>
                  <td class="mono ltr-inline">{{ fmtDepth(entry.depthM, s3d.unitSystem, 0) }}</td>
                  <td class="ev-cell">
                    <span class="ev-badge" :class="entry.kind">
                      <AlertTriangle v-if="entry.kind === 'hazard' || entry.kind === 'blowout'" :size="12" />
                      {{ entry.title }}
                    </span>
                  </td>
                  <td>{{ entry.detail }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="rep-footer">
          <div class="rep-actions">
            <button class="rep-btn primary" @click="printReport">
              <Printer :size="14" />
              <span>{{ t("report.printBtn") }}</span>
            </button>
            <button class="rep-btn" :disabled="s3d.campaignLog.length === 0" @click="exportCsv">
              <Download :size="14" />
              <span>{{ t("report.csvBtn") }}</span>
            </button>
          </div>
          <div class="rep-actions">
            <button class="rep-btn" @click="restartCampaignFromScratch">
              <RotateCcw :size="14" />
              <span>{{ t("controls.restartFromScratch") }}</span>
            </button>
            <button class="rep-btn" @click="s3d.reportModalOpen = false">
              {{ t("report.closeBtn") }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.rep-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.78);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 95;
  padding: 16px;
}

.rep-modal {
  width: min(820px, 100%);
  max-height: 86vh;
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}

.rep-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-subtle);
}

.rep-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.rep-ico {
  width: 36px;
  height: 36px;
  border-radius: 9px;
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: var(--oil-gold);
  display: grid;
  place-items: center;
}

.rep-title h3 {
  margin: 0;
  font-size: 0.98rem;
  color: var(--text-primary);
}

.rep-title p {
  margin: 2px 0 0;
  font-size: 0.74rem;
  color: var(--text-muted);
}

.rep-close {
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
}

.rep-body {
  padding: 16px 18px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.rep-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 8px;
}

.sum-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 9px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.sum-card span {
  font-size: 0.68rem;
  color: var(--text-muted);
}

.sum-card strong {
  font-size: 0.9rem;
  color: var(--text-primary);
}

.sum-card.status {
  flex-direction: row;
  align-items: center;
  gap: 8px;
}

.sum-card.status.done {
  border-color: var(--safe-emerald);
  color: var(--safe-emerald);
}

.sum-card.status.fail {
  border-color: var(--gas-red);
  color: var(--gas-red);
}

.sum-card.status.run {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.rep-empty {
  text-align: center;
  padding: 28px;
  color: var(--text-muted);
  font-size: 0.84rem;
}

.rep-table-wrap {
  border: 1px solid var(--border-subtle);
  border-radius: 9px;
  overflow: auto;
}

.rep-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.76rem;
}

.rep-table th,
.rep-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border-subtle);
  text-align: start;
  color: var(--text-secondary);
}

.rep-table th {
  background: var(--bg-secondary);
  color: var(--text-primary);
  font-weight: 700;
}

.ev-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 700;
}

.ev-badge.milestone {
  background: rgba(6, 182, 212, 0.14);
  color: var(--info-cyan);
}

.ev-badge.hazard,
.ev-badge.blowout {
  background: rgba(239, 68, 68, 0.16);
  color: var(--gas-red);
}

.ev-badge.mitigation,
.ev-badge.complete {
  background: rgba(16, 185, 129, 0.16);
  color: var(--safe-emerald);
}

.rep-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 18px;
  background: var(--bg-secondary);
  border-top: 1px solid var(--border-subtle);
}

.rep-actions {
  display: flex;
  gap: 8px;
}

.rep-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-elevated);
  color: var(--text-primary);
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
}

.rep-btn.primary {
  background: var(--oil-gold);
  border-color: var(--oil-gold);
  color: #0b1120;
}

@media print {
  .rep-footer,
  .rep-close {
    display: none !important;
  }
}
</style>
