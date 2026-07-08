/**
 * ID3v2 metadata tags.
 *
 * Many MP3 files begin with an ID3v2 tag: a block of metadata (title, artist,
 * cover art, ...) that sits *before* the first audio frame. It can be large
 * (cover art alone is often megabytes). We must skip past it, otherwise the
 * frame counter would try to read metadata bytes as if they were audio.
 *
 * An ID3v2 tag starts with a 10-byte header:
 *
 *   bytes 0-2   the letters "ID3"
 *   byte  3     major version
 *   byte  4     revision
 *   byte  5     flags (bit 4 set means a 10-byte footer follows the tag body)
 *   bytes 6-9   the size of the tag body, as a "synchsafe" integer
 *
 * A file has no ID3v2 tag if it does not start with the letters "ID3".
 */

import { dropLowestBits, keepLowestBits } from "./bits.js";
import { DIGIT_3, ID3V2_HEADER_SIZE, LETTER_D, LETTER_I } from "./constants.js";

/**
 * How many bytes the ID3v2 tag at the start of `bytes` occupies — i.e. how many
 * bytes to skip before the first audio frame. Returns 0 when there is no tag.
 */
export function id3v2TagSize(bytes: Uint8Array): number {
  // Need at least the 10-byte header to have a tag at all.
  if (bytes.length < ID3V2_HEADER_SIZE) {
    return 0;
  }

  // A tag must start with the letters "I", "D", "3".
  const startsWithId3 =
    bytes[0] === LETTER_I && bytes[1] === LETTER_D && bytes[2] === DIGIT_3;
  if (!startsWithId3) {
    return 0;
  }

  // Read the flags byte and the four size bytes. (The `=== undefined` check
  // can't happen after the length check above, but keeps the types honest.)
  const flags = bytes[5];
  const sizeByte1 = bytes[6];
  const sizeByte2 = bytes[7];
  const sizeByte3 = bytes[8];
  const sizeByte4 = bytes[9];
  if (
    flags === undefined ||
    sizeByte1 === undefined ||
    sizeByte2 === undefined ||
    sizeByte3 === undefined ||
    sizeByte4 === undefined
  ) {
    return 0;
  }

  // The size is a "synchsafe" integer: four bytes that each use only their
  // lowest 7 bits (the top bit is always 0, so a size can never look like a
  // frame sync). That makes it a base-128 number — combine the 7-bit groups
  // like digits, most significant first.
  const bodySize =
    keepLowestBits(sizeByte1, 7) * Math.pow(128, 3) +
    keepLowestBits(sizeByte2, 7) * Math.pow(128, 2) +
    keepLowestBits(sizeByte3, 7) * 128 +
    keepLowestBits(sizeByte4, 7);

  // A footer (another 10 bytes after the tag body) is present when bit 4 of the
  // flags byte is set. Read that single bit: drop the lowest 4 bits, keep 1.
  const footerBit = keepLowestBits(dropLowestBits(flags, 4), 1);
  let footerSize = 0;
  if (footerBit === 1) {
    footerSize = ID3V2_HEADER_SIZE;
  }

  return ID3V2_HEADER_SIZE + bodySize + footerSize;
}
