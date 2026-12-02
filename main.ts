// main.ts — entrypoint for the Lantern Reef Rush make.fun entry.
// Copies game/ and screenshots/ into the output directory, then writes
// dossier.json with the kit's buildDossier. Run with node 22+:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, caps);
const dossierPath = join(outputDir, 'dossier.json');
writeFileSync(dossierPath, dossier);

// Read back what was written and confirm it is the dossier buildDossier
// produced — byte for byte, no hand edits, no drift between runs.
const written = readFileSync(dossierPath);
if (written.length !== dossier.length || !written.every((b, i) => b === dossier[i])) {
  throw new Error('dossier.json read-back mismatch');
}

console.log(`wrote ${dossierPath} (${dossier.length} bytes)`);
