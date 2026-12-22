export interface CompletionActionError {
  key: string;
  params?: Record<string, string | number>;
  raw: string;
}

/** Maps deterministic Rust physics rejection strings to localized advisor copy. */
export function classifyCompletionError(raw: string): CompletionActionError {
  const text = raw.trim();
  const lower = text.toLowerCase();

  if (lower.includes("completion string is empty")) {
    return { key: "completion.errors.emptyString", raw: text };
  }
  if (lower.includes("mechanical interference")) {
    const match = text.match(/\(([\d.]+) mm\) >= casing ID \(([\d.]+) mm\)/);
    return {
      key: "completion.errors.mechanicalInterference",
      params: { od: match?.[1] ?? "?", casing: match?.[2] ?? "?" },
      raw: text,
    };
  }
  if (lower.includes("unknown completion model key")) {
    return { key: "completion.errors.unknownModel", raw: text };
  }
  if (lower.includes("outside wellbore range")) {
    return { key: "completion.errors.depthOutOfRange", raw: text };
  }
  if (lower.includes("invalid od")) {
    return { key: "completion.errors.invalidOd", raw: text };
  }
  if (lower.includes("missing required wellhead")) {
    return { key: "completion.errors.missingWellhead", raw: text };
  }
  if (lower.includes("missing required production tubing")) {
    return { key: "completion.errors.missingTubing", raw: text };
  }
  if (lower.includes("missing required production packer")) {
    return { key: "completion.errors.missingPacker", raw: text };
  }
  if (lower.includes("missing required subsurface safety valve")) {
    return { key: "completion.errors.missingSafetyValve", raw: text };
  }
  if (lower.includes("wellhead/tree must be at surface")) {
    return { key: "completion.errors.wellheadAtSurface", raw: text };
  }
  if (lower.includes("safety valve") && lower.includes("must be installed above packer")) {
    return { key: "completion.errors.safetyAbovePacker", raw: text };
  }
  if (lower.includes("packer depth") && lower.includes("above the production zone")) {
    return { key: "completion.errors.packerAboveZone", raw: text };
  }
  if (lower.includes("lower completion") && lower.includes("must be below packer")) {
    return { key: "completion.errors.lowerBelowPacker", raw: text };
  }
  if (lower.includes("cannot transition from failed")) {
    return { key: "completion.errors.failedPhase", raw: text };
  }
  if (lower.includes("open-hole completion does not require perforation")) {
    return { key: "completion.errors.noPerforationOpenHole", raw: text };
  }
  if (lower.includes("packer isolation pressure test failed")) {
    return { key: "completion.errors.pressureTestFailed", raw: text };
  }
  if (lower.includes("sand production plugged")) {
    return { key: "completion.errors.sandPlugged", raw: text };
  }
  if (lower.includes("is only valid") || lower.includes("requires perforated")) {
    return { key: "completion.errors.phaseOrder", raw: text };
  }
  return { key: "completion.errors.generic", params: { message: text }, raw: text };
}
