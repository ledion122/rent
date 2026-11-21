import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Check, Upload, X, Car, MapPin, Euro, Image as ImageIcon, FileText, Crosshair, Star, Loader2 } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import toast from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { vehicleService } from '@/services/vehicleService';
import { Button, Input, LoadingSpinner } from '@/components/ui';
import { FEATURES, fuelLabel, transmissionLabel } from '@/components/vehicle/labels';
import { calculatePrice, cn, compressImage, formatPrice, getErrorMessage, KOSOVO_CITIES } from '@/lib/utils';
import '@/components/map/KosovoMap';

const MAX_PHOTOS = 8;
const CATEGORIES = ['economy', 'compact', 'mid-size', 'suv', 'luxury', 'van', 'truck'];

interface FormState {
  title: string; brand: string; model: string; year: string; category: string;
  transmission: string; fuelType: string; seats: string; doors: string; mileage: string; features: string[];
  location: string; lat: string; lng: string;
  images: string[];
  dailyPrice: string; weeklyDiscount: string; monthlyDiscount: string;
  description: string; fuelPolicy: string;
}

const EMPTY: FormState = {
  title: '', brand: '', model: '', year: String(new Date().getFullYear()), category: '',
  transmission: '', fuelType: '', seats: '5', doors: '4', mileage: '', features: [],
  location: '', lat: '', lng: '',
  images: [],
  dailyPrice: '', weeklyDiscount: '0', monthlyDiscount: '0',
  description: '', fuelPolicy: '',
};

function MapClick({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => { map.setView([lat, lng], Math.max(map.getZoom(), 12)); }, [lat, lng, map]);
  return null;
}

