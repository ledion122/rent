import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Mail, Lock, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { authService } from '@/services/authService';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button, Input, LoadingSpinner } from '@/components/ui';
import { getErrorMessage } from '@/lib/utils';
import AuthShell from './AuthShell';

export function ForgotPassword() {
  const { tx } = useLanguage();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={tx('Rivendos fjalëkalimin', 'Reset password')}
      subtitle={tx('Shkruani email-in dhe do t\'ju dërgojmë një link.', "Enter your email and we'll send you a link.")}
    >
      {sent ? (
        <div className="p-5 rounded-2xl bg-accent-50 border border-accent-100 text-accent-800 text-sm space-y-3">
          <CheckCircle2 className="w-6 h-6" />
          <p>{tx('Nëse ky email është i regjistruar, do të merrni një link brenda pak minutash. Kontrolloni edhe Spam.', 'If this email is registered you will receive a link shortly. Check spam too.')}</p>
          <Link to="/login" className="inline-block font-semibold underline">{tx('Kthehu te kyçja', 'Back to login')}</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} icon={<Mail className="w-4 h-4" />} required />
          <Button type="submit" className="w-full" size="lg" loading={loading} disabled={!email}>{tx('Dërgo linkun', 'Send link')}</Button>
          <p className="text-center text-sm"><Link to="/login" className="text-primary-600 font-semibold hover:underline">{tx('Kthehu te kyçja', 'Back to login')}</Link></p>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPassword() {
  const { token = '' } = useParams();
  const { tx } = useLanguage();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const mismatch = confirm && confirm !== password;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6 || mismatch) return;
    setLoading(true);
    try {
      await authService.resetPassword(token, password);
      toast.success(tx('Fjalëkalimi u ndryshua. Kyçuni tani.', 'Password changed. Please log in.'));
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={tx('Fjalëkalim i ri', 'New password')}>
      <form onSubmit={submit} className="space-y-5">
        <Input label={tx('Fjalëkalimi i ri', 'New password')} type="password" value={password} onChange={(e) => setPassword(e.target.value)} icon={<Lock className="w-4 h-4" />} error={password && password.length < 6 ? tx('Të paktën 6 karaktere', 'At least 6 characters') : ''} />
        <Input label={tx('Përsërit fjalëkalimin', 'Confirm password')} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} icon={<Lock className="w-4 h-4" />} error={mismatch ? tx('Fjalëkalimet nuk përputhen', 'Passwords do not match') : ''} />
        <Button type="submit" className="w-full" size="lg" loading={loading} disabled={password.length < 6 || !!mismatch || !confirm}>{tx('Ruaj fjalëkalimin', 'Save password')}</Button>
      </form>
    </AuthShell>
  );
}

export function VerifyEmail() {
  const { token = '' } = useParams();
  const { tx } = useLanguage();
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const started = useRef(false);

  useEffect(() => {
    // The token is single-use, so never call the API twice (React StrictMode runs effects twice in dev).
    if (started.current) return;
    started.current = true;
    authService
      .verifyEmail(token)
      .then(() => setState('ok'))
      .catch((err) => {
        setMessage(getErrorMessage(err));
        setState('error');
      });
  }, [token]);

  return (
    <AuthShell title={tx('Verifikimi i email-it', 'Email verification')}>
      {state === 'loading' && <LoadingSpinner size="lg" />}
      {state === 'ok' && (
        <div className="p-5 rounded-2xl bg-accent-50 text-accent-800 space-y-3">
          <CheckCircle2 className="w-7 h-7" />
          <p className="font-semibold">{tx('Email-i u verifikua me sukses!', 'Your email is verified!')}</p>
          <Link to="/search" className="btn-primary">{tx('Gjej makinë', 'Find a car')}</Link>
        </div>
      )}
      {state === 'error' && (
        <div className="p-5 rounded-2xl bg-red-50 text-red-700 space-y-3">
          <XCircle className="w-7 h-7" />
          <p>{message}</p>
          <Link to="/" className="btn-outline">{tx('Ballina', 'Home')}</Link>
        </div>
      )}
    </AuthShell>
  );
}
