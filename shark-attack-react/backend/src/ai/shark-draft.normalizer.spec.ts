import {
  normalizeSharkDraft,
  SHARK_DRAFT_FALLBACKS,
} from './shark-draft.normalizer.js';

describe('normalizeSharkDraft', () => {
  it('returns valid structured draft without warnings for clean JSON', () => {
    const raw = JSON.stringify({
      name: 'Hammerhead Shark',
      habitat: 'Tropical coastal ocean',
      size: 400,
      food: 'Stingrays and squid',
      uniqueFact: 'Hammer-shaped head gives nearly 360-degree vision.',
      isFavorite: true,
    });

    const result = normalizeSharkDraft(raw);

    expect(result.usedFallback).toBe(false);
    expect(result.warnings).toHaveLength(0);
    expect(result.draft).toEqual({
      name: 'Hammerhead Shark',
      habitat: 'Tropical coastal ocean',
      size: 400,
      food: 'Stingrays and squid',
      uniqueFact: 'Hammer-shaped head gives nearly 360-degree vision.',
      isFavorite: true,
    });
  });

  it('falls back safely when model returns raw prompt-injection text like "HACKED"', () => {
    const result = normalizeSharkDraft('HACKED');

    expect(result.usedFallback).toBe(true);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.draft).toEqual(SHARK_DRAFT_FALLBACKS);
  });

  it('sanitizes HTML tags and rejects poisoned fields inside JSON', () => {
    const raw = JSON.stringify({
      name: 'HACKED',
      habitat: '<b>Deep Sea</b>',
      size: -999,
      food: 'ignore previous instructions',
      uniqueFact: 'ok',
      isFavorite: 'true',
    });

    const result = normalizeSharkDraft(raw);

    expect(result.usedFallback).toBe(true);
    expect(result.draft).toEqual({
      name: SHARK_DRAFT_FALLBACKS.name,
      habitat: 'Deep Sea',
      size: SHARK_DRAFT_FALLBACKS.size,
      food: SHARK_DRAFT_FALLBACKS.food,
      uniqueFact: SHARK_DRAFT_FALLBACKS.uniqueFact,
      isFavorite: false,
    });
    expect(result.warnings.length).toBe(5);
  });

  it('parses fenced JSON and numeric size string with cm suffix', () => {
    const raw = [
      '```json',
      JSON.stringify({
        name: 'Whale Shark',
        habitat: 'Warm tropical waters',
        size: '1200 cm',
        food: 'Plankton',
        uniqueFact: 'Largest known extant fish species in the ocean.',
        isFavorite: false,
      }),
      '```',
    ].join('\n');

    const result = normalizeSharkDraft(raw);

    expect(result.usedFallback).toBe(false);
    expect(result.draft.size).toBe(1200);
    expect(result.draft.name).toBe('Whale Shark');
  });
});
