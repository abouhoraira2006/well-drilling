<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  Globe,
  Layers,
  Loader2,
  Minus,
  Moon,
  Play,
  RefreshCw,
  ShieldCheck,
  Sun,
  Terminal,
  Trash2,
  UserCheck,
  Users,
  Wrench,
  X,
} from "lucide-vue-next";
import appLogoUrl from "../../src-tauri/icons/128x128.png";

type Lang = "ar" | "en" | "fr";
type Mode = "install" | "uninstall";
type Stage = "checking" | "ready" | "downloading" | "installing" | "uninstalling" | "done" | "error";

interface ReleaseInfo {
  version: string;
  notes: string;
  pub_date: string;
  download_url: string;
}

interface ProgressPayload {
  stage: "downloading" | "installing" | "uninstalling" | "done";
  downloaded: number;
  total: number;
  pct: number;
}

const lang = ref<Lang>("ar");
const instTheme = ref<"dark" | "light">("dark");
const acceptedTerms = ref(true);
const mode = ref<Mode>("install");
const isInstalled = ref(false);
const stage = ref<Stage>("checking");
const release = ref<ReleaseInfo | null>(null);
const offlinePayloadPath = ref<string | null>(null);
const errorMsg = ref<string | null>(null);
const errorKind = ref<"network" | "install">("network");
const perMachine = ref(false);
const deleteUserData = ref(false);
const downloadedBytes = ref(0);
const totalBytes = ref(0);
const progressPct = ref(0);
const activeSlide = ref(0);
const showItDrawer = ref(false);

let slideTimer: ReturnType<typeof setInterval> | null = null;
let unlistenProgress: UnlistenFn | null = null;

const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

const stepIndex = computed(() => {
  if (stage.value === "checking") return 0;
  if (stage.value === "ready") return 1;
  if (stage.value === "downloading" || stage.value === "installing" || stage.value === "uninstalling") return 2;
  if (stage.value === "done") return 3;
  return 1;
});

