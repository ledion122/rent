import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Send, ChevronLeft, Bot, User, Calendar, Car, HelpCircle, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useFaqs } from '@/components/faq/Faq';
import { cn } from '@/lib/utils';

interface Message {
  id: string;
  text: string;
  sender: 'bot' | 'user';
  link?: { to: string; label: string };
}

const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, ' ');

const STOP = new Set(['si', 'a', 'te', 'të', 'me', 'per', 'ne', 'nje', 'dhe', 'the', 'do', 'i', 'how', 'can', 'my', 'is', 'to', 'what', 'cfare', 'une', 'jam', 'dua']);

export default function AIAssistant() {
  const { t, tx } = useLanguage();
  const navigate = useNavigate();
  const faqs = useFaqs();
  const [messages, setMessages] = useState<Message[]>([{ id: '1', text: t('ai.greeting'), sender: 'bot' }]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, typing]);

  const answer = (question: string): Omit<Message, 'id' | 'sender'> => {
    const q = normalize(question);
    if (/\b(pershendetje|tung|hello|hi|hey|mirdita)\b/.test(q)) return { text: tx('Përshëndetje! Si mund të të ndihmoj sot?', 'Hi there! How can I help you today?') };
    if (/\b(faleminderit|flm|thanks|thank)\b/.test(q)) return { text: tx('Me kënaqësi! Diçka tjetër?', 'You are welcome! Anything else?') };
    if (/\b(rezerv|book|qira|rent|makin|car)/.test(q) && /\b(gjej|kerko|find|search|dua|want)/.test(q)) {
      return { text: tx('Mund t\'i shohësh të gjitha makinat e lira sipas qytetit dhe datave.', 'You can browse every available car by city and dates.'), link: { to: '/search', label: tx('Gjej makinë', 'Find a car') } };
    }

    const words = q.split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
    let best: { score: number; i: number } = { score: 0, i: -1 };
    faqs.forEach((f, i) => {
      const hay = normalize(f.q + ' ' + f.a);
      const score = words.reduce((n, w) => n + (hay.includes(w.slice(0, Math.max(4, w.length - 2))) ? 1 : 0), 0);
      if (score > best.score) best = { score, i };
    });
    if (best.i >= 0) return { text: faqs[best.i].a, link: { to: '/help', label: tx('Më shumë pyetje', 'More questions') } };

    return {
      text: tx('Nuk e gjeta përgjigjen. Provo ta formulosh ndryshe, ose na shkruaj dhe ekipi ynë të përgjigjet brenda 24 orëve.', 'I could not find an answer. Try rephrasing, or contact us and our team will reply within 24 hours.'),
      link: { to: '/help', label: tx('Qendra e ndihmës', 'Help centre') },
    };
  };

  const send = (text: string) => {
    const clean = text.trim();
    if (!clean || typing) return;
    setMessages((prev) => [...prev, { id: crypto.randomUUID?.() ?? String(Date.now()), text: clean, sender: 'user' }]);
    setInput('');
    setTyping(true);
    setTimeout(() => {
      setMessages((prev) => [...prev, { id: String(Date.now() + 1), sender: 'bot', ...answer(clean) }]);
      setTyping(false);
    }, 650);
  };

  const quickActions = [
    { icon: Calendar, label: t('ai.booking'), q: tx('Si rezervoj një makinë?', 'How do I book a car?') },
    { icon: Car, label: t('ai.listing'), q: tx('Sa kushton listimi i makinës?', 'How much does listing cost?') },
    { icon: HelpCircle, label: t('ai.faq'), q: tx('A duhet të paguaj paraprakisht?', 'Do I need to pay upfront?') },
  ];

  return (
    <div className="flex flex-col bg-surface h-[calc(100dvh-4rem-env(safe-area-inset-top)-4rem-env(safe-area-inset-bottom))] lg:h-[calc(100dvh-4rem)]">
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-xl hover:bg-secondary-100 transition-colors" aria-label={tx('Kthehu', 'Back')}>
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-semibold leading-tight">{t('ai.title')}</h1>
            <p className="text-xs text-accent-600 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-accent-500" /> Online</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain">
        <div className="max-w-3xl mx-auto w-full px-4 py-6">
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn('flex gap-2.5 mb-4', msg.sender === 'user' && 'flex-row-reverse')}
            >
              <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0', msg.sender === 'bot' ? 'bg-primary-100' : 'bg-accent-100')}>
                {msg.sender === 'bot' ? <Bot className="w-4 h-4 text-primary-600" /> : <User className="w-4 h-4 text-accent-700" />}
              </div>
              <div className={cn('max-w-[85%] sm:max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed', msg.sender === 'bot' ? 'bg-white border border-gray-100 text-secondary-700 rounded-tl-md' : 'bg-primary-600 text-white rounded-tr-md')}>
                {msg.text}
                {msg.link && (
                  <Link to={msg.link.to} className="mt-2 flex items-center gap-1 font-semibold text-primary-600 hover:underline">
                    {msg.link.label} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </motion.div>
          ))}

          {typing && (
            <div className="flex gap-2.5 mb-4" aria-live="polite">
              <div className="w-8 h-8 rounded-xl bg-primary-100 flex items-center justify-center"><Bot className="w-4 h-4 text-primary-600" /></div>
              <div className="px-4 py-3.5 rounded-2xl rounded-tl-md bg-white border border-gray-100 flex gap-1">
                {[0, 1, 2].map((i) => <span key={i} className="w-1.5 h-1.5 rounded-full bg-secondary-300 animate-bounce" style={{ animationDelay: `${i * 120}ms` }} />)}
              </div>
            </div>
          )}

          {messages.length === 1 && (
            <div className="grid grid-cols-1 xs:grid-cols-3 gap-3 mt-4">
              {quickActions.map((a) => (
                <button
                  key={a.label}
                  onClick={() => send(a.q)}
                  className="flex xs:flex-col items-center gap-3 xs:gap-2 p-4 rounded-2xl bg-white border border-gray-100 hover:border-primary-200 hover:shadow-soft-md transition-all text-left xs:text-center"
                >
                  <a.icon className="w-6 h-6 text-primary-600 flex-shrink-0" />
                  <span className="text-xs font-medium text-secondary-600">{a.label}</span>
                </button>
              ))}
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="bg-white border-t border-gray-100"
      >
        <div className="max-w-3xl mx-auto px-4 py-3 flex gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('ai.placeholder')}
            enterKeyHint="send"
            className="flex-1 min-w-0 px-4 py-3 rounded-2xl border border-gray-200 bg-secondary-50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-sm"
          />
          <button
            type="submit"
            disabled={!input.trim() || typing}
            aria-label={tx('Dërgo', 'Send')}
            className="w-12 h-12 flex-shrink-0 rounded-2xl bg-primary-600 text-white flex items-center justify-center hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </form>
    </div>
  );
}
