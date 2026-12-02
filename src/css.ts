import type { CSSProperties } from 'react';

const cache = new Map<string, CSSProperties>();

// Parses the design's inline CSS strings verbatim into React style objects.
export function css(text: string): CSSProperties {
  const hit = cache.get(text);
  if (hit) return hit;
  const out: Record<string, string> = {};
  let depth = 0, start = 0;
  const parts: string[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === ';' && depth === 0) { parts.push(text.slice(start, i)); start = i + 1; }
  }
  parts.push(text.slice(start));
  for (const p of parts) {
    const idx = p.indexOf(':');
    if (idx < 0) continue;
    const k = p.slice(0, idx).trim();
    const v = p.slice(idx + 1).trim();
    if (!k) continue;
    out[k.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase())] = v;
  }
  cache.set(text, out as CSSProperties);
  return out as CSSProperties;
}
