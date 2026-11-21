// Writes apps/web/src/styles/theme.css from tokens.json. Run `pnpm tokens` after the tokens change.
import { readFileSync, writeFileSync } from 'node:fs';

const tokens = JSON.parse(readFileSync(new URL('./tokens.json', import.meta.url), 'utf8'));
const outputPath = new URL('../../apps/web/src/styles/theme.css', import.meta.url);

// Only the browser can be missing a font while it loads, so the fallbacks live here.
const FONT_FALLBACKS = {
  heading: 'Georgia, serif',
  body: 'system-ui, sans-serif',
  brand: '"Arial Narrow", sans-serif',
};

// {color.dark-bg} becomes #0B1530.
function resolveValue(value) {
  const alias = /^\{(.+)\}$/.exec(value);
  if (alias === null) {
    return value;
  }
  const [group, name] = alias[1].split('.');
  return resolveValue(tokens[group][name].$value);
}

const themeLines = [];
const darkLines = [];

for (const [group, groupTokens] of Object.entries(tokens)) {
  // Removes Tailwind's defaults, like bg-blue-500. Not spacing, since that also removes p-0.
  if (group !== 'spacing') {
    themeLines.push(`  --${group}-*: initial;`);
  }

  for (const [name, token] of Object.entries(groupTokens)) {
    let value = resolveValue(token.$value);
    if (group === 'font') {
      value = `"${value}", ${FONT_FALLBACKS[name]}`;
    }

    // Dark colours swap the light variable under .dark, so bg-bg turns navy in dark mode.
    if (group === 'color' && name.startsWith('dark-')) {
      darkLines.push(`  --color-${name.slice('dark-'.length)}: ${value};`);
    } else {
      themeLines.push(`  --${group}-${name}: ${value};`);
    }
  }
}

const css = [
  '/* Generated from packages/tokens/tokens.json. Do not edit, run `pnpm tokens`. */',
  '@theme {',
  ...themeLines,
  '}',
  '',
  '.dark {',
  ...darkLines,
  '}',
  '',
].join('\n');

writeFileSync(outputPath, css);
