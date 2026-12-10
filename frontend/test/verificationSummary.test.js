import { test } from "node:test";
import assert from "node:assert/strict";
import { verificationSummary } from "../src/utils/verificationSummary.js";

test("verification summary handles missing data without inventing totals", () => {
  assert.deepEqual(verificationSummary(null), {
    pending: 0, reviewed: 0, verified: 0, rejected: 0, total: 0, progress: 0,
  });
});

test("review progress uses all submissions, not the filtered queue", () => {
  assert.deepEqual(verificationSummary({ pending: 5, reviewed: 15, verified: 12, rejected: 3 }), {
    pending: 5, reviewed: 15, verified: 12, rejected: 3, total: 20, progress: 75,
  });
});

test("verification summary accepts database counts and guards negative values", () => {
  assert.equal(verificationSummary({ pending: "2", reviewed: "1" }).progress, 33);
  assert.equal(verificationSummary({ pending: -2 }).pending, 0);
});
