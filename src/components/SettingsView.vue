<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Info,
  Palette,
  RotateCcw,
  Search,
  Sliders,
} from "lucide-vue-next";
import PetroleumIcon from "./icons/PetroleumIcon.vue";
import { setAppLocale, type AppLocale } from "../i18n";
import { useSim3dStore, type AppTheme, type UiFontScale } from "../stores/sim3dStore";
import type { UnitSystem } from "../utils/units";
import AppUpdater from "./AppUpdater.vue";
import ChangelogModal from "./ChangelogModal.vue";
import pkg from "../../package.json";

type SettingsSection = "appearance" | "simulation" | "it_docs" | "about";

const { t, locale } = useI18n();
const {
  s3d,
  setAutoMitigateHazards,
  setShowPlaybook,
  setHighlightGuidedControls,
  setUiFontScale,
  setSidePanelWidth,
} = useSim3dStore();

const activeSection = ref<SettingsSection>("appearance");
const settingsQuery = ref("");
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

function resetAllSettings() {
  setTheme("dark");
  setUiFontScale("normal");
  setUnitSystem("metric");
  s3d.autoCameraFollow = true;
  s3d.realisticLagTime = false;
  s3d.randomGeohazards = false;
  setAutoMitigateHazards(false);
  setShowPlaybook(true);
  setHighlightGuidedControls(true);
  setSidePanelWidth(null);
}

watch(settingsQuery, (raw) => {
  const q = raw.trim().toLowerCase();
  if (!q) return;
  if (/theme|font|lang|عرب|فرنس|خط|مظهر|لغ/.test(q)) {
    activeSection.value = "appearance";
  } else if (/sim|unit|lag|camera|playbook|glow|hazard|وحد|محاك|دليل|كاميرا|إضاء/.test(q)) {
    activeSection.value = "simulation";
  } else if (/engine|method|محرك|منهج/.test(q)) {
    activeSection.value = "it_docs";
  } else if (/about|update|ver|تحديث|حول|إصدار/.test(q)) {
    activeSection.value = "about";
  }
});

const langOptions: { code: AppLocale; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
];

const fontScaleOptions: { id: UiFontScale; label: string }[] = [
  { id: "normal", label: "100%" },
  { id: "large", label: "106%" },
  { id: "xlarge", label: "115%" },
];

const archPillars = computed(() => {
  const isAr = locale.value === "ar";
  const isFr = locale.value === "fr";
  return [
    {
      title: isAr ? "محرك حسابي عالي السرعة" : isFr ? "Moteur de Calcul Rapide" : "High-Speed Physics Engine",
      desc: isAr
        ? "محرك رقمي سريع الاستجابة يحسب الضغوط الهيدروليكية وعزم الحفر بدقة عالية دون أي بطء."
        : isFr
          ? "Moteur numérique réactif calculant la pression et le couple en temps réel sans latence."
          : "Responsive numerical core computing downhole pressures, hydraulics, and torque with zero lag.",
    },
    {
      title: isAr ? "تصوير ثلاثي الأبعاد متزامن" : isFr ? "Visualisation 3D Synchronisée" : "Synchronized 3D Visualization",
      desc: isAr
        ? "مشهد ثلاثي الأبعاد متصل مباشرة بعمق البئر ودوران الـ BIT وحركة المضخات ومانع الانفجار."
        : isFr
          ? "Scène 3D connectée en direct à la profondeur, la rotation du trépan et l'état du BOP."
          : "Real-time 3D rig scene synchronized with wellbore depth, bit rotation, pumps, and BOP state.",
    },
    {
      title: isAr ? "واجهة متعددة اللغات وتكبير مرن" : isFr ? "Interface Multilingue & Adaptative" : "Multilingual & Adaptive UI",
      desc: isAr
        ? "دعم كامل للعربية والإنجليزية والفرنسية مع وحدات قياس قياسية وأمريكية وتكيف مع جميع الشاشات."
        : isFr
          ? "Support complet AR/EN/FR, unités SI/API et mise en page adaptative sur tous les écrans."
          : "Full AR/EN/FR support, Metric/API units, and responsive layout across all display sizes.",
    },
  ];
});

