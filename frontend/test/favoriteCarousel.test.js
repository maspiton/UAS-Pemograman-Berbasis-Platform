import { test } from "node:test";
import assert from "node:assert/strict";
import { wrapCarouselPosition } from "../src/hooks/useFavoriteCarousel.js";

test("carousel keeps equivalent positions within the central copy", () => {
  assert.equal(wrapCarouselPosition(100, 100), 100);
  assert.equal(wrapCarouselPosition(199, 100), 199);
  assert.equal(wrapCarouselPosition(200, 100), 100);
  assert.equal(wrapCarouselPosition(99, 100), 199);
  assert.equal(wrapCarouselPosition(-1, 100), 199);
});

test("carousel does not wrap an unmeasured or empty track", () => {
  assert.equal(wrapCarouselPosition(25, 0), 25);
  assert.equal(wrapCarouselPosition(25, -1), 25);
});
