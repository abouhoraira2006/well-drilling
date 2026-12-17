<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { History, X } from "lucide-vue-next";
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

defineProps<{
  buttonLabel?: string;
}>();

const { t } = useI18n();
const showModal = ref(false);
const currentVersion = pkg.version;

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
            <div>
              <h3>{{ t("changelog.modalTitle") }}</h3>
              <p class="cl-sub ltr-inline">
                {{ t("changelog.installedVer") }} <strong>v{{ currentVersion }}</strong>
              </p>
            </div>
            <button class="cl-close" @click="showModal = false">
              <X :size="16" />
            </button>
          </div>

          <div class="cl-body" dir="ltr">
            <div
              v-for="entry in parsedVersions"
              :key="entry.version"
              class="cl-version-card"
              :class="{ current: entry.version === currentVersion }"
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

.cl-body {
  padding: 16px 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  text-align: left;
}

.cl-version-card {
  background: #111827;
  border: 1px solid #1e293b;
  border-radius: 10px;
  padding: 14px 16px;
}

.cl-version-card.current {
  border-color: rgba(16, 185, 129, 0.55);
  box-shadow: 0 0 0 1px rgba(16, 185, 129, 0.15);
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
  margin-top: 10px;
}

.cl-type-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 0.7rem;
  font-weight: 800;
  text-transform: uppercase;
  margin-bottom: 6px;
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
  color: #cbd5e1;
  font-size: 0.81rem;
  line-height: 1.65;
}

.cl-list li + li {
  margin-top: 6px;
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
