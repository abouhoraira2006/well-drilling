<script setup lang="ts">
import { computed } from "vue";
import { useCampaignStore } from "../stores/campaignStore";

const { cState, exportLog } = useCampaignStore();

const st = computed(() => cState.campaignState);
const out = computed(() => cState.lastOutput);

const opStateBadge = computed(() => {
  const s = st.value?.op_state;
  switch (s) {
    case "drilling":
      return { cls: "badge-safe", ar: "حفر نشط", en: "DRILLING" };
    case "connection":
      return { cls: "badge-cyan", ar: "تركيب أنبوب", en: "CONNECTION" };
    case "tripping_out":
      return { cls: "badge-warn", ar: "سحب الأنابيب", en: "POOH" };
    case "tripping_in":
      return { cls: "badge-cyan", ar: "إنزال الأنابيب", en: "RIH" };
    case "casing_and_cementing":
      return { cls: "badge-gold", ar: "تغليف وتسميت", en: "CASING" };
    case "leak_off_test":
      return { cls: "badge-gold", ar: "اختبار التسرب (LOT)", en: "LOT" };
    case "kick_shut_in":
      return { cls: "badge-danger", ar: "إغلاق BOP (Kick)", en: "SHUT-IN" };
    case "blowout":
      return { cls: "badge-danger", ar: "انفجار البئر!", en: "BLOWOUT" };
    default:
      return { cls: "badge-cyan", ar: "جاهز", en: "READY" };
  }
});
</script>

<template>
  <aside v-if="st && out" class="eng-panel">
    <!-- Header & Export -->
    <div class="eng-header">
      <div>
        <h3 class="eng-title">لوحة مهندس الحفر | Drilling Engineer Panel</h3>
        <span class="badge" :class="opStateBadge.cls">
          {{ opStateBadge.ar }} <span class="mono">({{ opStateBadge.en }})</span>
        </span>
      </div>

      <div class="export-btns">
        <button class="exp-btn" @click="exportLog('csv')">⬇ CSV</button>
        <button class="exp-btn" @click="exportLog('json')">⬇ JSON</button>
      </div>
    </div>

    <!-- Group 1: Drilling Mechanics & Asset Health -->
    <section class="tel-group">
      <h4 class="grp-title">1. ميكانيكا الحفر وصحة المعدات | Mechanics &amp; Health</h4>
      <div class="kv-grid">
        <div class="kv">
          <span>العمق (TVD / Bit)</span>
          <strong class="mono">{{ st.tvd_m.toFixed(1) }} / {{ st.bit_depth_m.toFixed(0) }} m</strong>
        </div>
        <div class="kv">
          <span>سرعة الحفر (ROP)</span>
          <strong class="mono">{{ out.drilling.rop_m_hr.toFixed(1) }} m/hr</strong>
        </div>
        <div class="kv">
          <span>WOB / RPM</span>
          <strong class="mono">{{ st.wob_tons.toFixed(1) }} t / {{ st.rpm.toFixed(0) }}</strong>
        </div>
        <div class="kv">
          <span>العزم / MSE</span>
          <strong class="mono">{{ out.drilling.surface_torque_kn_m.toFixed(1) }} kN·m / {{ out.drilling.mse_mpa.toFixed(0) }} MPa</strong>
        </div>
        <div class="kv" :class="{ warn: st.bit_health_pct < 35, danger: st.bit_health_pct <= 15 }">
          <span>صحة رأس الحفر (Bit Health)</span>
          <strong class="mono">{{ st.bit_health_pct.toFixed(1) }}%</strong>
        </div>
        <div class="kv" :class="{ warn: st.pipe_fatigue_pct > 75, danger: st.pipe_washout_active }">
          <span>إجهاد الأنابيب (Fatigue)</span>
          <strong class="mono">{{ st.pipe_fatigue_pct.toFixed(1) }}% {{ st.pipe_washout_active ? "⚠️ WASHOUT" : "" }}</strong>
        </div>
        <div class="kv">
          <span>ساعات الرأس (Bit Hrs)</span>
          <strong class="mono">{{ st.bit_hours.toFixed(2) }} hrs</strong>
        </div>
        <div class="kv">
          <span>الطبقة الحالية</span>
          <strong>{{ out.formation.name_ar }}</strong>
        </div>
      </div>
    </section>

    <!-- Group 2: Hydraulics & Flow Balance -->
    <section class="tel-group">
      <h4 class="grp-title">2. الهيدروليكا وتوازن التدفق | Hydraulics &amp; Flow</h4>
      <div class="kv-grid">
        <div class="kv" :class="{ warn: st.pipe_washout_active }">
          <span>ضغط الضخ (SPP)</span>
          <strong class="mono">{{ out.hydraulics.standpipe_pressure_bar.toFixed(1) }} bar</strong>
        </div>
        <div class="kv">
          <span>الكثافة المكافئة (ECD)</span>
          <strong class="mono">{{ out.hydraulics.ecd_sg.toFixed(3) }} g/cm³</strong>
        </div>
        <div class="kv">
          <span>الضخ الداخل (Flow In)</span>
          <strong class="mono">{{ st.flow_in_lpm.toFixed(0) }} L/min</strong>
        </div>
        <div class="kv" :class="{ danger: st.flow_out_pct > 105 }">
          <span>التدفق الخارج (Flow Out)</span>
          <strong class="mono">{{ st.flow_out_lpm.toFixed(0) }} L/m ({{ st.flow_out_pct.toFixed(0) }}%)</strong>
        </div>
        <div class="kv">
          <span>السرعة الحلقية (Va)</span>
          <strong class="mono">{{ out.hydraulics.annular_velocity_m_s.toFixed(2) }} m/s</strong>
        </div>
        <div class="kv" :class="{ warn: Math.abs(st.swab_surge_bar) > 10 }">
          <span>Swab / Surge ΔP</span>
          <strong class="mono">{{ st.swab_surge_bar >= 0 ? "+" : "" }}{{ st.swab_surge_bar.toFixed(1) }} bar</strong>
        </div>
      </div>
    </section>

    <!-- Group 3: Well Control & LOT -->
    <section class="tel-group">
      <h4 class="grp-title">3. التحكم بالبئر واختبار التسرب | Well Control &amp; LOT</h4>
      <div class="kv-grid">
        <div class="kv">
          <span>ضغط القاع (BHP)</span>
          <strong class="mono">{{ st.bhp_bar.toFixed(1) }} bar</strong>
        </div>
        <div class="kv">
          <span>المسام / التشقق (Pp/Pf)</span>
          <strong class="mono">{{ out.well_control.pore_pressure_bar.toFixed(0) }} / {{ out.well_control.fracture_pressure_bar.toFixed(0) }} bar</strong>
        </div>
        <div class="kv">
          <span>LOT EMW / MAASP</span>
          <strong class="mono">{{ st.lot_emw_sg.toFixed(2) }} / {{ st.maasp_bar.toFixed(1) }} bar</strong>
        </div>
        <div class="kv" :class="{ danger: st.pit_gain_m3 > 0.3 }">
          <span>زيادة الخزانات (Pit Gain)</span>
          <strong class="mono">{{ st.pit_gain_m3.toFixed(2) }} m³</strong>
        </div>
        <div class="kv" :class="{ danger: st.gas_units_ppm > 1000 }">
          <span>وحدات الغاز (Gas)</span>
          <strong class="mono">{{ st.gas_units_ppm.toFixed(0) }} ppm</strong>
        </div>
        <div class="kv">
          <span>SIDPP / SICP</span>
          <strong class="mono">{{ st.sidpp_bar.toFixed(1) }} / {{ st.sicp_bar.toFixed(1) }} bar</strong>
        </div>
        <div class="kv">
          <span>MW الحالي / KMW</span>
          <strong class="mono">{{ st.mud_weight_sg.toFixed(2) }} / {{ out.well_control.kill_mud_weight_sg.toFixed(2) }}</strong>
        </div>
      </div>
    </section>

    <!-- Group 4: Campaign Operations -->
    <section class="tel-group">
      <h4 class="grp-title">4. عمليات الحملة | Campaign Operations</h4>
      <div class="kv-grid">
        <div class="kv">
          <span>وصلات البئر (Stands)</span>
          <strong class="mono">{{ st.stands_in_hole }}</strong>
        </div>
        <div class="kv">
          <span>التغليف القادم</span>
          <strong class="mono">{{ st.next_casing_depth_m.toFixed(0) }} m</strong>
        </div>
        <div class="kv">
          <span>زمن الحفارة (Rig Time)</span>
          <strong class="mono">{{ st.rig_time_hrs.toFixed(2) }} hrs</strong>
        </div>
        <div class="kv">
          <span>حذاء التغليف السابق</span>
          <strong class="mono">{{ st.last_casing_shoe_m.toFixed(0) }} m</strong>
        </div>
      </div>
    </section>
  </aside>
