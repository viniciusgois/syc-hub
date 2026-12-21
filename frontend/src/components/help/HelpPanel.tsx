import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, HelpCircle, ListChecks, Loader2, MessageCircle, Plus, Send, X } from 'lucide-react';
import { useCompany } from '../../context/CompanyContext';
import { api, errorMessage } from '../../lib/api';
import { helpSuggestions } from '../../lib/help';
import { HelpText } from './HelpText';
import { HelpQuestions } from './HelpQuestions';

interface HelpConfig {
  enabled: boolean;
  whatsapp: string | null;
  /** Equipe SYC: vê as perguntas dos usuários */
  team: boolean;
}

interface Message {
  question: string;
  answer?: string;
  answered?: boolean;
  error?: string;
}

const MAX = 1000;

/**
 * Ajuda com IA: o usuário pergunta como fazer algo e recebe o passo a passo (manual em backend/src/help/manual.ts).
 * Fica ao lado do sistema, sem cobrir a tela. Continua montado quando fechado, para não perder a conversa.
 */
export const HelpPanel: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { activeModule, currentCompany } = useCompany();
  const [config, setConfig] = useState<HelpConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState(newId);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [showQuestions, setShowQuestions] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastRef = useRef<HTMLDivElement>(null);
  const conversationRef = useRef(conversationId);
  conversationRef.current = conversationId;

  useEffect(() => {
    if (!open || config) return;
    setConfigError(null);
    api.get<HelpConfig>('/help/config').then(setConfig).catch((err) => setConfigError(errorMessage(err)));
  }, [open, config]);

  useEffect(() => {
    if (open && !showQuestions) inputRef.current?.focus();
  }, [open, showQuestions]);

  // Mostra a última pergunta no topo: a resposta é lida do começo
  useEffect(() => {
    lastRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [messages]);

  const ask = async (raw: string, replaceLast = false) => {
    const question = raw.trim();
    if (question.length < 3 || busy) return;
    const conversation = conversationId;
    setText('');
    setBusy(true);
    setMessages((m) => [...(replaceLast ? m.slice(0, -1) : m), { question }]);
    let result: Partial<Message>;
    try {
      result = await api.post<{ answer: string; answered: boolean }>('/help/ask', { companyId: currentCompany.id, conversationId: conversation, screen: activeModule, question });
    } catch (err) {
      result = { error: errorMessage(err) };
    }
    setBusy(false);
    // Se começou outra conversa enquanto esperava, a resposta antiga é ignorada
    if (conversationRef.current === conversation) setMessages((m) => m.map((x, i) => (i === m.length - 1 ? { ...x, ...result } : x)));
  };

  const restart = () => {
    setConversationId(newId());
    setMessages([]);
    inputRef.current?.focus();
  };

  if (!open) return null;

  const whatsappLink = (question: string) =>
    config?.whatsapp && `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(`Olá! Preciso de ajuda no SYC Hub: ${question}`)}`;

  return (
    <aside
      aria-label="Ajuda"
      // Esc e atalhos digitados aqui não fecham a janela aberta no sistema
      onKeyDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[70] md:static md:z-20 w-full md:w-[380px] h-screen shrink-0 bg-white border-l border-slate-200 flex flex-col text-slate-800 print:hidden"
    >
      <div className="h-14 px-4 border-b border-slate-200 flex items-center gap-2 shrink-0">
        {showQuestions ? (
          <button type="button" onClick={() => setShowQuestions(false)} aria-label="Voltar para a ajuda" className="p-1.5 -ml-1.5 rounded text-slate-500 hover:bg-slate-100">
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : (
          <HelpCircle className="w-5 h-5 text-nibo-blue" />
        )}
        <h2 className="flex-1 text-base font-medium text-slate-700">{showQuestions ? 'Perguntas dos usuários' : 'Ajuda'}</h2>
        {!showQuestions && messages.length > 0 && (
          <button type="button" onClick={restart} title="Começar nova conversa" className="px-2 py-1 rounded text-xs text-nibo-blue hover:bg-slate-100 flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Nova conversa
          </button>
        )}
        {!showQuestions && config?.team && (
          <button type="button" onClick={() => setShowQuestions(true)} title="Perguntas dos usuários (equipe SYC)" aria-label="Perguntas dos usuários" className="p-1.5 rounded text-slate-500 hover:bg-slate-100">
            <ListChecks className="w-4 h-4" />
          </button>
        )}
        <button type="button" onClick={onClose} aria-label="Fechar ajuda" className="p-1.5 -mr-1.5 rounded text-slate-500 hover:bg-slate-100">
          <X className="w-5 h-5" />
        </button>
      </div>

      {showQuestions ? (
        <HelpQuestions />
      ) : (
        <>
          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 text-sm leading-relaxed" aria-live="polite">
            {configError && <p role="alert" className="mb-3 text-rose-700">{configError}</p>}
            {config && !config.enabled && <p className="mb-3 px-3 py-2 rounded bg-amber-50 border border-amber-200 text-amber-900">A Ajuda ainda não está configurada neste servidor.</p>}

            {messages.length === 0 && (
              <>
                <p className="text-base text-slate-700">O que você quer fazer?</p>
                <p className="mt-1 text-slate-500">Pergunte do seu jeito e receba o passo a passo.</p>
                <ul className="mt-4 space-y-2">
                  {helpSuggestions(activeModule).map((s) => (
                    <li key={s}>
                      <button
                        type="button"
                        disabled={busy || !config?.enabled}
                        onClick={() => ask(s)}
                        className="w-full px-3 py-2 rounded border border-slate-200 text-left text-slate-700 hover:border-nibo-blue hover:text-nibo-blue disabled:opacity-50 transition-colors"
                      >
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {messages.map((m, i) => {
              const link = whatsappLink(m.question);
              const last = i === messages.length - 1;
              return (
                <div key={i} ref={last ? lastRef : undefined} className="mb-5 scroll-mt-2">
                  <p className="ml-8 px-3 py-2 rounded-md bg-nibo-blueLight text-slate-800 whitespace-pre-wrap break-words">{m.question}</p>
                  <div className="mt-3 break-words">
                    {m.answer ? (
                      <HelpText text={m.answer} />
                    ) : m.error ? (
                      <p role="alert" className="text-rose-700">
                        {m.error}{' '}
                        {last && (
                          <button type="button" onClick={() => ask(m.question, true)} className="underline text-nibo-blue">
                            Tentar de novo
                          </button>
                        )}
                      </p>
                    ) : (
                      <p className="flex items-center gap-2 text-slate-500">
                        <Loader2 className="w-4 h-4 animate-spin" /> Procurando a resposta...
                      </p>
                    )}
                    {link && (m.answered === false || m.error) && (
                      <a href={link} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 px-3 py-2 rounded bg-emerald-600 text-white font-medium hover:bg-emerald-700">
                        <MessageCircle className="w-4 h-4" /> Falar com a equipe SYC no WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(text);
            }}
            className="px-4 pt-3 pb-3 border-t border-slate-200 shrink-0"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={text}
                rows={2}
                maxLength={MAX}
                disabled={!config?.enabled}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    ask(text);
                  }
                }}
                placeholder="Ex.: como excluir uma recorrência?"
                aria-label="Sua pergunta"
                className="flex-1 min-w-0 px-3 py-2 rounded border border-slate-300 text-sm placeholder-slate-400 resize-none focus:outline-none focus:border-nibo-blue focus:ring-2 focus:ring-nibo-blueLight disabled:bg-slate-50"
              />
              <button type="submit" disabled={busy || text.trim().length < 3 || !config?.enabled} aria-label="Enviar pergunta" className="h-10 w-10 rounded bg-nibo-blue text-white flex items-center justify-center disabled:opacity-40">
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Respondido por IA, que pode errar. As perguntas ficam guardadas para a equipe SYC melhorar o sistema: não digite senhas nem dados pessoais.
            </p>
          </form>
        </>
      )}
    </aside>
  );
};

/** Id da conversa (randomUUID só existe em página segura: https ou localhost) */
function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
