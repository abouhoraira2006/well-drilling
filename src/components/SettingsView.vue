<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Cpu,
  Globe,
  Info,
  Layers,
  Palette,
  Settings,
  ShieldCheck,
  Sliders,
  Terminal,
  Video,
} from "lucide-vue-next";
import { setAppLocale, type AppLocale } from "../i18n";
import { useSim3dStore, type AppTheme } from "../stores/sim3dStore";
import { useSimulatorStore } from "../stores/simulatorStore";
import type { UnitSystem } from "../utils/units";
import AppUpdater from "./AppUpdater.vue";
import ChangelogModal from "./ChangelogModal.vue";
import CustomSelect, { type SelectOption } from "./CustomSelect.vue";
import pkg from "../../package.json";

type SettingsSection = "about" | "simulation" | "appearance" | "language" | "it_docs";

const { t, locale } = useI18n();
const { s3d } = useSim3dStore();
const { state: simState } = useSimulatorStore();

const activeSection = ref<SettingsSection>("about");
const currentVersion = pkg.version;

function setTheme(next: AppTheme) {
  s3d.theme = next;
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = next;
  }
  if (typeof window !== "undefined") {
    window.localStorage.setItem("wd_theme", next);
  }
}

function setUnitSystem(next: UnitSystem) {
  s3d.unitSystem = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem("wd_units", next);
  }
}

const langCards: { code: AppLocale; name: string; native: string; dir: "RTL" | "LTR" }[] = [
  { code: "ar", name: "Arabic", native: "العربية", dir: "RTL" },
  { code: "en", name: "English", native: "English", dir: "LTR" },
  { code: "fr", name: "French", native: "Français", dir: "LTR" },
];

const unitOptions: SelectOption[] = [
  { value: "metric", label: "Metric / Oilfield (m, bar, g/cm³, L/min)" },
  { value: "us_oilfield", label: "US Oilfield / API (ft, psi, ppg, gpm)" },
];

const stackSpecs = [
  { label: "Desktop Runtime", value: "Tauri v2 (NSIS + Signed Auto-Updater)" },
  { label: "Physics Engine", value: "Rust (Deterministic Core)" },
  { label: "3D Visualization", value: "Three.js WebGL (PBR Lighting)" },
  { label: "Frontend UI", value: "Vue 3 + TypeScript + Vite + vue-i18n" },
];

const physicsModules = [
  { file: "geology.rs", role: "7-Formation Stratigraphy, Pp / Pf Windows" },
  { file: "hydraulics.rs", role: "SPP, ECD, Annular Velocity & Cuttings Transport" },
  { file: "rheology.rs", role: "Bingham Plastic & Power-Law Fluid Models" },
  { file: "drilling.rs", role: "ROP, WOB, RPM, Torque, Bit Wear & Fatigue" },
  { file: "equipment.rs", role: "Rig Equipment Specs & Operating Limits" },
  { file: "campaign.rs", role: "Sequential Well State Machine & IWCF Well Control" },
];

const navItems = computed<{ id: SettingsSection; label: string; sub: string; icon: any }[]>(() => [
  { id: "about", label: t("settings.navAbout"), sub: t("settings.navAboutSub"), icon: Info },
  { id: "simulation", label: t("settings.navSim"), sub: t("settings.navSimSub"), icon: Sliders },
  { id: "appearance", label: t("settings.navAppearance"), sub: t("settings.navAppearanceSub"), icon: Palette },
  { id: "language", label: t("settings.navLang"), sub: t("settings.navLangSub"), icon: Globe },
  { id: "it_docs", label: t("settings.navItDocs"), sub: t("settings.navItDocsSub"), icon: BookOpen },
]);
</script>

