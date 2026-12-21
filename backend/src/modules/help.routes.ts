import { Router } from 'express';
import { z } from 'zod';
import { SCREENS } from '../help/manual.js';
import { HttpError, notFound, pagination, queryBool } from '../lib/http.js';
import { prisma } from '../lib/prisma.js';
import { userIdOf } from '../middleware/currentUser.js';
import { askHelp, helpEnabled, maskPersonalData } from '../services/help.js';

/** Ajuda com IA. Usuário já autenticado; qualquer papel pode perguntar. */
export const helpRouter = Router();

/** Perguntas por usuário em 24 horas (evita abuso e custo) */
const DAILY_LIMIT = 50;
/** Quantas perguntas anteriores da conversa a IA relê */
const HISTORY = 5;

const ROLE_LABEL = { OWNER: 'Proprietário', ADMIN: 'Administrador', FINANCIAL_OPERATOR: 'Operador financeiro', CONSULTANT: 'Consultor', VIEWER: 'Somente leitura' };

/** Equipe SYC: e-mails em SYC_TEAM_EMAILS (separados por vírgula). Só ela lê as perguntas dos usuários. */
const isTeam = (locals: Record<string, unknown>) => {
  const email = (locals.user as { email: string }).email.toLowerCase();
  return (process.env.SYC_TEAM_EMAILS ?? '').split(',').some((e) => e.trim().toLowerCase() === email);
};

helpRouter.get('/config', (_req, res) => {
  const whatsapp = (process.env.HELP_WHATSAPP ?? '').replace(/\D/g, '');
  res.json({ enabled: helpEnabled(), whatsapp: whatsapp || null, team: isTeam(res.locals) });
});

const askSchema = z.object({
  companyId: z.uuid(),
  conversationId: z.uuid(),
  screen: z.string().max(60).optional(),
  question: z.string().trim().min(3).max(1000),
});

helpRouter.post('/ask', async (req, res) => {
  const body = askSchema.parse(req.body);
  const userId = userIdOf(res);

  const member = await prisma.companyUser.findUnique({
    where: { userId_companyId: { userId, companyId: body.companyId } },
    select: { role: true, company: { select: { splitsEnabled: true, costCentersEnabled: true, bankScheduleEnabled: true } } },
  });
  if (!member) throw notFound('Empresa');

  const used = await prisma.helpQuestion.count({ where: { userId, createdAt: { gte: new Date(Date.now() - 86_400_000) } } });
  if (used >= DAILY_LIMIT) throw new HttpError(429, `Você chegou ao limite de ${DAILY_LIMIT} perguntas por dia. Tente de novo mais tarde.`);

  // O histórico vem do banco (só as perguntas deste usuário), nunca do navegador
  const previous = await prisma.helpQuestion.findMany({
    where: { userId, conversationId: body.conversationId },
    orderBy: { createdAt: 'desc' },
    take: HISTORY,
    select: { question: true, answer: true },
  });

  const question = maskPersonalData(body.question);
  const screen = (body.screen && Object.hasOwn(SCREENS, body.screen) && SCREENS[body.screen]) || null;
  const result = await askHelp(question, previous.reverse(), {
    screen,
    role: ROLE_LABEL[member.role],
    features: {
      'Rateio por categoria e centro de custo': member.company.splitsEnabled,
      'Centros de custo': member.company.costCentersEnabled,
      'Programado no banco': member.company.bankScheduleEnabled,
    },
  });
  await prisma.helpQuestion.create({ data: { userId, companyId: body.companyId, conversationId: body.conversationId, screen, question, ...result } });
  res.json({ answered: result.answered, answer: result.answer });
});

const listQuery = pagination.extend({ unanswered: queryBool.optional() });

/** Perguntas de todas as empresas, mais recentes primeiro (só equipe SYC) */
helpRouter.get('/questions', async (req, res) => {
  if (!isTeam(res.locals)) throw new HttpError(403, 'Só a equipe SYC vê as perguntas dos usuários');
  const { page, pageSize, unanswered } = listQuery.parse(req.query);
  const where = unanswered ? { answered: false } : {};
  const [total, data] = await Promise.all([
    prisma.helpQuestion.count({ where }),
    prisma.helpQuestion.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true, screen: true, question: true, answer: true, answered: true, createdAt: true,
        user: { select: { name: true } },
        company: { select: { tradeName: true } },
      },
    }),
  ]);
  res.json({ total, data });
});