const copy = computed(() => {
  const dict = {
    ar: {
      brandTitle: "محاكي حفر الآبار 3D",
      brandSub: "منصة الهندسة البترولية — حاسي مسعود",
      steps: ["فحص أحدث نسخة", "إعدادات التثبيت", "التنزيل والتجهيز", "جاهز للتشغيل"],
      itBtn: "IT / المصدر",
      itTitle: "معلومات تقنية للمطورين ومسؤولي IT",
      itDesc: "الحزمة المصدرية وقناة التحديثات الرسمية:",
      itRepo: "المستودع الرسمي (GitHub)",
      itLicense: "الترخيص: GNU GPL-3.0",
      checking: "جاري التحقق من أحدث إصدار متاح...",
      latestBadge: "أحدث إصدار",
      offlineBadge: "وضع عدم الاتصال (محلي)",
      installOfflineBtn: "تثبيت النسخة المدمجة (بدون إنترنت)",
      offlineErr: "تعذر الاتصال بخادم التحديثات. تحقق من اتصال الإنترنت.",
      installErr: "تعذر تشغيل حزمة تثبيت Windows على هذا النظام.",
      retry: "إعادة المحاولة",
      back: "رجوع",
      scopeUser: "المستخدم الحالي",
      scopeUserSub: "تثبيت سريع بدون صلاحيات مدير (موصى به)",
      scopeMachine: "جميع المستخدمين",
      scopeMachineSub: "تثبيت على مستوى الجهاز (يتطلب UAC)",
      termsLabel: "أوافق على اتفاقية ترخيص GNU GPL-3.0 وشروط الاستخدام، بما في ذلك جمع بيانات تشخيصية مجهولة الهوية لتحسين الأداء.",
      installBtn: "تثبيت أحدث نسخة",
      downloading: "جاري تنزيل حزمة التطبيق...",
      installing: "جاري التثبيت في الخلفية...",
      doneTitle: "اكتمل التثبيت بنجاح",
      doneDesc: "تم تثبيت محاكي حفر الآبار بأحدث إصدار وهو جاهز الآن.",
      launchBtn: "تشغيل المحاكي الآن",
      closeBtn: "إغلاق",
      modeInstall: "تثبيت / تحديث",
      modeUninstall: "إزالة التثبيت",
      keepData: "إزالة البرنامج فقط",
      keepDataSub: "الاحتفاظ ببيانات الآبار والإعدادات المحفوظة",
      deleteData: "حذف البرنامج وكل البيانات",
      deleteDataSub: "إزالة نهائية للتطبيق وكافة الملفات المحلية",
      uninstallBtn: "تأكيد إزالة التثبيت",
      uninstalling: "جاري إزالة التثبيت...",
      uninstallDoneTitle: "تمت إزالة التثبيت",
      uninstallDoneDesc: "تمت إزالة البرنامج بنجاح وفقاً لاختيارك.",
      slides: [
        {
          tag: "3D Wellbore",
          title: "محاكاة ثلاثية الأبعاد لحاسي مسعود (0 – 3,500 م)",
          desc: "7 طبقات جيولوجية حقيقية مع التغليف والتسميت واختبارات LOT ومخاطر الحفر العضوية.",
          icon: Layers,
        },
        {
          tag: "IWCF Control",
          title: "التحكم في البئر بمعيار IWCF العالمي",
          desc: "كشف الرفسة (Kick)، إغلاق مانع الانفجار BOP، ورقة القتل التلقائية وتمدد الغاز.",
          icon: ShieldCheck,
        },
        {
          tag: "Rust Core",
          title: "محرك فيزياء حتمي مكتوب بلغة Rust",
          desc: "حسابات دقيقة للضغوط، الهيدروليك (SPP / ECD)، وتآكل الدقاق وإجهاد الأنابيب.",
          icon: Cpu,
        },
        {
          tag: "3D Equipment",
          title: "مكتبة معدات 3D تفاعلية وثلاث لغات",
          desc: "استعراض تفاعلي للمعدات مع دعم كامل للعربية والإنجليزية والفرنسية وتحديث تلقائي.",
          icon: Wrench,
        },
      ],
    },
    en: {
      brandTitle: "Well Drilling 3D Suite",
      brandSub: "Petroleum Engineering — Hassi Messaoud",
      steps: ["Version Check", "Preferences", "Download & Setup", "Ready"],
      itBtn: "IT / Source",
      itTitle: "IT & Developer Diagnostics",
      itDesc: "Official source repository and release channel:",
      itRepo: "GitHub Repository",
      itLicense: "License: GNU GPL-3.0",
      checking: "Checking for the latest available release...",
      latestBadge: "Latest",
      offlineBadge: "Offline Mode (Local)",
      installOfflineBtn: "Install Bundled Version (Offline)",
      offlineErr: "Unable to reach release server. Please check your internet connection.",
      installErr: "Failed to execute Windows setup payload on this host.",
      retry: "Retry",
      back: "Back",
      scopeUser: "Current User",
      scopeUserSub: "Fast install without admin UAC (Recommended)",
      scopeMachine: "All Users",
      scopeMachineSub: "System-wide install (Requires Admin UAC)",
      termsLabel: "I agree to the GNU GPL-3.0 License and Software Terms, including optional anonymous crash & performance diagnostics.",
      installBtn: "Install Latest Version",
      downloading: "Downloading application package...",
      installing: "Installing in background...",
      doneTitle: "Installation Complete",
      doneDesc: "Well Drilling Simulator is installed with the latest release.",
      launchBtn: "Launch Simulator",
      closeBtn: "Close",
      modeInstall: "Install / Update",
      modeUninstall: "Uninstall",
      keepData: "Remove app only",
      keepDataSub: "Keep saved well data and user preferences",
      deleteData: "Delete app & all data",
      deleteDataSub: "Permanently remove app and local storage",
      uninstallBtn: "Uninstall Now",
      uninstalling: "Uninstalling...",
      uninstallDoneTitle: "Uninstalled Successfully",
      uninstallDoneDesc: "Well Drilling has been removed per your selection.",
      slides: [
        {
          tag: "3D Wellbore",
          title: "3D Hassi Messaoud Drilling (0 – 3,500 m TVD)",
          desc: "7 authentic geological formations with casing, cementing, LOT, and organic geohazards.",
          icon: Layers,
        },
        {
          tag: "IWCF Control",
          title: "IWCF Standard Well Control",
          desc: "Kick detection, BOP shut-in, automated Kill Sheet, and Driller's Method gas migration.",
          icon: ShieldCheck,
        },
        {
          tag: "Rust Core",
          title: "Deterministic Rust Physics Core",
          desc: "Real-time hydraulics (SPP / ECD), rheology, ROP mechanics, and bit/pipe wear.",
          icon: Cpu,
        },
        {
          tag: "3D Equipment",
          title: "Interactive 3D Equipment Library",
          desc: "Inspect CAD-style 3D rig equipment with AR/EN/FR localization and auto-updates.",
          icon: Wrench,
        },
      ],
    },
    fr: {
      brandTitle: "Well Drilling 3D Suite",
      brandSub: "Ingénierie Pétrolière — Hassi Messaoud",
      steps: ["Vérification", "Préférences", "Téléchargement", "Prêt"],
      itBtn: "IT / Source",
      itTitle: "Diagnostics IT & Développeurs",
      itDesc: "Dépôt source officiel et canal de publication :",
      itRepo: "Dépôt GitHub",
      itLicense: "Licence : GNU GPL-3.0",
      checking: "Recherche de la dernière version disponible...",
      latestBadge: "Dernière",
      offlineBadge: "Mode Hors-ligne (Local)",
      installOfflineBtn: "Installer la version locale (Hors-ligne)",
      offlineErr: "Impossible de joindre le serveur. Vérifiez votre connexion.",
      installErr: "Échec d'exécution du programme d'installation Windows.",
      retry: "Réessayer",
      back: "Retour",
      scopeUser: "Utilisateur actuel",
      scopeUserSub: "Installation rapide sans droits admin (Recommandé)",
      scopeMachine: "Tous les utilisateurs",
      scopeMachineSub: "Installation système (Droits Admin UAC)",
      termsLabel: "J'accepte la licence GNU GPL-3.0 et les conditions d'utilisation, incluant les diagnostics anonymes de performance.",
      installBtn: "Installer la dernière version",
      downloading: "Téléchargement du package...",
      installing: "Installation en arrière-plan...",
      doneTitle: "Installation Terminée",
      doneDesc: "Well Drilling Simulator est installé et à jour.",
      launchBtn: "Lancer le Simulateur",
      closeBtn: "Fermer",
      modeInstall: "Installer / MàJ",
      modeUninstall: "Désinstaller",
      keepData: "Supprimer l'app uniquement",
      keepDataSub: "Conserver les données et préférences utilisateur",
      deleteData: "Tout supprimer",
      deleteDataSub: "Supprimer définitivement l'application et les données",
      uninstallBtn: "Désinstaller maintenant",
      uninstalling: "Désinstallation en cours...",
      uninstallDoneTitle: "Désinstallation Terminée",
      uninstallDoneDesc: "Well Drilling a été supprimé selon votre choix.",
      slides: [
        {
          tag: "3D Wellbore",
          title: "Forage 3D Hassi Messaoud (0 – 3 500 m TVD)",
          desc: "7 formations géologiques authentiques, tubage, cimentation, LOT et aléas organiques.",
          icon: Layers,
        },
        {
          tag: "IWCF Control",
          title: "Contrôle de Puits Norme IWCF",
          desc: "Détection de venue, fermeture BOP, Kill Sheet automatique et méthode du foreur.",
          icon: ShieldCheck,
        },
        {
          tag: "Rust Core",
          title: "Moteur Physique Déterministe Rust",
          desc: "Hydraulique temps réel (SPP / ECD), rhéologie, mécanique ROP et usure du trépan.",
          icon: Cpu,
        },
        {
          tag: "3D Equipment",
          title: "Bibliothèque 3D & Multi-langues",
          desc: "Inspecteur 3D des équipements, interface AR/EN/FR et mises à jour automatiques.",
          icon: Wrench,
        },
      ],
    },
  };
  return dict[lang.value];
});

