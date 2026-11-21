import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Lock, Trash2, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { userService } from '@/services/userService';
import { Button, Input, Modal } from '@/components/ui';
import { cn, getErrorMessage } from '@/lib/utils';

export default function Settings() {
  const { language, setLanguage, tx } = useLanguage();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' });
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);

  const pwdError = pwd.next && pwd.next.length < 6
    ? tx('Të paktën 6 karaktere', 'At least 6 characters')
    : pwd.confirm && pwd.confirm !== pwd.next ? tx('Fjalëkalimet nuk përputhen', 'Passwords do not match') : '';

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdError || !pwd.current || !pwd.next) return;
    setSaving(true);
    try {
      await userService.changePassword(pwd.current, pwd.next);
      toast.success(tx('Fjalëkalimi u ndryshua', 'Password changed'));
      setPwd({ current: '', next: '', confirm: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await userService.deleteAccount();
      await logout();
      toast.success(tx('Llogaria u fshi', 'Account deleted'));
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const confirmWord = tx('FSHIJ', 'DELETE');

  return (
    <div className="min-h-screen bg-surface">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{tx('Cilësimet', 'Settings')}</h1>

        <div className="card p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-primary-600" />
            <div>
              <p className="font-semibold">{tx('Gjuha', 'Language')}</p>
              <p className="text-sm text-secondary-500">{language === 'sq' ? 'Shqip' : 'English'}</p>
            </div>
          </div>
          <div className="flex p-1 bg-secondary-100 rounded-xl">
            {(['sq', 'en'] as const).map((l) => (
              <button key={l} onClick={() => setLanguage(l)} className={cn('px-4 py-1.5 rounded-lg text-sm font-bold', language === l ? 'bg-white shadow-soft' : 'text-secondary-500')}>
                {l === 'sq' ? 'Shqip' : 'English'}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={changePassword} className="card p-6 space-y-4">
          <div className="flex items-center gap-3 mb-1">
            <Lock className="w-5 h-5 text-primary-600" />
            <p className="font-semibold">{tx('Ndrysho fjalëkalimin', 'Change password')}</p>
          </div>
          <Input
            label={tx('Fjalëkalimi aktual', 'Current password')}
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            value={pwd.current}
            onChange={(e) => setPwd((p) => ({ ...p, current: e.target.value }))}
            trailing={<button type="button" onClick={() => setShow((s) => !s)} className="text-secondary-400" aria-label="toggle">{show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>}
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label={tx('Fjalëkalimi i ri', 'New password')} type={show ? 'text' : 'password'} autoComplete="new-password" value={pwd.next} onChange={(e) => setPwd((p) => ({ ...p, next: e.target.value }))} />
            <Input label={tx('Përsërit', 'Confirm')} type={show ? 'text' : 'password'} autoComplete="new-password" value={pwd.confirm} onChange={(e) => setPwd((p) => ({ ...p, confirm: e.target.value }))} />
          </div>
          {pwdError && <p className="text-xs text-red-600">{pwdError}</p>}
          <Button type="submit" loading={saving} disabled={!pwd.current || !pwd.next || !pwd.confirm || !!pwdError}>{tx('Ruaj fjalëkalimin', 'Save password')}</Button>
        </form>

        <div className="card p-6 border-red-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Trash2 className="w-5 h-5 text-red-500" />
              <div>
                <p className="font-semibold text-red-600">{tx('Fshi llogarinë', 'Delete account')}</p>
                <p className="text-sm text-secondary-500">{tx('Fshihen profili dhe makinat tuaja. Nuk mund të kthehet.', 'Your profile and cars are removed. This cannot be undone.')}</p>
              </div>
            </div>
            <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => { setDeleteConfirm(''); setDeleteOpen(true); }}>{tx('Fshi', 'Delete')}</Button>
          </div>
        </div>
      </div>

      <Modal isOpen={deleteOpen} onClose={() => setDeleteOpen(false)} title={tx('Fshi llogarinë?', 'Delete account?')} size="sm">
        <div className="space-y-4">
          <p className="text-sm text-secondary-600">
            {tx('Do të fshihen përgjithmonë llogaria', 'This permanently deletes the account')} <b>{user?.email}</b> {tx('dhe të gjitha makinat e listuara. Nuk mund ta fshini nëse keni rezervime të pranuara ose aktive.', 'and all listed cars. You cannot delete it while you have accepted or active bookings.')}
          </p>
          <Input label={tx(`Shkruani ${confirmWord} për të konfirmuar`, `Type ${confirmWord} to confirm`)} value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} />
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteOpen(false)}>{tx('Kthehu', 'Back')}</Button>
            <Button variant="danger" className="flex-1" loading={deleting} disabled={deleteConfirm.trim().toUpperCase() !== confirmWord} onClick={deleteAccount}>{tx('Fshi përgjithmonë', 'Delete forever')}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