export default function VehicleListing() {
  const { id } = useParams();
  const isEdit = !!id;
  const { t, tx } = useLanguage();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [titleTouched, setTitleTouched] = useState(false);

  useEffect(() => {
    if (!id) return;
    vehicleService
      .getById(id)
      .then(({ data }) => {
        const v = data.vehicle;
        setForm({
          title: v.title || '', brand: v.brand || '', model: v.model || '', year: String(v.year || ''), category: v.category || '',
          transmission: v.transmission || '', fuelType: v.fuelType || '', seats: String(v.seats || 5), doors: String(v.doors || 4),
          mileage: v.mileage ? String(v.mileage) : '', features: v.features || [],
          location: v.location || '', lat: v.coordinates?.lat ? String(v.coordinates.lat) : '', lng: v.coordinates?.lng ? String(v.coordinates.lng) : '',
          images: v.images || [],
          dailyPrice: String(v.dailyPrice || ''), weeklyDiscount: String(v.weeklyDiscount || 0), monthlyDiscount: String(v.monthlyDiscount || 0),
          description: v.description || '', fuelPolicy: v.fuelPolicy || '',
        });
      })
      .catch((err) => {
        toast.error(getErrorMessage(err));
        navigate('/owner-dashboard');
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const update = <K extends keyof FormState>(field: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [field]: value }));

  // Suggest a title from brand/model/year until the owner types their own.
  useEffect(() => {
    if (isEdit || titleTouched) return;
    const auto = [form.brand, form.model, form.year].filter(Boolean).join(' ');
    setForm((prev) => ({ ...prev, title: auto }));
  }, [form.brand, form.model, form.year, isEdit, titleTouched]);

  const steps = [
    { id: 1, title: tx('Makina', 'Car'), icon: Car },
    { id: 2, title: tx('Detajet', 'Details'), icon: FileText },
    { id: 3, title: tx('Vendi', 'Location'), icon: MapPin },
    { id: 4, title: tx('Fotot', 'Photos'), icon: ImageIcon },
    { id: 5, title: tx('Çmimi', 'Price'), icon: Euro },
    { id: 6, title: tx('Publiko', 'Publish'), icon: Check },
  ];

  const currentYear = new Date().getFullYear();
  const errors: Record<number, Record<string, string>> = {
    1: {
      ...(!form.brand.trim() && { brand: tx('Shkruani markën', 'Enter the brand') }),
      ...(!form.model.trim() && { model: tx('Shkruani modelin', 'Enter the model') }),
      ...((Number(form.year) < 1980 || Number(form.year) > currentYear + 1) && { year: tx('Vit i pavlefshëm', 'Invalid year') }),
      ...(!form.category && { category: tx('Zgjidhni kategorinë', 'Choose a category') }),
      ...(!form.title.trim() && { title: tx('Shkruani titullin', 'Enter a title') }),
    },
    2: {
      ...(!form.transmission && { transmission: tx('Zgjidhni transmisionin', 'Choose transmission') }),
      ...(!form.fuelType && { fuelType: tx('Zgjidhni karburantin', 'Choose fuel type') }),
      ...((Number(form.seats) < 1 || Number(form.seats) > 60) && { seats: tx('Numër i pavlefshëm', 'Invalid number') }),
      ...((Number(form.doors) < 1 || Number(form.doors) > 10) && { doors: tx('Numër i pavlefshëm', 'Invalid number') }),
    },
    3: { ...(!form.location.trim() && { location: tx('Zgjidhni qytetin', 'Choose a city') }) },
    4: { ...(form.images.length === 0 && { images: tx('Shtoni të paktën një foto', 'Add at least one photo') }) },
    5: {
      ...(!(Number(form.dailyPrice) > 0) && { dailyPrice: tx('Vendosni çmimin ditor', 'Set a daily price') }),
      ...((Number(form.weeklyDiscount) < 0 || Number(form.weeklyDiscount) > 90) && { weeklyDiscount: '0–90%' }),
      ...((Number(form.monthlyDiscount) < 0 || Number(form.monthlyDiscount) > 90) && { monthlyDiscount: '0–90%' }),
    },
  };
  const err = (field: string) => (showErrors ? errors[step]?.[field] : undefined);

  const next = () => {
    if (Object.keys(errors[step] || {}).length) {
      setShowErrors(true);
      toast.error(tx('Plotësoni fushat e shënuara', 'Please complete the highlighted fields'));
      return;
    }
    setShowErrors(false);
    setStep((s) => Math.min(s + 1, 6));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = MAX_PHOTOS - form.images.length;
    const chosen = Array.from(files).slice(0, room);
    if (files.length > room) toast(tx(`Maksimumi ${MAX_PHOTOS} foto`, `Maximum ${MAX_PHOTOS} photos`));
    setUploading(true);
    try {
      const compressed = await Promise.all(chosen.map((f) => compressImage(f)));
      setForm((prev) => ({ ...prev, images: [...prev.images, ...compressed].slice(0, MAX_PHOTOS) }));
    } catch (e) {
      toast.error(getErrorMessage(e, tx('Disa foto nuk u ngarkuan', 'Some photos could not be added')));
    } finally {
      setUploading(false);
    }
  };

  const makeCover = (i: number) => setForm((prev) => ({ ...prev, images: [prev.images[i], ...prev.images.filter((_, j) => j !== i)] }));

  const pickCity = (name: string) => {
    const city = KOSOVO_CITIES.find((c) => c.name === name);
    setForm((prev) => ({ ...prev, location: name, ...(city && { lat: String(city.lat), lng: String(city.lng) }) }));
  };

  const submit = async () => {
    const firstInvalid = [1, 2, 3, 4, 5].find((s) => Object.keys(errors[s]).length);
    if (firstInvalid) {
      setStep(firstInvalid);
      setShowErrors(true);
      return;
    }
    setSubmitting(true);
    const city = KOSOVO_CITIES.find((c) => c.name === form.location);
    const payload = {
      title: form.title.trim(), brand: form.brand.trim(), model: form.model.trim(), year: Number(form.year), category: form.category,
      transmission: form.transmission, fuelType: form.fuelType, seats: Number(form.seats), doors: Number(form.doors),
      mileage: form.mileage ? Number(form.mileage) : undefined, features: form.features,
      location: form.location.trim(),
      coordinates: {
        lat: Number(form.lat) || city?.lat || 42.6629,
        lng: Number(form.lng) || city?.lng || 21.1655,
      },
      images: form.images,
      dailyPrice: Number(form.dailyPrice), weeklyDiscount: Number(form.weeklyDiscount) || 0, monthlyDiscount: Number(form.monthlyDiscount) || 0,
      description: form.description.trim(), fuelPolicy: form.fuelPolicy.trim(),
    };
    try {
      const { data } = isEdit ? await vehicleService.update(id!, payload) : await vehicleService.create(payload);
      toast.success(isEdit ? tx('Ndryshimet u ruajtën', 'Changes saved') : tx('Makina u publikua!', 'Your car is live!'));
      navigate(isEdit ? `/vehicles/${data.vehicle._id}` : '/owner-dashboard?tab=fleet');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="min-h-[60vh] flex items-center justify-center"><LoadingSpinner size="lg" /></div>;

  const price = Number(form.dailyPrice) || 0;
  const example7 = calculatePrice({ dailyPrice: price, weeklyDiscount: Number(form.weeklyDiscount), monthlyDiscount: Number(form.monthlyDiscount) }, '2025-01-01', '2025-01-08');
  const lat = Number(form.lat) || 42.6026;
  const lng = Number(form.lng) || 20.9029;

  const choice = (active: boolean) => cn('p-3 rounded-xl border-2 text-sm font-semibold transition-all text-center', active ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-secondary-600 hover:border-gray-300');

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-3 gap-4">
              <Input label={tx('Marka *', 'Brand *')} placeholder="Volkswagen" value={form.brand} onChange={(e) => update('brand', e.target.value)} error={err('brand')} />
              <Input label={tx('Modeli *', 'Model *')} placeholder="Golf 7" value={form.model} onChange={(e) => update('model', e.target.value)} error={err('model')} />
              <Input label={tx('Viti *', 'Year *')} type="number" inputMode="numeric" value={form.year} onChange={(e) => update('year', e.target.value)} error={err('year')} />
            </div>
            <div>
              <p className="label">{tx('Kategoria *', 'Category *')}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CATEGORIES.map((c) => (
                  <button key={c} type="button" onClick={() => update('category', c)} className={choice(form.category === c)}>{t(`category.${c}` as never)}</button>
                ))}
              </div>
              {err('category') && <p className="text-xs text-red-600 mt-1">{err('category')}</p>}
            </div>
            <Input label={tx('Titulli i listimit *', 'Listing title *')} placeholder="VW Golf 7 2019 – Automatik, ekonomik" value={form.title} onChange={(e) => { setTitleTouched(true); update('title', e.target.value); }} error={err('title')} hint={tx('Kjo shfaqet në kërkim. Përmendni çfarë e bën makinën të veçantë.', 'Shown in search. Mention what makes it special.')} />
          </div>
        );
      case 2:
        return (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-5">
              <div>
                <p className="label">{tx('Transmisioni *', 'Transmission *')}</p>
                <div className="grid grid-cols-2 gap-2">
                  {['manual', 'automatic'].map((v) => <button key={v} type="button" onClick={() => update('transmission', v)} className={choice(form.transmission === v)}>{transmissionLabel(v, tx)}</button>)}
                </div>
                {err('transmission') && <p className="text-xs text-red-600 mt-1">{err('transmission')}</p>}
              </div>
              <div>
                <p className="label">{tx('Karburanti *', 'Fuel *')}</p>
                <div className="grid grid-cols-2 gap-2">
                  {['petrol', 'diesel', 'hybrid', 'electric'].map((v) => <button key={v} type="button" onClick={() => update('fuelType', v)} className={choice(form.fuelType === v)}>{fuelLabel(v, tx)}</button>)}
                </div>
                {err('fuelType') && <p className="text-xs text-red-600 mt-1">{err('fuelType')}</p>}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Input label={tx('Ulëse', 'Seats')} type="number" min={1} value={form.seats} onChange={(e) => update('seats', e.target.value)} error={err('seats')} />
              <Input label={tx('Dyer', 'Doors')} type="number" min={1} value={form.doors} onChange={(e) => update('doors', e.target.value)} error={err('doors')} />
              <Input label="Km" type="number" min={0} placeholder="120000" value={form.mileage} onChange={(e) => update('mileage', e.target.value)} />
            </div>
            <div>
              <p className="label">{tx('Pajisjet', 'Features')}</p>
              <div className="flex flex-wrap gap-2">
                {FEATURES.map((f) => {
                  const on = form.features.includes(f.value);
                  return (
                    <button key={f.value} type="button" onClick={() => update('features', on ? form.features.filter((x) => x !== f.value) : [...form.features, f.value])} className={on ? 'chip-on' : 'chip-off'}>
                      {on && <Check className="w-3.5 h-3.5" />}{tx(f.sq, f.en)}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="desc">{tx('Përshkrimi', 'Description')}</label>
              <textarea id="desc" className="input-field min-h-[110px] resize-y" maxLength={2000} placeholder={tx('Gjendja e makinës, konsumi, rregulla të veçanta…', 'Condition, fuel consumption, special rules…')} value={form.description} onChange={(e) => update('description', e.target.value)} />
            </div>
            <Input label={tx('Politika e karburantit', 'Fuel policy')} placeholder={tx('P.sh. Merret plot, kthehet plot', 'E.g. Full to full')} value={form.fuelPolicy} onChange={(e) => update('fuelPolicy', e.target.value)} />
          </div>
        );
      case 3:
        return (
          <div className="space-y-5">
            <div>
              <p className="label">{tx('Ku e merr klienti makinën? *', 'Where is the car picked up? *')}</p>
              <div className="flex flex-wrap gap-2">
                {KOSOVO_CITIES.map((c) => <button key={c.name} type="button" onClick={() => pickCity(c.name)} className={form.location === c.name ? 'chip-on' : 'chip-off'}>{c.name}</button>)}
              </div>
            </div>
            <Input label={tx('Ose shkruani vendin', 'Or type the place')} placeholder={tx('P.sh. Fushë Kosovë', 'E.g. Fushë Kosovë')} value={form.location} onChange={(e) => update('location', e.target.value)} icon={<MapPin className="w-4 h-4" />} error={err('location')} />
            <div>
              <p className="text-xs text-secondary-500 flex items-center gap-1.5 mb-2"><Crosshair className="w-3.5 h-3.5" />{tx('Klikoni në hartë për pikën e saktë të marrjes (opsionale).', 'Click the map to set the exact pick-up point (optional).')}</p>
              <div className="h-72 rounded-2xl overflow-hidden border border-gray-200 isolate">
                <MapContainer center={[lat, lng]} zoom={form.lat ? 12 : 8} style={{ height: '100%', width: '100%' }}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
                  <MapClick onPick={(la, ln) => setForm((p) => ({ ...p, lat: la.toFixed(6), lng: ln.toFixed(6) }))} />
                  {form.lat && form.lng && <><Marker position={[lat, lng]} /><Recenter lat={lat} lng={lng} /></>}
                </MapContainer>
              </div>
            </div>
          </div>
        );
      case 4:
        return (
          <div className="space-y-4">
            <p className="text-sm text-secondary-500">{tx('Makinat me 4+ foto të qarta marrin shumë më tepër kërkesa. Fotografoni nga jashtë dhe brenda, në dritë ditore.', 'Cars with 4+ clear photos get far more requests. Shoot outside and inside, in daylight.')}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {form.images.map((img, i) => (
                <div key={i} className="relative aspect-[4/3] rounded-xl overflow-hidden bg-secondary-100 group">
                  <img src={img} alt="" className="w-full h-full object-cover" />
                  {i === 0 ? (
                    <span className="absolute bottom-2 left-2 badge bg-white/90 text-secondary-800"><Star className="w-3 h-3 fill-amber-400 text-amber-400" />{tx('Kopertina', 'Cover')}</span>
                  ) : (
                    <button type="button" onClick={() => makeCover(i)} className="absolute bottom-2 left-2 badge bg-white/90 text-secondary-700 opacity-0 group-hover:opacity-100 transition-opacity">{tx('Bëje kopertinë', 'Make cover')}</button>
                  )}
                  <button type="button" onClick={() => update('images', form.images.filter((_, j) => j !== i))} aria-label={tx('Hiq', 'Remove')} className="absolute top-2 right-2 w-7 h-7 rounded-full bg-secondary-900/70 text-white flex items-center justify-center hover:bg-red-600"><X className="w-4 h-4" /></button>
                </div>
              ))}
              {form.images.length < MAX_PHOTOS && (
                <label className={cn('aspect-[4/3] rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-colors bg-secondary-50 hover:border-primary-400', err('images') ? 'border-red-300' : 'border-gray-200')}>
                  {uploading ? <Loader2 className="w-7 h-7 text-primary-500 animate-spin" /> : <Upload className="w-7 h-7 text-secondary-400" />}
                  <span className="text-xs font-semibold text-secondary-500 mt-2">{tx('Shto foto', 'Add photos')}</span>
                  <span className="text-[11px] text-secondary-400">{form.images.length}/{MAX_PHOTOS}</span>
                  <input type="file" accept="image/*" multiple className="hidden" disabled={uploading} onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }} />
                </label>
              )}
            </div>
            {err('images') && <p className="text-xs text-red-600">{err('images')}</p>}
          </div>
        );
      case 5:
        return (
          <div className="space-y-5">
            <Input label={tx('Çmimi për ditë (€) *', 'Price per day (€) *')} type="number" min={1} inputMode="decimal" placeholder="35" value={form.dailyPrice} onChange={(e) => update('dailyPrice', e.target.value)} icon={<Euro className="w-4 h-4" />} error={err('dailyPrice')} hint={tx('Në Kosovë, makinat ekonomike zakonisht 20–35€, SUV 45–80€ në ditë.', 'In Kosovo, economy cars typically €20–35, SUVs €45–80 per day.')} />
            <div className="grid grid-cols-2 gap-4">
              <Input label={tx('Zbritje 7+ ditë (%)', '7+ day discount (%)')} type="number" min={0} max={90} value={form.weeklyDiscount} onChange={(e) => update('weeklyDiscount', e.target.value)} error={err('weeklyDiscount')} />
              <Input label={tx('Zbritje 30+ ditë (%)', '30+ day discount (%)')} type="number" min={0} max={90} value={form.monthlyDiscount} onChange={(e) => update('monthlyDiscount', e.target.value)} error={err('monthlyDiscount')} />
            </div>
            {price > 0 && (
              <div className="rounded-2xl bg-accent-50 border border-accent-100 p-4 text-sm text-accent-900">
                <p className="font-bold">{tx('Shembull fitimi', 'Earnings example')}</p>
                <p className="mt-1">{tx('Një qira 7-ditore', 'A 7-day rental')}: <b>{formatPrice(example7.total)}</b>{example7.discount > 0 && ` (${tx('pas zbritjes', 'after discount')} ${example7.discountPercent}%)`}</p>
              </div>
            )}
          </div>
        );
      default:
        return (
          <div className="space-y-5">
            <div className="flex gap-4">
              <img src={form.images[0]} alt="" className="w-32 h-24 rounded-xl object-cover bg-secondary-100" />
              <div>
                <p className="font-bold text-lg">{form.title}</p>
                <p className="text-sm text-secondary-500">{form.brand} {form.model} · {form.year} · {t(`category.${form.category}` as never)}</p>
                <p className="text-sm text-secondary-500">{transmissionLabel(form.transmission, tx)} · {fuelLabel(form.fuelType, tx)} · {form.seats} {tx('ulëse', 'seats')}</p>
                <p className="text-sm text-secondary-500 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{form.location}</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-secondary-50 p-3"><p className="text-xs text-secondary-500">{tx('Për ditë', 'Per day')}</p><p className="font-bold">{formatPrice(price)}</p></div>
              <div className="rounded-xl bg-secondary-50 p-3"><p className="text-xs text-secondary-500">7+ {tx('ditë', 'days')}</p><p className="font-bold">-{Number(form.weeklyDiscount) || 0}%</p></div>
              <div className="rounded-xl bg-secondary-50 p-3"><p className="text-xs text-secondary-500">{tx('Foto', 'Photos')}</p><p className="font-bold">{form.images.length}</p></div>
            </div>
            <p className="text-sm text-secondary-500 bg-primary-50 rounded-xl p-3">
              {isEdit
                ? tx('Ndryshimet shfaqen menjëherë. Rezervimet ekzistuese mbajnë çmimin me të cilin u bënë.', 'Changes apply immediately. Existing bookings keep their original price.')
                : tx('Pas publikimit, makina shfaqet në kërkim. Do të merrni njoftim për çdo kërkesë dhe ju vendosni nëse e pranoni.', 'Once published, your car appears in search. You get notified for every request and decide whether to accept.')}
            </p>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-surface py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <Link to={isEdit ? `/vehicles/${id}` : '/owner-dashboard'} className="btn-ghost px-2 -ml-2 mb-3"><ChevronLeft className="w-4 h-4" />{tx('Kthehu', 'Back')}</Link>
        <h1 className="text-3xl font-extrabold tracking-tight">{isEdit ? tx('Ndrysho listimin', 'Edit listing') : tx('Jep makinën me qira', 'List your car')}</h1>
        <p className="text-secondary-500 mt-1 mb-6">{tx(`Hapi ${step} nga 6 · ${steps[step - 1].title}`, `Step ${step} of 6 · ${steps[step - 1].title}`)}</p>

        <div className="flex gap-1.5 mb-6" aria-hidden>
          {steps.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => (s.id < step || isEdit) && setStep(s.id)}
              className={cn('h-1.5 flex-1 rounded-full transition-colors', s.id <= step ? 'bg-primary-600' : 'bg-secondary-200', (s.id < step || isEdit) && 'cursor-pointer')}
              title={s.title}
            />
          ))}
        </div>

        <div className="card p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            {(() => { const Icon = steps[step - 1].icon; return <span className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center"><Icon className="w-5 h-5" /></span>; })()}
            <h2 className="text-xl font-bold">{steps[step - 1].title}</h2>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }}>
              {renderStep()}
            </motion.div>
          </AnimatePresence>

          <div className="flex justify-between gap-3 mt-8 pt-6 border-t border-gray-100">
            <Button variant="outline" onClick={() => { setShowErrors(false); setStep((s) => Math.max(s - 1, 1)); }} disabled={step === 1}>
              <ChevronLeft className="w-4 h-4" /> {tx('Prapa', 'Back')}
            </Button>
            {step < 6 ? (
              <div className="flex gap-2">
                {isEdit && <Button variant="ghost" onClick={submit} loading={submitting}>{tx('Ruaj tani', 'Save now')}</Button>}
                <Button onClick={next}>{tx('Vazhdo', 'Continue')} <ChevronRight className="w-4 h-4" /></Button>
              </div>
            ) : (
              <Button variant="success" onClick={submit} loading={submitting}>
                <Check className="w-4 h-4" /> {isEdit ? tx('Ruaj ndryshimet', 'Save changes') : tx('Publiko makinën', 'Publish car')}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
