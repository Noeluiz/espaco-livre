import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(
  new URL('../../src/app/tokens.css', import.meta.url),
  'utf-8',
);
const tokens = new Map(
  Array.from(
    css.matchAll(/--ds-([\w-]+): (#(?:[\da-f]{6}|[\da-f]{3}));/giu),
    ([, name, value]) => [name, value],
  ),
);

function luminance(token: string) {
  const value = tokens.get(token);
  if (!value) throw new Error('Token de cor ausente: ' + token);
  const hex = value.slice(1);
  const pairs =
    hex.length === 3
      ? [...hex].map((digit) => digit.repeat(2))
      : hex.match(/../g)!;
  const [red, green, blue] = pairs.map((pair) => {
    const channel = Number.parseInt(pair, 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

describe('Contraste dos tokens do design system', () => {
  it.each([
    ['fg', 'background', 4.5],
    ['fg', 'surface', 4.5],
    ['fg-muted', 'background', 4.5],
    ['fg-muted', 'surface', 4.5],
    ['fg-muted', 'surface-subtle', 4.5],
    ['on-primary', 'primary', 4.5],
    ['on-primary', 'primary-hover', 4.5],
    ['muted-on-primary', 'primary', 4.5],
    ['primary', 'selected', 4.5],
    ['success', 'success-surface', 4.5],
    ['warning', 'warning-surface', 4.5],
    ['danger', 'danger-surface', 4.5],
    ['info', 'info-surface', 4.5],
    ['on-primary', 'danger', 4.5],
    ['disabled-fg', 'disabled', 4.5],
    ['border-control', 'surface', 3],
    ['focus', 'surface', 3],
    ['focus', 'background', 3],
    ['fg', 'paper', 4.5],
    ['fg-muted', 'paper', 4.5],
    ['nav', 'accent', 4.5],
    ['muted-on-primary', 'nav', 4.5],
    ['focus', 'paper', 3],
  ] as const)(
    '%s sobre %s atende à razão mínima de %s',
    (first, second, minimum) => {
      const light = luminance(first);
      const dark = luminance(second);
      const contrast =
        (Math.max(light, dark) + 0.05) / (Math.min(light, dark) + 0.05);

      expect(contrast).toBeGreaterThanOrEqual(minimum);
    },
  );
});
