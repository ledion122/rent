import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button, Input } from '@/components/ui';
import { getErrorMessage } from '@/lib/utils';
import AuthShell from './AuthShell';

type FromState = { from?: { pathname: string; search?: string } } | null;

export default function Login() {
  const { tx } = useLanguage();
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as FromState)?.from;
  const redirectTo = from ? `${from.pathname}${from.search || ''}` : '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to={redirectTo} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const u = await login(email.trim(), password);
      toast.success(tx(`Mirë se erdhe, ${u.firstName}!`, `Welcome back, ${u.firstName}!`));
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={tx('Kyçu', 'Log in')}
      subtitle={<>{tx('Nuk ke llogari?', "Don't have an account?")} <Link to="/register" state={location.state} className="text-primary-600 font-semibold hover:underline">{tx('Regjistrohu falas', 'Sign up free')}</Link></>}
    >
      {from && (
        <div className="mb-5 p-3 rounded-xl bg-primary-50 text-primary-800 text-sm">
          {tx('Kyçu për të vazhduar me rezervimin.', 'Log in to continue with your booking.')}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="emri@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          icon={<Mail className="w-4 h-4" />}
          required
        />
        <Input
          label={tx('Fjalëkalimi', 'Password')}
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          icon={<Lock className="w-4 h-4" />}
          trailing={
            <button type="button" onClick={() => setShowPassword((s) => !s)} className="text-secondary-400 hover:text-secondary-600" aria-label={tx('Shfaq fjalëkalimin', 'Show password')}>
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
          required
        />

        <div className="flex justify-end -mt-2">
          <Link to="/forgot-password" className="text-sm font-medium text-primary-600 hover:underline">
            {tx('Harrove fjalëkalimin?', 'Forgot password?')}
          </Link>
        </div>

        {error && <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</p>}

        <Button type="submit" className="w-full" size="lg" loading={loading} disabled={!email || !password}>
          {tx('Kyçu', 'Log in')} <ArrowRight className="w-4 h-4" />
        </Button>
      </form>
    </AuthShell>
  );
}
