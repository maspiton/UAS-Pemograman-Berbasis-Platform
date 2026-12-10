import { test } from "node:test";
import assert from "node:assert/strict";
import {
  emptyOrganization,
  organizationPayload,
  validateOrganization,
  isOrganizationActive,
  organizationPeriod,
} from "../src/utils/studentOrganizations.js";
import { organizationText } from "../src/utils/organizationLanguage.js";

const draft = {
  ...emptyOrganization,
  organizationName: "Himpunan Mahasiswa",
  position: "Ketua",
  startDate: "2025-01-01",
};
test("organization draft only includes editable fields", () => {
  assert.equal(
    organizationPayload({ ...draft, id: "1", userId: "9" }).id,
    undefined,
  );
  assert.deepEqual(validateOrganization(draft), {});
});
test("organization dates and status are consistent", () => {
  assert.ok(
    validateOrganization({ ...draft, startDate: "2025-02-30" }).startDate,
  );
  assert.ok(validateOrganization({ ...draft, endDate: "2024-01-01" }).endDate);
  assert.equal(isOrganizationActive(draft), true);
  assert.equal(
    isOrganizationActive({ ...draft, endDate: "2025-02-01" }),
    false,
  );
  assert.match(organizationPeriod(draft, "en"), /Present/);
});
test("organization copy supports both languages", () => {
  assert.equal(organizationText("en", "Tambah Pengalaman"), "Add Experience");
  assert.equal(
    organizationText("id", "Tambah Pengalaman"),
    "Tambah Pengalaman",
  );
});
