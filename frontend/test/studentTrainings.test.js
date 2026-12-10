import { test } from "node:test";
import assert from "node:assert/strict";
import {
  emptyTraining,
  trainingPayload,
  validateTraining,
  readTrainingCertificate,
  trainingDate,
} from "../src/utils/studentTrainings.js";
import { trainingText } from "../src/utils/trainingLanguage.js";

const draft = {
  ...emptyTraining,
  name: "Pelatihan React",
  organizer: "Kampus",
  type: "Pelatihan",
  activityDate: "2025-01-01",
};
test("training validates fields and supports future events without certificate", () => {
  assert.deepEqual(validateTraining(draft), {});
  assert.deepEqual(
    validateTraining({ ...draft, activityDate: "2030-01-01" }),
    {},
  );
  assert.ok(
    validateTraining({ ...draft, activityDate: "2025-02-30" }).activityDate,
  );
  assert.ok(validateTraining({ ...draft, name: "x", type: "" }).name);
  assert.ok(
    validateTraining({ ...draft, description: "x".repeat(3001) }).description,
  );
});
test("training edit payload excludes read-only fields", () => {
  assert.deepEqual(
    trainingPayload({ ...draft, id: "1", userId: "9", hasCertificate: true }),
    draft,
  );
});
test("training file checks reject unsupported, oversized and empty files", async () => {
  for (const file of [
    { type: "image/webp", size: 1 },
    { type: "application/pdf", size: 3 * 1024 * 1024 },
    { type: "image/png", size: 0 },
  ])
    await assert.rejects(readTrainingCertificate({ name: "file", ...file }));
});
test("training language supports labels and preserves student-authored text", () => {
  assert.equal(trainingText("en", "Tambah Kegiatan"), "Add Activity");
  assert.equal(
    trainingText("en", "Sertifikat tersedia"),
    "Certificate available",
  );
  assert.equal(trainingText("en", "Pelatihan React"), "Pelatihan React");
  assert.equal(trainingText("id", "Pelatihan"), "Pelatihan");
  assert.match(trainingDate(draft.activityDate, "en"), /January/);
});
