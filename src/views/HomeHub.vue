<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Box,
  Cpu,
  Drill,
  Layers,
  LayoutGrid,
  ShieldAlert,
} from "lucide-vue-next";
import {
  SUITE_MODULES,
  type SuiteModuleId,
  type SuiteModuleMeta,
} from "../modules/registry";

const emit = defineEmits<{
  (e: "select-module", id: SuiteModuleId): void;
}>();

const { t, locale } = useI18n();

const readyModules = computed(() =>
  SUITE_MODULES.filter((m) => m.status === "active" || m.status === "beta")
);

const upcomingModules = computed(() =>
  SUITE_MODULES.filter((m) => m.status === "coming-soon")
);

function iconFor(name: string) {
  switch (name) {
    case "drill":
      return Drill;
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
    <div class="hub-container">
      <!-- Hero Banner -->
      <section class="hub-hero">
        <div class="hero-copy">
          <span class="hero-eyebrow ltr-inline">Hassi Messaoud · 0 – 3,500 m TVD</span>
          <h1>{{ t("hub.heroTitle") }}</h1>
          <p>{{ t("hub.heroDesc") }}</p>
        </div>
      </section>

      <!-- Ready to Use Modules -->
      <section class="hub-section">
        <div class="sec-hdr">
          <h2>{{ t("hub.readySection") }}</h2>
        </div>

        <div class="cards-grid">
          <article
            v-for="mod in readyModules"
            :key="mod.id"
            class="mod-card ready"
            @click="emit('select-module', mod.id)"
          >
            <div class="card-top">
              <div
                class="card-ico"
                :style="{
                  color: mod.accentColor,
                  borderColor: `${mod.accentColor}44`,
                  background: `${mod.accentColor}16`,
                }"
              >
                <component :is="iconFor(mod.icon)" :size="22" />
              </div>
              <span class="status-pill" :class="mod.status">
                {{ statusBadgeLabel(mod) }}
              </span>
            </div>

            <h3>{{ t(mod.titleKey) }}</h3>
            <p>{{ t(mod.descriptionKey) }}</p>

            <div class="card-foot">
              <span class="launch-txt">
                {{ mod.status === "beta" ? t("hub.previewBtn") : t("hub.launchBtn") }}
              </span>
              <ArrowLeft v-if="locale === 'ar'" :size="16" />
              <ArrowRight v-else :size="16" />
            </div>
          </article>
        </div>
      </section>

      <!-- Upcoming Modules -->
      <section class="hub-section">
        <div class="sec-hdr">
          <h2>{{ t("hub.upcomingSection") }}</h2>
        </div>

        <div class="cards-grid upcoming-grid">
          <article
            v-for="mod in upcomingModules"
            :key="mod.id"
            class="mod-card upcoming"
            @click="emit('select-module', mod.id)"
          >
            <div class="card-top">
              <div
                class="card-ico"
                :style="{
                  color: mod.accentColor,
                  borderColor: `${mod.accentColor}33`,
                  background: `${mod.accentColor}10`,
                }"
              >
                <component :is="iconFor(mod.icon)" :size="20" />
              </div>
              <span class="status-pill coming-soon">
                {{ statusBadgeLabel(mod) }}
              </span>
            </div>

            <h3>{{ t(mod.titleKey) }}</h3>
            <p>{{ t(mod.descriptionKey) }}</p>
          </article>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.hub-page {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  background: var(--bg-app);
  padding: 24px;
}

.hub-container {
  max-width: 1180px;
  min-width: 0;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.hub-hero {
  background: linear-gradient(135deg, var(--bg-panel), var(--bg-panel-elevated));
  border: 1px solid var(--border-strong);
  border-radius: 16px;
  padding: 26px 28px;
}

.hero-eyebrow {
  display: inline-block;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(245, 158, 11, 0.35);
  border-radius: 999px;
  padding: 3px 12px;
  margin-bottom: 10px;
}

.hub-hero h1 {
  font-size: 1.45rem;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.hub-hero p {
  font-size: 0.88rem;
  color: var(--text-secondary);
  max-width: 780px;
  line-height: 1.6;
}

.hub-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sec-hdr h2 {
  font-size: 0.96rem;
  color: var(--text-muted);
  font-weight: 700;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  gap: 14px;
}

.upcoming-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
}

.mod-card {
  min-width: 0;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  cursor: pointer;
  transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease;
}

@media (max-width: 1366px) {
  .hub-page {
    padding: 16px;
  }

  .hub-container {
    gap: 16px;
  }

  .hub-hero {
    padding: 18px 20px;
  }

  .hub-hero h1 {
    font-size: 1.25rem;
  }

  .mod-card {
    padding: 14px 16px;
  }
}

@media (max-width: 900px) {
  .hub-page {
    padding: 12px;
  }

  .hub-hero p {
    font-size: 0.82rem;
  }
}

.mod-card.ready:hover {
  transform: translateY(-2px);
  border-color: var(--accent-gold);
  background: var(--bg-panel-elevated);
}

.mod-card.upcoming {
  opacity: 0.82;
}

.mod-card.upcoming:hover {
  opacity: 1;
  border-color: rgba(148, 163, 184, 0.35);
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-ico {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  border: 1px solid transparent;
  display: grid;
  place-items: center;
}

.status-pill {
  font-size: 0.68rem;
  font-weight: 800;
  padding: 3px 10px;
  border-radius: 999px;
}

.status-pill.active {
  background: rgba(16, 185, 129, 0.16);
  color: var(--status-safe);
  border: 1px solid rgba(16, 185, 129, 0.4);
}

.status-pill.beta {
  background: rgba(6, 182, 212, 0.16);
  color: var(--status-info);
  border: 1px solid rgba(6, 182, 212, 0.4);
}

.status-pill.coming-soon {
  background: rgba(148, 163, 184, 0.12);
  color: var(--text-muted);
  border: 1px solid var(--border-subtle);
}

.mod-card h3 {
  font-size: 1rem;
  color: var(--text-primary);
}

.mod-card p {
  font-size: 0.8rem;
  color: var(--text-muted);
  line-height: 1.55;
  flex: 1;
}

.card-foot {
  margin-top: 6px;
  padding-top: 10px;
  border-top: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--accent-gold);
  font-size: 0.8rem;
  font-weight: 700;
}
</style>
