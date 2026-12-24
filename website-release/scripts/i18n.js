(function () {
  const LANG_KEY = "petrosim_website_lang";
  const THEME_KEY = "petrosim_website_theme";

  const translations = {
    en: {
      "app.title": "PetroSim Lab — 3D Petroleum Engineering Simulator",
      "nav.capabilities": "Architecture",
      "nav.roadmap": "Roadmap",
      "nav.download": "Download",
      "hero.eyebrow": "Hassi Messaoud 0–3,500 m TVD · Deterministic Rust Core",
      "hero.title": "Precision 3D Petroleum Engineering",
      "hero.subtitle": "Offline desktop simulator for deep well drilling, IWCF well control, 2D/3D completion, and CAD-grade 3D rig equipment.",
      "hero.allReleases": "All Releases",
      "hero.meta": "Windows 10/11 (x64) · Linux · Offline .wdr",
      "tab.drilling": "Drilling 3D",
      "tab.iwcf": "IWCF Well Control",
      "tab.completion": "Well Completion 2D/3D",
      "tab.equipment": "3D Equipment Library",
      "chrome.title": "PetroSim Lab — Desktop Viewport",
      "chrome.spec": "Tauri v2 · Rust · Three.js",
      "row1.kicker": "Drilling & IWCF",
      "row1.title": "Full-Well Drilling & IWCF Kill Sheet",
      "row1.desc": "Execute a complete 0–3,500 m Hassi Messaoud drilling campaign with real-time hydraulics, leak-off tests, and IWCF kick mitigation.",
      "row1.b1": "7 authentic geological strata with organic geohazards",
      "row1.b2": "BOP shut-in, remote choke control, and Driller's Method",
      "row1.b3": "Live 3D rig, subsurface wellbore, and Bit Cam",
      "row2.kicker": "Well Completion",
      "row2.title": "Synchronized 2D / 3D Completion Workbench",
      "row2.desc": "Assemble production strings from surface tree to perforated liner with mechanical validation and sequential commissioning.",
      "row2.b1": "Tubing, packers, SCSSV, SSD, and sand-control screens",
      "row2.b2": "Pressure test, annulus isolation, and nodal flow checks",
      "row2.b3": "Instant toggle between 2D engineering schematic and 3D scene",
      "row3.kicker": "Equipment Inspector",
      "row3.title": "Interactive 3D Equipment Library",
      "row3.desc": "Inspect 20+ drilling and completion components in an interactive 3D cutaway showroom with matching 2D technical schematics.",
      "row3.b1": "Christmas trees, BOP stacks, PDC bits, mud pumps, and packers",
      "row3.b2": "3/4 Hero, Front Cutaway, Close-Up, and Auto-Rotate presets",
      "row3.b3": "Localized component specs across AR, EN, and FR",
      "row4.kicker": "Workspace & PVT",
      "row4.title": "Portable .wdr Projects & Black-Oil PVT Core",
      "row4.desc": "Launch campaigns from a native desktop hub and store complete drilling, completion, and PVT fluid states in portable .wdr files.",
      "row4.b1": "Self-contained .wdr workspace persistence & templates",
      "row4.b2": "Built-in Black-Oil PVT calculation core (Standing & Vasquez-Beggs)",
      "row4.b3": "Zero-cloud offline execution with signed auto-updates",
      "road.kicker": "Platform Roadmap",
      "road.title": "Release Progression",
      "road.1.status": "Available",
      "road.1.title": "Drilling & IWCF Core",
      "road.1.desc": "Rust hydraulics, geohazards, and Kill Sheet.",
      "road.2.status": "Available",
      "road.2.title": "Well Completion 2D/3D",
      "road.2.desc": "Tubing, packers, gas lift, and sand control.",
      "road.3.status": "In Progress",
      "road.3.title": "PVT UI & Well Testing",
      "road.3.desc": "Black-Oil PVT core included; interactive PVT UI & transient testing in progress.",
      "road.4.status": "Planned",
      "road.4.title": "Reservoir & Sandbox",
      "road.4.desc": "3D porous-media grid and custom scenarios.",
      "footer.copy": "PetroSim Lab · Desktop Petroleum Engineering Simulator",
      "footer.releases": "Releases",
      "footer.repo": "GitHub",
      "dl.pageTitle": "Download PetroSim Lab — Desktop Installer",
      "dl.title": "Download PetroSim Lab",
      "dl.subtitle": "Standalone desktop installer with built-in Rust physics core, 3D WebGL scenes, and offline .wdr project support.",
      "dl.archiveFallback": "Open Release Archive on GitHub ↗",
      "dl.reqTitle": "System Requirements",
      "dl.req1": "Windows 10 / 11 (64-bit) or Linux x64",
      "dl.req2": "WebGL / OpenGL-capable graphics adapter",
      "dl.req3": "Offline execution — no cloud account required",
      "dl.req4": "Full .wdr workspace file compatibility",
      "dl.hintTitle": "Installation & Upgrade",
      "dl.hintBody": "Run the downloaded installer directly. Existing installations update in-place while preserving your saved .wdr campaigns and preferences.",
      "dl.whatsNew": "What's New",
      "dl.allReleasesLink": "Release Archive ↗",
      "dl.backHome": "Home"
    },
    ar: {
      "app.title": "PetroSim Lab — محاكي هندسة البترول ثلاثي الأبعاد",
      "nav.capabilities": "البنية",
      "nav.roadmap": "خارطة الطريق",
      "nav.download": "التنزيل",
      "hero.eyebrow": "نموذج حاسي مسعود 0–3,500 م TVD · نواة Rust حتمية",
      "hero.title": "دقة هندسة البترول ثلاثية الأبعاد",
      "hero.subtitle": "تطبيق مكتبي مستقل لمحاكاة الحفر العميق، السيطرة على الآبار (IWCF)، إتمام الآبار 2D/3D، وفحص المعدات ثلاثية الأبعاد.",
      "hero.allReleases": "جميع الإصدارات",
      "hero.meta": "Windows 10/11 (x64) · Linux · ملفات .wdr محمولة",
      "tab.drilling": "الحفر 3D",
      "tab.iwcf": "السيطرة IWCF",
      "tab.completion": "إتمام الآبار 2D/3D",
      "tab.equipment": "مكتبة المعدات 3D",
      "chrome.title": "PetroSim Lab — نافذة العرض المكتبية",
      "chrome.spec": "Tauri v2 · Rust · Three.js",
      "row1.kicker": "الحفر و IWCF",
      "row1.title": "محاكاة الحفر الكاملة وبطاقة القتل IWCF",
      "row1.desc": "تنفيذ حملة حفر متكاملة حتى 3,500 م في حاسي مسعود مع حسابات الهيدروليك واختبار LOT ومعالجة الرفسة.",
      "row1.b1": "7 طبقات جيولوجية حقيقية مع مخاطر الحفر العضوية",
      "row1.b2": "إغلاق BOP، التحكم بالخانق عن بُعد، وطريقة الحفار",
      "row1.b3": "مشهد 3D مباشر للمنصة والبئر وكاميرا الدقاق",
      "row2.kicker": "إتمام الآبار",
      "row2.title": "بيئة إتمام الآبار المتزامنة 2D / 3D",
      "row2.desc": "تصميم سلسلة الإنتاج من رأس البئر حتى التثقيب السفلي مع التحقق الميكانيكي والتشغيل المرحلي.",
      "row2.b1": "أنابيب الإنتاج، الحشوات، صمامات SCSSV، ومرشحات الرمال",
      "row2.b2": "اختبار الضغط، عزل الفراغ الحلقي، وفحص الإنتاج",
      "row2.b3": "تبديل فوري بين المخطط الهندسي 2D والمشهد ثلاثي الأبعاد",
      "row3.kicker": "فحص المعدات",
      "row3.title": "مكتبة المعدات التفاعلية ثلاثية الأبعاد",
      "row3.desc": "استعراض أكثر من 20 معدة حفر وإتمام بنماذج 3D مقطعية ومخططات 2D تقنية متطابقة.",
      "row3.b1": "شجرة الميلاد، مجموعة BOP، لقم PDC، ومضخات الطين",
      "row3.b2": "زوايا عرض مقطعية ودوران تلقائي تفاعلي",
      "row3.b3": "مواصفات وتسميات دقيقة بالعربية والإنجليزية والفرنسية",
      "row4.kicker": "مساحة العمل و PVT",
      "row4.title": "مشاريع .wdr المحمولة ونواة Black-Oil PVT",
      "row4.desc": "إطلاق الحملات من مركز تحكم مكتبي وحفظ كامل بيانات الحفر والإتمام والموائع في ملفات .wdr مستقلة.",
      "row4.b1": "حفظ محلي متكامل لقوالب ومشاريع .wdr",
      "row4.b2": "نواة حسابات Black-Oil PVT المدمجة (Standing وVasquez-Beggs)",
      "row4.b3": "تشغيل مستقل دون سحابة مع تحديثات تلقائية موقّعة",
      "road.kicker": "مسار التطوير",
      "road.title": "مراحل تطور المنصة",
      "road.1.status": "متاح",
      "road.1.title": "نواة الحفر و IWCF",
      "road.1.desc": "هيدروليك Rust، المخاطر الجيولوجية، وبطاقة القتل.",
      "road.2.status": "متاح",
      "road.2.title": "إتمام الآبار 2D/3D",
      "road.2.desc": "أنابيب الإنتاج، الحشوات، الرفع بالغاز، والرمال.",
      "road.3.status": "قيد التطوير",
      "road.3.title": "واجهة PVT واختبارات الآبار",
      "road.3.desc": "نواة حسابات Black-Oil PVT مدمجة؛ واجهة PVT واختبارات الضغط قيد التطوير.",
      "road.4.status": "مخطط",
      "road.4.title": "المكامن ومساحة العمل الحرة",
      "road.4.desc": "شبكة تدفق ثلاثية الأبعاد وسيناريوهات تعليمية.",
      "footer.copy": "PetroSim Lab · محاكي مكتبي لهندسة البترول",
      "footer.releases": "الإصدارات",
      "footer.repo": "GitHub",
      "dl.pageTitle": "تنزيل PetroSim Lab — المثبّت المكتبي",
      "dl.title": "تنزيل PetroSim Lab",
      "dl.subtitle": "مثبّت مكتبي مستقل يتضمن نواة الفيزياء بلغة Rust ومشاهد WebGL ثلاثية الأبعاد ودعم مشاريع .wdr.",
      "dl.archiveFallback": "فتح أرشيف الإصدارات على GitHub ↗",
      "dl.reqTitle": "متطلبات التشغيل",
      "dl.req1": "Windows 10 / 11 (64-bit) أو Linux x64",
      "dl.req2": "بطاقة رسوميات تدعم WebGL / OpenGL",
      "dl.req3": "تشغيل محلي كامل بدون حساب سحابي",
      "dl.req4": "توافق تام مع ملفات مشاريع .wdr",
      "dl.hintTitle": "التثبيت والتحديث",
      "dl.hintBody": "شغّل ملف التثبيت مباشرة. يتم تحديث النسخ المثبتة مسبقاً في مكانها مع الحفاظ على جميع مشاريعك وإعداداتك.",
      "dl.whatsNew": "الجديد في هذا الإصدار",
      "dl.allReleasesLink": "أرشيف الإصدارات ↗",
      "dl.backHome": "الرئيسية"
    },
    fr: {
      "app.title": "PetroSim Lab — Simulateur 3D d'Ingénierie Pétrolière",
      "nav.capabilities": "Architecture",
      "nav.roadmap": "Feuille de route",
      "nav.download": "Télécharger",
      "hero.eyebrow": "Modèle Hassi Messaoud 0–3 500 m TVD · Noyau Rust",
      "hero.title": "Ingénierie Pétrolière 3D de Précision",
      "hero.subtitle": "Simulateur desktop autonome pour le forage profond, le contrôle de puits (IWCF), la complétion 2D/3D et l'inspection 3D.",
      "hero.allReleases": "Toutes les versions",
      "hero.meta": "Windows 10/11 (x64) · Linux · Projets .wdr",
      "tab.drilling": "Forage 3D",
      "tab.iwcf": "Contrôle IWCF",
      "tab.completion": "Complétion 2D/3D",
      "tab.equipment": "Équipements 3D",
      "chrome.title": "PetroSim Lab — Fenêtre Desktop",
      "chrome.spec": "Tauri v2 · Rust · Three.js",
      "row1.kicker": "Forage & IWCF",
      "row1.title": "Forage Complet & Kill Sheet IWCF",
      "row1.desc": "Réalisez une campagne complète 0–3 500 m sur Hassi Messaoud avec hydraulique temps réel, tests LOT et gestion des venues.",
      "row1.b1": "7 formations géologiques authentiques et aléas organiques",
      "row1.b2": "Fermeture BOP, duse télécommandée et méthode du foreur",
      "row1.b3": "Scène 3D chantier, puits souterrain et Bit Cam",
      "row2.kicker": "Complétion",
      "row2.title": "Atelier de Complétion 2D / 3D Synchronisé",
      "row2.desc": "Assemblez la colonne de production jusqu'au liner perforé avec validation mécanique et mise en production séquentielle.",
      "row2.b1": "Tubing, packers, SCSSV, SSD et crépines anti-sable",
      "row2.b2": "Test de pression, isolation annulaire et débit nodal",
      "row2.b3": "Bascule instantanée entre schéma 2D et vue 3D",
      "row3.kicker": "Inspecteur 3D",
      "row3.title": "Bibliothèque d'Équipements 3D Interactive",
      "row3.desc": "Explorez plus de 20 composants de forage et complétion en coupe 3D interactive avec schémas techniques 2D.",
      "row3.b1": "Arbre de Noël, BOP, trépans PDC, pompes à boue et packers",
      "row3.b2": "Vues 3/4, coupe frontale, gros plan et rotation automatique",
      "row3.b3": "Spécifications localisées en AR, EN et FR",
      "row4.kicker": "Workspace & PVT",
      "row4.title": "Projets Portables .wdr & Noyau Black-Oil PVT",
      "row4.desc": "Lancez vos campagnes depuis le hub desktop et sauvegardez l'état complet dans des fichiers .wdr autonomes.",
      "row4.b1": "Persistance .wdr autonome et modèles prêts à l'emploi",
      "row4.b2": "Noyau de calcul Black-Oil PVT intégré (Standing & Vasquez-Beggs)",
      "row4.b3": "Exécution hors-ligne et mises à jour signées",
      "road.kicker": "Évolution",
      "road.title": "Feuille de Route",
      "road.1.status": "Disponible",
      "road.1.title": "Noyau Forage & IWCF",
      "road.1.desc": "Hydraulique Rust, aléas et Kill Sheet.",
      "road.2.status": "Disponible",
      "road.2.title": "Complétion 2D/3D",
      "road.2.desc": "Tubing, packers, gas-lift et sable.",
      "road.3.status": "En cours",
      "road.3.title": "Interface PVT & Essais",
      "road.3.desc": "Noyau Black-Oil PVT inclus ; interface PVT et essais transitoires en cours.",
      "road.4.status": "Planifié",
      "road.4.title": "Réservoir & Sandbox",
      "road.4.desc": "Grille 3D et scénarios pédagogiques.",
      "footer.copy": "PetroSim Lab · Simulateur Desktop d'Ingénierie Pétrolière",
      "footer.releases": "Versions",
      "footer.repo": "GitHub",
      "dl.pageTitle": "Télécharger PetroSim Lab — Installateur Desktop",
      "dl.title": "Télécharger PetroSim Lab",
      "dl.subtitle": "Installateur desktop autonome avec moteur physique Rust, scènes 3D WebGL et prise en charge des projets .wdr.",
      "dl.archiveFallback": "Ouvrir l'archive des versions sur GitHub ↗",
      "dl.reqTitle": "Configuration Requise",
      "dl.req1": "Windows 10 / 11 (64 bits) ou Linux x64",
      "dl.req2": "Carte graphique compatible WebGL / OpenGL",
      "dl.req3": "Exécution hors-ligne sans compte cloud",
      "dl.req4": "Compatibilité complète des fichiers .wdr",
      "dl.hintTitle": "Installation & Mise à jour",
      "dl.hintBody": "Exécutez directement l'installateur téléchargé. Les installations existantes sont mises à jour sur place sans perte de projets .wdr.",
      "dl.whatsNew": "Nouveautés",
      "dl.allReleasesLink": "Archive des versions ↗",
      "dl.backHome": "Accueil"
    }
  };

  function applyLang(lang) {
    const safeLang = translations[lang] ? lang : "en";
    const dict = translations[safeLang];
    document.documentElement.lang = safeLang;
    document.documentElement.dir = safeLang === "ar" ? "rtl" : "ltr";
    localStorage.setItem(LANG_KEY, safeLang);

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key && dict[key]) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-lang") === safeLang);
    });

    window.dispatchEvent(new CustomEvent("petrosim:lang", { detail: safeLang }));
  }

  function applyTheme(theme) {
    const safeTheme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", safeTheme);
    document.body.setAttribute("data-theme", safeTheme);
    localStorage.setItem(THEME_KEY, safeTheme);
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyTheme(localStorage.getItem(THEME_KEY) || "light");
    applyLang(localStorage.getItem(LANG_KEY) || "en");

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyLang(btn.getAttribute("data-lang") || "en");
      });
    });

    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(next);
      });
    }
  });
})();
