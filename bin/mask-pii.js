#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { findPii, maskText } from "../src/index.js";

const args = process.argv.slice(2);

if (args.includes("-h") || args.includes("--help")) {
  console.log(`Usage: mask-pii [file] [--check] [--only email,phone,...]

Reads a file (or stdin) and prints it with personal data masked.

  --check        don't print anything, just list what was found and exit 1 if anything was
  --only <list>  only look for these: email, upi, card, aadhaar, pan, phone`);
  process.exit(0);
}

const onlyAt = args.indexOf("--only");
const only = onlyAt >= 0 ? args[onlyAt + 1]?.split(",") : undefined;
const file = args.find((a, i) => !a.startsWith("--") && (onlyAt < 0 || i !== onlyAt + 1));
const input = readFileSync(file ?? 0, "utf8");

if (args.includes("--check")) {
  const hits = findPii(input, { only });
  for (const hit of hits) {
    const line = input.slice(0, hit.start).split("\n").length;
    console.log(`${file ?? "stdin"}:${line}  ${hit.type}  ${maskText(hit.value)}`);
  }
  process.exit(hits.length ? 1 : 0);
}

process.stdout.write(maskText(input, { only }));