<template>
  <section class="settings-page">
    <div class="sp-container">
      <!-- Settings Header -->
      <header class="sp-header">
        <div class="sp-title-grp">
          <div class="sp-icon-box">
            <Settings :size="20" :stroke-width="2" />
          </div>
          <div>
            <h2>{{ t("settings.title") }}</h2>
            <p>{{ t("settings.subtitle") }}</p>
          </div>
        </div>

        <button class="sp-back-btn" @click="s3d.showSettingsPage = false">
          <ArrowRight v-if="locale === 'ar'" :size="16" />
          <ArrowLeft v-else :size="16" />
          <span>{{ t("settings.backToSim") }}</span>
        </button>
      </header>

      <!-- Main 2-Column Body -->
      <div class="sp-body">
        <!-- Sidebar Navigation -->
        <aside class="sp-sidebar">
          <button
            v-for="item in navItems"
            :key="item.id"
            class="sp-nav-btn"
            :class="{ active: activeSection === item.id }"
            @click="activeSection = item.id"
          >
            <component :is="item.icon" :size="18" class="sp-nav-ico" />
            <div class="sp-nav-text">
              <span class="sp-nav-lbl">{{ item.label }}</span>
              <span class="sp-nav-sub ltr-inline">{{ item.sub }}</span>
            </div>
          </button>
        </aside>

        <!-- Content Panel -->
        <div class="sp-content">
          <!-- 1. About & Updates (Clean, Non-Technical) -->
          <div v-if="activeSection === 'about'" class="sp-panel">
            <div class="sp-card highlight">
              <div class="sp-about-hero">
                <div class="hero-info">
                  <h3>{{ t("settings.aboutTitle") }}</h3>
                  <p>{{ t("settings.aboutDesc") }}</p>
                </div>
                <span class="sp-ver-badge mono ltr-inline">v{{ currentVersion }}</span>
              </div>

              <div class="sp-divider"></div>

              <div class="sp-update-zone">
                <div class="uz-text">
                  <strong>{{ t("settings.updatesTitle") }}</strong>
                  <span>{{ t("settings.updatesDesc") }}</span>
                </div>
                <div class="sp-actions-row">
                  <AppUpdater />
                  <ChangelogModal :button-label="t('changelog.buttonLabel')" />
                </div>
              </div>
            </div>
          </div>

          <!-- 2. Simulation Preferences -->
          <div v-else-if="activeSection === 'simulation'" class="sp-panel">
            <div class="sp-card">
              <h3>{{ t("settings.simTitle") }}</h3>
              <p class="sp-card-desc">{{ t("settings.simDesc") }}</p>

              <div class="sp-toggle-list">
                <label class="sp-toggle-item">
                  <div class="st-info">
                    <Video :size="16" class="st-ico" />
                    <div>
                      <strong>{{ t("settings.autoFollowTitle") }}</strong>
                      <span>{{ t("settings.autoFollowDesc") }}</span>
                    </div>
                  </div>
                  <input v-model="s3d.autoCameraFollow" type="checkbox" class="st-check" />
                </label>

                <label class="sp-toggle-item">
                  <div class="st-info">
                    <Sliders :size="16" class="st-ico" />
                    <div>
                      <strong>{{ t("settings.lagTimeTitle") }}</strong>
                      <span>{{ t("settings.lagTimeDesc") }}</span>
                    </div>
                  </div>
                  <input v-model="s3d.realisticLagTime" type="checkbox" class="st-check" />
                </label>

                <label class="sp-toggle-item">
                  <div class="st-info">
                    <Cpu :size="16" class="st-ico" />
                    <div>
                      <strong>{{ t("settings.geoTitle") }}</strong>
                      <span>{{ t("settings.geoDesc") }}</span>
                    </div>
                  </div>
                  <input v-model="s3d.randomGeohazards" type="checkbox" class="st-check" />
                </label>
              </div>
            </div>
          </div>

          <!-- 3. Appearance & Theme -->
          <div v-else-if="activeSection === 'appearance'" class="sp-panel">
            <div class="sp-card">
              <div class="sp-card-top">
                <div>
                  <h3>{{ t("settings.themeTitle") }}</h3>
                  <p>{{ t("settings.themeDesc") }}</p>
                </div>
                <span class="sp-pill">{{ t("app.readyBadge") }}</span>
              </div>

              <div class="sp-theme-grid">
                <button
                  class="theme-opt"
                  :class="{ active: s3d.theme === 'dark' }"
                  @click="setTheme('dark')"
                >
                  <div class="theme-swatch dark"></div>
                  <div class="theme-meta">
                    <strong>Dark Industrial</strong>
                    <span>{{ t("settings.themeActiveDesc") }}</span>
                  </div>
                </button>

                <button
                  class="theme-opt"
                  :class="{ active: s3d.theme === 'light' }"
                  @click="setTheme('light')"
                >
                  <div class="theme-swatch light"></div>
                  <div class="theme-meta">
                    <strong>Light Lab</strong>
                    <span>{{ t("settings.themeSoonDesc") }}</span>
                  </div>
                </button>
              </div>
            </div>
          </div>

          <!-- 4. Language & Units -->
          <div v-else-if="activeSection === 'language'" class="sp-panel">
            <div class="sp-card">
              <div class="sp-card-top">
                <div>
                  <h3>{{ t("settings.langTitle") }}</h3>
                  <p>{{ t("settings.langDesc") }}</p>
                </div>
              </div>

              <div class="lang-cards-grid">
                <button
                  v-for="lc in langCards"
                  :key="lc.code"
                  class="lang-card"
                  :class="{ active: locale === lc.code }"
                  @click="setAppLocale(lc.code)"
                >
                  <div class="lc-top">
                    <span class="lc-dir mono">{{ lc.dir }}</span>
                    <span v-if="locale === lc.code" class="lc-active-badge">
                      <Check :size="12" />
                      <span>{{ t("settings.activeLabel") }}</span>
                    </span>
                  </div>
                  <strong class="lc-native">{{ lc.native }}</strong>
                  <span class="lc-en ltr-inline">{{ lc.name }}</span>
                </button>
              </div>

              <div class="sp-field-row">
                <label>{{ t("settings.unitsLabel") }}</label>
                <CustomSelect
                  :model-value="s3d.unitSystem"
                  :options="unitOptions"
                  min-width="260px"
                  @update:model-value="setUnitSystem($event as UnitSystem)"
                />
              </div>
            </div>
          </div>

          <!-- 5. Native IT & Architecture Audit -->
          <div v-else class="sp-panel">
            <div class="sp-card">
              <div class="sp-card-top">
                <div>
                  <h3>{{ t("settings.itTitle") }}</h3>
                  <p>{{ t("settings.itDesc") }}</p>
                </div>
                <span class="sp-pill">{{ t("settings.itNativeBadge") }}</span>
              </div>

              <div class="it-grid">
                <div class="it-subcard">
                  <div class="it-subhdr">
                    <Terminal :size="15" />
                    <h4>{{ t("settings.itStackTitle") }}</h4>
                  </div>
                  <div class="it-kv-list">
                    <div v-for="item in stackSpecs" :key="item.label" class="it-kv-row">
                      <span>{{ item.label }}</span>
                      <strong class="ltr-inline">{{ item.value }}</strong>
                    </div>
                  </div>
                </div>

                <div class="it-subcard">
                  <div class="it-subhdr">
                    <ShieldCheck :size="15" />
                    <h4>{{ t("settings.itLicenseTitle") }}</h4>
                  </div>
                  <div class="it-kv-list">
                    <div class="it-kv-row">
                      <span>{{ t("settings.itAuthorLabel") }}</span>
                      <strong class="ltr-inline">Hammi Abou Houraira (abouhoraira2006)</strong>
                    </div>
                    <div class="it-kv-row">
                      <span>{{ t("settings.itLicenseLabel") }}</span>
                      <strong class="mono ltr-inline">GNU GPL-3.0</strong>
                    </div>
                    <div class="it-kv-row">
                      <span>{{ t("settings.itUpdaterLabel") }}</span>
                      <strong class="ltr-inline">GitHub Releases (Tauri Signed)</strong>
                    </div>
                    <div class="it-kv-row">
                      <span>Version</span>
                      <strong class="mono ltr-inline">v{{ currentVersion }}</strong>
                    </div>
                    <div class="it-kv-row">
                      <span>Source Repository</span>
                      <a
                        class="it-repo-link mono ltr-inline"
                        href="https://github.com/abouhoraira2006/well-drilling"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        github.com/abouhoraira2006/well-drilling
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              <div class="it-subcard">
                <div class="it-subhdr">
                  <Cpu :size="15" />
                  <h4>{{ t("settings.itPhysicsTitle") }}</h4>
                </div>
                <div class="it-mod-grid" dir="ltr">
                  <div v-for="m in physicsModules" :key="m.file" class="it-mod-pill">
                    <code class="mono">{{ m.file }}</code>
                    <span>{{ m.role }}</span>
                  </div>
                </div>
              </div>

              <div class="it-subcard">
                <div class="it-subhdr">
                  <Layers :size="15" />
                  <h4>{{ t("settings.itGeoTitle") }}</h4>
                </div>
                <div class="it-geo-list">
                  <div v-for="f in simState.formations" :key="f.id" class="it-geo-row">
                    <span class="geo-swatch" :style="{ backgroundColor: f.color_hex }"></span>
                    <strong class="geo-name">{{ locale === 'ar' ? f.name_ar : f.name_en }}</strong>
                    <span class="mono geo-depth ltr-inline">{{ f.top_m }} – {{ f.bottom_m }} m</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.settings-page {
  flex: 1;
  min-height: 0;
  background: var(--bg-primary);
  padding: 20px 24px;
  overflow-y: auto;
}

