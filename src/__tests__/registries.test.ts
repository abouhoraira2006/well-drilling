import { describe, expect, it } from "vitest";
import ar from "../i18n/locales/ar.json";
import { SUITE_MODULES } from "../modules/registry";
import { EQUIPMENT_CATALOG } from "../modules/equipment-library/catalog";
import { MODEL_3D_REGISTRY } from "../three/models/registry";

function hasTranslationKey(obj: Record<string, unknown>, dottedKey: string): boolean {
  const parts = dottedKey.split(".");
  let cur: unknown = obj;
  for (const p of parts) {
    if (!cur || typeof cur !== "object" || !(p in cur)) return false;
    cur = (cur as Record<string, unknown>)[p];
  }
  return typeof cur === "string" && cur.trim().length > 0;
}

describe("Suite & 3D Model Registries", () => {
  it("registers unique module IDs, valid statuses, and valid translation keys", () => {
    const ids = new Set<string>();
    const validStatuses = new Set(["active", "beta", "coming-soon"]);

    for (const mod of SUITE_MODULES) {
      expect(ids.has(mod.id), `Duplicate module id: ${mod.id}`).toBe(false);
      ids.add(mod.id);
      expect(validStatuses.has(mod.status)).toBe(true);
      expect(hasTranslationKey(ar, mod.titleKey), `Missing ${mod.titleKey}`).toBe(true);
      expect(hasTranslationKey(ar, mod.descriptionKey), `Missing ${mod.descriptionKey}`).toBe(true);
    }
  });

  it("exposes valid 3D factory functions in MODEL_3D_REGISTRY", () => {
    const entries = Object.values(MODEL_3D_REGISTRY);
    expect(entries.length).toBeGreaterThanOrEqual(5);
    for (const entry of entries) {
      expect(typeof entry.create).toBe("function");
      expect(entry.defaultDistance).toBeGreaterThan(0);
    }
  });

  it("links every non-null Equipment Catalog modelKey to MODEL_3D_REGISTRY", () => {
    for (const item of EQUIPMENT_CATALOG) {
      if (item.modelKey) {
        expect(MODEL_3D_REGISTRY[item.modelKey], `Invalid modelKey ${item.modelKey}`).toBeDefined();
      }
      for (const sub of item.subtypes) {
        if (sub.modelKey) {
          expect(MODEL_3D_REGISTRY[sub.modelKey], `Invalid subtype modelKey ${sub.modelKey}`).toBeDefined();
        }
      }
    }
  });
});
