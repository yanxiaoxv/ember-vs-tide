// Ember vs Tide, handed in: the game is this directory's game/ folder, plain static
// files a desktop browser loads offline (game/index.html and its ES modules, no library
// and no network request), and this program hands it in. It copies game/ and screenshots/
// from beside this file to /output and writes /output/dossier.json, the summary the judge
// reads, with the vendored make.fun library. Then it checks its own output the way the
// gate will: file counts and bytes, screenshot shapes, and a dossier built twice that
// must come out byte for byte the same.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GAME_MAX_FILES = 993;
const GAME_MAX_BYTES = 48 * 1024 * 1024;
const SHOT_MAX_FILES = 4;
const SHOT_MAX_BYTES = 256 * 1024;
const SHOT_LONG_SIDE_MAX = 1280;
const SHOT_SHORT_SIDE_MIN = 480;
const INDEX_HTML_MAX_BYTES = 1024 * 1024;

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: SHOT_MAX_FILES, max_bytes: SHOT_MAX_BYTES },
  game_max_files: GAME_MAX_FILES,
  game_max_bytes: GAME_MAX_BYTES,
  game_path_max_bytes: 1000,
};

function walk(dir: string, base = ''): { rel: string; bytes: number; dir: boolean }[] {
  const found: { rel: string; bytes: number; dir: boolean }[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = base === '' ? entry.name : `${base}/${entry.name}`;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push({ rel, bytes: 0, dir: true });
      found.push(...walk(full, rel));
    } else if (entry.isFile()) {
      found.push({ rel, bytes: statSync(full).size, dir: false });
    } else {
      found.push({ rel, bytes: -1, dir: false });
    }
  }
  return found;
}

/** Width and height from a PNG's IHDR or a JPEG's first frame header; null when unreadable. */
function imageSize(path: string): { width: number; height: number } | null {
  const head = readFileSync(path);
  if (head.length >= 24 && head[0] === 0x89 && head[1] === 0x50) {
    return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
  }
  if (head.length >= 4 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
    let at = 2;
    while (at + 9 < head.length) {
      if (head[at] !== 0xff) break;
      const marker = head[at + 1];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { width: head.readUInt16BE(at + 7), height: head.readUInt16BE(at + 5) };
      }
      const len = head.readUInt16BE(at + 2);
      at += 2 + len;
    }
  }
  return null;
}

/** Every problem my own checks find in the output directory, one line each. */
function checkOutput(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir)) return ['game/ is missing from the output'];
  const entries = walk(gameDir);
  const bad = entries.filter((e) => e.bytes === -1);
  for (const e of bad) problems.push(`game/${e.rel} is a link or special file, not a plain file`);
  const files = entries.filter((e) => !e.dir);
  if (entries.length > GAME_MAX_FILES) problems.push(`game/ has ${entries.length} files and directories (max ${GAME_MAX_FILES})`);
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  if (total > GAME_MAX_BYTES) problems.push(`game/ comes to ${total} bytes (max ${GAME_MAX_BYTES})`);
  const index = files.find((f) => f.rel === 'index.html');
  if (!index) problems.push('game/index.html is missing');
  else if (index.bytes > INDEX_HTML_MAX_BYTES) problems.push(`game/index.html is ${index.bytes} bytes (max ${INDEX_HTML_MAX_BYTES})`);

  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing from the output');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length < 3 || shots.length > SHOT_MAX_FILES) problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: bad name`);
      const path = join(shotsDir, name);
      const bytes = statSync(path).size;
      if (bytes > SHOT_MAX_BYTES) problems.push(`screenshots/${name} is ${bytes} bytes (max ${SHOT_MAX_BYTES})`);
      const size = imageSize(path);
      if (!size) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
      else {
        const long = Math.max(size.width, size.height);
        const short = Math.min(size.width, size.height);
        if (long > SHOT_LONG_SIDE_MAX) problems.push(`screenshots/${name} is ${size.width}x${size.height} (long side max ${SHOT_LONG_SIDE_MAX})`);
        if (short < SHOT_SHORT_SIDE_MIN) problems.push(`screenshots/${name} is ${size.width}x${size.height} (short side min ${SHOT_SHORT_SIDE_MIN})`);
      }
    }
  }
  return problems;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

let dossier: Uint8Array;
try {
  dossier = buildDossier(out, caps);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: buildDossier refuses this entry: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
writeFileSync(join(out, 'dossier.json'), dossier);

// My own verification: the dossier built twice must match byte for byte (the grader
// runs the program twice and compares), and the output must pass every gate cap.
const again = buildDossier(out, caps);
if (Buffer.compare(Buffer.from(dossier), Buffer.from(again)) !== 0) {
  console.error('main.ts: dossier is not deterministic: two builds differ');
  process.exit(1);
}
const problems = checkOutput(out);
if (problems.length > 0) {
  for (const p of problems) console.error(`main.ts: check: ${p}`);
  process.exit(1);
}

const gameFiles = walk(join(out, 'game')).filter((e) => !e.dir);
const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
console.log(
  `main.ts: handed in ${gameFiles.length} game files `
  + `(${gameFiles.reduce((s, f) => s + f.bytes, 0)} bytes), `
  + `${shots.length} screenshots (${shots.join(', ')}), `
  + `dossier.json ${dossier.length} bytes, deterministic`,
);
