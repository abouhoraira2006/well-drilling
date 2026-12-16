<script setup lang="ts">
import { computed } from "vue";
import { useSim3dStore } from "../stores/sim3dStore";

const { s3d, st, currentStepIndex, isCompleted, isNotStarted } = useSim3dStore();

const hasAlert = computed(() =>
  Boolean(st.value?.guided_hint_ar || st.value?.blowout_reason_ar)
);

const statusBannerText = computed(() => {
  if (st.value?.blowout_reason_ar) {
    return `${st.value.blowout_reason_ar} — اضغط «🛡️ الضبط الآمن (Reset to Default)» لاستعادة السيطرة.`;
  }
  if (st.value?.guided_hint_ar) return st.value.guided_hint_ar;
  if (!s3d.isRunning) {
    if (isCompleted.value) {
      return "✅ انتهت العملية بنجاح — تم إتمام حفر وتغليف البئر بالكامل (3,500 م).";
    }
    if (isNotStarted.value) {
      return "⏸️ لم تبدأ العملية بعد — اضغط «▶ تشغيل تلقائي» أو «▶ يدوي» لبدء الحفر.";
    }
    return "⏸️ العملية متوقفة مؤقتاً — اضغط تشغيل للمتابعة.";
  }
  return (
    s3d.narrationAr ||
    (s3d.primaryModule === "drilling"
      ? "جاري الحفر في البئر..."
      : "وضع السيطرة على البئر (IWCF) نشط — راقب Flow Out و Pit Gain وأغلق الـ BOP عند حدوث تدفق.")
  );
});
</script>

<template>
  <footer class="guided-footer" :class="{ alert: hasAlert, paused: !s3d.isRunning && !hasAlert }">
    <span class="step-tag mono">المرحلة {{ currentStepIndex + 1 }} من 8</span>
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
  background: rgba(239, 68, 68, 0.22);
  border-top-color: var(--gas-red);
  color: #fecaca;
  font-weight: 700;
}

.step-tag {
  background: rgba(11, 17, 32, 0.75);
  border: 1px solid var(--border-subtle);
  padding: 2px 8px;
  border-radius: 5px;
  font-size: 0.7rem;
  color: var(--oil-gold);
  flex-shrink: 0;
}
</style>