.sp-container {
  max-width: 1040px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sp-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
}

.sp-title-grp {
  display: flex;
  align-items: center;
  gap: 12px;
}

.sp-icon-box {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: #f59e0b;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sp-title-grp h2 {
  margin: 0;
  font-size: 1.05rem;
  color: var(--text-primary);
}

.sp-title-grp p {
  margin: 2px 0 0;
  font-size: 0.74rem;
  color: var(--text-muted);
}

.sp-back-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: var(--bg-elevated);
  color: var(--text-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s ease;
}

.sp-back-btn:hover {
  border-color: #f59e0b;
  color: #f59e0b;
}

.sp-body {
  display: grid;
  grid-template-columns: 260px 1fr;
  gap: 16px;
  align-items: start;
}

@media (max-width: 900px) {
  .sp-body {
    grid-template-columns: 1fr;
  }
}

.sp-sidebar {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sp-nav-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background: transparent;
  border: 1px solid transparent;
  color: var(--text-secondary);
  cursor: pointer;
  text-align: start;
  transition: all 0.15s ease;
}

.sp-nav-btn:hover {
  background: var(--bg-hover);
}

.sp-nav-btn.active {
  background: rgba(245, 158, 11, 0.12);
  border-color: rgba(245, 158, 11, 0.4);
  color: #f59e0b;
}

