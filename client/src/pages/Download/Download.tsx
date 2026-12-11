import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Monitor, Smartphone, Apple, Download as DownloadIcon, Check, Bell, Zap, WifiOff, ShieldCheck, Plus, Share } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { LogoMark } from '@/components/brand/Logo';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { APP_VERSION, DOWNLOADS, detectPlatform, Platform } from '@/lib/downloads';
import { cn } from '@/lib/utils';

type Option = {
  key: Exclude<Platform, 'other'>;
  name: string;
  detail: string;
  icon: typeof Monitor;
  url: string;
  fileName?: string;
  size?: string;
};

export default function Download() {
  const { tx } = useLanguage();
  const platform = useMemo(detectPlatform, []);
  const { canInstall, installed, install } = useInstallPrompt();

  const options: Option[] = [
    { key: 'windows', name: 'Windows', detail: tx('Windows 10 / 11 · 64-bit', 'Windows 10 / 11 · 64-bit'), icon: Monitor, url: DOWNLOADS.windows, fileName: `Rrugo-Setup-${APP_VERSION}.exe`, size: '≈ 90 MB' },
    { key: 'android', name: 'Android', detail: tx('Android 6.0 e lart', 'Android 6.0 and later'), icon: Smartphone, url: DOWNLOADS.android, fileName: `Rrugo-${APP_VERSION}.apk`, size: '≈ 4 MB' },
    { key: 'ios', name: 'iPhone / iPad', detail: 'iOS 15+', icon: Apple, url: DOWNLOADS.ios },
    { key: 'mac', name: 'macOS', detail: 'Apple Silicon & Intel', icon: Apple, url: DOWNLOADS.mac, fileName: `Rrugo-${APP_VERSION}.dmg` },
  ];
  const sorted = [...options].sort((a, b) => Number(b.key === platform) - Number(a.key === platform));
  const primary = options.find((o) => o.key === platform && o.url);

  const onInstall = async () => {
    const ok = await install();
    if (ok) toast.success(tx('Rrugo u instalua!', 'Rrugo installed!'));
  };

  const perks = [
    { icon: Zap, text: tx('Hapet menjëherë, pa shfletues', 'Opens instantly, no browser needed') },
    { icon: Bell, text: tx('Njoftime për çdo kërkesë dhe rezervim', 'Notifications for every request and booking') },
    { icon: WifiOff, text: tx('Paralajmërim kur s\'ke internet', 'Warns you when you are offline') },
    { icon: ShieldCheck, text: tx('Falas, pa reklama', 'Free, no ads') },
  ];

  return (
    <div>
      <section className="bg-hero text-white overflow-hidden">
        <div className="container-page py-14 sm:py-20 grid lg:grid-cols-2 gap-12 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <LogoMark className="w-14 h-14 mb-6" />
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-balance">
              {tx('Rrugo, tani edhe si aplikacion', 'Rrugo, now as an app')}
            </h1>
            <p className="text-white/70 mt-4 text-lg max-w-lg">
              {tx('Shkarko aplikacionin për kompjuter ose telefon dhe rezervo makinën me një prekje.', 'Download the app for your computer or phone and book a car in one tap.')}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {primary ? (
                <a href={primary.url} download={primary.fileName} className="btn-primary px-6 py-3.5 text-base">
                  <DownloadIcon className="w-5 h-5" /> {tx(`Shkarko për ${primary.name}`, `Download for ${primary.name}`)}
                </a>
              ) : (
                <a href="#platforms" className="btn-primary px-6 py-3.5 text-base">
                  <DownloadIcon className="w-5 h-5" /> {tx('Zgjidh pajisjen', 'Choose your device')}
                </a>
              )}
              {canInstall && !installed && (
                <button onClick={onInstall} className="btn-base px-6 py-3.5 text-base bg-white/10 border border-white/20 text-white hover:bg-white/20">
                  <Plus className="w-5 h-5" /> {tx('Instalo nga shfletuesi', 'Install from browser')}
                </button>
              )}
            </div>
            <p className="text-white/50 text-sm mt-4">{tx('Versioni', 'Version')} {APP_VERSION}{installed && ` · ${tx('E instaluar në këtë pajisje', 'Installed on this device')}`}</p>
          </motion.div>

          <ul className="grid sm:grid-cols-2 gap-3">
            {perks.map((p) => (
              <li key={p.text} className="flex items-center gap-3 p-4 rounded-2xl bg-white/5 border border-white/10">
                <span className="w-10 h-10 rounded-xl bg-primary-500/20 text-primary-300 flex items-center justify-center flex-shrink-0"><p.icon className="w-5 h-5" /></span>
                <span className="text-sm text-white/80">{p.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="platforms" className="container-page py-12 sm:py-16 scroll-mt-24">
        <h2 className="section-title">{tx('Të gjitha platformat', 'All platforms')}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
          {sorted.map((o) => {
            const current = o.key === platform;
            return (
              <div key={o.key} className={cn('card p-6 flex flex-col', current && 'ring-2 ring-primary-500 border-transparent')}>
                <div className="flex items-start justify-between">
                  <span className="w-12 h-12 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center"><o.icon className="w-6 h-6" /></span>
                  {current && <span className="badge-primary">{tx('Pajisja jote', 'Your device')}</span>}
                </div>
                <h3 className="font-bold text-lg mt-4">{o.name}</h3>
                <p className="text-sm text-secondary-500">{o.detail}{o.size && o.url ? ` · ${o.size}` : ''}</p>
                <div className="mt-auto pt-5">
                  {o.url ? (
                    <a href={o.url} download={o.fileName} className="btn-primary w-full">
                      <DownloadIcon className="w-4 h-4" /> {tx('Shkarko', 'Download')}
                    </a>
                  ) : (
                    <span className="btn-base w-full px-6 py-2.5 bg-secondary-100 text-secondary-500 cursor-default">{tx('Së shpejti', 'Coming soon')}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid md:grid-cols-2 gap-4 mt-10">
          <div className="card p-6">
            <h3 className="font-bold flex items-center gap-2"><Monitor className="w-5 h-5 text-primary-600" /> {tx('Si ta instalosh në Windows', 'Installing on Windows')}</h3>
            <ol className="mt-3 space-y-2 text-sm text-secondary-600">
              {[
                tx('Shkarko skedarin "Rrugo-Setup".', 'Download the "Rrugo-Setup" file.'),
                tx('Hape. Nëse Windows shfaq "Windows protected your PC", shtyp "More info" → "Run anyway".', 'Open it. If Windows shows "Windows protected your PC", click "More info" → "Run anyway".'),
                tx('Ndiq hapat — Rrugo shfaqet në Desktop dhe në menunë Start.', 'Follow the steps — Rrugo appears on your Desktop and Start menu.'),
              ].map((s, i) => (
                <li key={i} className="flex gap-2"><Check className="w-4 h-4 text-accent-600 flex-shrink-0 mt-0.5" /> {s}</li>
              ))}
            </ol>
          </div>
          <div className="card p-6">
            <h3 className="font-bold flex items-center gap-2"><Smartphone className="w-5 h-5 text-primary-600" /> {tx('Si ta instalosh në Android', 'Installing on Android')}</h3>
            <ol className="mt-3 space-y-2 text-sm text-secondary-600">
              {[
                tx('Shtyp "Shkarko" te Android dhe hape skedarin "Rrugo.apk".', 'Tap "Download" under Android and open the "Rrugo.apk" file.'),
                tx('Nëse telefoni pyet, lejo instalimin nga ky burim ("Install unknown apps").', 'If asked, allow installs from this source ("Install unknown apps").'),
                tx('Shtyp "Install" — Rrugo shfaqet me ikonën e vet në ekran.', 'Tap "Install" — Rrugo appears with its own icon.'),
              ].map((s, i) => (
                <li key={i} className="flex gap-2"><Check className="w-4 h-4 text-accent-600 flex-shrink-0 mt-0.5" /> {s}</li>
              ))}
            </ol>
            <h3 className="font-bold flex items-center gap-2 mt-6"><Apple className="w-5 h-5 text-primary-600" /> {tx('iPhone, pa shkarkim', 'iPhone, no download')}</h3>
            <ol className="mt-3 space-y-2 text-sm text-secondary-600">
              <li className="flex gap-2"><Check className="w-4 h-4 text-accent-600 flex-shrink-0 mt-0.5" /> <span>{tx('iPhone (Safari): butoni', 'iPhone (Safari): tap')} <Share className="inline w-4 h-4 -mt-0.5" /> {tx('→ "Add to Home Screen".', '→ "Add to Home Screen".')}</span></li>
              <li className="flex gap-2"><Check className="w-4 h-4 text-accent-600 flex-shrink-0 mt-0.5" /> {tx('Rrugo hapet si aplikacion, me ikonën e vet.', 'Rrugo opens like an app, with its own icon.')}</li>
            </ol>
          </div>
        </div>

        <p className="text-sm text-secondary-500 mt-8">
          {tx('Probleme me instalimin?', 'Trouble installing?')} <Link to="/help" className="text-primary-600 font-semibold hover:underline">{tx('Qendra e ndihmës', 'Help centre')}</Link>
        </p>
      </section>
    </div>
  );
}
