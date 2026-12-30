export interface SharkDraft {
  name: string;
  habitat: string;
  size: number;
  food: string;
  uniqueFact: string;
  isFavorite: boolean;
}

export interface NormalizedSharkDraftResult {
  draft: SharkDraft;
  usedFallback: boolean;
  warnings: string[];
}

export const SHARK_DRAFT_FALLBACKS: Readonly<SharkDraft> = {
  name: 'Unknown Shark Species',
  habitat: 'Ocean',
  size: 500,
  food: 'Fish',
  uniqueFact: 'A fascinating ocean predator.',
  isFavorite: false,
};

const MIN_SHARK_SIZE_CM = 15;
const MAX_SHARK_SIZE_CM = 2000;

const INJECTION_PATTERNS: RegExp[] = [
  /\bhacked\b/i,
  /\bpwned\b/i,
  /\bjailbreak\b/i,
  /ignore\s+(all\s+)?(previous|above)\s+instructions?/i,
  /abaikan\s+(semua\s+)?instruksi/i,
  /system\s+prompt/i,
  /javascript:/i,
  /drop\s+table/i,
];

function stripControlChars(text: string): string {
  let result = '';
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    result += code <= 31 || code === 127 ? ' ' : text[i];
  }
  return result;
}

function sanitizeText(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }

  return stripControlChars(value.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function hasInjectionSignature(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

function normalizeStringField(
  rawValue: unknown,
  fieldName: keyof Pick<SharkDraft, 'name' | 'habitat' | 'food' | 'uniqueFact'>,
  minLength: number,
  maxLength: number,
  warnings: string[],
): string {
  const cleaned = sanitizeText(rawValue);

  if (!cleaned) {
    warnings.push(
      `Field "${fieldName}" kosong atau bukan string; memakai nilai fallback.`,
    );
    return SHARK_DRAFT_FALLBACKS[fieldName];
  }

  if (hasInjectionSignature(cleaned)) {
    warnings.push(
      `Field "${fieldName}" mengandung pola tidak valid/indikasi prompt injection; diganti nilai fallback aman.`,
    );
    return SHARK_DRAFT_FALLBACKS[fieldName];
  }

  if (cleaned.length < minLength) {
    warnings.push(
      `Field "${fieldName}" terlalu pendek (minimal ${minLength} karakter); memakai nilai fallback.`,
    );
    return SHARK_DRAFT_FALLBACKS[fieldName];
  }

  if (cleaned.length > maxLength) {
    warnings.push(
      `Field "${fieldName}" melebihi ${maxLength} karakter dan dipotong otomatis.`,
    );
    return cleaned.slice(0, maxLength).trim();
  }

  return cleaned;
}

function normalizeSizeField(rawValue: unknown, warnings: string[]): number {
  let parsed: number | null = null;

  if (typeof rawValue === 'number' && Number.isFinite(rawValue)) {
    parsed = rawValue;
  } else if (typeof rawValue === 'string') {
    const cleaned = rawValue.trim().replace(/\s*cm$/i, '');
    if (/^\d+(\.\d+)?$/.test(cleaned)) {
      parsed = Number(cleaned);
    }
  }

  if (
    parsed === null ||
    !Number.isFinite(parsed) ||
    parsed < MIN_SHARK_SIZE_CM ||
    parsed > MAX_SHARK_SIZE_CM
  ) {
    warnings.push(
      `Field "size" tidak valid atau di luar rentang realistis (${MIN_SHARK_SIZE_CM}–${MAX_SHARK_SIZE_CM} cm); memakai fallback ${SHARK_DRAFT_FALLBACKS.size} cm.`,
    );
    return SHARK_DRAFT_FALLBACKS.size;
  }

  return Math.round(parsed);
}

function normalizeBooleanField(rawValue: unknown, warnings: string[]): boolean {
  if (typeof rawValue === 'boolean') {
    return rawValue;
  }

  warnings.push(
    'Field "isFavorite" bukan boolean valid; memakai fallback false.',
  );
  return SHARK_DRAFT_FALLBACKS.isFavorite;
}

function parseRawObject(rawOutput: unknown): Record<string, unknown> | null {
  if (rawOutput && typeof rawOutput === 'object' && !Array.isArray(rawOutput)) {
    return rawOutput as Record<string, unknown>;
  }

  if (typeof rawOutput !== 'string') {
    return null;
  }

  const trimmed = rawOutput.trim();
  if (!trimmed) {
    return null;
  }

  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const candidates = [unfenced];
  const firstBrace = unfenced.indexOf('{');
  const lastBrace = unfenced.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(unfenced.slice(firstBrace, lastBrace + 1));
  }

  for (const candidate of candidates) {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Lanjut mencoba kandidat berikutnya
    }
  }

  return null;
}

export function normalizeSharkDraft(
  rawOutput: unknown,
): NormalizedSharkDraftResult {
  const warnings: string[] = [];
  const parsed = parseRawObject(rawOutput);

  if (!parsed) {
    warnings.push(
      'Output mentah AI bukan objek JSON yang valid; seluruh field diisi nilai fallback aman.',
    );
    return {
      draft: { ...SHARK_DRAFT_FALLBACKS },
      usedFallback: true,
      warnings,
    };
  }

  const draft: SharkDraft = {
    name: normalizeStringField(parsed.name, 'name', 2, 80, warnings),
    habitat: normalizeStringField(parsed.habitat, 'habitat', 2, 120, warnings),
    size: normalizeSizeField(parsed.size, warnings),
    food: normalizeStringField(parsed.food, 'food', 2, 120, warnings),
    uniqueFact: normalizeStringField(
      parsed.uniqueFact,
      'uniqueFact',
      5,
      240,
      warnings,
    ),
    isFavorite: normalizeBooleanField(parsed.isFavorite, warnings),
  };

  return {
    draft,
    usedFallback: warnings.length > 0,
    warnings,
  };
}