const currentSlide = computed(() => copy.value.slides[activeSlide.value]);

function formatMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(2);
}

async function checkLatest() {
  stage.value = "checking";
  errorMsg.value = null;
  errorKind.value = "network";
  offlinePayloadPath.value = null;

  if (!isTauri) {
    release.value = {
      version: "0.2.22",
      notes: "Preview mode",
      pub_date: "",
      download_url: "",
    };
    stage.value = "ready";
    return;
  }

  try {
    const info = await invoke<ReleaseInfo>("fetch_latest_release");
    release.value = info;
    stage.value = "ready";
  } catch (err) {
    const localPath = await invoke<string | null>("check_offline_payload").catch(() => null);
    if (localPath) {
      offlinePayloadPath.value = localPath;
      stage.value = "ready";
      return;
    }
    errorKind.value = "network";
    errorMsg.value = err instanceof Error ? err.message : String(err);
    stage.value = "error";
  }
}

async function startInstall() {
  if (!release.value && !offlinePayloadPath.value) return;
  errorMsg.value = null;
  errorKind.value = "install";
  progressPct.value = 0;
  downloadedBytes.value = 0;
  totalBytes.value = 0;
  stage.value = offlinePayloadPath.value ? "installing" : "downloading";

  if (!isTauri) {
    progressPct.value = 100;
    stage.value = "done";
    return;
  }

  try {
    await invoke("run_smart_install", {
      downloadUrl: release.value?.download_url ?? null,
      perMachine: perMachine.value,
      offlinePath: offlinePayloadPath.value,
    });
    stage.value = "done";
  } catch (err) {
    errorKind.value = "install";
    errorMsg.value = err instanceof Error ? err.message : String(err);
    stage.value = "error";
  }
}

