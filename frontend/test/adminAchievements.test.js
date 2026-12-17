import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  achievementDate,
  achievementLabel,
  decadeYears,
  achievementRange,
  attachmentBlob,
} from "../src/utils/adminAchievements.js";

test("admin achievement layout isolates search and table styles and centers details", async () => {
  const page = await readFile(new URL("../src/pages/admin/AdminAchievements.jsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../src/pages/admin/admin-achievements.css", import.meta.url), "utf8");
  assert.match(page, /className="admin-achievement-search"/);
  assert.doesNotMatch(page, /<Search\b|className="achievement-search"/);
  assert.match(page, /className="admin-achievement-table"/);
  assert.doesNotMatch(css, /\.achievement-table(?=[\s.{:#])/);
  assert.match(css, /\.admin-achievement-table\s*\{[^}]*table-layout: fixed;/);
  assert.match(page, /allPrograms/);
  assert.match(page, /item\.study_program \|\| item\.studyProgram \|\| "—"/);
  assert.match(page, /className="achievement-student-program"/);
  assert.doesNotMatch(page, /<UserRound size=\{16\} aria-hidden="true" \/>/);
  assert.doesNotMatch(page, /className="achievement-student"/);
  assert.doesNotMatch(page, /value="name"|value="student"/);
  assert.match(css, /\.achievement-admin-dialog\s*\{[^}]*position: fixed;[^}]*inset: 0;[^}]*margin: auto;[^}]*overflow-y: auto;/);
});

test("year picker provides a decade grid and supports reset", () => {
  assert.deepEqual(decadeYears(2026, 2026), ["2020", "2021", "2022", "2023", "2024", "2025", "2026", "2027", "2028", "2029"]);
  assert.deepEqual(decadeYears("", 2026), decadeYears(2026, 2026));
});

test("achievement ranges handle empty and partial pages", () => {
  assert.deepEqual(achievementRange(1, 8, 0), { start: 0, end: 0 });
  assert.deepEqual(achievementRange(2, 8, 13), { start: 9, end: 13 });
});

test("achievement labels and dates support Indonesian and English", () => {
  assert.equal(achievementLabel("Olahraga", "en"), "Sports");
  assert.equal(achievementLabel("Olahraga", "id"), "Olahraga");
  assert.equal(achievementLabel("New category", "en"), "New category");
  assert.equal(achievementDate("2025-04-10", "en"), "10 April 2025");
  assert.equal(achievementDate("", "id"), "—");
  assert.equal(achievementDate("invalid", "en"), "—");
});

test("attachment blobs preserve supported binary files and reject unsafe formats", async () => {
  const file = {
    name: "certificate.pdf",
    type: "application/pdf",
    data: btoa("%PDF-1.7"),
  };
  const blob = attachmentBlob(file);
  assert.equal(blob.type, "application/pdf");
  assert.equal(await blob.text(), "%PDF-1.7");
  assert.throws(() => attachmentBlob({ ...file, type: "text/html" }));
  assert.throws(() => attachmentBlob({ ...file, data: "" }));
  assert.throws(() => attachmentBlob({ ...file, data: "not base64!" }));
});
