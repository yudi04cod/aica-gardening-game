// Sunpetal Valley — the program that hands the game in (Node 22, standard
// library only). It copies game/ and screenshots/ from beside this file to
// /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts, the
// kit's library copied unchanged. Run it locally first:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// If the dossier cannot be built, it prints every refusal and exits 1.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for this bounty: only text_max_bytes shapes the
// dossier bytes; the rest refuse an entry the scorer would refuse.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('game/index.html is missing — nothing to hand in.');
  process.exit(1);
}
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier written:', join(out, 'dossier.json'));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('dossier refused:');
  console.error(`  ${err.limit ?? 'rule'}: ${err.message}`);
  console.error('refusals found while walking the output tree:');
  for (const line of listRefusals(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

// Walk the output tree the way buildDossier does and list every file that
// breaks a cap, so a local run shows all of them at once instead of one.
function listRefusals(dir: string): string[] {
  const found: string[] = [];
  const walk = (path: string, rel: string): void => {
    let entries;
    try {
      entries = readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`${rel || '.'} cannot be read`);
      return;
    }
    for (const entry of entries) {
      const childRel = rel === '' ? entry.name : `${rel}/${entry.name}`;
      const childPath = join(path, entry.name);
      if (entry.isDirectory()) {
        walk(childPath, childRel);
      } else if (entry.isFile()) {
        const bytes = statSync(childPath).size;
        if (childRel.startsWith('screenshots/') && bytes > caps.screenshots.max_bytes) {
          found.push(`${childRel} is ${bytes} bytes, over the 256 KiB screenshot cap`);
        }
        if (childRel === 'game/index.html' && bytes > 1024 * 1024) {
          found.push('game/index.html is over the 1 MiB cap');
        }
        if (Buffer.byteLength(childRel) > caps.game_path_max_bytes) {
          found.push(`${childRel} path is over 1000 bytes`);
        }
      }
    }
  };
  walk(dir, '');
  const shots = existsSync(join(dir, 'screenshots')) ? readdirSync(join(dir, 'screenshots')).length : 0;
  if (shots < 3 || shots > caps.screenshots.max) {
    found.push(`screenshots/ holds ${shots} images, need 3 or 4`);
  }
  return found;
}