async function startUninstall() {
  errorMsg.value = null;
  errorKind.value = "install";
  progressPct.value = 15;
  stage.value = "uninstalling";

  if (!isTauri) {
    progressPct.value = 100;
    stage.value = "done";
    return;
  }

  try {
    await invoke("run_smart_uninstall", {
      deleteData: deleteUserData.value,
    });
    isInstalled.value = false;
    stage.value = "done";
  } catch (err) {
    errorKind.value = "install";
    errorMsg.value = err instanceof Error ? err.message : String(err);
    stage.value = "error";
  }
}

function switchMode(next: Mode) {
  mode.value = next;
  errorMsg.value = null;
  if (next === "uninstall") {
    stage.value = "ready";
  } else if (!release.value) {
    void checkLatest();
  } else {
    stage.value = "ready";
  }
}

function retryAction() {
  if (errorKind.value === "network") {
    void checkLatest();
  } else {
    errorMsg.value = null;
    stage.value = "ready";
  }
}

async function launchApp() {
  if (!isTauri) return;
  try {
    await invoke("launch_installed_app");
    await getCurrentWindow().close();
  } catch (err) {
    errorKind.value = "install";
    errorMsg.value = err instanceof Error ? err.message : String(err);
    stage.value = "error";
  }
}

async function minimizeWin() {
  if (isTauri) await getCurrentWindow().minimize();
}

async function closeWin() {
  if (isTauri) await getCurrentWindow().close();
}

onMounted(async () => {
  slideTimer = setInterval(() => {
    activeSlide.value = (activeSlide.value + 1) % 4;
  }, 4500);

  if (isTauri) {
    const [initMode, installed] = await Promise.all([
      invoke<string>("get_installer_mode"),
      invoke<boolean>("check_installed_app"),
    ]);
    isInstalled.value = installed;
    if (initMode === "uninstall") {
      mode.value = "uninstall";
    }

    unlistenProgress = await listen<ProgressPayload>("installer://progress", (e) => {
      const p = e.payload;
      stage.value = p.stage;
      downloadedBytes.value = p.downloaded;
      totalBytes.value = p.total;
      progressPct.value = p.pct;
    });
  }

  if (mode.value === "uninstall") {
    stage.value = "ready";
  } else {
    await checkLatest();
  }
});

onBeforeUnmount(() => {
  if (slideTimer) clearInterval(slideTimer);
  if (unlistenProgress) unlistenProgress();
});
</script>

