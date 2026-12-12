import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Monitor, Smartphone, Apple, Download as DownloadIcon, Check, Bell, Zap, WifiOff, ShieldCheck, Plus, Share } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { LogoMark } from '@/components/brand/Logo';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { APP_VERSION, DOWNLOADS, detectPlatform, isStandalone, Platform } from '@/lib/downloads';
import { cn } from '@/lib/utils';

type Option = {
  key: Exclude<Platform, 'other'>;
  name: string;
  detail: string;
  icon: typeof Monitor;
  url: string;
  fileName?: string;
  size?: string;
  /** Second download for the same platform (Intel Mac). */
  alt?: { label: string; url: string };
  /** Installed without a file: the button jumps to the install guide instead. */
  guide?: string;
};

export default function Download() {
  const { tx } = useLanguage();
  const platform = useMemo(detectPlatform, []);
  const { canInstall, installed: promptInstalled, install } = useInstallPrompt();
  const installed = promptInstalled || isStandalone();

  const options: Option[] = [
    { key: 'windows', name: 'Windows', detail: tx('Windows 10 / 11 · 64-bit', 'Windows 10 / 11 · 64-bit'), icon: Monitor, url: DOWNLOADS.windows, fileName: `Rrugo-Setup-${APP_VERSION}.exe`, size: '≈ 90 MB' },
    { key: 'android', name: 'Android', detail: tx('Android 6.0 e lart', 'Android 6.0 and later'), icon: Smartphone, url: DOWNLOADS.android, fileName: `Rrugo-${APP_VERSION}.apk`, size: '≈ 4 MB' },
    { key: 'ios', name: 'iPhone / iPad', detail: tx('iOS 15 e lart · pa App Store', 'iOS 15 and later · no App Store'), icon: Apple, url: DOWNLOADS.ios, guide: DOWNLOADS.ios ? undefined : '#install-iphone' },
    { key: 'mac', name: 'macOS', detail: tx('Apple Silicon (M1–M4) dhe Intel', 'Apple Silicon (M1–M4) and Intel'), icon: Apple, url: DOWNLOADS.mac, fileName: 'Rrugo-mac-arm64.dmg', size: '≈ 100 MB', alt: { label: tx('Mac me Intel', 'Intel Mac'), url: DOWNLOADS.macIntel } },
  ];
  const sorted = [...options].sort((a, b) => Number(b.key === platform) - Number(a.key === platform));
  const primary = options.find((o) => o.key === platform && (o.url || o.guide));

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
              {primary?.guide ? (
                <a href={primary.guide} className="btn-primary px-6 py-3.5 text-base">
                  <Plus className="w-5 h-5" /> {tx('Instalo në iPhone', 'Install on iPhone')}
                </a>
              ) : primary ? (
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
            {primary?.alt && (
              <p className="text-white/70 text-sm mt-4">
                {tx('Ke Mac me Intel?', 'Have an Intel Mac?')} <a href={primary.alt.url} className="underline font-semibold text-white">{tx('Shkarko këtë version', 'Download this version')}</a>
              </p>
            )}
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
                <div className="mt-auto pt-5 space-y-2">
                  {o.guide ? (
                    current && installed ? (
                      <span className="btn-base w-full px-6 py-2.5 bg-accent-50 text-accent-700 cursor-default"><Check className="w-4 h-4" /> {tx('E instaluar', 'Installed')}</span>
                    ) : (
                      <a href={o.guide} className="btn-primary w-full"><Plus className="w-4 h-4" /> {tx('Instalo', 'Install')}</a>
                    )
                  ) : o.url ? (
                    <>
                      <a href={o.url} download={o.fileName} className="btn-primary w-full">
                        <DownloadIcon className="w-4 h-4" /> {o.alt ? 'Apple Silicon' : tx('Shkarko', 'Download')}
                      </a>
                      {o.alt && (
                        <a href={o.alt.url} className="btn-outline w-full">
                          <DownloadIcon className="w-4 h-4" /> {o.alt.label}
                        </a>
                      )}
                    </>
                  ) : (
                    <span className="btn-base w-full px-6 py-2.5 bg-secondary-100 text-secondary-500 cursor-default">{tx('Së shpejti', 'Coming soon')}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid md:grid-cols-2 gap-4 mt-10">
          <Guide id="install-windows" icon={Monitor} title={tx('Si ta instalosh në Windows', 'Installing on Windows')} steps={[
            tx('Shkarko skedarin "Rrugo-Setup".', 'Download the "Rrugo-Setup" file.'),
            tx('Hape. Nëse Windows shfaq "Windows protected your PC", shtyp "More info" → "Run anyway".', 'Open it. If Windows shows "Windows protected your PC", click "More info" → "Run anyway".'),
            tx('Ndiq hapat — Rrugo shfaqet në Desktop dhe në menunë Start.', 'Follow the steps — Rrugo appears on your Desktop and Start menu.'),
          ]} />
          <Guide id="install-mac" icon={Apple} title={tx('Si ta instalosh në Mac', 'Installing on Mac')} steps={[
            tx('Shkarko versionin për Mac-un tënd: Apple Silicon (M1–M4) ose Intel. Nuk e di? Menuja Apple → "About This Mac" → "Chip".', 'Download the version for your Mac: Apple Silicon (M1–M4) or Intel. Not sure? Apple menu → "About This Mac" → "Chip".'),
            tx('Hape skedarin .dmg dhe tërhiq Rrugo te dosja "Applications".', 'Open the .dmg file and drag Rrugo into the "Applications" folder.'),
            tx('Herën e parë: kliko me të djathtën mbi Rrugo → "Open". Nëse macOS e bllokon, hap System Settings → Privacy & Security → "Open Anyway".', 'First time: right-click Rrugo → "Open". If macOS blocks it, go to System Settings → Privacy & Security → "Open Anyway".'),
          ]} />
          <Guide id="install-android" icon={Smartphone} title={tx('Si ta instalosh në Android', 'Installing on Android')} steps={[
            tx('Shtyp "Shkarko" te Android dhe hape skedarin "Rrugo.apk".', 'Tap "Download" under Android and open the "Rrugo.apk" file.'),
            tx('Nëse telefoni pyet, lejo instalimin nga ky burim ("Install unknown apps").', 'If asked, allow installs from this source ("Install unknown apps").'),
            tx('Shtyp "Install" — Rrugo shfaqet me ikonën e vet në ekran.', 'Tap "Install" — Rrugo appears with its own icon.'),
          ]} />
          <Guide id="install-iphone" icon={Apple} highlight={platform === 'ios'} title={tx('Si ta instalosh në iPhone / iPad', 'Installing on iPhone / iPad')} steps={[
            tx('Hape këtë faqe në Safari (rent-zddo.vercel.app).', 'Open this page in Safari (rent-zddo.vercel.app).'),
            <span key="share">{tx('Shtyp butonin Share', 'Tap the Share button')} <Share className="inline w-4 h-4 -mt-0.5" /> {tx('poshtë në ekran.', 'at the bottom of the screen.')}</span>,
            <span key="add">{tx('Zgjidh', 'Choose')} <Plus className="inline w-4 h-4 -mt-0.5" /> <b>"Add to Home Screen"</b> {tx('dhe shtyp "Add".', 'and tap "Add".')}</span>,
            tx('Rrugo shfaqet në ekran me ikonën e vet dhe hapet si aplikacion, në ekran të plotë.', 'Rrugo appears on your home screen with its own icon and opens full screen, like an app.'),
          ]} />
        </div>

        <p className="text-sm text-secondary-500 mt-8">
          {tx('Probleme me instalimin?', 'Trouble installing?')} <Link to="/help" className="text-primary-600 font-semibold hover:underline">{tx('Qendra e ndihmës', 'Help centre')}</Link>
        </p>
      </section>
    </div>
  );
}

function Guide({ id, icon: Icon, title, steps, highlight }: { id: string; icon: typeof Monitor; title: string; steps: React.ReactNode[]; highlight?: boolean }) {
  return (
    <div id={id} className={cn('card p-6 scroll-mt-24', highlight && 'ring-2 ring-primary-500 border-transparent')}>
      <h3 className="font-bold flex items-center gap-2"><Icon className="w-5 h-5 text-primary-600" /> {title}</h3>
      <ol className="mt-3 space-y-2 text-sm text-secondary-600">
        {steps.map((step, i) => (
          <li key={i} className="flex gap-2"><span className="w-5 h-5 rounded-full bg-primary-50 text-primary-700 text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span> <span>{step}</span></li>
        ))}
      </ol>
    </div>
  );
}
