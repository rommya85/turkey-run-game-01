// Turkey Run v2 — a turkey-run-game-01 entry (Node 22, standard library only).
//
// The game lives in this directory's game/ folder: plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library, no network request).
// This program hands the game in: it copies game/ and screenshots/ from beside this
// file to the output directory and writes dossier.json there, the summary the judge
// reads, using the vendored make.fun library. Leave vendor/makefun-game.ts exactly as
// the kit shipped it: the scorer requires dossier.json to be byte for byte what its
// own copy of the library writes.
//
// The game: a turkey escapes becoming Thanksgiving dinner. It outruns the farmer across
// four stages — the Farmyard, the Barn, the Kitchen and the Forest Edge — jumping
// fences and oven flames, dodging falling carving knives, hiding ducked inside
// haystacks to lose the farmer's trail, and catching corn, golden feathers and pumpkin
// pie. In the last stage the final chase begins: the farmer sprints and never falls
// back, and a forest gate scrolls into view — cross it to escape. Title screen, HUD
// of score, distance, stage and lives, and two end screens (caught for dinner, or
// escaped) with a restart. Sound is synthesised in the browser, so the entry ships no
// audio files.
//
// Serve it locally with any static server from this directory, then open
// http://localhost:8080/game/index.html — for example:
//   python3 -m http.server 8080
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes;
// the others refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in all, or a path
// under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json). This entry ships 3 screenshots, inside the cap.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 3, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function entryRoot(): string {
  return resolve(import.meta.dirname);
}

function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ? resolve(process.env.MAKEFUN_OUTPUT_DIR) : "/output";
}

function copyGame(root: string, out: string): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(root, "game"), join(out, "game"), { recursive: true });
  mkdirSync(join(out, "screenshots"), { recursive: true });
  if (existsSync(join(root, "screenshots"))) {
    cpSync(join(root, "screenshots"), join(out, "screenshots"), { recursive: true });
  }
}

function writeDossier(out: string): void {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, DOSSIER_CAPS));
}

function main(): void {
  const root = entryRoot();
  const out = outputDir();
  copyGame(root, out);
  writeDossier(out);
  const dossierBytes = lstatSync(join(out, "dossier.json")).size;
  const shotCount = existsSync(join(out, "screenshots")) ? readdirSync(join(out, "screenshots")).length : 0;
  const gameFiles = readdirSync(join(out, "game", "src")).length + 1;
  console.log(`wrote ${join(out, "dossier.json")} (${dossierBytes} bytes, ${shotCount} screenshots, ${gameFiles} game files)`);
}

main();
