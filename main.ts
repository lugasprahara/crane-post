// Crane Post — hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (open game/index.html in a desktop browser and
// it plays offline). This program hands it in: it copies game/ and screenshots/ from beside this
// file into the output directory and writes dossier.json there with buildDossier from the
// vendored make.fun library, under the scorer's own caps, so what is handed in is exactly what
// the gate rebuilds and compares.
//
// In the grader the output directory is /output; anywhere else MAKEFUN_OUTPUT_DIR names it:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: the dossier text budget, at most 4 screenshots of 256 KiB, and game/
// within 993 entries, 48 MiB and 1,000-byte paths.
const caps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

/** Count the files under a directory, for the hand-in report. */
function countFiles(dir: string): number {
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    count += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return count;
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const shots = readdirSync(join(outDir, 'screenshots')).filter((name) => !name.startsWith('.')).sort();
  const gameFiles = countFiles(join(outDir, 'game'));
  console.log(`Crane Post handed in: game/ copied (${gameFiles} files), ${shots.length} screenshots (${shots.join(', ')}), dossier.json ${dossier.length} bytes.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Crane Post hand-in refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