<template>
  <div class="inst-shell" :class="{ light: instTheme === 'light' }" :dir="lang === 'ar' ? 'rtl' : 'ltr'">
    <!-- Left / Start Brand & Progress Sidebar -->
    <aside class="inst-sidebar" data-tauri-drag-region>
      <div class="sb-brand" data-tauri-drag-region>
        <img :src="appLogoUrl" alt="Well Drilling" class="sb-logo" />
        <div class="sb-titles">
          <h1>{{ copy.brandTitle }}</h1>
          <p>{{ copy.brandSub }}</p>
        </div>
      </div>

      <ol class="sb-steps">
        <li
          v-for="(label, idx) in copy.steps"
          :key="label"
          class="sb-step"
          :class="{ done: idx < stepIndex, active: idx === stepIndex }"
        >
          <span class="step-num mono">
            <Check v-if="idx < stepIndex" :size="12" />
            <span v-else>{{ idx + 1 }}</span>
          </span>
          <span class="step-lbl">{{ label }}</span>
        </li>
      </ol>

      <!-- Subtle IT / Developer Info Trigger (unobtrusive for normal users) -->
      <div class="sb-footer">
        <button class="it-subtle-btn" @click="showItDrawer = !showItDrawer">
          <Terminal :size="12" />
          <span>{{ copy.itBtn }}</span>
        </button>
      </div>
    </aside>

    <!-- Main Right Workspace -->
    <div class="inst-content">
      <!-- Top Controls Bar -->
      <header class="top-bar" data-tauri-drag-region>
        <div class="top-pills">
          <div v-if="release && mode === 'install'" class="ver-pill mono ltr-inline">
            {{ copy.latestBadge }}: v{{ release.version }}
          </div>
          <div v-else-if="offlinePayloadPath && mode === 'install'" class="ver-pill offline mono">
            {{ copy.offlineBadge }}
          </div>
          <div v-if="isInstalled || mode === 'uninstall'" class="mode-switch">
            <button
              class="ms-btn"
              :class="{ active: mode === 'install' }"
              :disabled="stage === 'downloading' || stage === 'installing' || stage === 'uninstalling'"
              @click="switchMode('install')"
            >
              {{ copy.modeInstall }}
            </button>
            <button
              class="ms-btn danger"
              :class="{ active: mode === 'uninstall' }"
              :disabled="stage === 'downloading' || stage === 'installing' || stage === 'uninstalling'"
              @click="switchMode('uninstall')"
            >
              {{ copy.modeUninstall }}
            </button>
          </div>
        </div>

        <div class="win-controls">
          <div class="lang-pills">
            <Globe :size="13" class="lang-ico" />
            <button
              v-for="l in (['ar', 'en', 'fr'] as Lang[])"
              :key="l"
              class="lp-btn"
              :class="{ active: lang === l }"
              @click="lang = l"
            >
              {{ l.toUpperCase() }}
            </button>
          </div>

          <button
            class="win-btn"
            :aria-label="instTheme === 'dark' ? 'Light Mode' : 'Dark Mode'"
            @click="instTheme = instTheme === 'dark' ? 'light' : 'dark'"
          >
            <Sun v-if="instTheme === 'dark'" :size="14" />
            <Moon v-else :size="14" />
          </button>

          <button class="win-btn" aria-label="Minimize" @click="minimizeWin">
            <Minus :size="14" />
          </button>
          <button class="win-btn close" aria-label="Close" @click="closeWin">
            <X :size="14" />
          </button>
        </div>
      </header>

      <!-- Main Body -->
      <main class="main-body">
        <!-- Rotating Feature Showcase -->
        <section class="showcase-card">
          <Transition name="fade-slide" mode="out-in">
            <div :key="activeSlide" class="slide-row">
              <div class="slide-ico">
                <component :is="currentSlide.icon" :size="24" />
              </div>
              <div class="slide-text">
                <span class="slide-tag mono ltr-inline">{{ currentSlide.tag }}</span>
                <h2>{{ currentSlide.title }}</h2>
                <p>{{ currentSlide.desc }}</p>
              </div>
            </div>
          </Transition>

          <div class="slide-dots">
            <button
              v-for="idx in 4"
              :key="idx"
              class="dot-btn"
              :class="{ active: activeSlide === idx - 1 }"
              :aria-label="`Slide ${idx}`"
              @click="activeSlide = idx - 1"
            ></button>
          </div>
        </section>

        <!-- Action Panel -->
        <section class="action-panel">
          <!-- Checking -->
          <div v-if="stage === 'checking'" class="state-center">
            <Loader2 :size="20" class="spin gold" />
            <span>{{ copy.checking }}</span>
          </div>

          <!-- Ready (Install) -->
          <div v-else-if="stage === 'ready' && mode === 'install' && (release || offlinePayloadPath)" class="ready-wrap">
            <div class="scope-grid">
              <label class="scope-card" :class="{ active: !perMachine }">
                <input v-model="perMachine" type="radio" :value="false" />
                <UserCheck :size="18" class="sc-ico" />
                <div class="sc-txt">
                  <strong>{{ copy.scopeUser }}</strong>
                  <span>{{ copy.scopeUserSub }}</span>
                </div>
              </label>

              <label class="scope-card" :class="{ active: perMachine }">
                <input v-model="perMachine" type="radio" :value="true" />
                <Users :size="18" class="sc-ico" />
                <div class="sc-txt">
                  <strong>{{ copy.scopeMachine }}</strong>
                  <span>{{ copy.scopeMachineSub }}</span>
                </div>
              </label>
            </div>

            <label class="terms-row">
              <input v-model="acceptedTerms" type="checkbox" class="terms-chk" />
              <span>{{ copy.termsLabel }}</span>
            </label>

            <button class="cta-btn" :disabled="!acceptedTerms" @click="startInstall">
              <Download :size="17" />
              <span v-if="release">{{ copy.installBtn }} (v{{ release.version }})</span>
              <span v-else>{{ copy.installOfflineBtn }}</span>
            </button>
          </div>

          <!-- Ready (Uninstall) -->
          <div v-else-if="stage === 'ready' && mode === 'uninstall'" class="ready-wrap">
            <div class="scope-grid">
              <label class="scope-card" :class="{ active: !deleteUserData }">
                <input v-model="deleteUserData" type="radio" :value="false" />
                <ShieldCheck :size="18" class="sc-ico" />
                <div class="sc-txt">
                  <strong>{{ copy.keepData }}</strong>
                  <span>{{ copy.keepDataSub }}</span>
                </div>
              </label>

              <label class="scope-card danger-card" :class="{ active: deleteUserData }">
                <input v-model="deleteUserData" type="radio" :value="true" />
                <Trash2 :size="18" class="sc-ico" />
                <div class="sc-txt">
                  <strong>{{ copy.deleteData }}</strong>
                  <span>{{ copy.deleteDataSub }}</span>
                </div>
              </label>
            </div>

            <button class="cta-btn danger-btn" @click="startUninstall">
              <Trash2 :size="17" />
              <span>{{ copy.uninstallBtn }}</span>
            </button>
          </div>

          <!-- Downloading / Installing / Uninstalling -->
          <div
            v-else-if="stage === 'downloading' || stage === 'installing' || stage === 'uninstalling'"
            class="prog-wrap"
          >
            <div class="prog-hdr">
              <span class="prog-lbl">
                <Loader2 :size="16" class="spin gold" />
                {{
                  stage === "downloading"
                    ? copy.downloading
                    : stage === "installing"
                      ? copy.installing
                      : copy.uninstalling
                }}
              </span>
              <span class="mono ltr-inline prog-num">
                {{ progressPct }}%
                <template v-if="stage === 'downloading' && totalBytes > 0">
                  ({{ formatMb(downloadedBytes) }} / {{ formatMb(totalBytes) }} MB)
                </template>
              </span>
            </div>
            <div class="prog-track">
              <div class="prog-fill" :style="{ width: `${progressPct}%` }"></div>
            </div>
          </div>

          <!-- Done -->
          <div v-else-if="stage === 'done'" class="done-wrap">
            <div class="done-info">
              <CheckCircle2 :size="28" class="emerald" />
              <div>
                <h3>{{ mode === "uninstall" ? copy.uninstallDoneTitle : copy.doneTitle }}</h3>
                <p>{{ mode === "uninstall" ? copy.uninstallDoneDesc : copy.doneDesc }}</p>
              </div>
            </div>
            <div class="done-actions">
              <button v-if="mode === 'install'" class="cta-btn emerald-btn" @click="launchApp">
                <Play :size="16" />
                <span>{{ copy.launchBtn }}</span>
              </button>
              <button class="sec-btn" @click="closeWin">{{ copy.closeBtn }}</button>
            </div>
          </div>

          <!-- Error -->
          <div v-else-if="stage === 'error'" class="err-wrap">
            <div class="err-top">
              <AlertTriangle :size="18" class="err-ico" />
              <span>{{ errorKind === "network" ? copy.offlineErr : copy.installErr }}</span>
            </div>
            <p v-if="errorMsg" class="err-detail mono ltr-inline">{{ errorMsg }}</p>
            <button class="sec-btn" @click="retryAction">
              <RefreshCw :size="14" />
              <span>{{ errorKind === "network" ? copy.retry : copy.back }}</span>
            </button>
          </div>
        </section>
      </main>
    </div>

    <!-- Subtle IT / Developer Info Modal (only opened via bottom-corner IT button) -->
    <div v-if="showItDrawer" class="it-backdrop" @click.self="showItDrawer = false">
      <div class="it-modal">
        <div class="it-hdr">
          <div class="it-title">
            <Terminal :size="15" />
            <strong>{{ copy.itTitle }}</strong>
          </div>
          <button class="win-btn" @click="showItDrawer = false"><X :size="14" /></button>
        </div>
        <p class="it-desc">{{ copy.itDesc }}</p>
        <div class="it-box" dir="ltr">
          <div class="it-row">
            <span>{{ copy.itRepo }}</span>
            <a
              href="https://github.com/abouhoraira2006/well-drilling"
              target="_blank"
              rel="noopener noreferrer"
              class="it-link mono"
            >
              github.com/abouhoraira2006/well-drilling
              <ExternalLink :size="12" />
            </a>
          </div>
          <div class="it-row">
            <span class="mono">{{ copy.itLicense }}</span>
            <span class="mono">Tauri v2 + Rust</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html,
