import { LogOut, ShieldCheck } from "lucide-react";
import { FormHeading, FormStatus, PrimaryButton } from "./AuthUi.jsx";

export default function SessionView({ auth, t, language }) {
  const { user, loading, logout, status } = auth;
  const role = t(user.role === "admin" ? "Admin" : "Mahasiswa");
  const intro =
    language === "en"
      ? `Your session is active as ${role}. This stage only includes authentication.`
      : `Sesi Anda aktif sebagai ${role}. Pengerjaan saat ini terbatas pada autentikasi.`;
  return (
    <>
      <FormHeading
        title={t("Anda berhasil masuk.")}
        kicker={t("AKUN TERAUTENTIKASI")}
        intro={intro}
        icon={ShieldCheck}
      />
      <dl className="my-7">
        {[
          ["Nama", user.name],
          ["Email", user.email],
          ["Hak akses", role],
        ].map(([label, value]) => (
          <div key={label} className="border-b border-[#d8dce1] py-3.5">
            <dt className="text-[15px] text-[#69717e]">{t(label)}</dt>
            <dd className="mt-[5px] text-[17px] wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <PrimaryButton disabled={loading} onClick={logout}>
        {t("Keluar akun")}
        <LogOut size={18} />
      </PrimaryButton>
      <FormStatus status={status} t={t} />
    </>
  );
}
