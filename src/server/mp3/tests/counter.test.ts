import { describe, expect, it } from "vitest";
import { Mp3FrameCounter, countFramesInBuffer } from "../counter.js";
import {
  concatBytes,
  makeFrames,
  makeId3v1,
  makeId3v2,
  makeFrame,
} from "./test-fixtures.js";

/** Feed data to the streaming counter in fixed-size chunks. */
function countInChunks(data: Uint8Array, chunkSize: number): number {
  const counter = new Mp3FrameCounter();
  for (let i = 0; i < data.length; i += chunkSize) {
    counter.write(data.subarray(i, i + chunkSize));
  }
  return counter.end();
}

describe("countFramesInBuffer", () => {
  it("counts a run of CBR frames", () => {
    expect(countFramesInBuffer(makeFrames(100))).toBe(100);
  });

  it("returns 0 for empty input", () => {
    expect(countFramesInBuffer(new Uint8Array(0))).toBe(0);
  });

  it("returns 0 for data that isn't MP3", () => {
    expect(countFramesInBuffer(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]))).toBe(
      0,
    );
  });

  it("counts frames of varying bitrates (VBR)", () => {
    const f320 = makeFrame({ header: [0xff, 0xfb, 0xe0, 0x0], length: 1044 });
    const data = concatBytes(makeFrame(), f320, makeFrame(), f320, makeFrame());
    expect(countFramesInBuffer(data)).toBe(5);
  });

  it("skips a leading ID3v2 tag", () => {
    const data = concatBytes(makeId3v2(50), makeFrames(40));
    expect(countFramesInBuffer(data)).toBe(40);
  });

  it("stops at a trailing ID3v1 tag", () => {
    const data = concatBytes(makeFrames(30), makeId3v1());
    expect(countFramesInBuffer(data)).toBe(30);
  });
});

describe("Mp3FrameCounter (streaming)", () => {
  // The count must be identical no matter how the bytes are chunked — this is
  // what proves the chunk-boundary handling is correct.
  it.each([1, 2, 3, 7, 13, 417, 1000, 100_000])(
    "gives the same count with a chunk size of %i",
    (chunkSize) => {
      const data = concatBytes(makeId3v2(30), makeFrames(75), makeId3v1());
      expect(countInChunks(data, chunkSize)).toBe(75);
    },
  );
});
