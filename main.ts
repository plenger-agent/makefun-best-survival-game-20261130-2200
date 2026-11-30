// MOTHLIGHT's hand-in program (Node 22, standard library only).
//
// It copies game/ and screenshots/ from beside this file into /output and
// writes /output/dossier.json with the vendored make.fun library, so the
// judge can read the game. Run it locally first:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it twice; both runs must write the same bytes, so there
// is no clock, no randomness and no network anywhere in this file.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, as the kit states them: the text budget shapes the
// dossier's bytes; the rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: no dossier.json written.');
    for (const reason of refusalReasons(out, caps)) console.error(`  ${reason}`);
    console.error(`(buildDossier stopped at: ${err.message})`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

/**
 * Every reason buildDossier would refuse this entry, one line each:
 * game/ over its file/byte/path caps, index.html missing or too big,
 * screenshots/ missing, too many, too big, wrongly named, or not a PNG
 * or JPEG. buildDossier stops at the first; this lists them all, so a
 * local run shows the whole fix list at once.
 */
function refusalReasons(dir: string, caps: DossierCaps): string[] {
  const reasons: string[] = [];
  const num = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  let indexBytes = -1;
  const walk = (path: string, rel: string): void => {
    let items;
    try {
      items = readdirSync(path, { withFileTypes: true });
    } catch {
      reasons.push(`dossier: game/${rel} cannot be read`);
      return;
    }
    for (const item of items) {
      const child = join(path, item.name);
      const childRel = rel === '' ? item.name : `${rel}/${item.name}`;
      entries += 1;
      if (Buffer.byteLength(childRel) > caps.game_path_max_bytes) {
        reasons.push(`dossier cap: game/${childRel} is a path of ${num(Buffer.byteLength(childRel))} bytes (max ${num(caps.game_path_max_bytes)})`);
      }
      if (item.isDirectory()) {
        walk(child, childRel);
      } else if (item.isFile()) {
        const size = lstatSync(child).size;
        bytes += size;
        if (childRel === 'index.html') indexBytes = size;
      } else {
        reasons.push(`dossier: game/${childRel} is not a plain file`);
      }
    }
  };
  if (!existsSync(gameDir)) {
    reasons.push('dossier: game/ is missing');
  } else {
    walk(gameDir, '');
    if (entries > caps.game_max_files) reasons.push(`dossier cap: game/ has ${num(entries)} files and directories (max ${num(caps.game_max_files)})`);
    if (bytes > caps.game_max_bytes) reasons.push(`dossier cap: game/ comes to ${num(bytes)} bytes (max ${num(caps.game_max_bytes)})`);
    if (indexBytes < 0) reasons.push('dossier: game/index.html is missing');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) reasons.push(`dossier cap: game/index.html is ${num(indexBytes)} bytes (max ${num(INDEX_HTML_MAX_BYTES)})`);
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) {
    reasons.push('dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) reasons.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) reasons.push(`dossier cap: screenshots/ has ${num(shots.length)} files (max ${num(maxShots)})`);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        reasons.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > maxShotBytes) reasons.push(`dossier cap: screenshots/${name} is ${num(size)} bytes (max ${num(maxShotBytes)})`);
    }
  }
  return reasons;
}
