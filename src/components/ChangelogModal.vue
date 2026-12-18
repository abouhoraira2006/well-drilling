<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { History, Sparkles, X } from "lucide-vue-next";
import changelogRaw from "../../meta/CHANGELOG.md?raw";
import { renderInlineMarkdown } from "../utils/markdown";
import pkg from "../../package.json";

interface ChangeGroup {
  type: "Added" | "Changed" | "Fixed" | string;
  items: string[];
}

interface VersionEntry {
  version: string;
  date: string;
  groups: ChangeGroup[];
}

const props = defineProps<{
  buttonLabel?: string;
  autoShowOnUpdate?: boolean;
}>();

const { t } = useI18n();
const showModal = ref(false);
const currentVersion = pkg.version;

onMounted(() => {
  if (!props.autoShowOnUpdate || typeof window === "undefined") return;
  try {
    const prev = window.localStorage.getItem("wd_last_seen_version");
    if (prev && prev !== currentVersion) {
      showModal.value = true;
    }
    window.localStorage.setItem("wd_last_seen_version", currentVersion);
  } catch {
    // ignore storage errors
  }
});

const parsedVersions = computed<VersionEntry[]>(() => {
  const entries: VersionEntry[] = [];
  // Strip HTML comments (e.g. template comment) before parsing
  const cleaned = changelogRaw.replace(/<!--[\s\S]*?-->/g, "");
  const lines = cleaned.split(/\r?\n/);
  let current: VersionEntry | null = null;
  let currentGroup: ChangeGroup | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const verMatch = line.match(/^##\s+\[([^\]]+)\]\s*(?:-\s*(.+))?$/);
    if (verMatch) {
      current = {
        version: verMatch[1],
        date: verMatch[2] ?? "",
        groups: [],
      };
      entries.push(current);
      currentGroup = null;
      continue;
    }

    const grpMatch = line.match(/^###\s+(.+)$/);
    if (grpMatch && current) {
      currentGroup = { type: grpMatch[1].trim(), items: [] };
      current.groups.push(currentGroup);
      continue;
    }

    if (line.startsWith("- ") && currentGroup) {
      currentGroup.items.push(line.slice(2).trim());
    }
  }

  return entries;
});

const latestVisibleEntries = computed<VersionEntry[]>(() => {
  const nonEmpty = parsedVersions.value.filter((e) => e.groups.length > 0);
  const exact = nonEmpty.find((e) => e.version === currentVersion);
  if (exact) return [exact];
  return nonEmpty.length > 0 ? [nonEmpty[0]] : [];
});

function badgeClass(type: string): string {
  const t = type.toLowerCase();
  if (t.includes("add")) return "added";
  if (t.includes("fix")) return "fixed";
  return "changed";
}
</script>

<template>
  <div class="cl-wrap">
    <button
      v-if="!autoShowOnUpdate"
      class="ver-badge"
      title="سجل التحديثات (What's New)"
      @click="showModal = true"
    >
      <History :size="14" />
      <span>{{ buttonLabel ?? `v${currentVersion}` }}</span>
    </button>

    <Teleport to="body">
      <div
        v-if="showModal"
        class="cl-backdrop"
        @click.self="showModal = false"
      >
        <div class="cl-modal">
          <div class="cl-hdr">
            <div class="cl-hdr-title">
              <div class="cl-hdr-ico">
                <Sparkles :size="18" />
              </div>
              <div>
                <h3>{{ t("changelog.modalTitle") }}</h3>
                <p class="cl-sub ltr-inline">
                  {{ t("changelog.installedVer") }} <strong>v{{ currentVersion }}</strong>
                </p>
              </div>
            </div>
            <button class="cl-close" @click="showModal = false">
              <X :size="16" />
            </button>
          </div>

          <div class="cl-body" dir="ltr">
            <div
              v-for="entry in latestVisibleEntries"
              :key="entry.version"
              class="cl-version-card current"
            >
              <div class="cl-ver-top">
                <div class="cl-ver-left">
                  <span class="cl-ver-tag mono">v{{ entry.version }}</span>
                  <span
                    v-if="entry.version === currentVersion"
                    class="cl-current-pill mono"
                  >
                    {{ t("changelog.currentBadge") }}
                  </span>
                </div>
                <span v-if="entry.date" class="cl-ver-date mono">
                  {{ entry.date }}
                </span>
              </div>

              <div
                v-for="grp in entry.groups"
                :key="grp.type"
                class="cl-group"
              >
                <span class="cl-type-pill" :class="badgeClass(grp.type)">
                  {{ grp.type }}
                </span>
                <ul class="cl-list">
                  <li
                    v-for="(item, idx) in grp.items"
                    :key="idx"
                    v-html="renderInlineMarkdown(item)"
                  ></li>
                </ul>
              </div>
            </div>
          </div>

          <div class="cl-footer">
            <button class="cl-btn close" @click="showModal = false">
              {{ t("changelog.close") }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.cl-wrap {
  display: inline-flex;
  align-items: center;
}

.ver-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(245, 158, 11, 0.14);
  color: #f59e0b;
  border: 1px solid rgba(245, 158, 11, 0.4);
  border-radius: 8px;
  padding: 7px 14px;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s ease;
}

.ver-badge:hover {
  background: rgba(245, 158, 11, 0.24);
  border-color: #f59e0b;
}

.cl-backdrop {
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

.cl-modal {
  width: min(740px, 100%);
  max-height: 85vh;
  background: #0b1120;
  border: 1px solid #334155;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
}

.cl-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  background: #151f32;
  border-bottom: 1px solid #1e293b;
}

.cl-hdr h3 {
  margin: 0;
  font-size: 0.96rem;
  color: #f8fafc;
}

.cl-sub {
  margin: 2px 0 0;
  font-size: 0.75rem;
  color: #94a3b8;
}

.cl-sub strong {
  color: #10b981;
}

.cl-close {
  background: transparent;
  border: none;
  color: #94a3b8;
  cursor: pointer;
}

.cl-hdr-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.cl-hdr-ico {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: #f59e0b;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.cl-body {
  padding: 18px 22px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  text-align: left;
}

.cl-version-card {
  background: #0b1120;
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 12px;
  padding: 16px 18px;
}

.cl-version-card.current {
  border-color: rgba(16, 185, 129, 0.45);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
}

.cl-ver-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #1e293b;
  padding-bottom: 8px;
  margin-bottom: 10px;
}

