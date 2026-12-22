<script setup lang="ts">
import { useI18n } from "vue-i18n";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Folder,
  FolderOpen,
  Search,
  X,
} from "lucide-vue-next";
import PetroleumIcon from "../../../components/icons/PetroleumIcon.vue";
import type { EquipmentCatalogItem } from "../catalog";
import {
  getEquipmentIcon,
  itemHas2d,
  itemSubtitle,
  type DomainFilter,
  type RenderedTreeGroup,
} from "../catalogDisplay";

defineProps<{
  width: number;
  searchQuery: string;
  activeDomain: DomainFilter;
  treeGroups: RenderedTreeGroup[];
  visibleCount: number;
  selectedId: string | null;
  isRtl: boolean;
  itemName: (item: EquipmentCatalogItem) => string;
}>();

const emit = defineEmits<{
  (event: "update:searchQuery", value: string): void;
  (event: "update:activeDomain", value: DomainFilter): void;
  (event: "toggleGroup", groupId: string): void;
  (event: "selectItem", item: EquipmentCatalogItem): void;
}>();

const { t } = useI18n();
</script>

<template>
  <aside
    class="explorer-pane"
    :style="{ '--sidebar-width': `${width}px` }"
  >
    <div class="explorer-header">
      <span class="explorer-title">{{ t("equipmentLib.railExplorer") }}</span>
      <span class="explorer-count mono">{{ visibleCount }}</span>
    </div>

    <div class="explorer-controls">
      <div class="search-box">
        <Search :size="13" class="search-ico" />
        <input
          :value="searchQuery"
          type="text"
          :placeholder="t('equipmentLib.searchPlaceholder')"
          @input="
            emit(
              'update:searchQuery',
              ($event.target as HTMLInputElement).value
            )
          "
        />
        <button
          v-if="searchQuery"
          type="button"
          class="search-clear"
          aria-label="Clear search"
          @click="emit('update:searchQuery', '')"
        >
          <X :size="12" />
        </button>
      </div>

      <div class="domain-tabs" role="tablist">
        <button
          type="button"
          class="domain-tab"
          :class="{ active: activeDomain === 'all' }"
          role="tab"
          :aria-selected="activeDomain === 'all'"
          @click="emit('update:activeDomain', 'all')"
        >
          {{ t("equipmentLib.domainAll") }}
        </button>
        <button
          type="button"
          class="domain-tab"
          :class="{ active: activeDomain === 'drilling' }"
          role="tab"
          :aria-selected="activeDomain === 'drilling'"
          @click="emit('update:activeDomain', 'drilling')"
        >
          {{ t("equipmentLib.domainDrilling") }}
        </button>
        <button
          type="button"
          class="domain-tab"
          :class="{ active: activeDomain === 'completion' }"
          role="tab"
          :aria-selected="activeDomain === 'completion'"
          @click="emit('update:activeDomain', 'completion')"
        >
          {{ t("equipmentLib.domainCompletion") }}
        </button>
      </div>
    </div>

    <div class="tree-scroll" role="tree">
      <div v-if="!treeGroups.length" class="tree-empty">
        {{ t("equipmentLib.noResults") }}
      </div>

      <div
        v-for="group in treeGroups"
        :key="group.id"
        class="tree-group"
      >
        <button
          type="button"
          class="tree-folder-row"
          :aria-expanded="group.isOpen"
          draggable="false"
          @click="emit('toggleGroup', group.id)"
        >
          <ChevronDown v-if="group.isOpen" :size="14" class="folder-chev" />
          <ChevronLeft v-else-if="isRtl" :size="14" class="folder-chev" />
          <ChevronRight v-else :size="14" class="folder-chev" />
          <FolderOpen v-if="group.isOpen" :size="15" class="folder-ico" />
          <Folder v-else :size="15" class="folder-ico" />
          <span class="folder-label">{{ t(group.labelKey) }}</span>
          <span class="folder-count mono">{{ group.items.length }}</span>
        </button>

        <div v-show="group.isOpen" class="tree-children" role="group">
          <button
            v-for="item in group.items"
            :key="item.id"
            type="button"
            class="tree-item-row"
            :class="{ active: selectedId === item.id }"
            role="treeitem"
            :aria-selected="selectedId === item.id"
            draggable="false"
            @click="emit('selectItem', item)"
          >
            <span class="tree-item-ico">
              <PetroleumIcon :name="getEquipmentIcon(item)" :size="22" />
            </span>
            <span class="tree-item-text">
              <span
                class="tree-item-title"
                :dir="item.nameKey ? 'auto' : undefined"
              >
                {{ itemName(item) }}
              </span>
              <span class="tree-item-sub ltr-inline">
                {{ itemSubtitle(item) }}
              </span>
            </span>
            <span class="tree-badges">
              <span v-if="item.modelKey" class="micro-badge b3d mono">3D</span>
              <span v-if="itemHas2d(item)" class="micro-badge b2d mono">2D</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.explorer-pane {
  width: var(--sidebar-width, 340px);
  flex: 0 0 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: var(--bg-panel);
  overflow: hidden;
}

