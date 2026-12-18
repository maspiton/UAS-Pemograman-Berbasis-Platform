import { useEffect, useRef, useState } from 'react';
import CountUp from '../common/CountUp.jsx';
import BackgroundSlideshow from '../common/BackgroundSlideshow.jsx';
import FstLogo from '../common/FstLogo.jsx';
import { PORTFOLIO_SLIDES } from '../../utils/storySlides.js';
import {
  Check,
  Fingerprint,
  GraduationCap,
  Layers,
  ShieldCheck,
} from 'lucide-react';


function PortfolioArtwork({ t }) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [timerKey, setTimerKey] = useState(0);
  const pointerStart = useRef(null);
  const slide = PORTFOLIO_SLIDES[slideIndex];
  const Icon = [GraduationCap, ShieldCheck, Layers][slideIndex];

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return undefined;
    const timer = window.setInterval(() => {
      setSlideIndex((current) => (current + 1) % PORTFOLIO_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion, timerKey]);

  const resetTimer = () => setTimerKey((current) => current + 1);
  const selectSlide = (index) => { setSlideIndex(index); resetTimer(); };
  const moveSlide = (direction) => {
    setSlideIndex((current) => (current + direction + PORTFOLIO_SLIDES.length) % PORTFOLIO_SLIDES.length);
    resetTimer();
  };
  const handlePointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointerStart.current = event.clientX;
    setPaused(true);
  };
  const handlePointerUp = (event) => {
    if (pointerStart.current !== null) {
      const distance = event.clientX - pointerStart.current;
      if (Math.abs(distance) >= 45) moveSlide(distance < 0 ? 1 : -1);
    }
    pointerStart.current = null;
    setPaused(false);
  };

  return (
    <div
      aria-label={t('Kartu informasi portofolio')}
      className="story-panel-artwork relative mx-auto mt-4 mb-4 grid h-[300px] w-full max-w-[430px] place-items-center max-[760px]:mt-4 max-[760px]:mb-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => { pointerStart.current = null; setPaused(false); }}
      onFocus={() => setPaused(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}
    >
      <div className="portfolio-grid absolute inset-0" />
      <div className="absolute size-[265px] rounded-full border border-white/[.07]" />
      <div className="absolute size-[335px] rounded-full border border-dashed border-white/[.07] opacity-65" />
      <article
        tabIndex={0}
        role="tabpanel"
        aria-live="polite"
        aria-label={t(slide.label)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') { event.preventDefault(); moveSlide(-1); }
          if (event.key === 'ArrowRight') { event.preventDefault(); moveSlide(1); }
        }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => { pointerStart.current = null; setPaused(false); }}
        className="relative h-[278px] w-[230px] touch-pan-y overflow-visible rounded-xl border border-white bg-surface px-6 py-[22px] text-primary outline-none focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
      >
        <div key={slideIndex} className="portfolio-slide-viewport h-full overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="grid size-9 place-items-center rounded-[9px] bg-accent">
              <Icon size={21} aria-hidden="true" />
            </span>
          </div>
          <div className="mt-[22px] mb-[9px] text-[11px] font-semibold tracking-[.5px]">{t(slide.label)}</div>
          <div className="min-h-[88px] text-[22px] leading-[1.35] font-bold tracking-[-.7px]">{t(slide.title)}</div>
          <div className="mt-4 mb-4 h-px bg-primary/10" />
          <div className="flex items-center">
            <div className="flex gap-1" role="tablist" aria-label={t('Pilih slide kartu portofolio')}>
            {PORTFOLIO_SLIDES.map((item, index) => (
              <button
                key={item.label}
                type="button"
                role="tab"
                aria-selected={slideIndex === index}
                aria-label={t(item.tabLabel)}
                onClick={() => selectSlide(index)}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowLeft') { event.preventDefault(); moveSlide(-1); }
                  if (event.key === 'ArrowRight') { event.preventDefault(); moveSlide(1); }
                }}
                className={`h-[7px] w-[25px] rounded-[3px] outline-none focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 ${slideIndex === index ? 'bg-accent' : 'bg-primary/15'}`}
              />
            ))}
            </div>
          </div>
        </div>
        <div className="portfolio-slide-badge absolute left-[123px] bottom-[20px] inline-flex items-center gap-2 whitespace-nowrap rounded-[9px] border border-primary/20 bg-accent px-4 py-3 text-left text-[13px] font-semibold text-primary shadow-[0_6px_14px_rgba(17,24,39,0.16)] max-[760px]:top-[294px] max-[760px]:bottom-auto max-[760px]:left-0 max-[760px]:max-w-[230px] max-[760px]:whitespace-normal">
          <span className="rounded-full border border-primary/30 p-0.5"><Check size={15} aria-hidden="true" /></span>
          <span>{t(slide.badge)}</span>
        </div>
      </article>
    </div>
  );
}

