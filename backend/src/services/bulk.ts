import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http.js';
import { assertRefsBelongToCompany } from './ownership.js';
import { type SplitLine, mainLine } from './splits.js';

/** Regras das ações em lote que valem tanto para contas a pagar/receber quanto para linhas do extrato */

/** Lotes grandes passam dos 5 s padrão do Prisma */
export const BULK_TX = { timeout: 60_000, maxWait: 10_000 } as const;

export const bulkClassification = {
  // Troca a categoria "de" pela "para" (inclusive nas linhas do rateio)
  category: z.object({ from: z.uuid(), to: z.uuid() }).refine((v) => v.from !== v.to, 'Escolha categorias diferentes').optional(),
  // Centro de custo "de" (ANY = qualquer um; null = sem centro de custo) para "para" (null = limpar)
  costCenter: z
    .object({ from: z.union([z.literal('ANY'), z.uuid()]).nullable(), to: z.uuid().nullable() })
    .refine((v) => v.from !== v.to, 'Escolha centros de custo diferentes')
    .optional(),
};

export interface BulkChange {
  category?: { from: string; to: string };
  costCenter?: { from: string | null; to: string | null };
}

export async function assertBulkChange(companyId: string, { category, costCenter }: BulkChange) {
  if (category) {
    const found = await prisma.category.findMany({ where: { id: { in: [category.from, category.to] }, companyId }, select: { id: true, name: true, type: true, isGroup: true } });
    const to = found.find((c) => c.id === category.to);
    const from = found.find((c) => c.id === category.from);
    if (!to || !from) throw new HttpError(400, 'Categoria inválida');
    if (to.isGroup) throw new HttpError(400, `"${to.name}" é um subgrupo; escolha uma categoria`);
    if (to.type !== from.type) throw new HttpError(400, `"${from.name}" e "${to.name}" precisam ser do mesmo tipo (receita ou despesa)`);
  }
  if (costCenter) {
    await assertRefsBelongToCompany(companyId, { costCenterId: costCenter.to });
    if (costCenter.from !== 'ANY') await assertRefsBelongToCompany(companyId, { costCenterId: costCenter.from });
  }
}

interface Classified {
  categoryId: string | null;
  costCenterId: string | null;
  splits: SplitLine[] | null;
}

/**
 * Aplica a troca de categoria e de centro de custo. Com "qualquer um", um rateio entre centros de custo
 * diferentes fica como está (senão a divisão se perderia) e o motivo volta em `reason`.
 */
export function applyBulkChange(current: Classified, { category, costCenter }: BulkChange): Classified & { changed: boolean; reason: string | null } {
  const { categoryId, costCenterId } = current;
  const splits = current.splits?.map((l) => ({ ...l })) ?? null;
  let changed = false;
  let reason: string | null = null;

  const lines: { categoryId: string | null; costCenterId: string | null }[] = splits ?? [{ categoryId, costCenterId }];
  if (category) {
    for (const l of lines) {
      if (l.categoryId !== category.from) continue;
      l.categoryId = category.to;
      changed = true;
    }
  }
  if (costCenter) {
    if (costCenter.from === 'ANY' && new Set(lines.map((l) => l.costCenterId)).size > 1) {
      reason = 'centro de custo não alterado: rateado entre centros de custo diferentes';
    } else {
      for (const l of lines) {
        if ((costCenter.from !== 'ANY' && l.costCenterId !== costCenter.from) || l.costCenterId === costCenter.to) continue;
        l.costCenterId = costCenter.to;
        changed = true;
      }
    }
  }
  const main = splits ? mainLine(splits) : lines[0];
  return { categoryId: main.categoryId, costCenterId: main.costCenterId, splits, changed, reason };
}