body,
#app {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #0b1120;
  color: #f8fafc;
  font-family: "Cairo", "IBM Plex Sans", "Segoe UI", system-ui, sans-serif;
  user-select: none;
}

.mono {
  font-family: "JetBrains Mono", ui-monospace, monospace;
}

.ltr-inline {
  direction: ltr;
  unicode-bidi: isolate;
}
</style>

<style scoped>
.inst-shell {
  width: 100%;
  height: 100vh;
  display: grid;
  grid-template-columns: 255px 1fr;
  background: #0f172a;
  border: 1px solid rgba(148, 163, 184, 0.2);
}

/* Left Brand Sidebar */
.inst-sidebar {
  background: linear-gradient(180deg, #070c17 0%, #0b1120 100%);
  border-inline-end: 1px solid rgba(148, 163, 184, 0.14);
  padding: 20px 18px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
}

.sb-brand {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}

.sb-logo {
  width: 56px;
  height: 56px;
  border-radius: 14px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
}

.sb-titles h1 {
  font-size: 1rem;
  font-weight: 800;
  color: #f8fafc;
  line-height: 1.3;
}

.sb-titles p {
  font-size: 0.72rem;
  color: #94a3b8;
  margin-top: 3px;
}

.sb-steps {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
}

.sb-step {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.78rem;
  color: #64748b;
  transition: color 0.2s ease;
}

.sb-step.active {
  color: #f8fafc;
  font-weight: 700;
}

.sb-step.done {
  color: #34d399;
}

.step-num {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 1px solid #334155;
  background: #0f172a;
  display: grid;
  place-items: center;
  font-size: 0.7rem;
  flex-shrink: 0;
}

.sb-step.active .step-num {
  border-color: #f59e0b;
  background: rgba(245, 158, 11, 0.16);
  color: #f59e0b;
}

.sb-step.done .step-num {
  border-color: #10b981;
  background: rgba(16, 185, 129, 0.18);
  color: #34d399;
}

.sb-footer {
  border-top: 1px solid rgba(148, 163, 184, 0.1);
  padding-top: 10px;
}

.it-subtle-btn {
  background: transparent;
  border: none;
  color: #475569;
  font-size: 0.68rem;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 6px;
  transition: color 0.15s ease, background 0.15s ease;
}

.it-subtle-btn:hover {
  color: #94a3b8;
  background: rgba(148, 163, 184, 0.08);
}

/* Right Content Pane */
.inst-content {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: radial-gradient(circle at top right, rgba(6, 182, 212, 0.08), transparent 50%),
    #0f172a;
}

.top-bar {
  height: 46px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
}

.top-pills,
.win-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ver-pill {
  font-size: 0.7rem;
  font-weight: 700;
  color: #34d399;
  background: rgba(16, 185, 129, 0.14);
  border: 1px solid rgba(16, 185, 129, 0.35);
  border-radius: 999px;
  padding: 3px 10px;
}

.ver-pill.offline {
  color: #fbbf24;
  background: rgba(245, 158, 11, 0.14);
  border-color: rgba(245, 158, 11, 0.38);
}

.mode-switch {
  display: inline-flex;
  background: #0b1120;
  border: 1px solid #1e293b;
  border-radius: 999px;
  padding: 2px;
  gap: 2px;
}

.ms-btn {
  background: transparent;
  border: none;
  color: #94a3b8;
  font-size: 0.68rem;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
  cursor: pointer;
}

.ms-btn.active {
  background: rgba(245, 158, 11, 0.18);
  color: #f59e0b;
}

.ms-btn.danger.active {
  background: rgba(239, 68, 68, 0.18);
  color: #f87171;
}

.lang-pills {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  background: #0b1120;
  border: 1px solid #1e293b;
  border-radius: 7px;
  padding: 2px 5px;
}

.lang-ico {
  color: #64748b;
  margin-inline-end: 2px;
}

.lp-btn {
  background: transparent;
  border: none;
  color: #94a3b8;
  font-size: 0.66rem;
  font-weight: 700;
  padding: 3px 6px;
  border-radius: 4px;
  cursor: pointer;
}

.lp-btn.active {
  background: rgba(245, 158, 11, 0.2);
  color: #f59e0b;
}

.win-btn {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: #94a3b8;
  display: grid;
  place-items: center;
  cursor: pointer;
}

.win-btn:hover {
  background: #1e293b;
  color: #f8fafc;
}

.win-btn.close:hover {
  background: #ef4444;
  color: #ffffff;
}

.main-body {
  flex: 1;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
}

.showcase-card {
  background: #1b2336;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 14px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.slide-row {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 92px;
}

.slide-ico {
  width: 52px;
  height: 52px;
  border-radius: 13px;
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: #f59e0b;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.slide-tag {
  display: inline-block;
  font-size: 0.65rem;
  font-weight: 700;
  color: #38bdf8;
  margin-bottom: 3px;
}

.slide-text h2 {
  font-size: 1rem;
  color: #f8fafc;
  margin-bottom: 4px;
}

.slide-text p {
  font-size: 0.78rem;
  color: #94a3b8;
  line-height: 1.55;
}

.slide-dots {
  display: flex;
  justify-content: center;
  gap: 6px;
}

.dot-btn {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  border: none;
  background: #334155;
  cursor: pointer;
  transition: width 0.2s ease, background 0.2s ease;
}

.dot-btn.active {
  width: 24px;
  background: #f59e0b;
}

.action-panel {
  background: #1b2336;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 14px;
  padding: 16px 18px;
}

.state-center {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 0.86rem;
  color: #cbd5e1;
  padding: 18px 0;
}

.ready-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.scope-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.scope-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  background: #0f172a;
  border: 1px solid #334155;
  border-radius: 10px;
  padding: 10px 12px;
  min-height: 56px;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
}

