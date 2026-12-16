<script setup lang="ts">
import { useSimulatorStore, type AppTab } from "../stores/simulatorStore";

const { state, setTab } = useSimulatorStore();

const navItems: {
  id: AppTab;
  icon: string;
  titleAr: string;
  titleEn: string;
  phaseNote?: string;
}[] = [
  {
    id: "inspector",
    icon: "🛠️",
    titleAr: "فحص المعدات الميداني",
    titleEn: "Field Equipment Inspector",
  },
  {
    id: "movie",
    icon: "🎛️",
    titleAr: "محاكي الحفر الميكانيكي",
    titleEn: "SCADA Drilling Simulator",
  },
  {
    id: "solids",
    icon: "🌀",
    titleAr: "نظام تصفية سائل الحفر",
    titleEn: "Solids Control Explorer",
  },
  {
    id: "lab",
    icon: "📊",
    titleAr: "المختبر الهندسي والحفار",
    titleEn: "Engineering Lab & Console",
  },
  {
    id: "campaign",
    icon: "🎯",
    titleAr: "حملة الحفر المتكاملة",
    titleEn: "Full-Well Campaign",
  },
];
</script>

<template>
  <aside class="sidenav">
    <div class="nav-label">الوحدات الرئيسية | Modules</div>
    <nav class="nav-list">
      <button
        v-for="item in navItems"
        :key="item.id"
        class="nav-item"
        :class="{ active: state.activeTab === item.id }"
        @click="setTab(item.id)"
      >
        <span class="nav-icon">{{ item.icon }}</span>
        <div class="nav-text">
          <div class="nav-ar">{{ item.titleAr }}</div>
          <div class="nav-en ltr-inline">{{ item.titleEn }}</div>
        </div>
        <span v-if="item.phaseNote" class="phase-tag mono">{{ item.phaseNote }}</span>
      </button>
    </nav>

    <div class="sidenav-footer">
      <div class="rig-badge">
        <div class="rig-title">2000 HP Rig • Hassi Messaoud</div>
        <div class="rig-sub mono">TVD Target: 3,500 m (Cambrian Ra/Ri)</div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidenav {
  width: 260px;
  background: var(--bg-secondary);
  border-left: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  padding: 16px 12px;
  flex-shrink: 0;
}

.nav-label {
  font-size: 0.74rem;
  color: var(--text-muted);
  padding: 0 8px 10px;
  font-weight: 600;
}

.nav-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}

.nav-item {
  width: 100%;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 10px;
  padding: 11px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: right;
  cursor: pointer;
  color: var(--text-secondary);
  transition: all 0.18s ease;
}

.nav-item:hover {
  background: var(--bg-panel);
  color: var(--text-primary);
  border-color: var(--border-subtle);
}

.nav-item.active {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.16), rgba(234, 88, 12, 0.08));
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.nav-icon {
  font-size: 1.25rem;
  flex-shrink: 0;
}

.nav-text {
  flex: 1;
  min-width: 0;
}

.nav-ar {
  font-size: 0.86rem;
  font-weight: 700;
}

.nav-en {
  font-size: 0.7rem;
  color: var(--text-muted);
  margin-top: 2px;
}

.phase-tag {
  font-size: 0.65rem;
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--bg-elevated);
  color: var(--text-muted);
}

.sidenav-footer {
  padding-top: 12px;
  border-top: 1px solid var(--border-subtle);
}

.rig-badge {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 10px 12px;
}

.rig-title {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--oil-gold);
}

.rig-sub {
  font-size: 0.7rem;
  color: var(--text-secondary);
  margin-top: 3px;
}
</style>
