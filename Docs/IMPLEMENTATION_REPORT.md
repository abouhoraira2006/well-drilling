# التقرير الهندسي والتقني التفصيلي — محاكي حفر الآبار (حاسي مسعود)
# Detailed Engineering & Technical Implementation Report

هذا التقرير يوثق **كل التفاصيل التقنية والهندسية** التي تم بناؤها في مشروع **محاكي حفر الآبار — حاسي مسعود** (`Well-compltion`) باستخدام **Tauri v2 + Rust + Vue 3 + TypeScript + Vite**.

---

## 1. نظام التصميم والستايل (Design System & RTL Styling)

تم بناء الهوية البصرية في [theme.css](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src/styles/theme.css) و [index.html](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/index.html) وفق أسلوب **Industrial Dark Mode** المخصص للغة العربية (`dir="rtl" lang="ar"`):

### 1.1 متغيرات الألوان (`CSS Custom Properties`)
| المتغير | القيمة (`Hex / RGBA`) | الاستخدام |
| :--- | :--- | :--- |
| `--bg-primary` | `#0b1120` | الخلفية الرئيسية الداكنة (Deep Navy/Slate) |
| `--bg-secondary` | `#111827` | خلفية الشريط العلوي، القائمة الجانبية، والبطاقات |
| `--bg-panel` | `#151f32` | خلفية اللوحات المجمعة وشريط الحالة |
| `--bg-elevated` | `#1e293b` | الأزرار المرتفعة والعناصر النشطة |
| `--border-subtle` | `rgba(148, 163, 184, 0.16)` | الحدود الهادئة للبطاقات والجداول |
| `--border-strong` | `rgba(245, 158, 11, 0.4)` | الحدود المميزة (عند التمرير أو في رأس اللوحة الجانبية) |
| `--text-primary` | `#f8fafc` | النص الأساسي عالي التباين |
| `--text-secondary` | `#94a3b8` | النصوص الثانوية والترجمة الإنجليزية |
| `--text-muted` | `#64748b` | التسميات الفرعية والوحدات |
| `--oil-gold` | `#f59e0b` | اللون النفطي الذهبي (العناوين، المؤشرات الرئيسية، التحديد) |
| `--safety-orange` | `#ea580c` | برتقالي السلامة (رأس الحفر، `Top Drive`، تحذيرات الهامش الضيق) |
| `--mud-brown` | `#78350f` | بني سائل الحفر (في مخططات الطين والهزاز الصخري) |
| `--gas-red` | `#ef4444` | أحمر الغاز والطوارئ (إنذارات `Kick`، مجموعة `BOP`، فقاعات الغاز) |
| `--safe-emerald` | `#10b981` | أخضر الأمان (البئر آمن، كفاءة تنظيف البئر، الفائض النظيف) |
| `--info-cyan` | `#06b6d4` | سماوي الهيدروليكا (تدفق سائل الحفر، منحنى Power Law، معايير API) |

### 1.2 الخطوط والاتجاهات (`Typography & Bidi`)
- **الخط العربي/الأساسي (`--font-sans`):** `"Cairo", "Tajawal", "Segoe UI", system-ui, -apple-system, sans-serif`.
- **الخط الهندسي للأرقام (`--font-mono`):** `"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace`.
- **فئة `.mono`:** تطبق `font-variant-numeric: tabular-nums` مع `direction: ltr; unicode-bidi: isolate;` لضمان ثبات محاذاة الأرقام والوحدات الهندسية داخل النصوص العربية RTL.
- **فئة `.ltr-inline`:** تعزل المصطلحات الإنجليزية (`direction: ltr; unicode-bidi: isolate;`) لمنع تداخل علامات الترقيم.
- **الشارات (`.badge`):** 5 أنماط جاهزة (`badge-gold`, `badge-safe`, `badge-warn`, `badge-danger`, `badge-cyan`).
- **شريط التمرير المخصص:** بعرض `7px` ويتحول إلى `--oil-gold` عند التمرير.

---

## 2. العمليات الفيزيائية والنماذج الرياضية في Rust (`src-tauri/src/physics/`)

جميع الحسابات تُنفذ في Rust وتُعرّف بـ `#[tauri::command]` وتُسجّل في `src-tauri/src/lib.rs`.

