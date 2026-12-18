import { test } from "node:test";
import assert from "node:assert/strict";
import { validateAuthForm } from "../src/utils/validators.js";
import { translate } from "../src/utils/i18n.js";
import { PORTFOLIO_SLIDES } from "../src/utils/storySlides.js";

const account = {
  name: "Test Student",
  nim: "12345678",
  email: "student@example.com",
  password: "password123",
  confirmPassword: "password123",
};

test("valid student registration has no errors", () => {
  assert.deepEqual(validateAuthForm("register", account), {});
});
test("registration reports invalid name, student ID, email and password", () => {
  const errors = validateAuthForm("register", {
    ...account,
    name: "A",
    nim: "abc",
    email: "invalid",
    password: "short",
  });
  assert.deepEqual(Object.keys(errors), [
    "name",
    "nim",
    "email",
    "password",
    "confirmPassword",
  ]);
});
test("login does not enforce registration-only password rules", () => {
  assert.deepEqual(
    validateAuthForm("login", { email: account.email, password: "short" }),
    {},
  );
});
test("password reset validates confirmation", () => {
  assert.ok(
    validateAuthForm("reset", { ...account, confirmPassword: "different" })
      .confirmPassword,
  );
});
test("hero portfolio slider has three localized slides and labels", () => {
  assert.equal(PORTFOLIO_SLIDES.length, 3);
  assert.deepEqual(PORTFOLIO_SLIDES.map((slide) => translate("en", slide.label)), [
    "STUDENT PORTFOLIO",
    "ACHIEVEMENT VERIFICATION",
    "COMPLETE ACTIVITIES",
  ]);
  assert.deepEqual(PORTFOLIO_SLIDES.map((slide) => translate("en", slide.badge)), [
    "Documented achievements",
    "Admin verified",
    "One unified portal",
  ]);
});

test("language switch translates known text and preserves unknown values", () => {
  assert.equal(translate("en", "Selamat datang kembali."), "Welcome back.");
  assert.equal(
    translate("id", "Selamat datang kembali."),
    "Selamat datang kembali.",
  );
  assert.equal(translate("en", "Student Name"), "Student Name");
});