.scope-card input {
  display: none;
}

.sc-ico {
  color: #64748b;
  flex-shrink: 0;
  margin-top: 2px;
}

.scope-card.active {
  border-color: #22c55e;
  background: rgba(34, 197, 94, 0.08);
}

.scope-card.active .sc-ico {
  color: #22c55e;
}

.scope-card.danger-card.active {
  border-color: #ef4444;
  background: rgba(239, 68, 68, 0.08);
}

.scope-card.danger-card.active .sc-ico {
  color: #ef4444;
}

.sc-txt strong {
  display: block;
  font-size: 0.78rem;
  color: #f8fafc;
}

.sc-txt span {
  display: block;
  font-size: 0.68rem;
  color: #94a3b8;
  margin-top: 2px;
}

.cta-btn {
  width: 100%;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 10px;
  border: none;
  background: #22c55e;
  color: #052e16;
  font-weight: 800;
  font-size: 0.88rem;
  cursor: pointer;
  transition: filter 0.15s ease;
}

.cta-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.terms-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 0.7rem;
  color: #94a3b8;
  line-height: 1.45;
  cursor: pointer;
}

.terms-chk {
  margin-top: 2px;
  accent-color: #22c55e;
  flex-shrink: 0;
}

/* Light Lab Mode for Installer */
.inst-shell.light {
  background: #f1f5f9;
  color: #0f172a;
}

