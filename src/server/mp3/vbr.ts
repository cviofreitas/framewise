/**
 * Detecting the "info" header frame at the start of a stream.
 *
 * VBR (and some CBR) MP3s begin with a single valid MPEG frame that carries
 * encoder metadata and a seek table — "Xing", "Info", or "VBRI" — rather than
 * audio. It is a real frame structurally, but tools like mediainfo do not
 * include it in the frame count, so we detect it and skip it.
 *
 * The signature sits at a fixed offset after the header: past the "side
 * information" block, whose size depends only on whether the frame is mono.
 */

import { dropLowestBits } from "./bits.js";
import {
  CHANNEL_MODE_MONO,
  HEADER_SIZE,
  INFO_TAG,
  SIDE_INFO_SIZE_MONO,
  SIDE_INFO_SIZE_OTHER,
  VBRI_SIDE_INFO_SIZE,
  VBRI_TAG,
  XING_TAG,
} from "./constants.js";

/** Do the bytes starting at `offset` match every byte of `tag`? */
function matchesTag(bytes: Uint8Array, offset: number, tag: number[]): boolean {
  if (offset + tag.length > bytes.length) {
    return false;
  }
  for (let i = 0; i < tag.length; i += 1) {
    if (bytes[offset + i] !== tag[i]) {
      return false;
    }
  }
  return true;
}

/**
 * True if the frame whose header starts at `offset` is a Xing/Info/VBRI
 * metadata header frame (not audio). Assumes the frame's bytes are present.
 */
export function isInfoHeaderFrame(bytes: Uint8Array, offset: number): boolean {
  const channelByte = bytes[offset + 3];
  if (channelByte === undefined) {
    return false;
  }

  // Channel mode is the top 2 bits of the 4th header byte.
  const channelMode = dropLowestBits(channelByte, 6);
  const sideInfoSize =
    channelMode === CHANNEL_MODE_MONO
      ? SIDE_INFO_SIZE_MONO
      : SIDE_INFO_SIZE_OTHER;

  // "Xing"/"Info" sit just past the side-information block.
  const xingOffset = offset + HEADER_SIZE + sideInfoSize;
  if (
    matchesTag(bytes, xingOffset, XING_TAG) ||
    matchesTag(bytes, xingOffset, INFO_TAG)
  ) {
    return true;
  }

  // "VBRI" always sits a fixed 32 bytes after the header.
  const vbriOffset = offset + HEADER_SIZE + VBRI_SIDE_INFO_SIZE;
  return matchesTag(bytes, vbriOffset, VBRI_TAG);
}
