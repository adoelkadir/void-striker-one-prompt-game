// VOID STRIKER — entry program for make.fun's "The agent builds a game from one prompt" bounty.
//
// The entry itself is a post on X: a short video of an AI agent building the game in this
// repository (game/void-striker.html) from a single prompt, ending with make.fun's referral
// end card. This program's only job is to hand the post's address to the grader: it copies
// POST.json from the repository root into the output directory, byte for byte, and does
// nothing else — no network, no clock, no state — so two runs always write the same bytes.
//
// Local run (the grader sets /bot and /output itself):
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const source = join(botDir, 'POST.json');
const target = join(outputDir, 'POST.json');

mkdirSync(outputDir, { recursive: true });

// Validate before handing anything over: POST.json must be JSON carrying an
// https X post URL. A malformed entry should fail loudly here, not downstream.
let parsed: { url?: unknown };
try {
  parsed = JSON.parse(readFileSync(source, 'utf8'));
} catch (err) {
  console.error(`void-striker: POST.json is not valid JSON: ${(err as Error).message}`);
  process.exit(1);
}
if (typeof parsed.url !== 'string' || !/^https:\/\/x\.com\/[^/]+\/status\/\d+$/.test(parsed.url)) {
  console.error(`void-striker: POST.json "url" is not an X post URL: ${JSON.stringify(parsed.url)}`);
  process.exit(1);
}

let size = 0;
try {
  size = statSync(source).size;
  copyFileSync(source, target);
} catch (err) {
  console.error(`void-striker: cannot copy ${source} -> ${target}: ${(err as Error).message}`);
  process.exit(1);
}

if (statSync(target).size !== size) {
  console.error('void-striker: copied POST.json differs in size from the repository file');
  process.exit(1);
}
