/**
 * Helpers for building synthetic MP3 byte sequences in tests. These are not
 * imported by the app itself — only by `*.test.ts` files.
 */

/** Concatenate byte arrays into one. */
export function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** ASCII bytes for a string (e.g. a tag signature). */
export function ascii(text: string): number[] {
  return [...text].map((c) => c.charCodeAt(0));
}

/**
 * A single MPEG-1 Layer III frame of the given byte length, with the given
 * 4-byte header, zero-filled, optionally with a tag written at an offset.
 * Defaults to a 128 kbps / 44.1 kHz stereo frame (header FF FB 90 00 -> 417 B).
 */
export function makeFrame(
  options: {
    header?: number[];
    length?: number;
    tag?: { at: number; text: string };
  } = {},
): Uint8Array {
  const { header = [0xff, 0xfb, 0x90, 0x0], length = 417, tag } = options;
  const frame = new Uint8Array(length);
  frame.set(header, 0);
  if (tag) {
    frame.set(ascii(tag.text), tag.at);
  }
  return frame;
}

/** `n` back-to-back standard 417-byte frames. */
export function makeFrames(n: number): Uint8Array {
  return concatBytes(...Array.from({ length: n }, () => makeFrame()));
}

/** A minimal ID3v2 header declaring a body of `bodySize` bytes (synchsafe). */
export function makeId3v2(bodySize: number): Uint8Array {
  const tag = new Uint8Array(10 + bodySize);
  // "ID3", version 2.3, no flags, synchsafe size in the last 4 header bytes.
  tag.set(
    [
      0x49,
      0x44,
      0x33,
      0x03,
      0x00,
      0x00,
      (bodySize >> 21) & 0x7f,
      (bodySize >> 14) & 0x7f,
      (bodySize >> 7) & 0x7f,
      bodySize & 0x7f,
    ],
    0,
  );
  return tag;
}

/** A 128-byte ID3v1 trailer ("TAG" + padding). */
export function makeId3v1(): Uint8Array {
  const tag = new Uint8Array(128);
  tag.set(ascii("TAG"), 0);
  return tag;
}
