import { useEffect, useRef, useState } from 'react';
import { Bot, Send, User as UserIcon, Sparkles } from 'lucide-react';
import { useSim } from '../sim/engine';
import { askAssistant, type Lang } from '../sim/ai';
import { Card, SimBadge } from '../components/ui';
import type { ChatMessage } from '../types';

const SUGGESTED: Record<Lang, string[]> = {
  en: [
    'Is my water safe to drink?',
    'Why is my TDS high?',
    'What does turbidity mean?',
    'How can I detect arsenic?',
    'Should I boil this water?',
    'What should I do if water leakage is detected?',
  ],
  bn: [
    'আমার পানি কি পানীয় নিরাপদ?',
    'আমার TDS কেন বেশি?',
    'টার্বিডিটি মানে কী?',
    'আর্সেনিক কীভাবে শনাক্ত করব?',
    'এই পানি কি ফোটানো উচিত?',
    'পানির লিক ধরা পড়লে কী করব?',
  ],
};

let msgSeq = 0;

export default function Assistant() {
  const { state } = useSim();
  const [lang, setLang] = useState<Lang>('en');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome', role: 'assistant', lang: 'en', timestamp: Date.now(),
      text: "Hi! I'm AquaSense AI. I analyze your tank's SIMULATED readings and specialized test results — in English or বাংলা. Ask me anything about your water.",
    },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, typing]);

  const send = (text: string) => {
    const q = text.trim();
    if (!q || typing) return;
    setInput('');
    setMessages((m) => [...m, { id: `u${msgSeq++}`, role: 'user', text: q, lang, timestamp: Date.now() }]);
    setTyping(true);
    // simulate thinking delay
    setTimeout(() => {
      const answer = askAssistant(q, state, lang);
      setMessages((m) => [...m, { id: `a${msgSeq++}`, role: 'assistant', text: answer, lang, timestamp: Date.now() }]);
      setTyping(false);
    }, 700 + Math.random() * 600);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] max-w-3xl mx-auto animate-rise">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 flex items-center gap-2">
            <Bot className="h-7 w-7 text-aqua-600" /> AquaSense AI
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Your smart water assistant — analyzes live simulated readings.</p>
        </div>
        <div className="flex rounded-xl border border-slate-200 overflow-hidden">
          {(['en', 'bn'] as Lang[]).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              className={`px-3 py-1.5 text-xs font-bold transition ${lang === l ? 'bg-navy-800 text-white' : 'bg-white text-slate-500'}`}
            >
              {l === 'en' ? 'English' : 'বাংলা'}
            </button>
          ))}
        </div>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden">
        {/* messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m) => (
            <div key={m.id} className={`flex gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${m.role === 'user' ? 'bg-navy-700 text-white' : 'bg-gradient-to-br from-aqua-400 to-navy-600 text-white'}`}>
                {m.role === 'user' ? <UserIcon className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
              </div>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user' ? 'bg-navy-800 text-white rounded-tr-sm' : 'bg-slate-50 border border-slate-100 text-slate-700 rounded-tl-sm'
              }`}>
                {m.text}
              </div>
            </div>
          ))}
          {typing && (
            <div className="flex gap-2.5">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-aqua-400 to-navy-600 text-white flex items-center justify-center"><Sparkles className="h-4 w-4" /></div>
              <div className="bg-slate-50 border border-slate-100 rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* suggested questions */}
        {messages.length <= 2 && (
          <div className="px-4 pb-2 flex flex-wrap gap-1.5">
            {SUGGESTED[lang].map((s) => (
              <button key={s} onClick={() => send(s)} className="text-[11px] font-semibold rounded-full border border-aqua-200 bg-aqua-50/60 text-navy-800 px-3 py-1.5 hover:bg-aqua-100 transition">
                {s}
              </button>
            ))}
          </div>
        )}

        {/* input */}
        <form
          onSubmit={(e) => { e.preventDefault(); send(input); }}
          className="border-t border-slate-100 p-3 flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={lang === 'bn' ? 'আপনার প্রশ্ন লিখুন…' : 'Ask about your water…'}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-aqua-400"
          />
          <button type="submit" disabled={!input.trim() || typing} className="rounded-xl bg-gradient-to-r from-aqua-500 to-navy-700 text-white px-4 flex items-center gap-1.5 font-bold text-sm disabled:opacity-40">
            <Send className="h-4 w-4" /> Send
          </button>
        </form>
      </Card>
      <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400"><SimBadge /> AI explanations are based on simulated data — not a substitute for laboratory testing.</p>
    </div>
  );
}