### 2.1 الثوابت وتحويلات الوحدات ([mod.rs](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src-tauri/src/physics/mod.rs))
- **ثوابت:** `GRAVITY = 9.80665 m/s²`، `METRIC_TON_TO_KLBS = 2.20462262`، `KN_M_TO_FT_LBS = 737.562149`.
- **دوال التحويل:** `m_to_ft` (`× 3.280839895`)، `ft_to_m`، `sg_to_ppg` (`× 8.34540445`)، `ppg_to_sg`، `psi_to_bar` (`× 0.06894757`)، `bar_to_psi`، `lpm_to_gpm` (`× 0.264172052`)، `gpm_to_lpm`، `ft_per_min_to_m_per_s` (`× 0.00508`).
- **أمر المحاكاة الموحد (`simulate_drilling_telemetry`):** يستقبل `SimulationInput` ويحسب في استدعاء IPC واحد كلاً من: `HydraulicsResult` + `RheologyResult` + `DrillingResult` + `WellControlCheck` (مع حساب معامل التنظيف `cleaning_factor` من نسبة نقل الفتات).

---

### 2.2 الجيولوجيا وبرنامج التغليف والتحكم بالبئر ([geology.rs](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src-tauri/src/physics/geology.rs))

#### أ. طبقات حاسي مسعود السبع (`0 – 3,500 m TVD`)
| العمق (m) | الطبقة (AR / EN) | الصخور (Lithology) | الصلابة | ضغط المسام EMW (`g/cm³`) | ضغط التشقق EMW (`g/cm³`) | الإجهاد العلوي | الكثافة الموصى بها |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `0 – 250` | **الميو-بليوسين** (`Mio-Pliocene`) | رمال وطين غير متماسك | `1.5` | `1.00 – 1.03` | `1.22 – 1.28` | `1.85` | `1.08` (Spud Mud) |
| `250 – 1100` | **السينوني / التوروني / السينوماني** | حجر جيري، دولوميت، أنهيدريت | `4.5` | `1.03 – 1.06` | `1.28 – 1.38` | `2.15` | `1.12` (WBM + LCM) |
| `1100 – 1600` | **الألبيان** (`Albian Aquifer`) | خزان مائي رملي عذب | `3.5` | `1.05 – 1.08` | `1.40 – 1.52` | `2.22` | `1.15` (Polymer WBM) |
| `1600 – 2400` | **الجوراسي / اللياس** (`Jurassic / Lias`) | كربونات، صخور طينية، متبخرات | `5.5` | `1.12 – 1.22` | `1.62 – 1.85` | `2.30` | `1.32` (Inhibitive/OBM) |
| `2400 – 3150` | **الملح الثلاثي** (`Trias Salifère`) | ملح هاليت ضخم وأنهيدريت | `4.0` | `1.25 – 1.35` | `2.15 – 2.28` | `2.38` | `1.98` (OBM / Salt-Sat) |
| `3150 – 3300` | **الترياس الطيني الرملي** (`TAG`) | صخور طينية وحجر رملي ضيق | `6.8` | `1.35 – 1.39` | `2.10 – 2.05` | `2.42` | `1.48` (OBM) |
| `3300 – 3500` | **الكمبري** (`Cambrian Ra / Ri`) | حجر رملي كوارتزي صلب (HPHT) | `9.2` | `1.39 – 1.41` | `1.95 – 1.98` | `2.48` | `1.48` (Low-Solids OBM) |

#### ب. برنامج التغليف الرباعي (`hassi_messaoud_casing_program`)
1. **Conductor Pipe (`أنبوب التوجيه`):** حفر `26"` ← تغليف `18-5/8"` (`0 – 100 m`).
2. **Surface Casing (`التغليف السطحي`):** حفر `17-1/2"` ← تغليف `13-3/8"` (`0 – 1,650 m`) لعزل خزان الألبيان.
3. **Intermediate Casing (`التغليف المتوسط`):** حفر `12-1/4"` ← تغليف `9-5/8"` (`0 – 3,200 m`) لعزل الملح الثلاثي.
4. **Production Liner (`بطانة الإنتاج`):** حفر `8-1/2"` ← بطانة `7"` (`3,150 – 3,500 m`) لاختراق مكمن الكمبري.

