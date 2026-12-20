<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useSim3dStore } from "../stores/sim3dStore";

const { t } = useI18n();
const { s3d, st, currentStepIndex, isCompleted, isNotStarted } = useSim3dStore();

const hasAlert = computed(() =>
  Boolean(st.value?.guided_hint_ar || st.value?.blowout_reason_ar)
);

const statusBannerText = computed(() => {
  if (st.value?.blowout_reason_ar) {
    return `${st.value.blowout_reason_ar} — ${t("footer.blowoutAction")}`;
  }
  if (st.value?.guided_hint_ar) return st.value.guided_hint_ar;
  if (!s3d.isRunning) {
    if (isCompleted.value) {
      return t("footer.completed");
    }
    if (isNotStarted.value) {
      return t("footer.notStarted");
    }
    return t("footer.paused");
  }
  return (
    s3d.narrationAr ||
    (s3d.primaryModule === "drilling"
      ? t("footer.drillingActive")
      : t("footer.wcActive"))
  );
});
</script>

<template>
  <footer class="guided-footer" :class="{ alert: hasAlert, paused: !s3d.isRunning && !hasAlert }">
    <span class="step-tag mono">{{ t("footer.stageOf", { current: currentStepIndex + 1, total: 8 }) }}</span>
    <span class="guide-msg">{{ statusBannerText }}</span>
  </footer>
</template>

<style scoped>
.guided-footer {
  background: var(--bg-panel);
  border-top: 1px solid var(--border-subtle);
  padding: 6px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 0.78rem;
  color: var(--safe-emerald);
  flex-shrink: 0;
}

.guided-footer.alert {
  background: var(--alert-banner-bg);
  border-top-color: var(--status-danger);
  color: var(--alert-banner-text);
  font-weight: 700;
}

.step-tag {
  background: var(--bg-panel-elevated);
  border: 1px solid var(--border-subtle);
  padding: 2px 8px;
  border-radius: 5px;
  font-size: 0.7rem;
  color: var(--accent-primary);
  flex-shrink: 0;
}
</style>
