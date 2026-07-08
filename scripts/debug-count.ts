/**
 * Debug entry point: count the frames in a local MP3 file.
 *
 * Run under a debugger to step through the parser without going through HTTP:
 *   node --import tsx scripts/debug-count.ts <path-to-file.mp3>
 *
 * Set a breakpoint in src/server/mp3/counter.ts or frame.ts and step in.
 */

import { readFileSync } from "node:fs";
import { countFramesInBuffer } from "../src/server/mp3/index.js";

const path = process.argv[2];
if (!path) {
  console.error("Usage: tsx scripts/debug-count.ts <path-to-file.mp3>");
  process.exit(1);
}

const bytes = readFileSync(path);
const frameCount = countFramesInBuffer(bytes);

console.log(`file:       ${path}`);
console.log(`bytes:      ${bytes.length}`);
console.log(`frameCount: ${frameCount}`);
