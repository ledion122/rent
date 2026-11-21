import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Phone, Eye, EyeOff, ArrowRight, UserCircle, Building2, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth, RegisterInput } from '@/contexts/AuthContext';
import { Button, Input } from '@/components/ui';
import { cn, getErrorMessage } from '@/lib/utils';
import AuthShell from './AuthShell';

type FromState = { from?: { pathname: string; search?: string } } | null;

export default function Register() {
  const { tx } = useLanguage();
  const { register, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as FromState)?.from;
  const redirectTo = from ? `${from.pathname}${from.search || ''}` : '/';

  const [form, setForm] = useState<RegisterInput & { confirmPassword: string }>({
    firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '', role: 'individual',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [touched, setTouched] = useState(false);

  if (user) return <Navigate to={redirectTo} replace />;

  const update = (field: keyof typeof form, value: string) => setForm((prev) => ({ ...prev, [field]: value }));

  const errors = {
    email: form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) ? tx('Email-i nuk është i vlefshëm', 'Invalid email') : '',
    password: form.password && form.password.length < 6 ? tx('Të paktën 6 karaktere', 'At least 6 characters') : '',
    confirmPassword: form.confirmPassword && form.confirmPassword !== form.password ? tx('Fjalëkalimet nuk përputhen', 'Passwords do not match') : '',
  };
  const valid = form.firstName.trim() && form.lastName.trim() && form.email && form.password.length >= 6
    && form.password === form.confirmPassword && !errors.email && acceptTerms;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    setLoading(true);
    try {
      const { confirmPassword: _c, ...data } = form;
      await register({ ...data, email: data.email.trim(), firstName: data.firstName.trim(), lastName: data.lastName.trim() });
      toast.success(tx('Llogaria u krijua! Mirë se erdhe.', 'Account created! Welcome.'));
      navigate(from ? redirectTo : form.role === 'business' ? '/list-vehicle' : '/search', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const roles = [
    { value: 'individual' as const, icon: UserCircle, label: tx('Person privat', 'Individual'), hint: tx('Marr me qira ose jap makinën time', 'Rent cars or share my own') },
    { value: 'business' as const, icon: Building2, label: tx('Kompani rent-a-car', 'Rental company'), hint: tx('Menaxhoj një flotë automjetesh', 'I manage a fleet') },
  ];

  return (
    <AuthShell
      title={tx('Krijo llogari', 'Create account')}
      subtitle={<>{tx('Ke llogari?', 'Already have an account?')} <Link to="/login" state={location.state} className="text-primary-600 font-semibold hover:underline">{tx('Kyçu', 'Log in')}</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          {roles.map((role) => {
            const active = form.role === role.value;
            return (
              <button
                key={role.value}
                type="button"
                onClick={() => update('role', role.value)}
                className={cn(
                  'relative text-left p-4 rounded-2xl border-2 transition-all',
                  active ? 'border-primary-500 bg-primary-50/60' : 'border-gray-200 hover:border-gray-300'
                )}
              >
                {active && <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-primary-600 text-white flex items-center justify-center"><Check className="w-3 h-3" /></span>}
                <role.icon className={cn('w-6 h-6 mb-2', active ? 'text-primary-600' : 'text-secondary-400')} />
                <span className="block font-semibold text-sm">{role.label}</span>
                <span className="block text-xs text-secondary-500 mt-0.5">{role.hint}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input label={tx('Emri', 'First name')} autoComplete="given-name" value={form.firstName} onChange={(e) => update('firstName', e.target.value)} icon={<User className="w-4 h-4" />} error={touched && !form.firstName.trim() ? tx('I detyrueshëm', 'Required') : ''} />
          <Input label={tx('Mbiemri', 'Last name')} autoComplete="family-name" value={form.lastName} onChange={(e) => update('lastName', e.target.value)} error={touched && !form.lastName.trim() ? tx('I detyrueshëm', 'Required') : ''} />
        </div>

        <Input label="Email" type="email" autoComplete="email" placeholder="emri@email.com" value={form.email} onChange={(e) => update('email', e.target.value)} icon={<Mail className="w-4 h-4" />} error={errors.email || (touched && !form.email ? tx('I detyrueshëm', 'Required') : '')} />
        <Input
          label={tx('Telefoni', 'Phone')}
          type="tel"
          autoComplete="tel"
          placeholder="+383 44 000 000"
          value={form.phone}
          onChange={(e) => update('phone', e.target.value)}
          icon={<Phone className="w-4 h-4" />}
          hint={tx('Pronari/klienti ju kontakton në këtë numër pas rezervimit', 'Shared with the other party after a booking')}
        />

        <Input
          label={tx('Fjalëkalimi', 'Password')}
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder={tx('Të paktën 6 karaktere', 'At least 6 characters')}
          value={form.password}
          onChange={(e) => update('password', e.target.value)}
          icon={<Lock className="w-4 h-4" />}
          error={errors.password}
          trailing={
            <button type="button" onClick={() => setShowPassword((s) => !s)} className="text-secondary-400 hover:text-secondary-600" aria-label={tx('Shfaq fjalëkalimin', 'Show password')}>
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
        />
        <Input
          label={tx('Përsërit fjalëkalimin', 'Confirm password')}
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={(e) => update('confirmPassword', e.target.value)}
          icon={<Lock className="w-4 h-4" />}
          error={errors.confirmPassword}
        />

        <label className="flex items-start gap-2.5 text-sm text-secondary-600 cursor-pointer">
          <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} className="mt-0.5 w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
          <span>{tx('Pranoj kushtet e përdorimit dhe politikën e privatësisë', 'I accept the terms of service and privacy policy')}</span>
        </label>
        {touched && !acceptTerms && <p className="text-xs text-red-600 -mt-2">{tx('Duhet të pranoni kushtet', 'You must accept the terms')}</p>}

        <Button type="submit" className="w-full" size="lg" loading={loading}>
          {tx('Krijo llogarinë', 'Create account')} <ArrowRight className="w-4 h-4" />
        </Button>
      </form>
    </AuthShell>
  );
}
