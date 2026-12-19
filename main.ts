// Sayap Fajar hand-in program (Node 22, standard library only).
// The game itself is the static site under game/ — open game/index.html in
// desktop Chrome and it plays offline. This program copies game/ and
// screenshots/ beside it into /output (MAKEFUN_OUTPUT_DIR outside the
// grader) and writes dossier.json with the kit's buildDossier, refusing
// loudly when a cap the scorer enforces would be broken.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES } from './vendor/makefun-game.ts';
import { DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Sayap Fajar: game/, screenshots/ and dossier.json written to', out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// Report every cap the hand-in breaks, not just the first buildDossier
// stops at, so one local run shows all the fixes needed.
function refusalReport(dir: string, root: string, caps: DossierCaps, first: DossierError): string {
  const lines = [`dossier refused: ${first.message}`];
  const shots = listFiles(join(dir, 'screenshots'));
  if (shots.length > Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES)) {
    lines.push(`screenshots: ${shots.length} files, cap ${caps.screenshots.max}`);
  }
  for (const shot of shots) {
    const size = lstatSync(shot).size;
    if (size > caps.screenshots.max_bytes) lines.push(`${shot}: ${size} bytes over screenshot cap`);
  }
  const gameFiles = listFiles(join(dir, root));
  if (gameFiles.length > caps.game_max_files) {
    lines.push(`game/: ${gameFiles.length} files over cap ${caps.game_max_files}`);
  }
  let total = 0;
  for (const file of gameFiles) {
    total += lstatSync(file).size;
    if (Buffer.byteLength(file) > Math.max(caps.game_path_max_bytes, GAME_PATH_MAX_BYTES)) {
      lines.push(`${file}: path over ${caps.game_path_max_bytes} bytes`);
    }
  }
  if (total > caps.game_max_bytes) lines.push(`game/: ${total} bytes over cap ${caps.game_max_bytes}`);
  const index = join(dir, root, 'index.html');
  if (existsSync(index) && lstatSync(index).size > INDEX_HTML_MAX_BYTES) {
    lines.push('game/index.html over its size cap');
  }
  const dossier = join(dir, 'dossier.json');
  if (existsSync(dossier) && lstatSync(dossier).size > DOSSIER_MAX_BYTES) {
    lines.push('dossier.json over its size cap');
  }
  return lines.join('\n');
}

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...listFiles(path));
    else if (entry.isFile()) {
      const fd = openSync(path, 'r');
      const head = Buffer.alloc(8);
      readSync(fd, head, 0, 8, 0);
      closeSync(fd);
      found.push(path);
    }
  }
  return found;
}
