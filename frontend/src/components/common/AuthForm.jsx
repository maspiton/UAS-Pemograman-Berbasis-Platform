import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  GraduationCap,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import FormField from "./FormField.jsx";
import { FormHeading, FormStatus, PrimaryButton } from "./AuthUi.jsx";

const titles = {
  login: "Selamat datang kembali.",
  register: "Mulai dengan akun Anda.",
  forgot: "Lupa kata sandi?",
  reset: "Buat kata sandi baru.",
};
const descriptions = {
  login: "Masukkan detail akun untuk mengakses ruang Anda.",
  register: "Daftarkan diri untuk mengakses portofolio mahasiswa.",
  forgot:
    "Masukkan email terdaftar. Kami akan mengirimkan tautan untuk mengatur ulang kata sandi.",
  reset: "Gunakan kata sandi yang berbeda dari akun lainnya.",
};

function NavigationLink({ page, navigate, children, className = "" }) {
  const href = {
    login: "/",
    register: "/register",
    forgot: "/forgot-password",
  }[page];
  return (
    <a
      href={href}
      onClick={(event) => {
        event.preventDefault();
        navigate(page);
      }}
      className={`font-semibold hover:underline hover:underline-offset-4 ${className}`}
    >
      {children}
    </a>
  );
}

export default function AuthForm({ auth, t }) {
  const { page, role, errors, loading, status, navigate, submit, selectRole } =
    auth;
  const [password, setPassword] = useState("");
  const creatingPassword = ["register", "reset"].includes(page);
  const buttonLabel = {
    login: `Masuk sebagai ${role === "admin" ? "Admin" : "Mahasiswa"}`,
    register: "Buat akun Mahasiswa",
    forgot: "Kirim tautan pemulihan",
    reset: "Simpan kata sandi baru",
  }[page];
  return (
    <>
      {page !== "login" && (
        <NavigationLink
          page="login"
          navigate={navigate}
          className="mb-5 inline-flex min-h-11 items-center gap-[7px] text-[16px] text-[#5f6875]"
        >
          <ArrowLeft size={16} />
          {t("Kembali ke halaman masuk")}
        </NavigationLink>
      )}
      <FormHeading
        title={t(titles[page])}
        kicker={t(
          page === "login"
            ? "MASUK KE AKUN ANDA"
            : page === "register"
              ? "REGISTRASI MAHASISWA"
              : "PEMULIHAN AKUN",
        )}
        intro={t(descriptions[page])}
        icon={
          page === "forgot"
            ? Mail
            : page === "reset"
              ? LockKeyhole
              : GraduationCap
        }
        highlight={page === "login"}
      />
      {page === "login" && (
        <div
          role="group"
          aria-label={t("Pilih hak akses")}
          className="mb-7 flex gap-1 rounded-[10px] border border-[#e2e5e9] bg-[#e8eaed] p-[5px]"
        >
          {[
            ["mahasiswa", GraduationCap, "Mahasiswa"],
            ["admin", ShieldCheck, "Admin"],
          ].map(([value, Icon, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={role === value}
              onClick={() => selectRole(value)}
              className={`flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-[7px] border text-[17px] transition-colors hover:text-slate-brand ${role === value ? "border-[#dce0e4] bg-white font-semibold text-slate-brand shadow-[0_2px_4px_#1f293706]" : "border-transparent font-medium text-[#5f6875]"}`}
            >
              <Icon size={18} />
              {t(label)}
              {role === value && (
                <span className="ml-1.5 size-[5px] rounded-full bg-[#679728] max-[760px]:ml-0" />
              )}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit}>
        {page === "register" && (
          <>
            <FormField
              t={t}
              name="name"
              label="Nama lengkap"
              icon={UserRound}
              placeholder="Nama sesuai identitas mahasiswa"
              autoComplete="name"
              required
              maxLength={100}
              error={errors.name}
            />
            <FormField
              t={t}
              name="nim"
              label="Nomor Induk Mahasiswa (NIM)"
              icon={GraduationCap}
              placeholder="Masukkan NIM Anda"
              inputMode="numeric"
              required
              maxLength={25}
              error={errors.nim}
            />
          </>
        )}
        {page !== "reset" && (
          <FormField
            t={t}
            name="email"
            label="Alamat email"
            icon={Mail}
            type="email"
            placeholder="nama@email.com"
            autoComplete="email"
            required
            maxLength={254}
            error={errors.email}
          />
        )}
        {page !== "forgot" && (
          <FormField
            t={t}
            name="password"
            label={page === "reset" ? "Kata sandi baru" : "Kata sandi"}
            icon={LockKeyhole}
            password
            placeholder={
              page === "login"
                ? "Masukkan kata sandi Anda"
                : "Minimal 8 karakter, huruf dan angka"
            }
            autoComplete={
              page === "login" ? "current-password" : "new-password"
            }
            required
            maxLength={128}
            error={errors.password}
            onChange={(event) => setPassword(event.target.value)}
          />
        )}
        {creatingPassword && (
          <>
            <div className="-mt-2.5 mb-5 flex gap-4 text-[14px] leading-[1.7] text-[#5f6875]">
              {[
                [password.length >= 8, "8 karakter"],
                [
                  /[A-Za-z]/.test(password) && /\d/.test(password),
                  "Huruf & angka",
                ],
              ].map(([met, label]) => (
                <span
                  key={label}
                  className={`flex items-center gap-1 ${met ? "text-[#477019]" : ""}`}
                >
                  <Check size={13} />
                  {t(label)}
                </span>
              ))}
            </div>
            <FormField
              t={t}
              name="confirmPassword"
              label="Konfirmasi kata sandi"
              icon={LockKeyhole}
              password
              placeholder="Ketik ulang kata sandi Anda"
              autoComplete="new-password"
              required
              maxLength={128}
              error={errors.confirmPassword}
            />
          </>
        )}
        {page === "login" && (
          <div className="-mt-0.5 mb-[22px] flex flex-wrap items-center justify-between gap-2 text-[16px] text-[#5f6875]">
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-[#626b78]">
              <input
                type="checkbox"
                name="remember"
                className="size-[18px] accent-lime-brand"
              />
              {t("Ingat saya")}
            </label>
          </div>
        )}
        <PrimaryButton disabled={loading} type="submit">
          {t(loading ? "Memproses..." : buttonLabel)}
          {loading ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <ArrowRight size={18} />
          )}
        </PrimaryButton>
        <FormStatus status={status} t={t} />
      </form>
      {["login", "register"].includes(page) && (
        <p className="mt-6 text-center text-[16px] leading-[2] text-[#5f6875] max-[760px]:leading-[1.8]">
          {t(page === "login" ? "Belum punya akun?" : "Sudah punya akun?")}{" "}
          <NavigationLink
            page={page === "login" ? "register" : "login"}
            navigate={navigate}
            className="inline-flex items-center gap-[3px] text-slate-brand"
          >
            {t(
              page === "login"
                ? "Daftar sebagai Mahasiswa"
                : "Masuk ke akun Anda",
            )}
            {page === "login" && <ArrowUpRight size={14} />}
          </NavigationLink>
        </p>
      )}
      {page === "login" && role === "admin" && (
        <p className="mt-[18px] flex items-center gap-[7px] text-[14px] leading-[1.7] text-[#5f6875]">
          <ShieldCheck size={16} className="shrink-0" />
          {t("Akun Admin disediakan oleh pengelola sistem.")}
        </p>
      )}
    </>
  );
}
