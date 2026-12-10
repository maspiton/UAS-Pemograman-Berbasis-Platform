import { test } from "node:test";
import assert from "node:assert/strict";
import {
  submissionDate,
  validRejectionReason,
  verificationCopy,
} from "../src/utils/verificationLanguage.js";

test("verification copy provides complete Indonesian and English controls", () => {
  assert.deepEqual(
    Object.keys(verificationCopy("id")),
    Object.keys(verificationCopy("en")),
  );
  for (const value of Object.values(verificationCopy("en")))
    assert.equal(typeof value, "string");
  assert.equal(verificationCopy("id").approve, "Verifikasi Prestasi");
  assert.equal(verificationCopy("en").reject, "Reject Achievement");
});
test("rejection requires nonblank reason within the server limit", () => {
  assert.equal(validRejectionReason("   "), false);
  assert.equal(validRejectionReason("Sertifikat belum sesuai."), true);
  assert.equal(validRejectionReason("a".repeat(3001)), false);
});
test("submission dates are localized and explicitly UTC", () => {
  assert.match(
    submissionDate("2026-12-03T10:30:00Z", "en"),
    /3 Dec 2026.*10:30 UTC/,
  );
  assert.equal(submissionDate("", "id"), "—");
  assert.equal(submissionDate("invalid", "en"), "—");
});
