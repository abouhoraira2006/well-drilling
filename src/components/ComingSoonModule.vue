<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { ArrowLeft, ArrowRight, Clock, Layers } from "lucide-vue-next";
import type { SuiteModuleMeta } from "../modules/registry";
import { WELL_COMPLETION_MODULE } from "../modules/well-completion";
import { WELL_TESTING_MODULE } from "../modules/well-testing";
import { RESERVOIR_SIM_MODULE } from "../modules/reservoir-sim";
import { SANDBOX_MODULE } from "../modules/sandbox";

const props = defineProps<{
  module: SuiteModuleMeta;
}>();

const emit = defineEmits<{
  (e: "back"): void;
}>();

const { t, locale } = useI18n();

const features = computed(() => {
  switch (props.module.id) {
    case "well-completion":
      return WELL_COMPLETION_MODULE.plannedFeatures;
    case "well-testing":
      return WELL_TESTING_MODULE.plannedFeatures;
    case "reservoir-sim":
      return RESERVOIR_SIM_MODULE.plannedFeatures;
    case "sandbox":
      return SANDBOX_MODULE.plannedFeatures;
    default:
      return [];
  }
});
</script>

<template>
  <section class="soon-page">
    <div class="soon-card">
      <div class="soon-badge">
        <Clock :size="14" />
        <span>{{ t("app.soonBadge") }}</span>
      </div>

      <div class="soon-ico">
        <Layers :size="32" />
      </div>

      <h2>{{ t(module.titleKey) }}</h2>
      <p class="soon-desc">{{ t(module.descriptionKey) }}</p>

      <div v-if="features.length" class="soon-list-box">
        <h4>{{ t("hub.comingSoonNote") }}</h4>
        <ul>
          <li v-for="(f, idx) in features" :key="idx" class="ltr-inline">{{ f }}</li>
        </ul>
      </div>

      <button class="soon-back-btn" @click="emit('back')">
        <ArrowRight v-if="locale === 'ar'" :size="16" />
        <ArrowLeft v-else :size="16" />
        <span>{{ t("app.backToHub") }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.soon-page {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--bg-app);
}

.soon-card {
  max-width: 560px;
  width: 100%;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: 16px;
  padding: 32px 28px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}

.soon-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid var(--border-strong);
  color: var(--accent-gold);
  font-size: 0.74rem;
  font-weight: 700;
}

.soon-ico {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  background: var(--bg-panel-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--accent-gold);
  display: grid;
  place-items: center;
}

.soon-card h2 {
  font-size: 1.2rem;
  color: var(--text-primary);
}

.soon-desc {
  font-size: 0.86rem;
  color: var(--text-muted);
  line-height: 1.6;
}

.soon-list-box {
  width: 100%;
  background: var(--bg-app);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 14px 18px;
  text-align: left;
}

.soon-list-box h4 {
  font-size: 0.78rem;
  color: var(--accent-gold);
  margin-bottom: 8px;
}

.soon-list-box ul {
  padding-left: 18px;
  color: var(--text-secondary);
  font-size: 0.8rem;
  line-height: 1.65;
}

.soon-back-btn {
  margin-top: 6px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--bg-panel-elevated);
  color: var(--text-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 9px 18px;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
}

.soon-back-btn:hover {
  border-color: var(--accent-gold);
  color: var(--accent-gold);
}
</style>