const petroleumPillars = computed(() => {
  const isAr = locale.value === "ar";
  const isFr = locale.value === "fr";
  return [
    {
      title: isAr ? "نموذج الحفر المتكامل (0–3,500 م)" : isFr ? "Forage Profond (0–3 500 m)" : "Deep Well Drilling (0–3,500 m)",
      desc: isAr
        ? "محاكاة متسلسلة لمراحل الحفر والتغليف والتسميت واختبارات التسرب (LOT) حتى إتمام البئر."
        : isFr
          ? "Simulation séquentielle du forage, tubage, cimentation et tests LOT jusqu'à complétion."
          : "Sequential simulation of drilling, casing, cementing, and leak-off tests through well completion.",
    },
    {
      title: isAr ? "الهيدروليك وضغوط البئر" : isFr ? "Hydraulique & Pressions" : "Hydraulics & Wellbore Pressure",
      desc: isAr
        ? "حساب ضغط القاع (BHP) والكثافة المكافئة (ECD) وضغط المضخات (SPP) ونقل الفتات."
        : isFr
          ? "Calcul de BHP, ECD, pression de pompage (SPP) et nettoyage du puits."
          : "Live calculation of BHP, ECD, standpipe pressure (SPP), and hole cleaning efficiency.",
    },
    {
      title: isAr ? "ميكانيكا الحفر وتآكل الـ BIT" : isFr ? "Mécanique & Usure du Trépan" : "Drilling Mechanics & Bit Wear",
      desc: isAr
        ? "تأثير الوزن (WOB) والدوران (RPM) على سرعة الحفر وتآكل الـ BIT وإجهاد الأنابيب."
        : isFr
          ? "Impact du WOB et RPM sur le ROP, l'usure du trépan et la fatigue des tiges."
          : "Real-time impact of WOB and RPM on ROP, progressive bit wear, and drillstring fatigue.",
    },
    {
      title: isAr ? "السيطرة على البئر (IWCF)" : isFr ? "Contrôle de Puits (IWCF)" : "IWCF Well Control",
      desc: isAr
        ? "كشف الرفسات (Kick)، إغلاق BOP، حساب ورقة القتل، وتدوير طين القتل عبر الخانق."
        : isFr
          ? "Détection de venue, fermeture BOP, feuille de contrôle et circulation par la duse."
          : "Kick detection, BOP shut-in, Kill Sheet calculation, and choke-controlled kill circulation.",
    },
  ];
});

const navItems = computed<{ id: SettingsSection; label: string; icon: any }[]>(() => [
  { id: "appearance", label: t("settings.navAppearance"), icon: Palette },
  { id: "simulation", label: t("settings.navSim"), icon: Sliders },
  { id: "it_docs", label: t("settings.navItDocs"), icon: BookOpen },
  { id: "about", label: t("settings.navAbout"), icon: Info },
]);
</script>

