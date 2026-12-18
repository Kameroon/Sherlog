import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type TokenName = string;
type Theme = 'light' | 'dark';

const BASE_CSS = readFileSync('public/login/base.css', 'utf-8');

/** The `--name: value;` declarations of a block of the stylesheet. */
function readTokens(block: string): Map<TokenName, string> {
  return new Map([...block.matchAll(/--([a-z-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((match) => [match[1] ?? '', match[2] ?? '']));
}

function themeTokens(): Record<Theme, Map<TokenName, string>> {
  const light = BASE_CSS.match(/:root\s*\{([^}]*)\}/)?.[1];
  const dark = BASE_CSS.match(/@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}/)?.[1];
  if (light === undefined || dark === undefined) {
    throw new Error('public/login/base.css no longer has a :root block and a dark :root block: update this test.');
  }
  // The dark theme only redefines what differs; the rest comes from the light block.
  return { light: readTokens(light), dark: new Map([...readTokens(light), ...readTokens(dark)]) };
}

/** Relative luminance of a `#rrggbb` colour (WCAG 2.x). */
function luminance(hex: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: string, second: string): number {
  const [lighter = 0, darker = 0] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

const TEXT = 4.5;
const CONTROL = 3;

/** Every pairing the screens use: the text colour, the surface it sits on, and the WCAG AA minimum for it. */
const PAIRS: readonly (readonly [text: TokenName, surface: TokenName, minimum: number])[] = [
  ['color-ink', 'color-bg', TEXT],
  ['color-ink', 'color-surface', TEXT],
  ['color-muted', 'color-bg', TEXT],
  ['color-muted', 'color-surface', TEXT],
  ['color-muted', 'color-surface-raised', TEXT],
  ['color-accent', 'color-bg', TEXT],
  ['color-accent', 'color-surface', TEXT],
  ['color-on-accent', 'color-accent', TEXT],
  ['color-ok', 'color-bg', TEXT],
  ['color-ok', 'color-surface', TEXT],
  ['color-ok', 'color-surface-raised', TEXT],
  ['color-warning', 'color-bg', TEXT],
  ['color-warning', 'color-surface', TEXT],
  ['color-warning', 'color-surface-raised', TEXT],
  ['color-error', 'color-bg', TEXT],
  ['color-error', 'color-surface', TEXT],
  ['color-error', 'color-surface-raised', TEXT],
  ['color-ink', 'color-error-surface', TEXT],
  ['color-muted', 'color-error-surface', TEXT],
  ['color-error', 'color-error-surface', TEXT],
  ['color-ink', 'color-selected', TEXT],
  ['color-muted', 'color-selected', TEXT],
  ['color-accent', 'color-selected', TEXT],
  ['color-ink', 'color-badge', TEXT],
  ['color-muted', 'color-badge', TEXT],
  ['color-accent', 'color-badge', TEXT],
  ['color-ok', 'color-badge', TEXT],
  ['color-warning', 'color-badge', TEXT],
  ['color-error', 'color-badge', TEXT],
  ['color-control-border', 'color-bg', CONTROL],
  ['color-control-border', 'color-surface', CONTROL],
  ['color-control-border', 'color-surface-raised', CONTROL],
];

describe('design tokens contrast', () => {
  const themes = themeTokens();

  describe.each<Theme>(['light', 'dark'])('%s theme', (theme) => {
    it.each(PAIRS)('should give %s on %s a contrast of at least %s', (text, surface, minimum) => {
      // Arrange
      const tokens = themes[theme];
      const textColour = tokens.get(text);
      const surfaceColour = tokens.get(surface);
      if (textColour === undefined || surfaceColour === undefined) {
        throw new Error(`Token --${text} or --${surface} is missing from public/login/base.css.`);
      }

      // Act
      const ratio = contrast(textColour, surfaceColour);

      // Assert
      expect(ratio).toBeGreaterThanOrEqual(minimum);
    });
  });
});
