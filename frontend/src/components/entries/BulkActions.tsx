import React, { useMemo, useState } from 'react';
import { AlertTriangle, Loader2, Pencil, Trash2, X } from 'lucide-react';
import { useCompany } from '../../context/CompanyContext';
import { api, errorMessage } from '../../lib/api';
import { categoryChoices } from '../../lib/categories';
import { ENTRY_CONFIG, EntryDirection } from '../../lib/entries';
import { MoneyInput } from '../common/MoneyInput';
import { LinkButton, Modal, PrimaryButton, fieldClass } from '../common/Modal';
import { SearchSelect } from '../common/SearchSelect';
import { useCostCenters } from '../common/useCostCenters';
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
  costCenterFrom: 'ANY',
  costCenterTo: '',
  amountCategory: '',
  amount: 0,
};

/** Opções fixas do centro de custo ("De" e "Para") */
const ANY = 'ANY';
const NONE = 'NONE';

/** Seleções grandes vão em blocos (o servidor aceita até 500 por vez) */
const CHUNK = 200;
const chunks = (list: string[]) => Array.from({ length: Math.ceil(list.length / CHUNK) }, (_, i) => list.slice(i * CHUNK, (i + 1) * CHUNK));

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Ações em lote no padrão Nibo: barra "N itens selecionados ✕ | Excluir | Editar" e a janela "Modificar em lote".
 * Excluir lançamentos já pagos/recebidos pede uma segunda confirmação (as baixas são estornadas).
 */