export default function StoryPanel({ t, language, onNavigate, showStudyPrograms = false }) {
  return (
    <aside aria-label="Student Achievement and Portfolio System" className="animate-story relative flex min-h-screen flex-col rounded-3xl bg-primary px-11 pt-8 pb-4 text-on-primary lg:sticky lg:top-0 lg:min-h-screen min-[1500px]:px-16 max-[1100px]:px-7 max-[1100px]:pt-6 max-[760px]:static max-[760px]:min-h-0 max-[760px]:rounded-r-none max-[760px]:rounded-b-3xl max-[760px]:p-6">
      <BackgroundSlideshow veilClassName="bg-primary/80" />
      <a href="/" onClick={(event) => { event.preventDefault(); onNavigate('login'); }} className="relative z-10 inline-flex items-center gap-3 self-start text-[20px] font-bold tracking-[-.7px] max-[760px]:text-[18px]">
        <FstLogo className="size-[46px] max-[760px]:size-[42px]" />
        <span>Student<span className="font-normal">Portfolio</span><small className="mt-[3px] block text-[14px] font-normal tracking-[.15px] text-on-primary-muted max-[760px]:text-[13px]">{t('Fakultas Sains dan Teknologi')}</small></span>
      </a>
      <div className="story-panel-body relative z-10 my-auto w-full pt-6 pb-8 max-[760px]:pt-5 max-[760px]:pb-6">
        <p className="mt-4 mb-4 text-[clamp(30px,3.05vw,40px)] leading-[1.3] font-bold tracking-[-1.4px] max-[760px]:mt-2 max-[760px]:mb-2.5 max-[760px]:text-[24px] max-[760px]:tracking-[-.7px]">{language === 'en' ? 'Every achievement' : 'Setiap pencapaian,'}<br className="max-[760px]:hidden" />{language === 'en' ? ' has a ' : ' punya '}<span className="text-accent">{t('ceritanya.')}</span></p>
        <p className="max-w-[420px] text-[17px] leading-[1.85] text-on-primary-muted max-[760px]:max-w-none max-[760px]:text-[15px]">{t('Tempat untuk mendokumentasikan prestasi dan membangun portofolio digital mahasiswa.')}</p>
        <PortfolioArtwork t={t} />
        <div className="flex items-center justify-between gap-8 border-t border-white/[.09] pt-6 text-[15px] leading-[1.7] max-[760px]:hidden"><div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-white/[.13] text-accent"><Fingerprint size={22} /></span><span>{t('Satu akun, satu ruang pencapaian.')}<small className="mt-[5px] block text-[14px] text-on-primary-muted">{t('Akses sesuai peran Admin atau Mahasiswa.')}</small></span></div>{showStudyPrograms && <p className="flex shrink-0 flex-col items-end gap-2 text-right text-[14px] font-medium text-on-primary-muted"><strong className="text-[32px] leading-none font-bold tracking-tight text-accent"><CountUp value={10} /></strong><span>{language === 'en' ? 'Study Programs' : 'Program Studi'}</span></p>}</div>
      </div>
      <div className="relative z-10 flex flex-wrap justify-between gap-3 text-[14px] leading-[1.7] text-on-primary-muted max-[760px]:hidden"><span>Student Achievement and Portfolio System</span><span>© {new Date().getFullYear()}</span></div>
    </aside>
  );
}
