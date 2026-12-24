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
      brandTitle: "PetroSim Lab",
      brandSub: "منصة الهندسة البترولية — حاسي مسعود 3D",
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
      doneDesc: "تم تثبيت PetroSim Lab بأحدث إصدار وهو جاهز الآن.",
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
      brandTitle: "PetroSim Lab",
      brandSub: "Petroleum Engineering 3D — Hassi Messaoud",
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
      doneDesc: "PetroSim Lab is installed with the latest release.",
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
      uninstallDoneDesc: "PetroSim Lab has been removed per your selection.",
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
      brandTitle: "PetroSim Lab",
      brandSub: "Ingénierie Pétrolière 3D — Hassi Messaoud",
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
      doneDesc: "PetroSim Lab est installé et à jour.",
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
      uninstallDoneDesc: "PetroSim Lab a été supprimé selon votre choix.",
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
        <img :src="appLogoUrl" alt="PetroSim Lab" class="sb-logo" />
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
              href="https://github.com/abouhoraira2006/petrosim-lab"
              target="_blank"
              rel="noopener noreferrer"
              class="it-link mono"
            >
              github.com/abouhoraira2006/petrosim-lab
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

