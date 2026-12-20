<script setup lang="ts">
import { ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { Download, Save, X } from "lucide-vue-next";
import { isTauriRuntime } from "../core/workspaceStorage";
import { useSim3dStore } from "../stores/sim3dStore";

const { t } = useI18n();
const { s3d, saveProjectAs } = useSim3dStore();

const projectName = ref("");
const downloadCopy = ref(true);
const saving = ref(false);

watch(
  () => s3d.saveAsModalOpen,
  (open) => {
    if (open) {
      projectName.value = s3d.currentProjectName;
      downloadCopy.value = true;
    }
  }
);

function close() {
  s3d.saveAsModalOpen = false;
}

async function submit() {
  if (!projectName.value.trim() || saving.value) return;
  saving.value = true;
  try {
    await saveProjectAs(projectName.value.trim(), downloadCopy.value);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="s3d.saveAsModalOpen" class="save-backdrop" @click.self="close">
      <div class="save-dialog" role="dialog" aria-modal="true">
        <header class="save-hdr">
          <div class="save-hdr-title">
            <Save :size="15" />
            <h3>{{ t("workspace.saveAsTitle") }}</h3>
          </div>
          <button class="save-close" :title="t('workspace.cancel')" @click="close">
            <X :size="15" />
          </button>
        </header>

        <form class="save-body" @submit.prevent="submit">
          <label class="save-field">
            <span>{{ t("workspace.projectNameLabel") }}</span>
            <input
              v-model="projectName"
              type="text"
              class="save-input"
              :placeholder="t('workspace.projectNamePlaceholder')"
              maxlength="80"
              autofocus
            />
          </label>

          <label class="save-check">
            <input v-model="downloadCopy" type="checkbox" />
            <Download :size="13" />
            <span>{{
              isTauriRuntime()
                ? t("workspace.chooseSaveLocationLabel")
                : t("workspace.exportFileLabel")
            }}</span>
          </label>

          <p class="save-hint">
            {{ t("workspace.saveAsHint") }}
          </p>

          <footer class="save-foot">
            <button type="button" class="save-btn secondary" @click="close">
              {{ t("workspace.cancel") }}
            </button>
            <button
              type="submit"
              class="save-btn primary"
              :disabled="!projectName.trim() || saving"
            >
              <Save :size="13" />
              <span>{{ t("workspace.saveAsConfirm") }}</span>
            </button>
          </footer>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.save-backdrop {
  position: fixed;
  inset: 0;
  z-index: 120;
  background: rgba(0, 0, 0, 0.58);
  display: grid;
  place-items: center;
  padding: 16px;
}

.save-dialog {
  width: min(440px, 100%);
  background: var(--bg-secondary);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.save-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-elevated);
}

.save-hdr-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--oil-gold);
}

.save-hdr h3 {
  margin: 0;
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--text-primary);
}

.save-close {
  background: transparent;
  border: 1px solid transparent;
  color: var(--text-muted);
  padding: 3px;
  border-radius: var(--radius-xs);
  display: grid;
  place-items: center;
}

.save-close:hover {
  color: var(--text-primary);
  border-color: var(--border-subtle);
}

.save-body {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.save-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.save-input {
  background: var(--bg-primary);
  border: 1px solid var(--border-strong);
  color: var(--text-primary);
  border-radius: var(--radius-sm);
  padding: 7px 10px;
  font-family: var(--font-sans);
  font-size: 0.82rem;
}

.save-input:focus {
  border-color: var(--oil-gold);
  outline: none;
}

.save-check {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.75rem;
  color: var(--text-secondary);
  cursor: pointer;
}

.save-hint {
  margin: 0;
  font-size: 0.7rem;
  line-height: 1.4;
  color: var(--text-muted);
}

.save-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 4px;
  border-top: 1px solid var(--border-subtle);
}

.save-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  font-family: var(--font-sans);
  font-size: 0.75rem;
  font-weight: 700;
  border: 1px solid var(--border-subtle);
}

.save-btn.secondary {
  background: var(--bg-primary);
  color: var(--text-secondary);
}

.save-btn.secondary:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.save-btn.primary {
  background: var(--oil-gold);
  border-color: var(--oil-gold);
  color: var(--bg-canvas);
}

.save-btn.primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
