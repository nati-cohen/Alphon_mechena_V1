import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_CONFIG } from '../constants';
import {
  ArrowRightIcon,
  MailIcon,
  WhatsappIcon,
  CopyIcon,
  CheckIcon,
} from './Icons';

const TOPICS = [
  'תקלה באפליקציה',
  'עדכון פרטים באלפון',
  'הצעה לשיפור',
  'אחר',
] as const;

type Topic = (typeof TOPICS)[number];

export const ContactPage: React.FC = () => {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState<Topic>('תקלה באפליקציה');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const buildMessage = () => {
    const lines = [
      `*פנייה מאלפון מכינת בית אל*`,
      '',
      `*נושא:* ${topic}`,
      `*שם מלא:* ${fullName.trim() || 'לא צוין'}`,
      phone.trim() ? `*טלפון לחזרה:* ${phone.trim()}` : '',
      '',
      `*פירוט:*`,
      message.trim(),
    ].filter((line, idx, arr) => {
      if (line === '' && arr[idx - 1] === '') return false;
      return line !== '' || (idx > 0 && idx < arr.length - 1);
    });
    return lines.join('\n');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('אנא הזן שם מלא.');
      return;
    }
    if (!message.trim()) {
      setError('אנא פרט בקצרה את מהות הפנייה או התקלה.');
      return;
    }
    setError(null);
    const encoded = encodeURIComponent(buildMessage());
    window.open(
      `https://wa.me/${APP_CONFIG.CONTACT_WHATSAPP}?text=${encoded}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleCopy = () => {
    if (!fullName.trim() || !message.trim()) {
      setError('אנא מלא שם מלא ופירוט לפני העתקה.');
      return;
    }
    setError(null);
    const text = buildMessage();
    const onSuccess = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onSuccess).catch(() => {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        onSuccess();
      });
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      onSuccess();
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#FAF8F5] dark:bg-stone-950 text-stone-900 dark:text-stone-100 transition-colors duration-200">
      {/* סרגל עליון */}
      <header className="bg-white/90 dark:bg-stone-900/90 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800 px-4 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] pb-3.5 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <button
          onClick={() => navigate('/')}
          className="px-3 py-1.5 rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 active:scale-95 transition-all flex items-center gap-1.5 text-xs font-semibold"
          aria-label="חזרה לאלפון"
        >
          <ArrowRightIcon className="w-4 h-4" />
          <span>חזרה</span>
        </button>

        <h1 className="text-base font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
          <MailIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span>צור קשר</span>
        </h1>

        <div className="w-16" aria-hidden="true" />
      </header>

      {/* תוכן הטופס */}
      <main className="flex-1 overflow-y-auto p-4 pb-[calc(5rem+env(safe-area-inset-bottom,0px))] no-scrollbar max-w-md mx-auto w-full">
        <div className="bg-white dark:bg-stone-900 rounded-3xl p-5 border border-stone-200/80 dark:border-stone-800 shadow-sm space-y-4 text-right">
          <div>
            <h2 className="text-lg font-heading font-bold text-stone-900 dark:text-stone-100">
              נתקלת בבעיה או רוצה לעדכן פרטים?
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 leading-relaxed">
              מלא את הפרטים למטה ובלחיצה על שליחה ההודעה תיפתח מסודרת ישירות בוואטסאפ.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* בחירת נושא הפנייה */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-2">
                נושא הפנייה
              </label>
              <div className="grid grid-cols-2 gap-2">
                {TOPICS.map((item) => {
                  const selected = topic === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setTopic(item)}
                      className={`px-3 py-2 rounded-xl text-xs font-medium transition-all border active:scale-[0.98] ${
                        selected
                          ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-900 dark:border-stone-100 shadow-sm'
                          : 'bg-stone-50 dark:bg-stone-800/60 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* שם מלא */}
            <div>
              <label
                htmlFor="contact-name"
                className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                שם מלא <span className="text-amber-600">*</span>
              </label>
              <input
                id="contact-name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="לדוגמה: ישראל ישראלי"
                className="w-full bg-stone-50 dark:bg-stone-950/60 text-stone-900 dark:text-stone-100 placeholder-stone-400 dark:placeholder-stone-500 rounded-xl py-2.5 px-3.5 text-sm outline-none border border-stone-200 dark:border-stone-700 focus:border-amber-600 focus:ring-1 focus:ring-amber-600/30 transition-all text-right"
              />
            </div>

            {/* מספר טלפון */}
            <div>
              <label
                htmlFor="contact-phone"
                className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                מספר טלפון לחזרה
              </label>
              <input
                id="contact-phone"
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="050-0000000"
                className="w-full bg-stone-50 dark:bg-stone-950/60 text-stone-900 dark:text-stone-100 placeholder-stone-400 dark:placeholder-stone-500 rounded-xl py-2.5 px-3.5 text-sm font-mono outline-none border border-stone-200 dark:border-stone-700 focus:border-amber-600 focus:ring-1 focus:ring-amber-600/30 transition-all text-right"
              />
            </div>

            {/* פירוט התקלה / הפנייה */}
            <div>
              <label
                htmlFor="contact-message"
                className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
              >
                מהות התקלה או הפנייה <span className="text-amber-600">*</span>
              </label>
              <textarea
                id="contact-message"
                rows={4}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="כתוב כאן בקצרה במה מדובר..."
                className="w-full bg-stone-50 dark:bg-stone-950/60 text-stone-900 dark:text-stone-100 placeholder-stone-400 dark:placeholder-stone-500 rounded-xl py-2.5 px-3.5 text-sm outline-none border border-stone-200 dark:border-stone-700 focus:border-amber-600 focus:ring-1 focus:ring-amber-600/30 transition-all text-right resize-none leading-relaxed"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200/70 dark:border-red-900/60 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-4 rounded-xl shadow-sm active:scale-[0.98] transition-all text-sm"
              >
                <WhatsappIcon className="w-5 h-5" />
                <span>שליחה בוואטסאפ</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="w-full flex items-center justify-center gap-1.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 font-medium py-2.5 px-4 rounded-xl active:scale-[0.98] transition-all text-xs"
              >
                {copied ? (
                  <>
                    <CheckIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-600 dark:text-emerald-400">ההודעה הועתקה!</span>
                  </>
                ) : (
                  <>
                    <CopyIcon className="w-4 h-4" />
                    <span>העתקת נוסח ההודעה</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default ContactPage;
