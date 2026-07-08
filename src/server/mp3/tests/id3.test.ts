import { describe, expect, it } from "vitest";
import { id3v2TagSize } from "../id3.js";

/** A 10-byte ID3v2 header with the given flags and 4 synchsafe size bytes. */
function header(
  flags: number,
  s1: number,
  s2: number,
  s3: number,
  s4: number,
): Uint8Array {
  return new Uint8Array([0x49, 0x44, 0x33, 0x03, 0x00, flags, s1, s2, s3, s4]);
}

describe("id3v2TagSize", () => {
  it("returns 0 when the data does not start with 'ID3'", () => {
    expect(id3v2TagSize(new Uint8Array([0xff, 0xfb, 0x90, 0x0]))).toBe(0);
  });

  it("returns 0 for a buffer too short to hold a header", () => {
    expect(id3v2TagSize(new Uint8Array([0x49, 0x44, 0x33]))).toBe(0);
  });

  it("reads a single-byte synchsafe size (10-byte header + body)", () => {
    expect(id3v2TagSize(header(0x00, 0, 0, 0, 100))).toBe(110);
  });

  it("decodes a multi-byte synchsafe size as base-128", () => {
    // 1 * 128 + 72 = 200 body -> 210 total
    expect(id3v2TagSize(header(0x00, 0, 0, 1, 72))).toBe(210);
    // 127 * 128 + 127 = 16383 body -> 16393 total
    expect(id3v2TagSize(header(0x00, 0, 0, 127, 127))).toBe(16393);
  });

  it("adds 10 bytes when the footer flag is set", () => {
    expect(id3v2TagSize(header(0x10, 0, 0, 0, 100))).toBe(120);
  });
});
