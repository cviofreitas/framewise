import { describe, expect, it } from "vitest";
import { Mp3FrameCounter, countFramesInBuffer } from "../counter.js";
import { concatBytes, makeFrame, makeFrames } from "./test-fixtures.js";

// Stereo frames place the info tag at offset 4 + 32 = 36.
const xingHeader = () => makeFrame({ tag: { at: 36, text: "Xing" } });
const infoHeader = () => makeFrame({ tag: { at: 36, text: "Info" } });
const vbriHeader = () => makeFrame({ tag: { at: 36, text: "VBRI" } });
// A mono frame (header FF FB 90 C0) has 17 side-info bytes -> tag at 4 + 17 = 21.
const infoHeaderMono = () =>
  makeFrame({
    header: [0xff, 0xfb, 0x90, 0xc0],
    tag: { at: 21, text: "Info" },
  });

describe("info-header frame skipping", () => {
  it("does not count a leading Xing header frame", () => {
    expect(
      countFramesInBuffer(concatBytes(xingHeader(), makeFrames(100))),
    ).toBe(100);
  });

  it("does not count a leading Info header frame", () => {
    expect(
      countFramesInBuffer(concatBytes(infoHeader(), makeFrames(100))),
    ).toBe(100);
  });

  it("does not count a leading VBRI header frame", () => {
    expect(
      countFramesInBuffer(concatBytes(vbriHeader(), makeFrames(100))),
    ).toBe(100);
  });

  it("handles the mono side-info offset", () => {
    expect(
      countFramesInBuffer(concatBytes(infoHeaderMono(), makeFrames(50))),
    ).toBe(50);
  });

  it("counts every frame when there is no info header", () => {
    expect(countFramesInBuffer(makeFrames(100))).toBe(100);
  });

  it("only ever skips the first frame", () => {
    // A Xing header followed by a single real frame -> 1, not 0.
    expect(countFramesInBuffer(concatBytes(xingHeader(), makeFrame()))).toBe(1);
  });

  it.each([1, 3, 7, 36, 40, 417])(
    "skips the header consistently at chunk size %i",
    (chunkSize) => {
      const data = concatBytes(xingHeader(), makeFrames(75));
      const counter = new Mp3FrameCounter();
      for (let i = 0; i < data.length; i += chunkSize) {
        counter.write(data.subarray(i, i + chunkSize));
      }
      expect(counter.end()).toBe(75);
    },
  );
});
