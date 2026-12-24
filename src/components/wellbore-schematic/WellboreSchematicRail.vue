<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { AlertTriangle } from "lucide-vue-next";
import { useSim3dStore } from "../../stores/sim3dStore";
import {
  fmtDepth,
  fmtFlow,
  fmtMw,
  fmtPressure,
  fmtRop,
  fmtVolume,
  fmtWeight,
} from "../../utils/units";

const { t, locale } = useI18n();
const { s3d, st, out, isBlowout } = useSim3dStore();

const activeHazards = computed(() => {
  const cur = st.value;
  if (!cur) return [];
  const list: { key: string; label: string; kind: "danger" | "warn" }[] = [];
  if (isBlowout.value) {
    list.push({ key: "blowout", label: t("schematic2d.blowoutTag"), kind: "danger" });
  } else if (cur.kick_active) {
    list.push({ key: "kick", label: t("schematic2d.kickZoneTag"), kind: "danger" });
  }
  if (cur.salt_creep_active) {
    list.push({ key: "salt", label: t("schematic2d.saltCreepTag"), kind: "warn" });
  }
  if (cur.lost_circulation_active) {
    list.push({ key: "loss", label: t("schematic2d.lossTag"), kind: "warn" });
  }
  if (cur.pack_off_active) {
    list.push({ key: "packoff", label: t("schematic2d.packOffTag"), kind: "warn" });
  }
  if (cur.pipe_washout_active) {
    list.push({ key: "washout", label: t("schematic2d.washoutTag"), kind: "warn" });
  }
  return list;
});

const formationLabel = (f: { name_ar: string; name_en: string }) =>
  locale.value === "ar" ? f.name_ar : f.name_en;

const activeFormationName = computed(() => {
  if (!out.value) return "—";
  return formationLabel(out.value.formation);
});

const bitHealthColor = computed(() => {
  const h = st.value?.bit_health_pct ?? 100;
  if (h >= 60) return "var(--status-safe)";
  if (h >= 30) return "var(--accent-primary)";
  return "var(--status-danger)";
});

const formatDepthShort = (meters: number) => fmtDepth(meters, s3d.unitSystem, 0);
</script>

<template>
      <aside class="sch2d-rail">
        <!-- Active Hazards -->
        <div v-if="activeHazards.length" class="sch2d-hazards">
          <div
            v-for="h in activeHazards"
            :key="h.key"
            class="hazard-chip"
            :class="h.kind"
          >
            <AlertTriangle :size="13" />
            <span>{{ h.label }}</span>
          </div>
        </div>

        <!-- Live Readouts -->
        <div v-if="st && out" class="rail-card">
          <div class="rail-hdr">{{ t("schematic2d.telemetryTitle") }}</div>
          <div class="metric-grid">
            <div class="m-row">
              <span>{{ t("schematic2d.bitDepth") }}</span>
              <strong class="mono accent">{{ fmtDepth(st.bit_depth_m, s3d.unitSystem) }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.holeDepth") }}</span>
              <strong class="mono">{{ fmtDepth(st.tvd_m, s3d.unitSystem) }}</strong>
            </div>
            <div class="m-row full">
              <span>{{ t("schematic2d.formation") }}</span>
              <strong>{{ activeFormationName }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.mwEcd") }}</span>
              <strong class="mono">{{ fmtMw(st.mud_weight_sg, s3d.unitSystem) }} / {{ fmtMw(s3d.isRunning ? out.hydraulics.ecd_sg : st.mud_weight_sg, s3d.unitSystem) }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.bhpPp") }}</span>
              <strong class="mono" :class="{ danger: st.bhp_bar < out.well_control.pore_pressure_bar }">
                {{ fmtPressure(st.bhp_bar, s3d.unitSystem) }} / {{ fmtPressure(out.well_control.pore_pressure_bar, s3d.unitSystem) }}
              </strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.spp") }}</span>
              <strong class="mono">{{ fmtPressure(s3d.isRunning ? out.hydraulics.standpipe_pressure_bar : 0, s3d.unitSystem) }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.rop") }}</span>
              <strong class="mono">{{ fmtRop(s3d.isRunning ? out.drilling.rop_m_hr : 0, s3d.unitSystem) }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.flowInOut") }}</span>
              <strong class="mono">{{ fmtFlow(st.flow_in_lpm, s3d.unitSystem) }} / {{ fmtFlow(st.flow_out_lpm, s3d.unitSystem) }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.wobRpm") }}</span>
              <strong class="mono">{{ fmtWeight(st.wob_tons, s3d.unitSystem) }} · {{ st.rpm.toFixed(0) }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.bitHealth") }}</span>
              <strong class="mono" :style="{ color: bitHealthColor }">{{ st.bit_health_pct.toFixed(0) }}%</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.casingShoe") }}</span>
              <strong class="mono">{{ formatDepthShort(st.last_casing_shoe_m) }}</strong>
            </div>
            <div class="m-row full">
              <span>{{ t("schematic2d.lotMaasp") }}</span>
              <strong class="mono">{{ fmtMw(st.lot_emw_sg, s3d.unitSystem) }} · {{ fmtPressure(st.maasp_bar, s3d.unitSystem) }}</strong>
            </div>
            <template v-if="st.kick_active || s3d.primaryModule === 'well_control' || isBlowout">
              <div class="m-row">
                <span>{{ t("schematic2d.sidppSicp") }}</span>
                <strong class="mono danger">{{ fmtPressure(st.sidpp_bar, s3d.unitSystem) }} / {{ fmtPressure(st.sicp_bar, s3d.unitSystem) }}</strong>
              </div>
              <div class="m-row">
                <span>{{ t("schematic2d.pitGain") }}</span>
                <strong class="mono" :class="{ danger: st.pit_gain_m3 > 0.05 }">{{ fmtVolume(st.pit_gain_m3, s3d.unitSystem) }}</strong>
              </div>
              <div class="m-row">
                <span>{{ t("schematic2d.influxVol") }}</span>
                <strong class="mono" :class="{ danger: st.influx_volume_m3 > 0.01 }">{{ fmtVolume(st.influx_volume_m3, s3d.unitSystem) }}</strong>
              </div>
              <div class="m-row">
                <span>{{ t("schematic2d.gasTop") }}</span>
                <strong class="mono">{{ formatDepthShort(st.gas_top_depth_m) }}</strong>
              </div>
            </template>
          </div>
        </div>

        <!-- Legend -->
        <div class="rail-card">
          <div class="rail-hdr">{{ t("schematic2d.legendTitle") }}</div>
          <ul class="legend-list">
            <li><span class="sw sw-form"></span><span>{{ t("schematic2d.legendFormation") }}</span></li>
            <li><span class="sw sw-casing"></span><span>{{ t("schematic2d.legendCasing") }}</span></li>
            <li><span class="sw sw-cement"></span><span>{{ t("schematic2d.legendCement") }}</span></li>
            <li><span class="sw sw-mud"></span><span>{{ t("schematic2d.legendMud") }}</span></li>
            <li><span class="sw sw-kick"></span><span>{{ t("schematic2d.legendKick") }}</span></li>
            <li><span class="sw sw-salt"></span><span>{{ t("schematic2d.legendSalt") }}</span></li>
            <li><span class="sw sw-loss"></span><span>{{ t("schematic2d.legendLoss") }}</span></li>
          </ul>
        </div>
      </aside>
</template>

<style scoped src="./wellboreSchematicRail.css"></style>