<template>
  <section class="settings-shell">
    <!-- Single Unified Preferences Header Bar (42px) -->
    <header class="sp-topbar">
      <div class="sp-top-start">
        <button class="sp-back-btn" @click="s3d.showSettingsPage = false">
          <ArrowRight v-if="locale === 'ar'" :size="15" />
          <ArrowLeft v-else :size="15" />
          <span>{{ t("settings.backToSim") }}</span>
        </button>
        <span class="sp-divider-v"></span>
        <h2 class="sp-top-title">{{ t("settings.title") }}</h2>
      </div>

      <div class="sp-top-end">
        <div class="sp-search-box">
          <Search :size="13" />
          <input
            v-model="settingsQuery"
            type="text"
            :placeholder="t('settings.searchPlaceholder')"
          />
        </div>
        <button class="sp-reset-btn" @click="resetAllSettings">
          <RotateCcw :size="13" />
          <span>{{ t("settings.resetAllBtn") }}</span>
        </button>
      </div>
    </header>

    <!-- Edge-to-Edge Split Pane -->
    <div class="sp-split">
      <!-- Category Rail (210px) -->
      <aside class="sp-rail">
        <button
          v-for="item in navItems"
          :key="item.id"
          class="sp-rail-btn"
          :class="{ active: activeSection === item.id }"
          @click="activeSection = item.id"
        >
          <component :is="item.icon" :size="15" />
          <span>{{ item.label }}</span>
        </button>
      </aside>

      <!-- Scrollable Property Rows Content -->
      <div class="sp-pane">
        <!-- 1. Appearance & Language -->
        <div v-if="activeSection === 'appearance'" class="sp-section">
          <h3 class="sp-sec-heading">{{ t("settings.navAppearance") }}</h3>

          <div class="prop-row">
            <div class="prop-meta">
              <strong>{{ t("settings.themeTitle") }}</strong>
              <span>{{ t("settings.themeDesc") }}</span>
            </div>
            <div class="seg-ctrl">
              <button
                class="seg-btn"
                :class="{ active: s3d.theme === 'dark' }"
                @click="setTheme('dark')"
              >
                Dark Industrial
              </button>
              <button
                class="seg-btn"
                :class="{ active: s3d.theme === 'light' }"
                @click="setTheme('light')"
              >
                Light Lab
              </button>
            </div>
          </div>

          <div class="prop-row">
            <div class="prop-meta">
              <strong>{{ t("settings.langTitle") }}</strong>
              <span>{{ t("settings.langDesc") }}</span>
            </div>
            <div class="seg-ctrl">
              <button
                v-for="lc in langOptions"
                :key="lc.code"
                class="seg-btn"
                :class="{ active: locale === lc.code }"
                @click="setAppLocale(lc.code)"
              >
                {{ lc.label }}
              </button>
            </div>
          </div>

          <div class="prop-row">
            <div class="prop-meta">
              <strong>{{ t("settings.fontScaleTitle") }}</strong>
              <span>{{ t("settings.fontScaleDesc") }}</span>
            </div>
            <div class="seg-ctrl">
              <button
                v-for="f in fontScaleOptions"
                :key="f.id"
                class="seg-btn mono"
                :class="{ active: s3d.uiFontScale === f.id }"
                @click="setUiFontScale(f.id)"
              >
                {{ f.label }}
              </button>
            </div>
          </div>
        </div>

        <!-- 2. Simulation & Units -->
        <div v-else-if="activeSection === 'simulation'" class="sp-section">
          <h3 class="sp-sec-heading">{{ t("settings.navSim") }}</h3>

          <div class="prop-row">
            <div class="prop-meta">
              <strong>{{ t("settings.unitsLabel") }}</strong>
              <span>{{ t("settings.simDesc") }}</span>
            </div>
            <div class="seg-ctrl">
              <button
                class="seg-btn"
                :class="{ active: s3d.unitSystem === 'metric' }"
                @click="setUnitSystem('metric')"
              >
                Metric (m, bar, g/cm³)
              </button>
              <button
                class="seg-btn"
                :class="{ active: s3d.unitSystem === 'us_oilfield' }"
                @click="setUnitSystem('us_oilfield')"
              >
                US API (ft, psi, ppg)
              </button>
            </div>
          </div>

          <label class="prop-row clickable">
            <div class="prop-meta">
              <strong>{{ t("settings.autoFollowTitle") }}</strong>
              <span>{{ t("settings.autoFollowDesc") }}</span>
            </div>
            <input v-model="s3d.autoCameraFollow" type="checkbox" class="prop-check" />
          </label>

          <label class="prop-row clickable">
            <div class="prop-meta">
              <strong>{{ t("settings.lagTimeTitle") }}</strong>
              <span>{{ t("settings.lagTimeDesc") }}</span>
            </div>
            <input v-model="s3d.realisticLagTime" type="checkbox" class="prop-check" />
          </label>

          <label class="prop-row clickable">
            <div class="prop-meta">
              <strong>{{ t("settings.geoTitle") }}</strong>
              <span>{{ t("settings.geoDesc") }}</span>
            </div>
            <input v-model="s3d.randomGeohazards" type="checkbox" class="prop-check" />
          </label>

          <label class="prop-row clickable">
            <div class="prop-meta">
              <strong>{{ t("settings.autoMitigateTitle") }}</strong>
              <span>{{ t("settings.autoMitigateDesc") }}</span>
            </div>
            <input
              :checked="s3d.autoMitigateHazards"
              type="checkbox"
              class="prop-check"
              @change="setAutoMitigateHazards(($event.target as HTMLInputElement).checked)"
            />
          </label>

          <label class="prop-row clickable">
            <div class="prop-meta">
              <strong>{{ t("settings.showPlaybookTitle") }}</strong>
              <span>{{ t("settings.showPlaybookDesc") }}</span>
            </div>
            <input
              :checked="s3d.showPlaybook"
              type="checkbox"
              class="prop-check"
              @change="setShowPlaybook(($event.target as HTMLInputElement).checked)"
            />
          </label>

          <label class="prop-row clickable">
            <div class="prop-meta">
              <strong>{{ t("settings.highlightControlsTitle") }}</strong>
              <span>{{ t("settings.highlightControlsDesc") }}</span>
            </div>
            <input
              :checked="s3d.highlightGuidedControls"
              type="checkbox"
              class="prop-check"
              @change="setHighlightGuidedControls(($event.target as HTMLInputElement).checked)"
            />
          </label>
        </div>

        <!-- 3. Engine & Methodology -->
        <div v-else-if="activeSection === 'it_docs'" class="sp-section">
          <h3 class="sp-sec-heading">{{ t("settings.itTitle") }}</h3>
          <p class="sp-sec-sub">{{ t("settings.itDesc") }}</p>

          <h4 class="sp-sub-heading">{{ t("settings.itStackTitle") }}</h4>
          <div class="prop-list-block">
            <div v-for="p in archPillars" :key="p.title" class="prop-row">
              <div class="prop-meta">
                <strong>{{ p.title }}</strong>
                <span>{{ p.desc }}</span>
              </div>
            </div>
          </div>

          <h4 class="sp-sub-heading">{{ t("settings.itPhysicsTitle") }}</h4>
          <div class="prop-list-block">
            <div v-for="m in petroleumPillars" :key="m.title" class="prop-row">
              <div class="prop-meta">
                <strong>{{ m.title }}</strong>
                <span>{{ m.desc }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 4. About & Updates (Pinned at bottom of nav) -->
        <div v-else class="sp-section">
          <div class="about-hdr-row">
            <div class="about-logo-box">
              <PetroleumIcon name="rig-derrick" :size="22" />
            </div>
            <div class="about-hdr-text">
              <h3>{{ t("settings.aboutTitle") }}</h3>
              <p>{{ t("settings.aboutDesc") }}</p>
            </div>
            <span class="about-ver mono ltr-inline">v{{ currentVersion }}</span>
          </div>

          <h4 class="sp-sub-heading">{{ t("settings.aboutFeaturesTitle") }}</h4>
          <div class="about-feat-list">
            <div class="about-feat-item"><Check :size="13" /><span>{{ t("settings.aboutFeat1") }}</span></div>
            <div class="about-feat-item"><Check :size="13" /><span>{{ t("settings.aboutFeat2") }}</span></div>
            <div class="about-feat-item"><Check :size="13" /><span>{{ t("settings.aboutFeat3") }}</span></div>
            <div class="about-feat-item"><Check :size="13" /><span>{{ t("settings.aboutFeat4") }}</span></div>
          </div>

          <div class="prop-row">
            <div class="prop-meta">
              <strong>{{ t("settings.updatesTitle") }}</strong>
              <span>{{ t("settings.updatesDesc") }}</span>
            </div>
            <div class="sp-actions-row">
              <AppUpdater />
              <ChangelogModal :button-label="t('changelog.buttonLabel')" />
            </div>
          </div>

          <div class="prop-row">
            <div class="prop-meta">
              <strong>{{ t("settings.aboutCreditsTitle") }}</strong>
              <span>Hammi Abou Houraira · GNU GPL-3.0</span>
            </div>
            <a class="sp-link mono ltr-inline" href="https://hammi.is-a.dev" target="_blank" rel="noopener noreferrer">
              hammi.is-a.dev
            </a>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.settings-shell {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-primary);
  overflow: hidden;
}

