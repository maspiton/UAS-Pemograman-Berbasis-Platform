export function PrimaryButton({ children, ...props }) {
  return (
    <button
      {...props}
      className="flex min-h-14 w-full items-center justify-center gap-3 rounded-lg border border-[#95d22e] bg-lime-brand px-3 py-3 text-[17px] font-semibold text-slate-brand transition-[background-color,transform] enabled:hover:-translate-y-0.5 enabled:hover:bg-[#b1ed52] enabled:active:translate-y-px"
    >
      {children}
    </button>
  );
}

export function FormStatus({ status, t }) {
  if (!status) return null;
  return (
    <p role="status" className={`mt-4 rounded-lg px-3.5 py-3 text-[16px] leading-[1.8] ${status.success ? 'bg-[#e7f1dc] text-[#37551e]' : 'bg-[#f8e8e9] text-[#8d262d]'}`}>
      {t(status.message)}
    </p>
  );
}

export function FormHeading({ title, kicker, intro, icon: Icon, highlight = false }) {
  return (
    <>
      <span className="mb-7 grid size-[50px] place-items-center rounded-[14px] border border-[#dce0e4] bg-white max-[760px]:hidden">
        <Icon size={25} />
      </span>
      <div className="mb-2.5 text-[14px] font-semibold tracking-[1.4px] text-[#65705f]">{kicker}</div>
      <h1 className="mb-3 text-[36px] leading-[1.35] font-bold tracking-[-1.2px] max-[760px]:text-[30px]">{highlight ? <mark className="welcome-highlight">{title}</mark> : title}</h1>
      {intro && <p className="mb-7 text-[17px] leading-[1.8] text-[#5f6875] max-[760px]:text-[16px]">{intro}</p>}
    </>
  );
}

export function LanguageSwitcher({ language, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={language === 'id' ? 'Switch language to English' : 'Ganti bahasa ke Indonesia'}
      className="inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg border border-[#d8dce1] bg-white px-3.5 py-2 text-[15px] text-[#5f6875] transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-[#e7f1dc] active:translate-y-px"
    >
      <span className={language === 'id' ? 'font-bold text-slate-brand' : ''}>ID</span>
      <span aria-hidden="true">/</span>
      <span className={language === 'en' ? 'font-bold text-slate-brand' : ''}>EN</span>
    </button>
  );
}
