-- Perguntas feitas na Ajuda com IA (vistas só pela equipe SYC)
CREATE TABLE "help_questions" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "userId" TEXT,
    "companyId" TEXT,
    "screen" TEXT,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "answered" BOOLEAN NOT NULL,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "help_questions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "help_questions_userId_createdAt_idx" ON "help_questions"("userId", "createdAt");
CREATE INDEX "help_questions_createdAt_idx" ON "help_questions"("createdAt");

ALTER TABLE "help_questions" ADD CONSTRAINT "help_questions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "help_questions" ADD CONSTRAINT "help_questions_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;
