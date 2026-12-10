import { LoaderCircle } from 'lucide-react';
import SessionView from '../components/common/SessionView.jsx';
import Login from '../pages/auth/Login.jsx';
import Register from '../pages/auth/Register.jsx';
import ForgotPassword from '../pages/auth/ForgotPassword.jsx';
import ResetPassword from '../pages/auth/ResetPassword.jsx';

const pages = { login: Login, register: Register, forgot: ForgotPassword, reset: ResetPassword };

export default function AppRoutes({ auth, t, language }) {
  if (auth.sessionLoading) return (
    <div role="status" className="flex min-h-[300px] items-center justify-center gap-3 text-[17px] text-[#69717e]">
      <LoaderCircle className="animate-spin" />
      {t('Memeriksa sesi...')}
    </div>
  );
  if (auth.user) return <SessionView auth={auth} t={t} language={language} />;
  const Page = pages[auth.page];
  return <Page key={auth.page} auth={auth} t={t} />;
}