#### ج. المعادلات وفحص الأمان (`evaluate_well_control`)
- **التدرج الحراري:** $T(^{\circ}\text{C}) = 25.0 + 0.0285 \times \text{TVD}_m$ (يصل إلى ~`122°C` عند `3,400 m`).
- **الضغط الهيدروستاتيكي (متري):** $P_h(\text{bar}) = \frac{(\text{MW}_{sg} \times 1000) \cdot g \cdot \text{TVD}_m}{10^5}$.
- **الضغط الهيدروستاتيكي (أمريكي):** $P_h(\text{psi}) = 0.052 \times \text{MW}_{ppg} \times \text{TVD}_{ft}$.
- **الاستيفاء الخطي للضغوط:** يُحسب $P_p$ و $P_f$ خطياً بين أعلى وأسفل كل طبقة، ويُضاف `simulate_kick_offset_bar` عند تفعيل محاكاة التدفق.
- **حالات الأمان (`WellControlStatus`):**
  - `KickAlert`: إذا كان `overbalance_bar = Ph - Pp < 0` ← يحسب معدل التدفق `influx = clamp((-overbalance) * 4.5, 5.0, 450.0) L/min` وزيادة الخزانات `pit_gain = influx / 1000.0 m³/min`.
  - `LostCirculationAlert`: إذا كان `fracture_margin_bar = Pf - P_ecd < 0`.
  - `NarrowMarginWarning`: إذا كان `overbalance_bar < 10.0` أو `fracture_margin_bar < 15.0`.
  - `Safe`: خلاف ذلك.
- **كثافة طين القتل (`Kill Mud Weight`):**
  - في الفحص اللحظي: $\text{KMW}_{sg} = \text{EMW}_{p,\text{effective}} + 0.03$.
  - في الأمر `calculate_kill_mud_weight`: $\text{KMW}_{ppg} = \text{MW}_{ppg} + \frac{\text{SIDPP}_{psi}}{0.052 \times \text{TVD}_{ft}}$.

---

### 2.3 الهيدروليكا (`hydraulics.rs`)
- **السرعة الحلقية (`Annular Velocity`):** $V_a (\text{ft/min}) = \frac{24.5 \times Q_{gpm}}{D_h^2 - D_p^2}$.
- **فاقد الضغط الحلقي (`Bingham Plastic`):**
  $$\Delta P_a (\text{psi}) = \frac{PV \cdot V_{a,\text{ft/s}} \cdot MD_{ft}}{1000 (D_h - D_p)^2} + \frac{YP \cdot MD_{ft}}{200 (D_h - D_p)}$$
- **الكثافة الدائرية المكافئة (`ECD`):** $\text{ECD}_{ppg} = \text{MW}_{ppg} + \frac{\Delta P_a}{0.052 \times \text{TVD}_{ft}}$.
- **فاقد الضغط بالأنابيب (`Blasius / API`):** $\Delta P_{ds} = \frac{0.000077 \cdot \text{MW}_{ppg}^{0.8} \cdot Q_{gpm}^{1.8} \cdot PV^{0.2} \cdot MD_{ft}}{D_{id}^{4.8}}$.
- **فاقد السطح (`Surface Loss`):** $\Delta P_{surf} = \frac{0.00025 \cdot \text{MW}_{ppg} \cdot Q_{gpm}^{1.86}}{100}$.
- **هيدروليكا الفوهات (`Bit Hydraulics`):**
  - مساحة الفوهات الكلية: $\text{TFA} = N \cdot \frac{\pi}{4} \left(\frac{d_{32}}{32}\right)^2$.
  - سرعة النفث: $V_n (\text{ft/s}) = \frac{0.32086 \cdot Q_{gpm}}{\text{TFA}}$.
  - هبوط الضغط بالرأس ($C_d = 0.95$): $\Delta P_b (\text{psi}) = \frac{\text{MW}_{ppg} \cdot Q_{gpm}^2}{12031 \cdot \text{TFA}^2}$.
  - القدرة الهيدروليكية للرأس: $\text{HHP}_{bit} = \frac{\Delta P_b \cdot Q_{gpm}}{1714}$، وقوة الصدم: $F_j (\text{lbf}) = 0.000516 \cdot \text{MW}_{ppg} \cdot Q_{gpm} \cdot V_n$.
  - ضغط أنبوب الضخ الكلي: $\text{SPP} = \Delta P_{surf} + \Delta P_{ds} + \Delta P_b + \Delta P_a$.