.sp-nav-text {
  display: flex;
  flex-direction: column;
}

.sp-nav-lbl {
  font-size: 0.82rem;
  font-weight: 700;
}

.sp-nav-sub {
  font-size: 0.68rem;
  color: #64748b;
}

.sp-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  padding: 20px 22px;
}

.sp-card.highlight {
  border-color: rgba(245, 158, 11, 0.35);
}

.sp-card h3 {
  margin: 0;
  font-size: 0.98rem;
  color: var(--text-primary);
}

.sp-card p {
  margin: 4px 0 0;
  font-size: 0.78rem;
  color: var(--text-muted);
}

.sp-about-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sp-divider {
  height: 1px;
  background: var(--border-subtle);
  margin: 16px 0;
}

.sp-update-zone {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.uz-text strong {
  display: block;
  font-size: 0.86rem;
  color: var(--text-primary);
}

.uz-text span {
  font-size: 0.76rem;
  color: var(--text-muted);
}

.sp-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.sp-ver-badge {
  background: rgba(16, 185, 129, 0.15);
  color: #34d399;
  border: 1px solid rgba(16, 185, 129, 0.45);
  padding: 5px 14px;
  border-radius: 999px;
  font-size: 0.86rem;
  font-weight: 800;
}

.sp-pill {
  font-size: 0.7rem;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.14);
  color: #94a3b8;
}

.sp-actions-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.sp-card-desc {
  margin-bottom: 16px !important;
}

.sp-toggle-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sp-toggle-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 12px 14px;
  cursor: pointer;
}

.st-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.st-ico {
  color: var(--oil-gold);
  flex-shrink: 0;
}

.st-info strong {
  display: block;
  font-size: 0.82rem;
  color: var(--text-primary);
}

