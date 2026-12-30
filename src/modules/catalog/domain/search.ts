/**
 * Normalise search queries across English, Tamil, and tanglish/transliteration
 * while preserving exact dimension/grade tokens (e.g., 12mm vs 16mm, 20mm vs 40mm, Fe500D vs Fe550D).
 */
export function normaliseSearchTerm(input: string): string {
  return input
    .toLowerCase()
    .replace(/மி\.?\s*மீ\.?|மிமீ/g, "mm")
    .replace(/(\d+(?:\.\d+)?)\s*(?:mm²|sq\.?\s*mm|sqmm)(?=\s|$|[^a-z0-9])/g, "$1sqmm")
    .replace(/(\d+(?:\.\d+)?)\s*mm\b/g, "$1mm")
    .replace(/m[\s-]*sand/g, "msand")
    .replace(/p[\s-]*sand/g, "psand")
    .replace(/\bjelly\b/g, "jalli")
    .replace(/\bkambi\b/g, "tmt")
    .replace(/கம்பி/g, "tmt")
    .replace(/செங்கல்/g, "brick")
    .replace(/சிமெண்ட்/g, "cement")
    .replace(/ஜல்லி/g, "jalli")
    .replace(/\brod\b|\bbar\b|\bsariya\b/g, "tmt")
    .replace(/\s+/g, " ")
    .trim();
}

/** Extract dimension tokens (like "12mm", "20mm", "1.5sqmm") so exact sizes are never confused. */
export function extractDimensionTokens(query: string): string[] {
  const norm = normaliseSearchTerm(query);
  const matches = norm.match(/\b\d+(?:\.\d+)?(?:mm|sqmm)\b/g);
  return matches ? [...new Set(matches)] : [];
}

/** Extract steel grade tokens (like "fe500d", "fe550d", "ppc", "opc", "m20", "m25"). */
export function extractGradeTokens(query: string): string[] {
  const norm = normaliseSearchTerm(query);
  const matches = norm.match(/\b(?:fe\d{3}d?|ppc|opc\s*\d{2}|m\d{2})\b/g);
  return matches ? [...new Set(matches.map((m) => m.replace(/\s+/g, "")))] : [];
}

/** Safe CSV cell export preventing formula injection (=, +, -, @, tab, CR). */
export function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
