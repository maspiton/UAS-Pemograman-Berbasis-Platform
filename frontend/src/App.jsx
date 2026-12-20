import { useEffect } from 'react';
import { translate } from './utils/i18n.js';
import { AuthProvider, useAuthContext } from './contexts/AuthContext.jsx';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext.jsx';
import StoryPanel from './components/layout/StoryPanel.jsx';
import { LanguageSwitcher } from './components/common/AuthUi.jsx';
import AppRoutes from './routes/AppRoutes.jsx';
import StudentLayout from './components/layout/StudentLayout.jsx';
import AdminLayout from './components/layout/AdminLayout.jsx';
import Portfolio from './pages/student/Portfolio.jsx';

function AuthLayout() {
  const auth = useAuthContext();
  const { language, t, toggleLanguage } = useLanguage();
  useEffect(() => {
    document.documentElement.lang = language;
    const title = auth.user
      ? 'Sesi aktif'
      : {
          login: 'Masuk',
          register: 'Daftar',
          forgot: 'Lupa kata sandi',
          reset: 'Atur ulang kata sandi',
        }[auth.page];
    document.title = `${translate(language, title)} | Student Portfolio`;
  }, [language, auth.page, auth.user]);
  const sharedPortfolio = window.location.pathname.match(/^\/portfolio\/(\d{5,25})\/?$/);
  if (sharedPortfolio) return <Portfolio sharedNim={sharedPortfolio[1]} />;
  if (!auth.sessionLoading && auth.user?.role === 'mahasiswa') {
    return <StudentLayout auth={auth} />;
  }
  if (!auth.sessionLoading && auth.user?.role === 'admin') {
    return <AdminLayout auth={auth} />;
  }
  return (
    <main className="grid min-h-svh grid-cols-[minmax(0,48fr)_minmax(0,52fr)] items-start gap-4 overflow-x-clip p-4 max-[760px]:grid-cols-1 max-[760px]:gap-0 max-[760px]:p-0">
      <a href="#auth-form" className="fixed -top-[100px] left-6 z-10 rounded-lg bg-accent p-3.5 text-primary focus:top-5">
        {t('Lewati ke formulir')}
      </a>
      <StoryPanel t={t} language={language} onNavigate={auth.navigate} showStudyPrograms={auth.page === 'login'} />
      <section className="animate-form flex min-h-screen flex-col px-9 pt-6 pb-3 max-[1100px]:px-5 max-[760px]:min-h-[65svh] max-[760px]:p-6">
        <div className="flex items-center justify-between gap-4 text-[14px] leading-[1.7] text-ink-muted">
          <span>{t('Portal akademik mahasiswa')}</span>
          <LanguageSwitcher language={language} onToggle={toggleLanguage} />
        </div>
        <div id="auth-form" tabIndex={-1} className="m-auto w-full max-w-[480px] py-12 outline-none max-[760px]:pt-4 max-[760px]:pb-10">
          <AppRoutes auth={auth} t={t} language={language} />
        </div>
        <footer className="flex justify-between gap-3 text-[14px] leading-[1.7] text-ink-muted max-[760px]:flex-wrap max-[760px]:text-[13px]">
          <span>{t('Fakultas Sains dan Teknologi')}</span>
          <span>Student Portfolio</span>
        </footer>
      </section>
    </main>
  );
}

export default function App() {
  return <AuthProvider><LanguageProvider><AuthLayout /></LanguageProvider></AuthProvider>;
}
