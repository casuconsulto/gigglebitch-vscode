#!/usr/bin/env node
// Generate syntaxes/glitch.tmLanguage.json + snippets/glitch.json from
// the gigglebitch declaration via bacchus-nauer (spec §4.10/§5).
// The grammar structure and snippets are declaration-carried; every
// vocabulary alternation is derived, so a new effect/blend/keyword
// highlights the day it is declared. Do not hand-edit the outputs.
//
//   node scripts/generate.mjs           regenerate in place
//   node scripts/generate.mjs --check   drift check: regenerate to a
//                                       temp dir, diff must be empty
//
// Declaration: $BACCHUS_DECLARATION, else the sibling checkout
// ../gigglebitch-core/gigglebitch/declaration.json (the authored home).
// Generator: $BACCHUS_BIN, else `bacchus` on PATH, else built from the
// sibling ../bacchus-nauer checkout with go (PATH or ~/workspace/tools).
// Consumers never need the go toolchain to use the extension — only to
// regenerate or drift-check.
import { execFileSync } from "node:child_process";
import {
  copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DECLARATION = process.env.BACCHUS_DECLARATION
  ? resolve(process.env.BACCHUS_DECLARATION)
  : resolve(ROOT, "../gigglebitch-core/gigglebitch/declaration.json");
const TARGETS = [
  ["vscode-grammar.json", "syntaxes/glitch.tmLanguage.json"],
  ["vscode-snippets.json", "snippets/glitch.json"],
];

function findBacchus() {
  if (process.env.BACCHUS_BIN && existsSync(process.env.BACCHUS_BIN)) {
    return process.env.BACCHUS_BIN;
  }
  try {
    return execFileSync("which", ["bacchus"], { encoding: "utf8" }).trim();
  } catch { /* not on PATH */ }
  const sibling = resolve(ROOT, "../bacchus-nauer");
  if (existsSync(join(sibling, "cmd/bacchus"))) {
    let go = null;
    try {
      go = execFileSync("which", ["go"], { encoding: "utf8" }).trim();
    } catch {
      const tools = join(homedir(), "workspace/tools");
      if (existsSync(tools)) {
        for (const entry of readdirSync(tools).sort()) {
          const cand = join(tools, entry, "bin/go");
          if (existsSync(cand)) go = cand;
        }
      }
    }
    if (go) {
      const tmp = mkdtempSync(join(tmpdir(), "bacchus-build-"));
      const binary = join(tmp, "bacchus");
      execFileSync(go, ["build", "-o", binary, "./cmd/bacchus"],
        { cwd: sibling, stdio: "inherit" });
      return binary;
    }
  }
  return null;
}

const check = process.argv.includes("--check");
const bacchus = findBacchus();
if (!bacchus) {
  // drift-check contract (same as the language repos): regen-diff
  // when the generator is available, skip loudly when the sibling
  // checkouts are absent (ci release runs npm test standalone).
  // declaration present but generator missing is a real failure.
  if (check && !existsSync(DECLARATION)) {
    console.log("skip drift check: no bacchus generator and no sibling " +
      "declaration (standalone checkout)");
    process.exit(0);
  }
  console.error("no bacchus generator found: set BACCHUS_BIN, put bacchus " +
    "on PATH, or keep the sibling bacchus-nauer checkout (with go available)");
  process.exit(1);
}
if (!existsSync(DECLARATION)) {
  console.error(`declaration not found: ${DECLARATION} ` +
    "(set BACCHUS_DECLARATION)");
  process.exit(1);
}

const outdir = mkdtempSync(join(tmpdir(), "bacchus-gen-"));
try {
  execFileSync(bacchus, ["generate", DECLARATION, outdir], { stdio: "inherit" });
  let drift = 0;
  for (const [generated, target] of TARGETS) {
    const fresh = readFileSync(join(outdir, generated));
    const dest = join(ROOT, target);
    if (check) {
      const current = existsSync(dest) ? readFileSync(dest) : Buffer.alloc(0);
      if (!fresh.equals(current)) {
        drift++;
        console.error(`drift: ${target} differs from a fresh generation ` +
          "from the declaration — run npm run generate and commit the diff");
      }
    } else {
      copyFileSync(join(outdir, generated), dest);
      console.log(`wrote ${target}`);
    }
  }
  if (check) {
    if (drift > 0) process.exit(1);
    console.log("grammar + snippets in sync with the declaration");
  }
} finally {
  rmSync(outdir, { recursive: true, force: true });
}