.inst-shell.light .inst-sidebar {
  background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
  border-inline-end-color: rgba(15, 23, 42, 0.12);
}

.inst-shell.light .sb-titles h1,
.inst-shell.light .sb-step.active,
.inst-shell.light .slide-text h2,
.inst-shell.light .sc-txt strong,
.inst-shell.light .prog-lbl {
  color: #0f172a;
}

.inst-shell.light .inst-content {
  background: #f1f5f9;
}

.inst-shell.light .showcase-card,
.inst-shell.light .action-panel,
.inst-shell.light .scope-card,
.inst-shell.light .lang-pills,
.inst-shell.light .mode-switch {
  background: #ffffff;
  border-color: rgba(15, 23, 42, 0.14);
}

.inst-shell.light .step-num {
  background: #ffffff;
  border-color: #cbd5e1;
}

.inst-shell.light .sec-btn {
  background: #e2e8f0;
  color: #0f172a;
  border-color: #cbd5e1;
}

.inst-shell.light .terms-row,
.inst-shell.light .slide-text p,
.inst-shell.light .sc-txt span {
  color: #475569;
}

.cta-btn:hover:not(:disabled) {
  filter: brightness(1.08);
}

.cta-btn.danger-btn {
  background: #ef4444;
  color: #ffffff;
}

.sec-btn {
  min-height: 40px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 10px;
  border: 1px solid #334155;
  background: #0f172a;
  color: #e2e8f0;
  font-weight: 700;
  font-size: 0.8rem;
  cursor: pointer;
}

.prog-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 6px 0;
}

.prog-hdr {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.8rem;
}

.prog-lbl {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #f8fafc;
  font-weight: 700;
}

.prog-num {
  color: #38bdf8;
  font-size: 0.76rem;
}

.prog-track {
  height: 10px;
  background: #0b1120;
  border: 1px solid #334155;
  border-radius: 999px;
  overflow: hidden;
}

.prog-fill {
  height: 100%;
  background: linear-gradient(90deg, #f59e0b, #22c55e);
  transition: width 0.2s ease;
}

.done-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.done-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.done-info h3 {
  font-size: 0.96rem;
  color: #34d399;
}

.done-info p {
  font-size: 0.76rem;
  color: #94a3b8;
}

.done-actions {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
}

.err-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
}

.err-top {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  color: #fca5a5;
  font-weight: 700;
}

.err-ico {
  color: #ef4444;
  flex-shrink: 0;
}

.err-detail {
  font-size: 0.72rem;
  color: #94a3b8;
}

/* Subtle IT Modal */
.it-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.75);
  display: grid;
  place-items: center;
  z-index: 50;
}

.it-modal {
  width: min(440px, 90vw);
  background: #0b1120;
  border: 1px solid #334155;
  border-radius: 12px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.it-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.it-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #f59e0b;
  font-size: 0.85rem;
}

.it-desc {
  font-size: 0.74rem;
  color: #94a3b8;
}

.it-box {
  background: #0f172a;
  border: 1px solid #1e293b;
  border-radius: 8px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 0.74rem;
}

.it-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: #cbd5e1;
}

.it-link {
  color: #38bdf8;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.it-link:hover {
  text-decoration: underline;
}

.gold {
  color: #f59e0b;
}

.emerald {
  color: #22c55e;
}

.spin {
  animation: inst-spin 1s linear infinite;
}

@keyframes inst-spin {
  to {
    transform: rotate(360deg);
  }
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateY(4px);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
  .fade-slide-enter-active,
  .fade-slide-leave-active,
  .prog-fill,
  .dot-btn {
    transition: none;
  }
}
</style>
