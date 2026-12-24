<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import { Pencil, Trash2, X } from "lucide-vue-next";
import type { CompletionStringItem } from "../../../../types/completion";
import type { CompletionPaletteEntry } from "../../catalogMap";

interface ToolRecord {
  item: CompletionStringItem;
  key: string;
}

const props = defineProps<{
  label: string;
  item: CompletionStringItem;
  record: ToolRecord;
  variants: CompletionPaletteEntry[];
  isDesigning: boolean;
  targetDepth: number;
}>();

const emit = defineEmits<{
  (event: "remove", item: CompletionStringItem, key: string): void;
  (event: "close"): void;
  (
    event: "update",
    item: CompletionStringItem,
    patch: { depth_m?: number; variant?: string | null; od_mm?: number }
  ): void;
}>();

const { t } = useI18n();
const depthInputRef = ref<HTMLInputElement | null>(null);

function onDepthInput(event: Event) {
  const value = Number((event.target as HTMLInputElement).value);
  if (Number.isFinite(value)) emit("update", props.item, { depth_m: value });
}

function onOdInput(event: Event) {
  const value = Number((event.target as HTMLInputElement).value);
  if (Number.isFinite(value) && value > 0) emit("update", props.item, { od_mm: value });
}

function onVariantInput(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  emit("update", props.item, { variant: value === "__base__" ? null : value });
}

function focusDepthInput() {
  depthInputRef.value?.focus();
  depthInputRef.value?.select();
}

defineExpose({ focusDepthInput });
</script>

<template>
    <div  class="slot-editor">
      <div class="editor-head">
        <span class="editor-title">{{ label }}</span>
        <span class="editor-sub mono ltr-inline">
          {{ item.model_key }}
        </span>
        <div class="editor-head-actions">
          <button
            v-if="isDesigning"
            type="button"
            class="icon-btn danger"
            :title="t('completion.schematic.deleteTool')"
            :aria-label="t('completion.schematic.deleteTool')"
            @click="emit('remove', item, record!.key)"
          >
            <Trash2 :size="13" />
          </button>
          <button
            type="button"
            class="icon-btn"
            :title="t('common.close')"
            @click="emit('close')"
          >
            <X :size="13" />
          </button>
        </div>
      </div>

      <div class="editor-grid">
        <label class="field">
          <span>
            <Pencil :size="10" class="inline-ico" />
            {{ t("completion.slotEditor.depth") }}
          </span>
          <input
            ref="depthInputRef"
            type="number"
            step="10"
            min="0"
            :max="targetDepth"
            :value="item.depth_m"
            :disabled="!isDesigning"
            @change="onDepthInput"
          />
        </label>
        <label class="field">
          <span>{{ t("completion.slotEditor.od") }}</span>
          <input
            type="number"
            step="0.1"
            min="1"
            max="600"
            :value="item.od_mm"
            :disabled="!isDesigning"
            @change="onOdInput"
          />
        </label>
        <label v-if="variants.length > 1" class="field field-wide">
          <span>{{ t("completion.slotEditor.variant") }}</span>
          <select
            :value="item.variant ?? '__base__'"
            :disabled="!isDesigning"
            @change="onVariantInput"
          >
            <option v-for="v in variants" :key="v.id" :value="v.variant ?? '__base__'">
              {{ t(v.labelKey) }}
            </option>
          </select>
        </label>
      </div>
    </div>
</template>

<style scoped src="./editor.css"></style>
