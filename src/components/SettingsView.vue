<script setup lang="ts">
import { computed, ref } from "vue";
import {
  ArrowRight,
  BookOpen,
  Cpu,
  Globe,
  Info,
  Palette,
  Settings,
  Sliders,
  Video,
} from "lucide-vue-next";
import { useSim3dStore } from "../stores/sim3dStore";
import { renderMarkdownDocument } from "../utils/markdown";
import readmeRaw from "../../meta/README.md?raw";
import AppUpdater from "./AppUpdater.vue";
import ChangelogModal from "./ChangelogModal.vue";
import CustomSelect, { type SelectOption } from "./CustomSelect.vue";
import pkg from "../../package.json";

type SettingsSection = "about" | "simulation" | "appearance" | "language" | "it_docs";

const { s3d } = useSim3dStore();

const activeSection = ref<SettingsSection>("about");
const selectedTheme = ref("dark_industrial");
const selectedLang = ref("ar");
const selectedUnit = ref("metric");
const currentVersion = pkg.version;

const langOptions: SelectOption[] = [
  { value: "ar", label: "العربية (RTL) — النشطة" },
  { value: "en", label: "English (LTR) — قريباً", disabled: true },
];

const unitOptions: SelectOption[] = [
  { value: "metric", label: "Metric / Oilfield (m, bar, g/cm³, L/min)" },
];

const renderedReadme = computed(() => renderMarkdownDocument(readmeRaw));

const navItems: { id: SettingsSection; label: string; sub: string; icon: any }[] = [
  { id: "about", label: "حول التطبيق والتحديثات", sub: "Version & Updates", icon: Info },
  { id: "simulation", label: "تفضيلات المحاكاة", sub: "Physics & Camera", icon: Sliders },
  { id: "appearance", label: "المظهر والثيم", sub: "Theme & Display", icon: Palette },
  { id: "language", label: "اللغة والوحدات", sub: "Language & Units", icon: Globe },
  { id: "it_docs", label: "التوثيق التقني (IT)", sub: "Technical & Academic README", icon: BookOpen },
];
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
            <h2>إعدادات التطبيق</h2>
            <p class="ltr-inline">Well Drilling Simulator — Preferences &amp; System Info</p>
          </div>
        </div>

        <button class="sp-back-btn" @click="s3d.showSettingsPage = false">
          <ArrowRight :size="16" />
          <span>العودة إلى المحاكي</span>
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
                  <h3>Well Drilling Simulator</h3>
                  <p>محاكي حفر الآبار والسيطرة على البئر — حاسي مسعود (0 – 3,500 م)</p>
                </div>
                <span class="sp-ver-badge mono ltr-inline">v{{ currentVersion }}</span>
              </div>

              <div class="sp-divider"></div>

              <div class="sp-update-zone">
                <div class="uz-text">
                  <strong>التحديثات وسجل الإصدارات</strong>
                  <span>تحقق من توفر تحديث رسمي جديد للتطبيق أو استعرض التحسينات في الإصدار الحالي.</span>
                </div>
                <div class="sp-actions-row">
                  <AppUpdater />
                  <ChangelogModal button-label="سجل التحديثات (What's New)" />
                </div>
              </div>
            </div>
          </div>

          <!-- 2. Simulation Preferences -->
          <div v-else-if="activeSection === 'simulation'" class="sp-panel">
            <div class="sp-card">
              <h3>تفضيلات المحاكاة والفيزياء</h3>
              <p class="sp-card-desc">ضبط خيارات الكاميرا ثلاثية الأبعاد والنماذج الفيزيائية بدون التأثير على الأداء.</p>

              <div class="sp-toggle-list">
                <label class="sp-toggle-item">
                  <div class="st-info">
                    <Video :size="16" class="st-ico" />
                    <div>
                      <strong>تتبع الكاميرا الآلي (Auto Camera Follow)</strong>
                      <span>توجيه الكاميرا تلقائياً نحو المنصة أو الدقاق حسب العملية النشطة</span>
                    </div>
                  </div>
                  <input v-model="s3d.autoCameraFollow" type="checkbox" class="st-check" />
                </label>

                <label class="sp-toggle-item">
                  <div class="st-info">
                    <Sliders :size="16" class="st-ico" />
                    <div>
                      <strong>تأخير الطين الواقعي (Realistic Lag Time)</strong>
                      <span>تطبيق زمن انتقال الطين الفعلي من المضخات حتى البئر</span>
                    </div>
                  </div>
                  <input v-model="s3d.realisticLagTime" type="checkbox" class="st-check" />
                </label>

                <label class="sp-toggle-item">
                  <div class="st-info">
                    <Cpu :size="16" class="st-ico" />
                    <div>
                      <strong>المفاجآت الجيولوجية (Random Geohazards)</strong>
                      <span>تفعيل تغيرات ضغط مسام عشوائية في وحدة السيطرة على البئر</span>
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
                  <h3>المظهر والألوان (Appearance)</h3>
                  <p>اختر سمة الواجهة المناسبة لبيئة العمل.</p>
                </div>
                <span class="sp-pill">قابل للتوسيع</span>
              </div>

              <div class="sp-theme-grid">
                <button
                  class="theme-opt"
                  :class="{ active: selectedTheme === 'dark_industrial' }"
                  @click="selectedTheme = 'dark_industrial'"
                >
                  <div class="theme-swatch dark"></div>
                  <div class="theme-meta">
                    <strong>Dark Industrial</strong>
                    <span>السمة الصناعية الداكنة (#0b1120) — نشطة</span>
                  </div>
                </button>

                <button class="theme-opt disabled" disabled>
                  <div class="theme-swatch light"></div>
                  <div class="theme-meta">
                    <strong>Light Lab</strong>
                    <span>السمة الفاتحة للمختبرات — قريباً</span>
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
                  <h3>اللغة والوحدات الهندسية</h3>
                  <p>إعداد لغة الواجهة ونظام الوحدات القياسي.</p>
                </div>
                <span class="sp-pill">قريباً</span>
              </div>

              <div class="sp-field-row">
                <label>لغة واجهة المستخدم</label>
                <CustomSelect v-model="selectedLang" :options="langOptions" min-width="260px" />
              </div>

              <div class="sp-field-row">
                <label>نظام الوحدات الهندسية</label>
                <CustomSelect v-model="selectedUnit" :options="unitOptions" min-width="260px" />
              </div>
            </div>
          </div>

          <!-- 5. IT / Technical README Viewer -->
          <div v-else class="sp-panel">
            <div class="sp-card">
              <div class="sp-card-top">
                <div>
                  <h3>التوثيق التقني والأكاديمي — Technical README</h3>
                  <p>مرجع مخصص لمسؤولي تقنية المعلومات والمطورين (مُحمّل من meta/README.md).</p>
                </div>
                <span class="sp-pill ltr-inline">Markdown</span>
              </div>

              <div class="md-viewer" dir="ltr" v-html="renderedReadme"></div>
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
  color: #f8fafc;
}

