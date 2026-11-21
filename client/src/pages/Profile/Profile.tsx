import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, ShieldCheck, Clock, XCircle, BadgeCheck, Star, Car, CalendarDays, Upload, Mail, Phone, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { userService } from '@/services/userService';
import { reviewService } from '@/services/reviewService';
import { compressImage, formatDate, getErrorMessage } from '@/lib/utils';
import { Avatar, Button, Input, Modal, StarRating } from '@/components/ui';
import { IReview } from '@/types';

export default function Profile() {
  const { tx } = useLanguage();
  const { user, updateUser } = useAuth();
  const [reviews, setReviews] = useState<IReview[]>([]);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'' | 'photo' | 'front' | 'back'>('');

  useEffect(() => {
    if (!user) return;
    reviewService.getUserReviews(user._id).then(({ data }) => setReviews(data.reviews || [])).catch(() => {});
  }, [user?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!user) return null;

  const openEdit = () => {
    setForm({ firstName: user.firstName, lastName: user.lastName, phone: user.phone || '' });
    setEditOpen(true);
  };

  const saveProfile = async () => {
    if (!form.firstName.trim() || !form.lastName.trim()) return;
    setSaving(true);
    try {
      const { data } = await userService.updateProfile({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), phone: form.phone.trim() });
      updateUser(data.user);
      toast.success(tx('Profili u përditësua', 'Profile updated'));
      setEditOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const uploadPhoto = async (file?: File) => {
    if (!file) return;
    setUploading('photo');
    try {
      const img = await compressImage(file, 400, 0.8);
      const { data } = await userService.updateProfile({ profilePhoto: img });
      updateUser(data.user);
      toast.success(tx('Fotoja u ndryshua', 'Photo updated'));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading('');
    }
  };

  const uploadLicense = async (side: 'front' | 'back', file?: File) => {
    if (!file) return;
    setUploading(side);
    try {
      const img = await compressImage(file, 1400, 0.8);
      const { data } = await userService.uploadDriverLicense(side === 'front' ? { frontImage: img } : { backImage: img });
      updateUser(data.user);
      toast.success(tx('Patenta u ngarkua. Do të verifikohet nga ekipi.', 'Licence uploaded. Our team will verify it.'));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading('');
    }
  };

  const status = user.verificationStatus;
  const statusUi = {
    verified: { icon: ShieldCheck, cls: 'bg-accent-50 text-accent-800 border-accent-100', title: tx('Llogari e verifikuar', 'Verified account'), text: tx('Pronarët e shohin që jeni të verifikuar — kërkesat tuaja pranohen më shpejt.', 'Owners see you are verified — your requests get accepted faster.') },
    pending: { icon: Clock, cls: 'bg-amber-50 text-amber-800 border-amber-100', title: tx('Verifikimi në pritje', 'Verification pending'), text: tx('Ngarkoni patentën e shoferit (para dhe mbrapa). Pronarët preferojnë klientë të verifikuar.', 'Upload your driving licence (front and back). Owners prefer verified renters.') },
    rejected: { icon: XCircle, cls: 'bg-red-50 text-red-800 border-red-100', title: tx('Verifikimi u refuzua', 'Verification rejected'), text: tx('Ngarkoni përsëri foto të qarta të patentës.', 'Please upload clear licence photos again.') },
  }[status] || null;

  return (
    <div className="min-h-screen bg-surface">
      <div className="h-40 bg-hero" />
      <div className="container-page max-w-4xl -mt-16 pb-12">
        <div className="card p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <label className="relative w-fit cursor-pointer group">
              <Avatar src={user.profilePhoto} firstName={user.firstName} lastName={user.lastName} size="xl" className="ring-4 ring-white shadow-soft-md" />
              <span className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center shadow-md group-hover:bg-primary-700">
                <Camera className="w-4 h-4" />
              </span>
              <input type="file" accept="image/*" className="hidden" disabled={!!uploading} onChange={(e) => { uploadPhoto(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-extrabold flex items-center gap-2">
                {user.firstName} {user.lastName}
                {status === 'verified' && <BadgeCheck className="w-6 h-6 text-primary-600" />}
              </h1>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-secondary-500">
                <span className="flex items-center gap-1"><Mail className="w-4 h-4" />{user.email}</span>
                {user.phone ? <span className="flex items-center gap-1"><Phone className="w-4 h-4" />{user.phone}</span> : <button onClick={openEdit} className="text-amber-700 font-semibold hover:underline">{tx('+ Shto numrin e telefonit', '+ Add phone number')}</button>}
                {user.createdAt && <span>{tx('Anëtar që nga', 'Member since')} {formatDate(user.createdAt)}</span>}
              </div>
            </div>
            <Button variant="outline" onClick={openEdit}><Pencil className="w-4 h-4" />{tx('Ndrysho', 'Edit')}</Button>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-6">
            <Link to="/dashboard" className="rounded-xl bg-secondary-50 p-4 hover:bg-secondary-100 transition-colors"><CalendarDays className="w-5 h-5 text-primary-600 mb-1" /><p className="text-sm font-semibold">{tx('Rezervimet e mia', 'My trips')}</p></Link>
            <Link to="/owner-dashboard?tab=fleet" className="rounded-xl bg-secondary-50 p-4 hover:bg-secondary-100 transition-colors"><Car className="w-5 h-5 text-primary-600 mb-1" /><p className="text-sm font-semibold">{tx('Makinat e mia', 'My cars')}</p></Link>
            <div className="rounded-xl bg-secondary-50 p-4"><Star className="w-5 h-5 text-amber-500 mb-1" /><p className="text-sm font-semibold">{reviews.length} {tx('vlerësime', 'reviews')}</p></div>
          </div>
        </div>

        {statusUi && (
          <div className={`card mt-6 p-6 border ${statusUi.cls}`}>
            <div className="flex gap-3">
              <statusUi.icon className="w-6 h-6 flex-shrink-0" />
              <div className="flex-1">
                <p className="font-bold">{statusUi.title}</p>
                <p className="text-sm opacity-80 mt-0.5">{statusUi.text}</p>
              </div>
            </div>
            {status !== 'verified' && (
              <div className="grid sm:grid-cols-2 gap-4 mt-5">
                {(['front', 'back'] as const).map((side) => {
                  const current = side === 'front' ? user.driverLicense?.frontImage : user.driverLicense?.backImage;
                  return (
                    <label key={side} className="relative aspect-[16/10] rounded-xl border-2 border-dashed border-current/20 bg-white/60 flex flex-col items-center justify-center cursor-pointer overflow-hidden hover:bg-white">
                      {current ? <img src={current} alt="" className="absolute inset-0 w-full h-full object-cover" /> : null}
                      <span className={`relative flex flex-col items-center text-sm font-semibold ${current ? 'bg-white/90 rounded-lg px-3 py-2 text-secondary-800' : ''}`}>
                        <Upload className="w-5 h-5 mb-1" />
                        {uploading === side ? tx('Duke ngarkuar…', 'Uploading…') : side === 'front' ? tx('Patenta – para', 'Licence – front') : tx('Patenta – mbrapa', 'Licence – back')}
                        {current && <span className="text-xs font-normal">{tx('Kliko për ta ndërruar', 'Click to replace')}</span>}
                      </span>
                      <input type="file" accept="image/*" className="hidden" disabled={!!uploading} onChange={(e) => { uploadLicense(side, e.target.files?.[0]); e.target.value = ''; }} />
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="card mt-6 p-6">
          <h2 className="font-bold text-lg mb-4">{tx('Vlerësimet që keni lënë', 'Reviews you wrote')}</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-secondary-500">{tx('Pas çdo qiraje të përfunduar mund të vlerësoni makinën nga "Rezervimet e mia".', 'After each completed rental you can review the car from "My trips".')}</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => {
                const v = typeof r.vehicle === 'object' ? r.vehicle : undefined;
                return (
                  <Link key={r._id} to={v ? `/vehicles/${v._id}` : '#'} className="flex gap-3 p-3 rounded-xl hover:bg-secondary-50">
                    {v?.images?.[0] && <img src={v.images[0]} alt="" className="w-16 h-12 rounded-lg object-cover" />}
                    <div className="min-w-0">
                      <p className="font-semibold text-sm">{v?.title}</p>
                      <StarRating rating={r.rating} />
                      {r.comment && <p className="text-sm text-secondary-600 mt-1 line-clamp-2">{r.comment}</p>}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title={tx('Ndrysho profilin', 'Edit profile')}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label={tx('Emri', 'First name')} value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} error={!form.firstName.trim() ? tx('I detyrueshëm', 'Required') : ''} />
            <Input label={tx('Mbiemri', 'Last name')} value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} error={!form.lastName.trim() ? tx('I detyrueshëm', 'Required') : ''} />
          </div>
          <Input label={tx('Telefoni', 'Phone')} type="tel" placeholder="+383 44 000 000" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} hint={tx('I ndahet palës tjetër vetëm pasi rezervimi të pranohet.', 'Shared with the other party only after a booking is accepted.')} />
          <Input label="Email" value={user.email} disabled hint={tx('Email-i nuk mund të ndryshohet.', 'Email cannot be changed.')} />
          <Button className="w-full" onClick={saveProfile} loading={saving} disabled={!form.firstName.trim() || !form.lastName.trim()}>{tx('Ruaj', 'Save')}</Button>
        </div>
      </Modal>
    </div>
  );
}