</template>

<style scoped>
.eng-panel {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
  height: 100%;
}

.eng-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
  border-bottom: 1px solid var(--border-subtle);
  padding-bottom: 8px;
}

.eng-title {
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--oil-gold);
  margin-bottom: 5px;
}

.export-btns {
  display: flex;
  gap: 5px;
}

.exp-btn {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--info-cyan);
  padding: 4px 8px;
  border-radius: 6px;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 700;
  cursor: pointer;
}

.exp-btn:hover {
  border-color: var(--info-cyan);
}

.tel-group {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 8px 10px;
}

.grp-title {
  font-size: 0.74rem;
  color: var(--text-secondary);
  margin-bottom: 6px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.1);
  padding-bottom: 4px;
}

.kv-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.kv {
  background: var(--bg-secondary);
  border: 1px solid rgba(148, 163, 184, 0.1);
  border-radius: 6px;
  padding: 5px 7px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.kv span {
  font-size: 0.66rem;
  color: var(--text-muted);
}

.kv strong {
  font-size: 0.76rem;
  color: var(--text-primary);
}

.kv.warn {
  border-color: rgba(234, 88, 12, 0.5);
  background: rgba(234, 88, 12, 0.08);
}
.kv.warn strong {
  color: var(--safety-orange);
}

.kv.danger {
  border-color: rgba(239, 68, 68, 0.65);
  background: rgba(239, 68, 68, 0.14);
}
.kv.danger strong {
  color: #fca5a5;
}
</style>
