// Gale Ledger — make.fun entry point.
// Copies game/ and screenshots/ from this repo into the output directory
// (MAKEFUN_OUTPUT_DIR, else /output) and writes dossier.json there using
// the vendored dossier builder. Deterministic, offline, read-only-safe.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTreeSorted(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  const entries = readdirSync(from, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) copyTreeSorted(src, dst);
    else if (entry.isFile()) cpSync(src, dst);
  }
}

mkdirSync(outputDir, { recursive: true });
copyTreeSorted(join(repoRoot, 'game'), join(outputDir, 'game'));
if (existsSync(join(repoRoot, 'screenshots'))) {
  copyTreeSorted(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
}

const dossier = buildDossier(outputDir, { text_max_bytes: 1024 * 1024 });
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`gale-ledger: wrote game, screenshots and dossier.json (${dossier.length} bytes) to ${outputDir}`);