- **سرعة انزلاق الفتات (`Chien`):** تُحسب لفتات بقطر `0.25"` وكثافة `21.7 ppg` وتُقاس **كفاءة رفع الفتات (`Transport Ratio`)**: $R_t = 1 - \frac{V_s}{V_a}$ (ممتاز $\ge 0.70$، مقبول $\ge 0.50$، ضعيف $< 0.50$).

---

### 2.4 الريولوجيا ([rheology.rs](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src-tauri/src/physics/rheology.rs))
- **نموذج Bingham Plastic:**
  - يقبل `(pv_cp, yp_lb_100ft2)` أو قراءات الفيسكوميتر `(theta_600, theta_300)`:
    $PV = \theta_{600} - \theta_{300}$، $YP = \theta_{300} - PV$، اللزوجة الظاهرية $\mu_a = \theta_{600} / 2$.
  - معادلة المنحنى بالباسكال: $\tau_{BP}(\text{Pa}) = 0.4788026 \cdot YP + \frac{PV}{1000} \cdot \gamma$.
- **نموذج Power Law:**
  - معامل السلوك: $n = 3.32 \cdot \log_{10}(\theta_{600} / \theta_{300})$ (مقيد بين `0.15` و `1.0`).
  - معامل الاتساق: $K_{\text{oilfield}} = \frac{\theta_{300}}{511^n}$ و $K_{SI} = K_{\text{oilfield}} \times 0.4788026\ \text{Pa}\cdot\text{s}^n$.
  - توليد 21 نقطة لمنحنى الإجهاد مقابل معدل القص ($\gamma \in [0, 1022]\ \text{s}^{-1}$) إضافة إلى القراءات التقديرية عند `200, 100, 6, 3 RPM`.

---

### 2.5 ميكانيكا الحفر ([drilling.rs](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src-tauri/src/physics/drilling.rs))
- **معامل الطفو (`Buoyancy Factor`):** $BF = 1 - \frac{\text{MW}_{ppg}}{65.4}$.
- **وزن عمود الحفر وحمل الخطاف (`Hookload`):**
  - وزن BHA (`180 m` بوزن `0.135 t/m`) + أنابيب الحفر (`0.032 t/m`) + وزن البكرة و `Top Drive` (`26.0 tons`):
    $\text{Hookload} = W_{\text{air}} \cdot BF + 26.0 - \text{WOB}$.
- **سرعة الحفر (`ROP`):** نموذج مستوحى من Bourgoyne & Young يأخذ في الحسبان نوع الرأس (`PDC = 1.35`, `Tri-Cone = 0.95`)، كفاءة التنظيف، تثبيط الضغط الفائض $e^{-0.0045 \cdot \Delta P_{\text{overbalance}}}$، صلابة الطبقة $\text{hardness}^{1.25}$، $\text{WOB}^{0.88}$، و $(\text{RPM}/60)^{0.75}$.
- **العزم السطحي (`Surface Torque`) و `MSE`:**
  - العزم = عزم القطع بالرأس (بمعامل احتكاك `0.28` للـ PDC و `0.18` للـ Tri-Cone) + احتكاك العمود مع الجدار.
  - الطاقة الميكانيكية النوعية: $\text{MSE}_{psi} = \frac{WOB_{lbs}}{A_{bit}} + \frac{120 \pi \cdot \text{RPM} \cdot T_{ft\cdot lbs}}{A_{bit} \cdot \text{ROP}_{ft/hr}}$.

---