.st-info span {
  font-size: 0.72rem;
  color: var(--text-muted);
}

.st-check {
  width: 18px;
  height: 18px;
  accent-color: #10b981;
}

.sp-theme-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.theme-opt {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  cursor: pointer;
  text-align: start;
  color: var(--text-primary);
}

.theme-opt.active {
  border-color: var(--oil-gold);
  box-shadow: 0 0 0 1px rgba(245, 158, 11, 0.25);
}

.theme-opt.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.theme-swatch {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  flex-shrink: 0;
  border: 1px solid var(--border-subtle);
}

.theme-swatch.dark {
  background: linear-gradient(135deg, #0b1120, #1e293b);
}

.theme-swatch.light {
  background: linear-gradient(135deg, #f8fafc, #cbd5e1);
}

.theme-meta strong {
  display: block;
  font-size: 0.82rem;
  color: var(--text-primary);
}

.theme-meta span {
  font-size: 0.7rem;
  color: var(--text-muted);
}

.sp-field-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-top: 1px solid var(--border-subtle);
  flex-wrap: wrap;
}

.sp-field-row label {
  font-size: 0.82rem;
  color: var(--text-secondary);
}

.sp-select {
  color-scheme: dark;
  background-color: #0f172a;
  color: #f8fafc;
  border: 1px solid #334155;
  border-radius: 8px;
  padding: 7px 12px;
  font-size: 0.78rem;
  min-width: 240px;
  outline: none;
}

.sp-select:focus {
  border-color: #f59e0b;
  background-color: #0f172a;
  color: #f8fafc;
}

.sp-select option {
  background-color: #0f172a;
  color: #f8fafc;
}

.sp-select:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

/* Interactive Language Cards */
.lang-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(170px, 100%), 1fr));
  gap: 10px;
  margin-bottom: 14px;
}

.lang-card {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  cursor: pointer;
  color: var(--text-primary);
  transition: border-color 0.15s ease, background 0.15s ease, transform 0.15s ease;
}

.lang-card:hover {
  border-color: rgba(245, 158, 11, 0.55);
  transform: translateY(-1px);
}

.lang-card.active {
  border-color: var(--oil-gold);
  background: rgba(245, 158, 11, 0.1);
}

.lc-top {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.lc-dir {
  font-size: 0.66rem;
  font-weight: 700;
  color: var(--info-cyan);
  background: rgba(6, 182, 212, 0.12);
  border: 1px solid rgba(6, 182, 212, 0.3);
  border-radius: 999px;
  padding: 1px 7px;
}

.lc-active-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 0.66rem;
  font-weight: 700;
  color: var(--safe-emerald);
}

.lc-native {
  font-size: 0.96rem;
  margin-top: 4px;
}

.lc-en {
  font-size: 0.72rem;
  color: var(--text-muted);
}

/* Native IT & Architecture Audit */
.it-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  gap: 12px;
}

.it-subcard {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.it-subhdr {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--oil-gold);
}

.it-subhdr h4 {
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--text-primary);
}

.it-kv-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.it-kv-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  font-size: 0.76rem;
  padding-bottom: 5px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.1);
}

.it-kv-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.it-kv-row span {
  color: var(--text-muted);
}

.it-kv-row strong {
  color: var(--text-primary);
  text-align: end;
}

.it-repo-link {
  color: var(--info-cyan);
  text-decoration: none;
  font-size: 0.72rem;
}

.it-repo-link:hover {
  text-decoration: underline;
}

.it-mod-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(230px, 100%), 1fr));
  gap: 8px;
}

.it-mod-pill {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.it-mod-pill code {
  font-size: 0.76rem;
  color: var(--oil-gold);
  font-weight: 700;
}

.it-mod-pill span {
  font-size: 0.71rem;
  color: var(--text-secondary);
}

.it-geo-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
  gap: 7px;
}

.it-geo-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 7px;
  font-size: 0.74rem;
}

.geo-swatch {
  width: 9px;
  height: 16px;
  border-radius: 3px;
  flex-shrink: 0;
}

.geo-name {
  flex: 1;
  color: var(--text-primary);
}

.geo-depth {
  font-size: 0.7rem;
  color: var(--info-cyan);
}
</style>
