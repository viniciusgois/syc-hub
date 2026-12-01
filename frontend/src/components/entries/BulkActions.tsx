import React, { useMemo, useState } from 'react';
import { AlertTriangle, Loader2, Pencil, Trash2, X } from 'lucide-react';
import { useCompany } from '../../context/CompanyContext';
import { api, errorMessage } from '../../lib/api';
import { categoryChoices } from '../../lib/categories';
import { ENTRY_CONFIG, EntryDirection } from '../../lib/entries';
import { MoneyInput } from '../common/MoneyInput';
import { LinkButton, Modal, PrimaryButton, fieldClass } from '../common/Modal';
import { SearchSelect } from '../common/SearchSelect';
import { ContactField } from './ContactField';

interface Skipped {
  description: string;
  reason: string;
}

const EMPTY_EDIT = {
  dueDate: '',
  issueDate: '',
  expectedDate: '',
  contactId: '',
  description: '',
  documentNumber: '',
  categoryFrom: '',
  categoryTo: '',
  amountCategory: '',
  amount: 0,
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Ações em lote no padrão Nibo: barra "N itens selecionados ✕ | Excluir | Editar" e a janela "Modificar em lote".
 * Excluir lançamentos já pagos/recebidos pede uma segunda confirmação (as baixas são estornadas).
 */
export const BulkActions: React.FC<{
  direction: EntryDirection;
  ids: string[];
  onClear: () => void;
  /** Depois de excluir/modificar (recarregar a lista) */
  onDone: () => void;
  /** Distância do rodapé (ex.: acima da barra de baixa) */
  bottomClass?: string;
}> = ({ direction, ids, onClear, onDone, bottomClass = 'bottom-6' }) => {
  const { currentCompany, categories, notify, refreshLedger, can } = useCompany();
  const base = `/companies/${currentCompany.id}/${ENTRY_CONFIG[direction].endpoint}`;
  const receiving = direction === 'RECEIVABLE';
  const [dialog, setDialog] = useState<null | 'delete' | 'deleteSettled' | 'edit' | 'result'>(null);
  const [settledCount, setSettledCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ title: string; text: string; skipped: Skipped[] } | null>(null);
  const [edit, setEdit] = useState(EMPTY_EDIT);
  const [error, setError] = useState<string | null>(null);

  const catOptions = useMemo(
    () => categoryChoices(categories).map((o) => ({ value: o.value, label: `${o.type === 'INCOME' ? '↑' : '↓'} ${o.label}`, group: o.group, type: o.type })),
    [categories],
  );
  const fromType = catOptions.find((o) => o.value === edit.categoryFrom)?.type;
  const toOptions = catOptions.filter((o) => o.type === fromType && o.value !== edit.categoryFrom);

  if (!ids.length || !can('FINANCIAL_OPERATOR')) return null;
  const n = ids.length;

  const finish = (title: string, text: string, skipped: Skipped[]) => {
    onClear();
    onDone();
    refreshLedger();
    if (skipped.length) {
      setResult({ title, text, skipped });
      setDialog('result');
    } else {
      setDialog(null);
      notify(text);
    }
  };

  // Excluir: 1ª confirmação; se houver baixas, a 2ª avisa que pagamentos/recebimentos serão estornados
  const askDelete = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ total: number; settled: number }>(`${base}/bulk-delete`, { ids, check: true });
      setSettledCount(r.settled);
      setDialog('delete');
    } catch (err) {
      notify(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const runDelete = async (includeSettled: boolean) => {
    setBusy(true);
    try {
      const r = await api.post<{ deleted: number; skipped: Skipped[] }>(`${base}/bulk-delete`, { ids, includeSettled });
      finish('Exclusão em lote', `${plural(r.deleted, 'lançamento excluído', 'lançamentos excluídos')}`, r.skipped);
    } catch (err) {
      notify(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const runEdit = async () => {
    const payload = {
      ids,
      ...(edit.dueDate && { dueDate: edit.dueDate }),
      ...(edit.issueDate && { issueDate: edit.issueDate }),
      ...(edit.expectedDate && { expectedDate: edit.expectedDate }),
      ...(edit.contactId && { contactId: edit.contactId }),
      ...(edit.description.trim() && { description: edit.description.trim() }),
      ...(edit.documentNumber.trim() && { documentNumber: edit.documentNumber.trim() }),
      ...(edit.categoryFrom && edit.categoryTo && { category: { from: edit.categoryFrom, to: edit.categoryTo } }),
      ...(edit.amountCategory && { categoryAmount: { categoryId: edit.amountCategory, amount: edit.amount } }),
    };
    if (edit.categoryFrom && !edit.categoryTo) return setError('Escolha a categoria "Para"');
    if (edit.amountCategory && edit.amount <= 0) return setError('Informe o novo valor da categoria');
    if (Object.keys(payload).length === 1) return setError('Preencha ao menos um campo para modificar');
    setError(null);
    setBusy(true);
    try {
      const r = await api.post<{ updated: number; skipped: Skipped[] }>(`${base}/bulk-update`, payload);
      finish('Modificação em lote', `${plural(r.updated, 'lançamento modificado', 'lançamentos modificados')}`, r.skipped);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const label = (text: string, htmlFor?: string) => (
    <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-800 mb-1.5 whitespace-nowrap">
      {text} <span className="italic font-normal text-xs text-slate-400">(opcional)</span>
    </label>
  );
  const done = receiving ? 'recebidos' : 'pagos';

  return (
    <>
      {/* Barra azul flutuante (como no Nibo) */}
      <div className={`fixed ${bottomClass} left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 pl-3 pr-2 py-2 rounded-md bg-[#1f3c88] shadow-xl text-white text-sm print:hidden`} role="toolbar" aria-label="Ações em lote">
        <span className="flex items-center gap-1.5 pl-3 pr-1.5 h-8 rounded-full bg-white/90 text-[#1f3c88] font-medium">
          {plural(n, 'item selecionado', 'itens selecionados')}
          <button type="button" onClick={onClear} aria-label="Limpar seleção" className="p-0.5 rounded-full hover:bg-slate-200">
            <X className="w-4 h-4" />
          </button>
        </span>
        <button type="button" onClick={askDelete} disabled={busy} className="flex items-center gap-1.5 px-4 h-9 rounded hover:bg-white/10 disabled:opacity-60">
          {busy && dialog === null ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />} Excluir
        </button>
        <button
          type="button"
          onClick={() => (setEdit(EMPTY_EDIT), setError(null), setDialog('edit'))}
          disabled={busy}
          className="flex items-center gap-1.5 px-4 h-9 rounded hover:bg-white/10 disabled:opacity-60"
        >
          <Pencil className="w-4 h-4" /> Editar
        </button>
      </div>

      {dialog === 'delete' && (
        <Modal
          title="Excluir em lote"
          onClose={() => setDialog(null)}
          busy={busy}
          width="max-w-md"
          footer={
            <>
              <LinkButton type="button" onClick={() => setDialog(null)} disabled={busy}>
                Cancelar
              </LinkButton>
              <button
                type="button"
                disabled={busy}
                onClick={() => (settledCount ? setDialog('deleteSettled') : runDelete(false))}
                className="px-5 h-10 rounded bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />} Excluir
              </button>
            </>
          }
        >
          <p className="text-sm text-slate-700">
            Excluir {plural(n, 'lançamento selecionado', 'lançamentos selecionados')}? Esta ação não pode ser desfeita.
          </p>
        </Modal>
      )}

      {dialog === 'deleteSettled' && (
        <Modal
          title="Atenção: lançamentos já realizados"
          onClose={() => setDialog(null)}
          busy={busy}
          width="max-w-lg"
          footer={
            <>
              <LinkButton type="button" onClick={() => setDialog(null)} disabled={busy}>
                Cancelar
              </LinkButton>
              {settledCount < n && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runDelete(false)}
                  className="px-4 h-10 rounded border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                >
                  Excluir só os não {done}
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => runDelete(true)}
                className="px-5 h-10 rounded bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />} Sim, excluir todos
              </button>
            </>
          }
        >
          <div className="flex gap-3 text-sm text-slate-700">
            <AlertTriangle className="w-6 h-6 text-amber-500 shrink-0" />
            <div className="space-y-2">
              <p>
                <strong>
                  {settledCount === n ? (n === 1 ? 'O lançamento selecionado já foi' : `Todos os ${n} lançamentos selecionados já foram`) : `${settledCount} dos ${n} lançamentos selecionados já ${settledCount === 1 ? 'foi' : 'foram'}`}{' '}
                  {receiving ? 'recebido' : 'pago'}
                  {settledCount === 1 ? '' : 's'}.
                </strong>{' '}
                Você está excluindo {receiving ? 'recebimentos' : 'pagamentos'} que já aconteceram.
              </p>
              <p>
                Ao excluir, as baixas são estornadas: as feitas só no sistema saem do saldo da conta, e as conciliadas com o extrato do banco voltam para a
                Conciliação como pendentes.
              </p>
              <p className="font-medium">Tem certeza de que deseja excluir?</p>
            </div>
          </div>
        </Modal>
      )}

      {dialog === 'edit' && (
        <Modal
          title="Modificar em lote"
          onClose={() => setDialog(null)}
          busy={busy}
          width="max-w-3xl"
          footer={
            <>
              <LinkButton type="button" onClick={() => setDialog(null)} disabled={busy}>
                Cancelar
              </LinkButton>
              <PrimaryButton type="button" onClick={runEdit} disabled={busy}>
                {busy && <Loader2 className="w-4 h-4 animate-spin" />} Modificar
              </PrimaryButton>
            </>
          }
        >
          <div className="space-y-5">
            <p className="text-sm text-slate-600">
              Só os campos preenchidos serão alterados nos {plural(n, 'lançamento selecionado', 'lançamentos selecionados')}.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                {label('Vencimento', 'bulk-due')}
                <input id="bulk-due" type="date" value={edit.dueDate} onChange={(e) => setEdit({ ...edit, dueDate: e.target.value })} className={fieldClass()} />
              </div>
              <div>
                {label('Competência', 'bulk-issue')}
                <input id="bulk-issue" type="date" value={edit.issueDate} onChange={(e) => setEdit({ ...edit, issueDate: e.target.value })} className={fieldClass()} />
              </div>
              <div>
                {label('Previsto para', 'bulk-expected')}
                <input id="bulk-expected" type="date" value={edit.expectedDate} onChange={(e) => setEdit({ ...edit, expectedDate: e.target.value })} className={fieldClass()} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                {label('Nome', 'bulk-contact')}
                <ContactField id="bulk-contact" value={edit.contactId} onChange={(v) => setEdit({ ...edit, contactId: v })} direction={direction} />
              </div>
              <div>
                {label('Descrição', 'bulk-desc')}
                <input id="bulk-desc" value={edit.description} maxLength={500} placeholder="Ex.: Serviço prestado" onChange={(e) => setEdit({ ...edit, description: e.target.value })} className={fieldClass()} />
              </div>
              <div>
                {label('Referência', 'bulk-ref')}
                <input id="bulk-ref" value={edit.documentNumber} maxLength={100} onChange={(e) => setEdit({ ...edit, documentNumber: e.target.value })} className={fieldClass()} />
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-slate-800 mb-1.5">
                Categoria <span className="italic font-normal text-xs text-slate-400">(opcional)</span>
              </p>
              <p className="text-xs text-slate-500 mb-2">Troca a categoria "De" pela "Para" nos lançamentos que a têm, inclusive nas linhas do rateio.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-700 w-10">De</span>
                  <div className="flex-1 min-w-0">
                    <SearchSelect
                      value={edit.categoryFrom}
                      onChange={(v) => setEdit({ ...edit, categoryFrom: v, categoryTo: '' })}
                      options={catOptions}
                      placeholder="Selecione uma categoria..."
                      clearable
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-700 w-10">Para</span>
                  <div className={`flex-1 min-w-0 ${edit.categoryFrom ? '' : 'pointer-events-none opacity-50'}`}>
                    <SearchSelect value={edit.categoryTo} onChange={(v) => setEdit({ ...edit, categoryTo: v })} options={toOptions} placeholder="Selecione uma categoria..." clearable />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-slate-800 mb-1.5">
                Alterar valor de uma categoria <span className="italic font-normal text-xs text-slate-400">(opcional)</span>
              </p>
              <p className="text-xs text-slate-500 mb-2">
                Novo valor da categoria nos lançamentos que a têm; o total do lançamento acompanha. Não vale para lançamentos já {done}.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-4">
                <SearchSelect
                  value={edit.amountCategory}
                  onChange={(v) => setEdit({ ...edit, amountCategory: v, amount: v ? edit.amount : 0 })}
                  options={catOptions}
                  placeholder="Selecione uma categoria..."
                  clearable
                />
                <MoneyInput value={edit.amount} onChange={(v) => setEdit({ ...edit, amount: v })} allowNegative={false} disabled={!edit.amountCategory} aria-label="Novo valor da categoria" />
              </div>
            </div>
            {error && (
              <p role="alert" className="text-sm text-rose-600">
                {error}
              </p>
            )}
          </div>
        </Modal>
      )}

      {dialog === 'result' && result && (
        <Modal
          title={result.title}
          onClose={() => setDialog(null)}
          width="max-w-lg"
          footer={<PrimaryButton type="button" onClick={() => setDialog(null)}>Fechar</PrimaryButton>}
        >
          <p className="text-sm text-slate-800 font-medium mb-2">{result.text}.</p>
          <p className="text-sm text-slate-600 mb-2">Não foi possível aplicar em {plural(result.skipped.length, 'caso', 'casos')}:</p>
          <ul className="max-h-64 overflow-y-auto text-sm text-slate-700 divide-y divide-slate-100 border border-slate-200 rounded">
            {result.skipped.map((s, i) => (
              <li key={i} className="px-3 py-2">
                <span className="font-medium">{s.description}</span> <span className="text-slate-500">— {s.reason}</span>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  );
};
