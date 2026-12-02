// Ember Circuit GP — hand-in program (Node 22, standard library only).
// Copies this directory's game/ and screenshots/ to /output and writes
// /output/dossier.json with the vendored make.fun library, exactly per the
// kit contract. The copy is a plain recursive copy, so running it twice over
// the same repository writes the same bytes both times.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalText(outDir, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: the same checks buildDossier makes, listed in full ----

function isDir(path: string): boolean {
  try { return lstatSync(path).isDirectory(); } catch { return false; }
}

function listDir(path: string, shown: string, found: string[]) {
  try { return readdirSync(path, { withFileTypes: true }); } catch {
    found.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

function collectRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const found: string[] = [];
  const fmt = (v: number): string => v.toLocaleString('en-US');
  const capFor = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];

  const tree = join(dir, root);
  const maxEntries = capFor('max_files') ?? Infinity;
  const maxBytes = capFor('max_bytes') ?? Infinity;
  const maxPath = capFor('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isDir(tree)) {
    found.push(`dossier: ${root}/ is missing or not a directory`);
  } else {
    const files: { path: string; bytes: number }[] = [];
    const dirs: string[] = [];
    const longPaths: string[] = [];
    const perTop = new Map<string, number>();
    let entries = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of listDir(rel === '' ? tree : join(tree, rel), rel === '' ? `${root}/` : `${root}/${rel}/`, found)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > maxPath) longPaths.push(`dossier cap: ${root}/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(maxPath)})`);
        entries += 1;
        const top = path.split('/')[0]!;
        const st = lstatSync(join(tree, path));
        if (st.isDirectory()) { dirs.push(path); stack.push(path); }
        else if (st.isFile()) files.push({ path, bytes: st.size });
        else found.push(`dossier: ${root}/${path} is a symbolic link or special file`);
        if (rel !== '') perTop.set(top, (perTop.get(top) ?? 0) + 1);
      }
    }
    found.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) found.push(`dossier cap: ... and ${fmt(longPaths.length - 5)} more paths under ${root}/ over ${fmt(maxPath)} bytes`);
    if (entries > maxEntries) {
      const most = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, count]) => `${root}/${top}/ (${fmt(count)})`);
      found.push(`dossier cap: ${root}/ has ${fmt(entries)} files and directories (max ${fmt(maxEntries)})${most.length > 0 ? `; the most in ${most.join(', ')}` : ''}`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxBytes) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `${root}/${f.path} (${fmt(f.bytes)} bytes)`);
      found.push(`dossier cap: ${root}/'s files come to ${fmt(total)} bytes (max ${fmt(maxBytes)}); the largest: ${largest.join(', ')}`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (dirs.includes('index.html')) found.push(`dossier: ${root}/index.html is a directory, not the page`);
    else if (index === undefined) found.push(`dossier: ${root}/index.html is missing`);
    else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: ${root}/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = listDir(shotsDir, 'screenshots/', found)
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(', ')}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${fmt(bytes)} bytes (max ${fmt(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(join(shotsDir, name), 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return found;
}

function refusalText(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try { found = collectRefusals(dir, root, caps); } catch { /* buildDossier's own words below still apply */ }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
