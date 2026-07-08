/**
 * Shared constants for MPEG-1 Layer III parsing.
 *
 * Every fixed number and lookup table used by the parser lives here, so any
 * change (e.g. widening scope, adjusting a table) happens in one place.
 */

// ------------------------ SIZES (BYTES) ---

/** Every frame header is exactly 4 bytes. */
export const HEADER_SIZE = 4;
/** An ID3v2 header — and its optional footer — is 10 bytes. */
export const ID3V2_HEADER_SIZE = 10;
/** There are 8 bits in a byte. */
export const BITS_PER_BYTE = 8;

//------------------------ FRAME PROPERTIES ---

/** A Layer III frame always represents this many audio samples. */
export const SAMPLES_PER_FRAME = 1152;

// --- Header field values we accept (scope: MPEG-1 Layer III only) ---

/** The value of the "version" field that means MPEG Version 1. */
export const MPEG_VERSION_1 = 3; // 3 in binary is 11
/** The value of the "layer" field that means Layer III. */
export const LAYER_III = 1; // 1 in binary is 01

// ------------------------ LOOK UP TABLES ---

/**
 * Bitrate in kilobits-per-second, looked up by a 4-bit index (0-15).
 * Index 0 means "free" and index 15 means "bad"; neither is usable here, so
 * both are stored as 0.
 */
export const BITRATES_KBPS = [
  0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0,
];

/**
 * Sample rate in hertz, looked up by a 2-bit index (0-3).
 * Index 3 is reserved/invalid, stored as 0.
 */
export const SAMPLE_RATES_HZ = [44100, 48000, 32000, 0];

// ------------------------ ID3v2 SIGNATURE: the ASCII bytes for the letters "I", "D", "3" ---

export const LETTER_I = 0x49;
export const LETTER_D = 0x44;
export const DIGIT_3 = 0x33;

// --- VBR/CBR info-header frame ("Xing" / "Info" / "VBRI") ---
//
// VBR (and some CBR) MP3s begin with one valid MPEG frame that holds encoder
// metadata and a seek table rather than audio. Tools like mediainfo do not
// count it, so we detect and skip it.

/** Channel-mode value that means mono (the other three modes are 2-channel). */
export const CHANNEL_MODE_MONO = 3;

/** Bytes of "side information" between the header and the tag, for MPEG-1. */
export const SIDE_INFO_SIZE_MONO = 17;
export const SIDE_INFO_SIZE_OTHER = 32;

/** A VBRI tag always sits 32 bytes after the 4-byte header. */
export const VBRI_SIDE_INFO_SIZE = 32;

/** ASCII bytes for the three info-header signatures. */
export const XING_TAG = [0x58, 0x69, 0x6e, 0x67]; // "Xing"
export const INFO_TAG = [0x49, 0x6e, 0x66, 0x6f]; // "Info"
export const VBRI_TAG = [0x56, 0x42, 0x52, 0x49]; // "VBRI"