.cl-ver-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cl-ver-tag {
  font-size: 0.92rem;
  font-weight: 800;
  color: #f59e0b;
}

.cl-current-pill {
  background: rgba(16, 185, 129, 0.18);
  color: #34d399;
  border: 1px solid rgba(16, 185, 129, 0.45);
  border-radius: 999px;
  padding: 1px 8px;
  font-size: 0.66rem;
  font-weight: 800;
  text-transform: uppercase;
}

.cl-ver-date {
  font-size: 0.75rem;
  color: #94a3b8;
}

.cl-group {
  margin-top: 12px;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 10px;
  padding: 12px 14px;
}

.cl-type-pill {
  display: inline-block;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 800;
  text-transform: uppercase;
  margin-bottom: 8px;
}

.cl-type-pill.added {
  background: rgba(16, 185, 129, 0.16);
  color: #34d399;
  border: 1px solid rgba(16, 185, 129, 0.35);
}

.cl-type-pill.changed {
  background: rgba(245, 158, 11, 0.16);
  color: #fbbf24;
  border: 1px solid rgba(245, 158, 11, 0.35);
}

.cl-type-pill.fixed {
  background: rgba(56, 189, 248, 0.16);
  color: #7dd3fc;
  border: 1px solid rgba(56, 189, 248, 0.35);
}

.cl-list {
  margin: 0;
  padding-left: 18px;
  color: #e2e8f0;
  font-size: 0.85rem;
  line-height: 1.72;
}

.cl-list li + li {
  margin-top: 8px;
}

.cl-list :deep(strong) {
  color: #f8fafc;
  font-weight: 700;
}

.cl-list :deep(code) {
  background: rgba(148, 163, 184, 0.14);
  color: #fcd34d;
  padding: 1px 5px;
  border-radius: 4px;
  font-family: "JetBrains Mono", monospace;
  font-size: 0.76rem;
}

.cl-footer {
  display: flex;
  justify-content: flex-end;
  padding: 12px 18px;
  background: #111827;
  border-top: 1px solid #1e293b;
}

.cl-btn {
  padding: 8px 16px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 0.78rem;
  cursor: pointer;
  border: none;
}

.cl-btn.close {
  background: #1e293b;
  color: #e2e8f0;
}
</style>
