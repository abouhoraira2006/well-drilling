import { describe, expect, it } from "vitest";
import ar from "../i18n/locales/ar.json";
import en from "../i18n/locales/en.json";
import fr from "../i18n/locales/fr.json";

function collectLeafKeys(obj: unknown, prefix = ""): Record<string, string> {
  const result: Record<string, string> = {};
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      Object.assign(result, collectLeafKeys(item, `${prefix}[${idx}]`));
    });
  } else if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) {
      const next = prefix ? `${prefix}.${k}` : k;
      Object.assign(result, collectLeafKeys(v, next));
    }
  } else {
    result[prefix] = String(obj ?? "");
  }
  return result;
}

describe("i18n locale parity (ar / en / fr)", () => {
  const arKeys = collectLeafKeys(ar);
  const enKeys = collectLeafKeys(en);
  const frKeys = collectLeafKeys(fr);

  it("has identical keys across ar, en, and fr", () => {
    const arList = Object.keys(arKeys).sort();
    const enList = Object.keys(enKeys).sort();
    const frList = Object.keys(frKeys).sort();

    expect(enList).toEqual(arList);
    expect(frList).toEqual(arList);
  });

  it("has no empty translation strings in any locale", () => {
    for (const [localeName, map] of [
      ["ar", arKeys],
      ["en", enKeys],
      ["fr", frKeys],
    ] as const) {
      for (const [key, val] of Object.entries(map)) {
        expect(val.trim().length, `${localeName}.${key} is empty`).toBeGreaterThan(0);
      }
    }
  });
});
