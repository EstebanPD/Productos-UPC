/** Tonos pastel para los badges. Cada código de categoría recibe siempre el mismo (hash FNV-1a). */
export const TONES = ['indigo', 'sky', 'emerald', 'amber', 'rose', 'violet', 'teal'] as const;
export type Tone = (typeof TONES)[number];

export function toneFor(code: string): Tone {
  let h = 2166136261;
  for (const ch of code.toUpperCase()) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return TONES[h % TONES.length];
}
