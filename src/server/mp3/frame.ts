/**
 * Frame-header parsing for MPEG Version 1, Audio Layer III.
 *
 * An MP3 file is a long run of "frames". Each frame begins with a 4-byte
 * header that describes the frame, including enough information to work out
 * how many bytes long the frame is. This file reads one header and returns
 * that length (or `null` if the bytes are not a valid MPEG-1 Layer III header).
 *
 * Only MPEG-1 Layer III is in scope for this task, so any other version or
 * layer is treated as invalid.
 */

import { dropLowestBits, keepLowestBits } from "./bits.js";
import {
  BITRATES_KBPS,
  BITS_PER_BYTE,
  HEADER_SIZE,
  LAYER_III,
  MPEG_VERSION_1,
  SAMPLE_RATES_HZ,
  SAMPLES_PER_FRAME,
} from "./constants.js";

/**
 * Compute the total byte length of the MPEG-1 Layer III frame whose header
 * starts at `offset`, or `null` if those bytes are not a valid MPEG-1 Layer III
 * frame header.
 */
export function parseFrameLength(bytes: Uint8Array, offset = 0): number | null {
  //------------- 1. Make sure there are at least 4 bytes to read a full header.
  if (offset + HEADER_SIZE > bytes.length) {
    return null;
  }

  // We only need the first three bytes to work out the length. Read them into
  // clearly named variables. (The `=== undefined` check can't actually happen
  // after the length check above, but it keeps the value types honest.)
  const firstByte = bytes[offset];
  const secondByte = bytes[offset + 1];
  const thirdByte = bytes[offset + 2];
  if (
    firstByte === undefined ||
    secondByte === undefined ||
    thirdByte === undefined
  ) {
    return null;
  }

  //------------- 2. Check the "frame sync": a marker that says "a frame starts here".

  //    It is 11 bits that must all be 1:
  //      - all 8 bits of the first byte  -> the whole byte equals 255
  //      - the top 3 bits of the second byte
  const firstByteIsAllOnes = firstByte === 255;

  // The top 3 bits of the second byte are the highest 3 of its 8 bits, so we
  // drop the lowest 5 to leave just those 3 (a value from 0 to 7). All three
  // being 1 means that value is 7.
  const topThreeBitsOfSecondByte = dropLowestBits(secondByte, 5);
  const syncBitsAreAllOnes = topThreeBitsOfSecondByte === 7;

  if (!firstByteIsAllOnes || !syncBitsAreAllOnes) {
    return null;
  }

  //------------- 3. Check the version and layer. In the second byte, counting bits from the
  //    right (bit 0 is the last one):
  //      bits 4-3 = version, bits 2-1 = layer.
  //    To read bits 4-3: drop the lowest 3 bits, then keep the lowest 2.
  const version = keepLowestBits(dropLowestBits(secondByte, 3), 2);
  //    To read bits 2-1: drop the lowest 1 bit, then keep the lowest 2.
  const layer = keepLowestBits(dropLowestBits(secondByte, 1), 2);

  if (version !== MPEG_VERSION_1) {
    return null; // not MPEG-1 -> out of scope
  }
  if (layer !== LAYER_III) {
    return null; // not Layer III -> out of scope
  }

  //------------- 4. Read the bitrate and sample rate. In the third byte:
  //      bits 7-4 = bitrate index, bits 3-2 = sample rate index, bit 1 = padding.

  // Bitrate index = the top 4 bits = drop the lowest 4 bits.
  const bitrateIndex = dropLowestBits(thirdByte, 4);
  const bitrateKbps = BITRATES_KBPS[bitrateIndex];

  // Sample rate index = bits 3-2 = drop the lowest 2 bits, then keep the lowest 2.
  const sampleRateIndex = keepLowestBits(dropLowestBits(thirdByte, 2), 2);
  const sampleRateHz = SAMPLE_RATES_HZ[sampleRateIndex];

  if (bitrateKbps === undefined || bitrateKbps === 0) {
    return null; // "free" or "bad" bitrate -> length is undefined
  }
  if (sampleRateHz === undefined || sampleRateHz === 0) {
    return null; // reserved sample rate -> invalid
  }

  // Padding is a single bit (bit 1). Read it: drop the lowest 1 bit, keep 1 bit.
  // When set, the frame carries one extra byte.
  const paddingBit = keepLowestBits(dropLowestBits(thirdByte, 1), 1);

  //------------- 5. Work out the frame length.
  //    A frame holds a fixed 1152 samples of audio. At `sampleRateHz` samples
  //    per second, that is a fixed slice of time. During that time, at the
  //    given bitrate, a certain number of bits flow; dividing by 8 gives bytes.
  const secondsPerFrame = SAMPLES_PER_FRAME / sampleRateHz;
  const bitsPerSecond = bitrateKbps * 1000;
  const bitsInFrame = bitsPerSecond * secondsPerFrame;
  const bytesInFrame = bitsInFrame / BITS_PER_BYTE;

  // A frame is a whole number of bytes, so round down, then add the padding byte.
  const frameLength = Math.floor(bytesInFrame) + paddingBit;

  // A real frame is always bigger than its own 4-byte header.
  if (frameLength <= HEADER_SIZE) {
    return null;
  }

  return frameLength;
}