.sp-topbar {
  height: 42px;
  min-height: 42px;
  padding: 0 14px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
}

.sp-top-start {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sp-back-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 0.76rem;
  font-weight: 600;
}

.sp-back-btn:hover {
  border-color: var(--border-strong);
  background: var(--bg-elevated);
}

.sp-divider-v {
  width: 1px;
  height: 16px;
  background: var(--border-subtle);
}

.sp-top-title {
  margin: 0;
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--text-primary);
}

.sp-top-end {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sp-search-box {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-primary);
  color: var(--text-muted);
}

.sp-search-box input {
  border: none;
  background: transparent;
  outline: none;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 0.75rem;
  width: 170px;
}

@media (max-width: 720px) {
  .sp-search-box input {
    width: 110px;
  }
}

.sp-reset-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-primary);
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.74rem;
  font-weight: 600;
}

.sp-reset-btn:hover {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.sp-split {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 210px minmax(0, 1fr);
}

@media (max-width: 780px) {
  .sp-split {
    grid-template-columns: 1fr;
    grid-template-rows: auto 1fr;
  }
}

.sp-rail {
  background: var(--bg-secondary);
  border-inline-end: 1px solid var(--border-subtle);
  padding: 8px 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
}

@media (max-width: 780px) {
  .sp-rail {
    flex-direction: row;
    border-inline-end: none;
    border-bottom: 1px solid var(--border-subtle);
    padding: 4px 8px;
    overflow-x: auto;
  }
}

.sp-rail-btn {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 14px;
  border: none;
  border-inline-start: 2px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.78rem;
  font-weight: 600;
  text-align: start;
  white-space: nowrap;
}

.sp-rail-btn:hover {
  background: var(--bg-elevated);
  color: var(--text-primary);
}

.sp-rail-btn.active {
  background: var(--bg-elevated);
  border-inline-start-color: var(--oil-gold);
  color: var(--text-primary);
  font-weight: 700;
}

.sp-pane {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: 18px 24px;
}

.sp-section {
  max-width: 780px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
}

.sp-sec-heading {
  margin: 0 0 8px 0;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--text-primary);
}

