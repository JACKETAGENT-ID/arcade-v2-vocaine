// Tidepool Dash — the entrypoint (Node 22, standard library only).
// It hands the game in: copies game/ and screenshots/ from beside this file
// to /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from the kit's vendored library.
// The program runs twice and must write the same bytes both times, so it
// copies files as they are and lets the library do the dossier.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DossierError,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty: text capped at 160 KiB, at most 4
// screenshots of 256 KiB each, game/ at most 993 entries and 48 MiB, and no
// path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    console.error('main.ts: fix the file the message names, then run again.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// Self-check after the write: the dossier must parse as JSON and name the
// screenshots we shipped, so a silent short write is caught here, not by
// the grader. Prints one line per run, identical across runs.
if (process.exitCode !== 1) {
  const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
  const gameFiles = readdirSync(join(out, 'game'), { recursive: true });
  if (!Array.isArray(dossier.images) || dossier.images.length !== shots.length) {
    console.error(`main.ts: dossier lists ${dossier.images?.length ?? 0} images, screenshots/ holds ${shots.length}`);
    process.exitCode = 1;
  } else {
    console.log(`main.ts: wrote dossier.json (${shots.length} screenshots, ${gameFiles.length} game entries)`);
  }
}
