import React from 'react';
import { money } from '../../lib/entries';
import { MoneyInput } from '../common/MoneyInput';

/** Uma parcela do parcelamento, editável antes de agendar (como no Nibo) */
export interface Parcel {
  amount: number;
  dueDate: string;
  issueDate: string;
  description: string;
  documentNumber: string;
}

const cell = (invalid = false) =>
  `w-full h-9 px-2 rounded border text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 ${
    invalid ? 'border-rose-400 focus:ring-rose-100' : 'border-slate-300 focus:border-nibo-blue focus:ring-nibo-blueLight'
  }`;

/**
 * Tabela das parcelas: valor, vencimento, competência, descrição e referência de cada uma.
 * Mudar os campos de cima do agendamento recalcula a tabela (as edições feitas aqui se perdem).
 */
export const InstallmentTable: React.FC<{
  parcels: Parcel[];
  onChange: (index: number, field: keyof Parcel, value: string | number) => void;
  /** Mostra em vermelho os campos obrigatórios vazios (depois de tentar salvar) */
  showErrors: boolean;
}> = ({ parcels, onChange, showErrors }) => {
  const total = parcels.reduce((s, p) => s + Math.round(p.amount * 100), 0) / 100;
  const n = parcels.length;
  return (
    <div className="rounded bg-slate-100 p-2">
      <div className="max-h-80 overflow-auto">
        <table className="w-full min-w-[640px] text-sm border-separate border-spacing-x-1.5 border-spacing-y-1">
          <thead className="sticky top-0 bg-slate-100 z-10">
            <tr className="text-left text-slate-700 whitespace-nowrap">
              <th className="w-12" />
              <th className="font-medium px-1 text-right w-32">Valor</th>
              <th className="font-medium px-1 w-36">Vencimento</th>
              <th className="font-medium px-1 w-36">Competência</th>
              <th className="font-medium px-1 whitespace-nowrap">
                Descrição <span className="italic font-normal text-xs text-slate-400">(opcional)</span>
              </th>
              <th className="font-medium px-1 w-32 whitespace-nowrap">
                Referência <span className="italic font-normal text-xs text-slate-400">(opcional)</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {parcels.map((p, i) => (
              <tr key={i}>
                <td className="text-slate-600 whitespace-nowrap pr-1">
                  {i + 1}/{n}
                </td>
                <td>
                  <MoneyInput
                    value={p.amount}
                    onChange={(v) => onChange(i, 'amount', v)}
                    error={showErrors && p.amount <= 0 ? 'Informe o valor' : undefined}
                    className="!h-9"
                    allowNegative={false}
                    aria-label={`Valor da parcela ${i + 1}`}
                  />
                </td>
                <td>
                  <input
                    type="date"
                    value={p.dueDate}
                    onChange={(e) => onChange(i, 'dueDate', e.target.value)}
                    aria-label={`Vencimento da parcela ${i + 1}`}
                    className={cell(showErrors && !p.dueDate)}
                  />
                </td>
                <td>
                  <input
                    type="date"
                    value={p.issueDate}
                    onChange={(e) => onChange(i, 'issueDate', e.target.value)}
                    aria-label={`Competência da parcela ${i + 1}`}
                    className={cell(showErrors && !p.issueDate)}
                  />
                </td>
                <td>
                  <input
                    value={p.description}
                    maxLength={500}
                    onChange={(e) => onChange(i, 'description', e.target.value)}
                    aria-label={`Descrição da parcela ${i + 1}`}
                    className={cell()}
                  />
                </td>
                <td>
                  <input
                    value={p.documentNumber}
                    maxLength={100}
                    onChange={(e) => onChange(i, 'documentNumber', e.target.value)}
                    aria-label={`Referência da parcela ${i + 1}`}
                    className={cell()}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-6 mt-1 px-3 py-2 rounded bg-slate-200/70 text-sm font-medium text-slate-800">
        <span>Total:</span>
        <span>{money(total)}</span>
      </div>
    </div>
  );
};