.explorer-header {
  height: 36px;
  flex: 0 0 36px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 12px;
  border-bottom: 1px solid var(--border-subtle);
}

.explorer-title {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: 0.01em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.explorer-count {
  font-size: 0.68rem;
  color: var(--text-muted);
  padding: 1px 6px;
  border-radius: var(--radius-xs);
  background: var(--bg-panel-elevated);
  border: 1px solid var(--border-subtle);
}

.explorer-controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 10px 8px;
  border-bottom: 1px solid var(--border-subtle);
}

.search-box {
  height: 32px;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 9px;
  background: var(--bg-app);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
}

.search-box:focus-within {
  border-color: var(--accent-gold);
}

.search-ico {
  color: var(--text-muted);
  flex: 0 0 auto;
}

.search-box input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 0.8rem;
  outline: none;
  user-select: text;
  -webkit-user-select: text;
}

.search-clear {
  border: none;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  padding: 1px;
  display: inline-flex;
}

.search-clear:hover {
  color: var(--text-primary);
}

.domain-tabs {
  display: grid;
  grid-template-columns: auto 1fr 1fr;
  gap: 2px;
  padding: 2px;
  background: var(--bg-app);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
}

.domain-tab {
  min-width: 0;
  border: none;
  border-radius: var(--radius-xs);
  padding: 5px 8px;
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--text-muted);
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.domain-tab:hover {
  color: var(--text-primary);
}

.domain-tab.active {
  color: var(--accent-gold);
  background: var(--bg-panel-elevated);
}

.tree-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 4px 0 12px;
}

.tree-empty {
  padding: 18px 12px;
  font-size: 0.76rem;
  color: var(--text-muted);
  text-align: center;
}

.tree-group {
  display: flex;
  flex-direction: column;
}

.tree-folder-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
  text-align: start;
}

.tree-folder-row:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.folder-chev {
  color: var(--text-muted);
  flex: 0 0 auto;
}

.folder-ico {
  color: var(--accent-gold);
  opacity: 0.85;
  flex: 0 0 auto;
}

.folder-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.folder-count {
  font-size: 0.64rem;
  color: var(--text-muted);
  flex: 0 0 auto;
}

.tree-children {
  display: flex;
  flex-direction: column;
}

.tree-item-row {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding-block: 7px;
  padding-inline: 16px 10px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  text-align: start;
  cursor: pointer;
  transition: background 0.1s ease;
}

.tree-item-row:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.tree-item-row.active {
  background: var(--bg-panel-elevated);
  color: var(--text-primary);
}

.tree-item-row.active::before {
  content: "";
  position: absolute;
  inset-block: 3px;
  inset-inline-start: 0;
  width: 2px;
  background: var(--accent-gold);
}

.tree-item-ico {
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-panel-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  color: var(--text-primary);
  transition: border-color 0.12s ease, color 0.12s ease, background 0.12s ease;
}

.tree-item-row:hover .tree-item-ico {
  border-color: var(--border-strong);
  color: var(--accent-gold);
}

.tree-item-row.active .tree-item-ico {
  border-color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.12);
  color: var(--accent-gold);
}

.tree-item-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.tree-item-title {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  unicode-bidi: plaintext;
}

.tree-item-sub {
  font-size: 0.7rem;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tree-badges {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex: 0 0 auto;
}

.micro-badge {
  font-size: 0.6rem;
  font-weight: 800;
  padding: 1px 5px;
  border-radius: var(--radius-xs);
  line-height: 1.25;
}

.micro-badge.b3d {
  color: var(--status-info);
  background: rgba(6, 182, 212, 0.14);
  border: 1px solid rgba(6, 182, 212, 0.35);
}

.micro-badge.b2d {
  color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.35);
}

@media (max-width: 960px) {
  .explorer-pane {
    width: 100%;
    max-height: 36vh;
    border-bottom: 1px solid var(--border-subtle);
  }
}
</style>
