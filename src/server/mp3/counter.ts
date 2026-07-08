/**
 * Streaming MPEG-1 Layer III frame counter.
 *
 * Bytes arrive in chunks (as they would from a network upload). We never hold
 * the whole file in memory — only a small "leftover" of bytes we haven't been
 * able to fully process yet (at most part of one frame).
 *
 * The counter moves through three phases:
 *
 *   1. "detect" — look at the very start for an ID3v2 metadata tag.
 *   2. "skip"   — jump over that tag's bytes (it can be large, e.g. cover art).
 *   3. "count"  — walk frame by frame: read a header, learn the frame's length,
 *                 jump ahead by that length, and repeat.
 *
 * Walking is strict: once we are counting, if a jump lands somewhere that is
 * not a valid MPEG-1 Layer III frame, we treat that as the end of the audio
 * (for example a trailing ID3v1 tag) and stop.
 */

import {
  DIGIT_3,
  HEADER_SIZE,
  ID3V2_HEADER_SIZE,
  LETTER_D,
  LETTER_I,
} from "./constants.js";
import { parseFrameLength } from "./frame.js";
import { id3v2TagSize } from "./id3.js";
import { isInfoHeaderFrame } from "./vbr.js";

type Phase = "detect" | "skip" | "count" | "stopped";

/** Join two byte arrays into one. */
function concat(a: Uint8Array, b: Uint8Array): Uint8Array {
  const result = new Uint8Array(a.length + b.length);
  result.set(a, 0);
  result.set(b, a.length);
  return result;
}

export class Mp3FrameCounter {
  private phase: Phase = "detect";
  /** Bytes received but not yet consumed (waiting for more to arrive). */
  private leftover: Uint8Array = new Uint8Array(0);
  /** Remaining ID3v2 bytes still to skip. */
  private bytesToSkip = 0;
  /** Whether we've examined the first frame (which may be a Xing/Info header). */
  private firstFrameChecked = false;
  private frameCount = 0;

  /** Feed the next chunk of file bytes. */
  write(chunk: Uint8Array): void {
    if (this.phase === "stopped") {
      return;
    }

    // Work on everything we have: the unconsumed leftover plus the new chunk.
    const buffer = concat(this.leftover, chunk);
    this.leftover = new Uint8Array(0);
    let position = 0;

    // --- Phase 1: detect a leading ID3v2 tag ---
    if (this.phase === "detect") {
      // Need the first 3 bytes to check for the "ID3" signature.
      if (buffer.length < 3) {
        this.leftover = buffer; // wait for more
        return;
      }
      const looksLikeId3 =
        buffer[0] === LETTER_I &&
        buffer[1] === LETTER_D &&
        buffer[2] === DIGIT_3;

      if (!looksLikeId3) {
        this.phase = "count"; // no tag; audio starts at position 0
      } else {
        // Need the full 10-byte header before we can read the tag size.
        if (buffer.length < ID3V2_HEADER_SIZE) {
          this.leftover = buffer; // wait for more
          return;
        }
        this.bytesToSkip = id3v2TagSize(buffer);
        this.phase = "skip";
      }
    }

    // --- Phase 2: skip the ID3v2 tag bytes ---
    if (this.phase === "skip") {
      const available = buffer.length - position;
      const consumed = Math.min(this.bytesToSkip, available);
      position += consumed;
      this.bytesToSkip -= consumed;
      if (this.bytesToSkip > 0) {
        return; // whole buffer consumed, still more tag to skip
      }
      this.phase = "count";
    }

    // --- Phase 3: count frames ---
    if (this.phase === "count") {
      while (true) {
        // Need at least a full header to read the next frame's length.
        if (position + HEADER_SIZE > buffer.length) {
          break;
        }
        const frameLength = parseFrameLength(buffer, position);
        if (frameLength === null) {
          // A jump did not land on a valid frame → end of audio. Stop.
          this.phase = "stopped";
          break;
        }
        // If the whole frame hasn't arrived yet, wait for the next chunk.
        if (position + frameLength > buffer.length) {
          break;
        }
        // The first frame may be a Xing/Info/VBRI metadata header, not audio.
        // Skip it without counting (this is what mediainfo and decoders do).
        if (!this.firstFrameChecked) {
          this.firstFrameChecked = true;
          if (isInfoHeaderFrame(buffer, position)) {
            position += frameLength;
            continue;
          }
        }
        this.frameCount += 1;
        position += frameLength;
      }
      // Keep whatever we could not consume for the next chunk.
      this.leftover = buffer.slice(position);
    }
  }

  /** Signal end of input and return the final frame count. */
  end(): number {
    // A final frame whose header is valid but whose bytes were cut short by the
    // end of the file still counts as a frame.
    if (this.phase === "count" && this.leftover.length >= HEADER_SIZE) {
      if (parseFrameLength(this.leftover, 0) !== null) {
        this.frameCount += 1;
      }
    }
    this.leftover = new Uint8Array(0);
    return this.frameCount;
  }
}

/**
 * Convenience for counting frames in a buffer already held in full (handy for
 * tests). Streaming callers should use {@link Mp3FrameCounter} directly.
 */
export function countFramesInBuffer(bytes: Uint8Array): number {
  const counter = new Mp3FrameCounter();
  counter.write(bytes);
  return counter.end();
}
