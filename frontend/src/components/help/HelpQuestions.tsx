import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { HelpText } from './HelpText';

interface Row {
  id: string;
  screen: string | null;
  question: string;
  answer: string;
  answered: boolean;
  createdAt: string;
  user: { name: string } | null;
  company: { tradeName: string } | null;
}

const PAGE = 50;

/** Perguntas feitas na Ajuda por todos os usuários (só equipe SYC): mostra o que falta no manual */
export const HelpQuestions: React.FC = () => {
  const [unanswered, setUnanswered] = useState(false);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    api
      .get<{ total: number; data: Row[] }>(`/help/questions?page=${page}&pageSize=${PAGE}${unanswered ? '&unanswered=true' : ''}`)
      .then((r) => {
        if (cancelled) return;
        setRows((prev) => (page === 1 ? r.data : [...prev, ...r.data.filter((d) => !prev.some((p) => p.id === d.id))]));
        setTotal(r.total);
      })
      .catch((err) => !cancelled && setError(errorMessage(err)));
    return () => {
      cancelled = true;
    };
  }, [page, unanswered]);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 text-sm">
      <label className="flex items-center gap-2 text-slate-700">
        <input
          type="checkbox"
          checked={unanswered}
          onChange={(e) => {
            setRows([]);
            setTotal(null);
            setPage(1);
            setUnanswered(e.target.checked);
          }}
        />
        Só as que a Ajuda não soube responder
      </label>
      {error && <p role="alert" className="mt-3 text-rose-700">{error}</p>}
      {total === null && !error && <Loader2 className="mt-4 w-4 h-4 animate-spin text-slate-400" aria-label="Carregando" />}
      {total !== null && <p className="mt-3 text-xs text-slate-500">{total === 0 ? 'Nenhuma pergunta ainda.' : total === 1 ? '1 pergunta' : `${total} perguntas`}</p>}
      <ul className="mt-2 divide-y divide-slate-100">
        {rows.map((r) => (
          <li key={r.id} className="py-3">
            <details>
              <summary className="cursor-pointer text-slate-800 break-words">
                {r.question}
                {!r.answered && <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-xs text-amber-800 whitespace-nowrap">sem resposta</span>}
              </summary>
              <div className="mt-2 pl-3 border-l-2 border-slate-200 text-slate-600 break-words">
                <HelpText text={r.answer} />
              </div>
            </details>
            <p className="mt-1 text-xs text-slate-500">
              {[new Date(r.createdAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }), r.user?.name, r.company?.tradeName, r.screen].filter(Boolean).join(' · ')}
            </p>
          </li>
        ))}
      </ul>
      {total !== null && rows.length < total && (
        <button type="button" onClick={() => setPage((p) => p + 1)} className="mt-2 text-nibo-blue hover:underline">
          Ver mais
        </button>
      )}
    </div>
  );
};