.sp-title-grp p {
  margin: 2px 0 0;
  font-size: 0.74rem;
  color: #94a3b8;
}

.sp-back-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: #1e293b;
  color: #f8fafc;
  border: 1px solid #334155;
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
  color: #cbd5e1;
  cursor: pointer;
  text-align: right;
  transition: all 0.15s ease;
}

.sp-nav-btn:hover {
  background: rgba(255, 255, 255, 0.04);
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
  color: #f8fafc;
}

.sp-card p {
  margin: 4px 0 0;
  font-size: 0.78rem;
  color: #94a3b8;
}

.sp-about-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sp-divider {
  height: 1px;
  background: #1e293b;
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
  color: #f1f5f9;
}

.uz-text span {
  font-size: 0.76rem;
  color: #94a3b8;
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
  background: #0b1120;
  border: 1px solid #1e293b;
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
  color: #f59e0b;
  flex-shrink: 0;
}

.st-info strong {
  display: block;
  font-size: 0.82rem;
  color: #f1f5f9;
}

.st-info span {
  font-size: 0.72rem;
  color: #94a3b8;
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
  background: #0b1120;
  border: 1px solid #1e293b;
  border-radius: 10px;
  cursor: pointer;
  text-align: right;
  color: #e2e8f0;
}

.theme-opt.active {
  border-color: #f59e0b;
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
  border: 1px solid #334155;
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
}

.theme-meta span {
  font-size: 0.7rem;
  color: #94a3b8;
}

.sp-field-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-top: 1px solid #1e293b;
}

.sp-field-row label {
  font-size: 0.82rem;
  color: #cbd5e1;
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

/* Markdown Viewer for IT README */
.md-viewer {
  background: #0b1120;
  border: 1px solid #1e293b;
  border-radius: 10px;
  padding: 18px 22px;
  text-align: left;
  color: #cbd5e1;
  font-size: 0.82rem;
  line-height: 1.65;
  max-height: 520px;
  overflow-y: auto;
}

.md-viewer :deep(h1) {
  margin: 0 0 12px;
  font-size: 1.25rem;
  color: #f8fafc;
  border-bottom: 1px solid #1e293b;
  padding-bottom: 8px;
}

.md-viewer :deep(h2) {
  margin: 18px 0 8px;
  font-size: 1.02rem;
  color: #f59e0b;
}

.md-viewer :deep(h3) {
  margin: 14px 0 6px;
  font-size: 0.9rem;
  color: #34d399;
}

.md-viewer :deep(p) {
  margin: 0 0 10px;
}

.md-viewer :deep(ul),
.md-viewer :deep(ol) {
  margin: 0 0 12px;
  padding-left: 20px;
}

.md-viewer :deep(li + li) {
  margin-top: 4px;
}

.md-viewer :deep(strong) {
  color: #f8fafc;
}

.md-viewer :deep(code) {
  background: rgba(148, 163, 184, 0.14);
  color: #fcd34d;
  padding: 1px 5px;
  border-radius: 4px;
  font-family: "JetBrains Mono", monospace;
  font-size: 0.76rem;
}

.md-viewer :deep(pre) {
  background: #111827;
  border: 1px solid #1e293b;
  border-radius: 8px;
  padding: 12px;
  overflow-x: auto;
  margin: 10px 0;
}

.md-viewer :deep(pre code) {
  background: transparent;
  color: #e2e8f0;
  padding: 0;
}

.md-viewer :deep(table) {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.78rem;
  margin: 12px 0;
}

.md-viewer :deep(th),
.md-viewer :deep(td) {
  border: 1px solid #1e293b;
  padding: 7px 10px;
  text-align: left;
}

.md-viewer :deep(th) {
  background: #151f32;
  color: #f8fafc;
}

.md-viewer :deep(hr) {
  border: none;
  border-top: 1px solid #1e293b;
  margin: 16px 0;
}
</style>
