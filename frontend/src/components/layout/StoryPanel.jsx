import CountUp from '../common/CountUp.jsx';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Fingerprint,
  GraduationCap,
} from "lucide-react";

function PortfolioArtwork({ t }) {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto mt-3.5 mb-5 grid h-[270px] max-w-[430px] place-items-center max-[760px]:hidden"
    >
      <div className="portfolio-grid absolute inset-0" />
      <div className="absolute size-[265px] rounded-full border border-white/[.07]" />
      <div className="absolute size-[335px] rounded-full border border-dashed border-white/[.07] opacity-65" />
      <div className="relative w-[230px] rounded-xl border border-white bg-[#f3f4f6] px-6 py-[22px] text-slate-brand shadow-[12px_12px_0_#ffffff06]">
        <div className="flex items-center justify-between">
          <span className="grid size-9 place-items-center rounded-[9px] bg-lime-brand">
            <GraduationCap size={21} />
          </span>
          <ArrowUpRight size={19} />
        </div>
        <div className="mt-[22px] mb-[9px] text-[11px] font-semibold tracking-[.5px]">
          {t("PORTOFOLIO MAHASISWA")}
        </div>
        <div className="text-[22px] leading-[1.35] font-bold tracking-[-.7px]">
          {t("Ruang untuk")}
          <br />
          {t("pencapaianmu.")}
        </div>
        <div className="mt-5 mb-4 h-px bg-slate-brand/10" />
        <div className="flex items-center justify-between">
          <span className="flex gap-1">
            {[0, 1, 2].map((index) => (
              <i
                key={index}
                className={`h-[5px] w-[25px] rounded-[3px] ${index === 0 ? "bg-[#78ac26]" : "bg-slate-brand/15"}`}
              />
            ))}
          </span>
          <BookOpen size={19} />
        </div>
      </div>
      <div className="animate-badge absolute right-0 bottom-7 flex items-center gap-2 rounded-[9px] bg-lime-brand px-4 py-3 text-[13px] font-semibold text-slate-brand shadow-[0_8px_30px_#0002] max-[1100px]:right-[-8px]">
        <span className="rounded-full border border-slate-brand/30 p-0.5">
          <Check size={15} />
        </span>
        {t("Prestasi terdokumentasi")}
      </div>
      <span className="absolute top-5 right-12 text-[45px] text-lime-brand">
        ✳
      </span>
    </div>
  );
}

export default function StoryPanel({ t, language, onNavigate, showStudyPrograms = false }) {
  return (
    <aside
      aria-label="Student Achievement and Portfolio System"
      className="animate-story relative flex flex-col overflow-hidden rounded-[20px] bg-slate-brand px-11 pt-[38px] pb-6 text-[#f3f4f6] min-[1500px]:px-16 max-[1100px]:px-7 max-[1100px]:pt-8 max-[760px]:rounded-none max-[760px]:p-6"
    >
      <a
        href="/"
        onClick={(event) => {
          event.preventDefault();
          onNavigate("login");
        }}
        className="inline-flex items-center gap-3 self-start text-[20px] font-bold tracking-[-.7px] max-[760px]:text-[18px]"
      >
        <span className="grid size-[46px] shrink-0 place-items-center rounded-xl bg-lime-brand text-slate-brand max-[760px]:size-[42px]">
          <GraduationCap size={25} />
        </span>
        <span>
          Student<span className="font-normal">Portfolio</span>
          <small className="mt-[3px] block text-[14px] font-normal tracking-[.15px] text-[#c1c6ce] max-[760px]:text-[13px]">
            {t("Fakultas Sains dan Teknologi")}
          </small>
        </span>
      </a>
      <div className="my-auto pt-[52px] pb-9 min-[1500px]:w-full min-[1500px]:max-w-[470px] min-[1500px]:self-center max-[760px]:pt-4 max-[760px]:pb-1">
        <p className="mt-5 mb-4 text-[clamp(30px,3.05vw,40px)] leading-[1.3] font-bold tracking-[-1.4px] max-[760px]:mt-2 max-[760px]:mb-2.5 max-[760px]:text-[24px] max-[760px]:tracking-[-.7px]">
          {language === "en" ? "Every achievement" : "Setiap pencapaian,"}
          <br className="max-[760px]:hidden" />
          {language === "en" ? " has a " : " punya "}
          <span className="text-lime-brand">{t("ceritanya.")}</span>
        </p>
        <p className="max-w-[420px] text-[17px] leading-[1.85] text-[#c1c6ce] max-[760px]:max-w-none max-[760px]:text-[15px]">
          {t(
            "Tempat untuk mendokumentasikan prestasi dan membangun portofolio digital mahasiswa.",
          )}
        </p>
        <PortfolioArtwork t={t} />
        <div className="flex items-center justify-between gap-8 border-t border-white/[.09] pt-6 text-[15px] leading-[1.7] max-[760px]:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-white/[.13] text-lime-brand">
              <Fingerprint size={22} />
            </span>
            <span>
              {t("Satu akun, satu ruang pencapaian.")}
              <small className="mt-[5px] block text-[14px] text-[#c1c6ce]">
                {t("Akses sesuai peran Admin atau Mahasiswa.")}
              </small>
            </span>
          </div>
          {showStudyPrograms && (
            <p className="flex shrink-0 flex-col items-end gap-2 text-right text-[14px] font-medium text-[#d2d7dd]">
              <strong className="text-[32px] leading-none font-bold tracking-tight text-lime-brand"><CountUp value={10} /></strong>
              <span>{language === 'en' ? 'Study Programs' : 'Program Studi'}</span>
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-3 text-[14px] leading-[1.7] text-[#aeb5c0] max-[760px]:hidden">
        <span>Student Achievement and Portfolio System</span>
        <span>© {new Date().getFullYear()}</span>
      </div>
    </aside>
  );
}