export const BulkActions: React.FC<{
  direction: EntryDirection;
  ids: string[];
  /** Movimentações do extrato categorizadas direto na Conciliação, sem conta a pagar/receber (só nos relatórios) */
  lineIds?: string[];
  onClear: () => void;
  /** Depois de excluir/modificar (recarregar a lista) */
  onDone: () => void;
  /** Distância do rodapé (ex.: acima da barra de baixa) */
  bottomClass?: string;
}> = ({ direction, ids, lineIds = [], onClear, onDone, bottomClass = 'bottom-6' }) => {
  const { currentCompany, categories, notify, refreshLedger, can } = useCompany();
  const base = `/companies/${currentCompany.id}/${ENTRY_CONFIG[direction].endpoint}`;
  const linesBase = `/companies/${currentCompany.id}/transactions`;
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

  const n = ids.length + lineIds.length;
  const costCenters = useCostCenters(n > 0);
  const ccOptions = [{ value: NONE, label: 'Sem centro de custo' }, ...costCenters.map((c) => ({ value: c.id, label: c.name }))];

  // A lista do que ficou de fora continua aberta mesmo depois de a seleção ser limpa
  if ((!n && dialog !== 'result') || !can('FINANCIAL_OPERATOR')) return null;
  const doneCount = settledCount + lineIds.length;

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

  /** Um bloco falhou no meio: o que já foi gravado aparece na lista recarregada */
  const fail = (err: unknown, applied: number) => {
    if (applied) onDone();
    return applied ? `${errorMessage(err)}. ${plural(applied, 'lançamento já tinha sido processado', 'lançamentos já tinham sido processados')} antes do erro.` : errorMessage(err);
  };

  // Excluir: 1ª confirmação; se houver baixas ou linhas do extrato, a 2ª explica o que acontece com elas
  const askDelete = async () => {
    setBusy(true);
    try {
      let settled = 0;
      for (const part of chunks(ids)) settled += (await api.post<{ settled: number }>(`${base}/bulk-delete`, { ids: part, check: true })).settled;
      setSettledCount(settled);
      setDialog('delete');
    } catch (err) {
      notify(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const runDelete = async (includeSettled: boolean) => {
    setBusy(true);
    let deleted = 0;
    let returned = 0;
    const skipped: Skipped[] = [];
    try {
      for (const part of chunks(ids)) {
        const r = await api.post<{ deleted: number; skipped: Skipped[] }>(`${base}/bulk-delete`, { ids: part, includeSettled });
        deleted += r.deleted;
        skipped.push(...r.skipped);
      }
      if (includeSettled) {
        for (const part of chunks(lineIds)) returned += (await api.post<{ returned: number }>(`${linesBase}/bulk-unreconcile`, { ids: part })).returned;
      } else if (lineIds.length) {
        skipped.push({ description: plural(lineIds.length, 'movimentação do extrato', 'movimentações do extrato'), reason: `já ${done}` });
      }
      const text = [
        (deleted > 0 || !returned) && plural(deleted, 'lançamento excluído', 'lançamentos excluídos'),
        returned > 0 && plural(returned, 'movimentação devolvida para a Conciliação', 'movimentações devolvidas para a Conciliação'),
      ];
      finish('Exclusão em lote', text.filter(Boolean).join(' e '), skipped);
    } catch (err) {
      notify(fail(err, deleted + returned), 'error');
    } finally {
      setBusy(false);
    }
  };

  const runEdit = async () => {
    // Valem para lançamentos e para linhas do extrato
    const common = {
      ...(edit.contactId && { contactId: edit.contactId }),
      ...(edit.description.trim() && { description: edit.description.trim() }),
      ...(edit.categoryFrom && edit.categoryTo && { category: { from: edit.categoryFrom, to: edit.categoryTo } }),
      ...(edit.costCenterTo && {
        costCenter: { from: edit.costCenterFrom === NONE ? null : edit.costCenterFrom, to: edit.costCenterTo === NONE ? null : edit.costCenterTo },
      }),
    };
    // Só de lançamentos: na linha do extrato, data, documento e valor são do banco
    const entryOnly = {
      ...(edit.dueDate && { dueDate: edit.dueDate }),
      ...(edit.issueDate && { issueDate: edit.issueDate }),
      ...(edit.expectedDate && { expectedDate: edit.expectedDate }),
      ...(edit.documentNumber.trim() && { documentNumber: edit.documentNumber.trim() }),
      ...(edit.amountCategory && { categoryAmount: { categoryId: edit.amountCategory, amount: edit.amount } }),
    };
    if (edit.categoryFrom && !edit.categoryTo) return setError('Escolha a categoria "Para"');
    if (edit.costCenterFrom !== ANY && !edit.costCenterTo) return setError('Escolha o centro de custo "Para"');
    if (edit.amountCategory && edit.amount <= 0) return setError('Informe o novo valor da categoria');
    const hasCommon = Object.keys(common).length > 0;
    if (!hasCommon && !Object.keys(entryOnly).length) return setError('Preencha ao menos um campo para modificar');
    setError(null);
    setBusy(true);
    let updated = 0;
    const skipped: Skipped[] = [];
    try {
      const send = async (url: string, list: string[], fields: object) => {
        for (const part of chunks(list)) {
          const r = await api.post<{ updated: number; skipped: Skipped[] }>(url, { ids: part, ...fields });
          updated += r.updated;
          skipped.push(...r.skipped);
        }
      };
      await send(`${base}/bulk-update`, ids, { ...common, ...entryOnly });
      if (hasCommon) await send(`${linesBase}/bulk-update`, lineIds, common);
      const ignored = [
        edit.dueDate && 'Vencimento',
        edit.issueDate && 'Competência',
        edit.expectedDate && 'Previsto para',
        edit.documentNumber.trim() && 'Referência',
        edit.amountCategory && 'Valor',
      ].filter(Boolean);
      if (lineIds.length && ignored.length) {
        skipped.push({ description: plural(lineIds.length, 'movimentação do extrato', 'movimentações do extrato'), reason: `não alterado, vem do banco: ${ignored.join(', ')}` });
      }
      finish('Modificação em lote', updated ? plural(updated, 'lançamento modificado', 'lançamentos modificados') : 'Nenhum lançamento precisou ser modificado', skipped);
    } catch (err) {
      setError(fail(err, updated));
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
      {n > 0 && <div className={`fixed ${bottomClass} left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 pl-3 pr-2 py-2 rounded-md bg-[#1f3c88] shadow-xl text-white text-sm print:hidden`} role="toolbar" aria-label="Ações em lote">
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
      </div>}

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
                onClick={() => (doneCount ? setDialog('deleteSettled') : runDelete(false))}
                className="px-5 h-10 rounded bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />} Excluir
              </button>
            </>
          }
        >
          <p className="text-sm text-slate-700">
            Excluir {plural(n, 'lançamento selecionado', 'lançamentos selecionados')}?{ids.length > 0 && ' Esta ação não pode ser desfeita.'}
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
              {doneCount < n && (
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
                  {doneCount === n ? (n === 1 ? 'O lançamento selecionado já foi' : `Todos os ${n} lançamentos selecionados já foram`) : `${doneCount} dos ${n} lançamentos selecionados já ${doneCount === 1 ? 'foi' : 'foram'}`}{' '}
                  {receiving ? 'recebido' : 'pago'}
                  {doneCount === 1 ? '' : 's'}.
                </strong>{' '}
                Você está excluindo {receiving ? 'recebimentos' : 'pagamentos'} que já aconteceram.
              </p>
              {settledCount > 0 && (
                <p>
                  Ao excluir, as baixas são estornadas: as feitas só no sistema saem do saldo da conta, e as conciliadas com o extrato do banco voltam para a
                  Conciliação como pendentes.
                </p>
              )}
              {lineIds.length > 0 && (
                <p>
                  <strong>{plural(lineIds.length, 'é uma movimentação do extrato', 'são movimentações do extrato')}</strong> do banco: não {lineIds.length === 1 ? 'é apagada, volta' : 'são apagadas, voltam'} para a
                  Conciliação como {lineIds.length === 1 ? 'pendente e sai' : 'pendentes e saem'} do saldo até {lineIds.length === 1 ? 'ser conciliada' : 'serem conciliadas'} de novo.
                </p>
              )}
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
              {lineIds.length > 0 &&
                ` ${plural(lineIds.length, 'veio direto do extrato', 'vieram direto do extrato')}: mudam só Nome, Descrição, Categoria e Centro de custo.`}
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

            {costCenters.length > 0 && (
              <div>
                <p className="text-sm font-medium text-slate-800 mb-1.5">
                  Centro de custo <span className="italic font-normal text-xs text-slate-400">(opcional)</span>
                </p>
                <p className="text-xs text-slate-500 mb-2">
                  Com "Qualquer um", lançamentos rateados entre centros de custo diferentes ficam como estão; para mudá-los, escolha o centro de custo em "De".
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-700 w-10">De</span>
                    <div className="flex-1 min-w-0">
                      <SearchSelect
                        value={edit.costCenterFrom}
                        onChange={(v) => setEdit({ ...edit, costCenterFrom: v || ANY, costCenterTo: v === edit.costCenterTo ? '' : edit.costCenterTo })}
                        options={[{ value: ANY, label: 'Qualquer um' }, ...ccOptions]}
                        placeholder="Qualquer um"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-700 w-10">Para</span>
                    <div className="flex-1 min-w-0">
                      <SearchSelect
                        value={edit.costCenterTo}
                        onChange={(v) => setEdit({ ...edit, costCenterTo: v })}
                        options={ccOptions.filter((o) => o.value !== edit.costCenterFrom)}
                        placeholder="Selecione um centro de custo..."
                        clearable
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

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
          <p className="text-sm text-slate-600 mb-2">O que ficou de fora:</p>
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