### 2.6 قاعدة بيانات المعدات الـ 29 ([equipment.rs](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src-tauri/src/physics/equipment.rs))
تضم 29 معدة موزعة على 5 أنظمة، كل معدة تحتوي على: `id`, `name_en`, `name_ar`, `category`, `model_type`, `pressure_rating`, `dimensions_capacity`, `power_rating`, `api_standard`, `function_en/ar`, `safety_checks_en/ar`, `separation_microns`, `telemetry_keys`:
- **نظام الرفع (6):** `derrick_mast`, `crown_block`, `traveling_block`, `hook`, `drawworks`, `deadline_anchor`.
- **نظام التدوير (6):** `top_drive`, `drill_pipe`, `hwdp`, `drill_collars`, `stabilizers`, `drill_bits`.
- **التحكم بالبئر BOP (6):** `annular_preventer`, `pipe_rams`, `blind_shear_rams`, `choke_manifold`, `kill_line`, `koomey_unit`.
- **الضخ ومختبر الطين (5):** `mud_pumps`, `standpipe_rotary_hose`, `active_mud_pits`, `mud_agitators`, `mixing_hopper`.
- **تصفية سائل الحفر (6):** `possum_belly`, `shale_shaker`, `vacuum_degasser`, `desander`, `desilter`, `centrifuge`.

---

## 3. المكونات التفاعلية في الواجهة (`src/components/`)

| المكون | الوظيفة والتفاصيل |
| :--- | :--- |
| [TopBar.vue](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src/components/TopBar.vue) | يعرض الطبقة الجيولوجية الحالية بلونها وعمقها، قراءات `MW`, `ECD`, `SPP`, `ROP`، وشارة حالة البئر اللحظية. |
| [SideNav.vue](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src/components/SideNav.vue) | قائمة تنقل جانبية للتبديل بين الوحدات الأربع مع بطاقة تعريف الحفارة (`2000 HP Rig • TVD Target: 3,500 m`). |
| [EquipmentInspectorView.vue](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src/components/EquipmentInspectorView.vue) | شبكة تفاعلية للمعدات الـ 29 مع بحث نصي، تصفية حسب النظام، شريط معاينة سريعة عند التمرير، وملخص طبقات حاسي مسعود. |
| [EquipmentDrawer.vue](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src/components/EquipmentDrawer.vue) + [EquipmentSchematic.vue](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src/components/EquipmentSchematic.vue) | لوحة جانبية منزلقة تعرض مخطط SVG هندسي مخصص لكل نوع معدة، القراءات الحية المتزامنة، المواصفات الكاملة، الوظيفة، وفحوصات السلامة. |
| [DrillingCanvas.vue](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src/components/DrillingCanvas.vue) | مشغل محاكاة الحفر (60 FPS) مع 6 فصول، سرعات `0.5x–4x`، شريط تمرير، حركة التسميت (`Wiper Plug`)، زر `Gas Kick & BOP Shut-in`، 6 نقاط تفاعلية (`Hotspots`) على الرسم، وترجمة تعليمية متزامنة. |
| [SolidsControlDiagram.vue](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src/components/SolidsControlDiagram.vue) | مخطط متحرك لتصفية الطين (60 FPS) يظهر فصل 6 أنواع من الجسيمات والغازات، مع زر التبديل بين `Unweighted WBM` و `Weighted OBM` لتوضيح تجاوز `Desander/Desilter` وحفظ الباريت. |
| [EngineeringLab.vue](file:///home/raider/Documents/Application/Rust-Desktop/Well-compltion/src/components/EngineeringLab.vue) | المختبر الهندسي: 7 أشرطة تمرير، 3 إعدادات مسبقة للطبقات، زر `Kick +45 bar`، لوحة الحفار الرقمية بـ 10 عدادات، ورسمين بيانيين SVG متزامنين (`Pressure Window vs. Depth` و `Rheology Curve`). |

---

## 4. سجل التحقق والاختبارات (Verification Log)

- `cargo test --manifest-path src-tauri/Cargo.toml`:
  - `4 passed; 0 failed` (`test_formations_and_casing_complete`, `test_hydraulics_and_rheology`, `test_well_control_kick_and_safe`, `test_equipment_inventory_populated`).
- `cargo check --manifest-path src-tauri/Cargo.toml`:
  - اكتمل بنجاح (`exit code 0`، صفر أخطاء، صفر تحذيرات).
- `npm run build` (`vue-tsc --noEmit && vite build`):
  - اكتمل بنجاح (`exit code 0`, `42 modules transformed` في `259ms`).

---

## 5. أوامر التشغيل عبر Bun

```bash
# تشغيل التطبيق في وضع التطوير
bun run tauri dev

# بناء نسخة الإنتاج النهائية
bun run tauri build
```