.sp-sec-sub {
  margin: 0 0 12px 0;
  font-size: 0.76rem;
  color: var(--text-secondary);
}

.sp-sub-heading {
  margin: 16px 0 6px 0;
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--oil-gold);
}

.prop-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0;
  border-bottom: 1px solid var(--border-subtle);
}

.prop-row.clickable {
  cursor: pointer;
}

.prop-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.prop-meta strong {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-primary);
}

.prop-meta span {
  font-size: 0.73rem;
  line-height: 1.45;
  color: var(--text-secondary);
}

@media (max-width: 680px) {
  .prop-row {
    flex-direction: column;
    align-items: flex-start;
  }
}

.seg-ctrl {
  display: inline-flex;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--bg-secondary);
  overflow: hidden;
  flex-shrink: 0;
}

.seg-btn {
  padding: 5px 11px;
  border: none;
  border-inline-end: 1px solid var(--border-subtle);
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.73rem;
  font-weight: 600;
  white-space: nowrap;
}

.seg-btn:last-child {
  border-inline-end: none;
}

.seg-btn.active {
  background: var(--oil-gold);
  color: #111113;
  font-weight: 700;
}

.prop-check {
  width: 17px;
  height: 17px;
  accent-color: var(--oil-gold);
  flex-shrink: 0;
  cursor: pointer;
}

.about-hdr-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--border-subtle);
}

.about-logo-box {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  display: grid;
  place-items: center;
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: var(--oil-gold);
  flex-shrink: 0;
}

.about-hdr-text {
  flex: 1;
  min-width: 0;
}

.about-hdr-text h3 {
  margin: 0 0 2px 0;
  font-size: 0.92rem;
  color: var(--text-primary);
}

.about-hdr-text p {
  margin: 0;
  font-size: 0.74rem;
  color: var(--text-secondary);
}

.about-ver {
  padding: 2px 8px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-secondary);
  color: var(--oil-gold);
  font-size: 0.72rem;
  font-weight: 700;
}

.about-feat-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-subtle);
}

.about-feat-item {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.about-feat-item svg {
  color: var(--safe-emerald);
  flex-shrink: 0;
}

.sp-actions-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.sp-link {
  font-size: 0.75rem;
  color: var(--info-cyan);
  text-decoration: none;
}

.sp-link:hover {
  text-decoration: underline;
}
</style>
