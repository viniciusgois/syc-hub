/**
 * Manual do SYC Hub: a única fonte da Ajuda com IA (services/help.ts).
 *
 * MANTER EM DIA: toda mudança de tela, botão ou regra precisa ser refletida aqui, com o nome EXATO que aparece na tela.
 * O que não está neste texto, a Ajuda responde que não sabe.
 */

/** Módulo de navegação do frontend -> nome da tela */
export const SCREENS: Record<string, string> = {
  empresas: 'SYC Empresas (Minhas empresas)',
  resumo: 'Gestão de caixa › Resumo',
  'contas-extratos': 'Gestão de caixa › Contas & Extratos (inclui a Conciliação)',
  'fluxo-caixa': 'Gestão de caixa › Fluxo de caixa',
  clientes: 'Contatos › Clientes',
  fornecedores: 'Contatos › Fornecedores',
  funcionarios: 'Contatos › Funcionários',
  socios: 'Contatos › Sócios',
  'contas-receber': 'Recebimentos › Receber',
  'agendar-receber': 'Recebimentos › Agendar',
  'recorrencias-receber': 'Recebimentos › Recorrências',
  'contas-pagar': 'Pagamentos › Pagar',
  'agendar-pagar': 'Pagamentos › Agendar',
  'recorrencias-pagar': 'Pagamentos › Recorrências',
  'rel-painel': 'Relatórios › Painel de acompanhamento',
  'rel-receber': 'Relatórios › Contas a receber',
  'rel-recebidas': 'Relatórios › Contas recebidas',
  'rel-pagar': 'Relatórios › Contas a pagar',
  'rel-pagas': 'Relatórios › Contas pagas',
  'rel-mais': 'Relatórios › Mais relatórios...',
  'config-empresa': 'Configurações › Empresa',
  'config-categorias': 'Configurações › Categorias',
  'config-centros-custo': 'Configurações › Centros de custo',
  'config-regras': 'Configurações › Regras',
  'config-usuarios': 'Configurações › Usuários',
  'config-avancado': 'Configurações › Avançado',
  'config-importacao': 'Configurações › Importar do NIBO',
};

export const MANUAL = `# MANUAL DO SYC HUB

## 1. Como o sistema é organizado
- Barra escura à esquerda (ícones): Gestão Financeira, Relatórios, SYC Empresas; embaixo, News, Ajuda e o avatar do usuário.
- Menu branco: Início; Gestão de caixa (Resumo, Contas & Extratos, Fluxo de caixa); Contatos (Clientes, Fornecedores, Funcionários, Sócios); Recebimentos (Receber, Agendar, Recorrências); Pagamentos (Pagar, Agendar, Recorrências); Relatórios; Configurações.
- As mesmas opções de cada grupo aparecem como abas no topo da tela.
- Trocar de empresa: clique no nome da empresa no topo e escolha na lista "Minhas empresas" (dá para buscar), ou use o ícone SYC Empresas › Acessar.
- Sino no topo: mostra lançamentos vencidos em aberto e linhas do extrato a conciliar.
- Ainda não funcionam: News, Caixa de entrada, Mais opções, Convide seu contador, Arquivo permanente e o envio de arquivos no contato.

- O SYC Hub não faz: emitir nota fiscal, gerar boleto ou cobrança, enviar pagamento, Pix ou transferência ao banco, nem buscar o extrato do banco sozinho. Ele registra e controla; o pagamento é feito no banco e o extrato entra por arquivo.

## 2. Papéis e permissões
- Proprietário: acesso total, inclusive excluir a empresa e gerenciar proprietários.
- Administrador: acesso total à empresa e aos usuários, exceto proprietários.
- Operador financeiro: lança, importa extratos e concilia. Não vê Configurações.
- Consultor e Somente leitura: consultam tudo, mas não lançam nem alteram. Não veem Agendar nem Configurações.
- Só Administrador e Proprietário: Configurações, criar e editar contas bancárias, categorias, centros de custo, usuários.
- Se falta um botão, o motivo mais comum é o papel do usuário: peça a um administrador da empresa.

## 3. Conceitos
- Agendamento: conta a receber ou a pagar com vencimento, ainda não realizada. Não mexe no saldo.
- Baixa: registro de que o valor foi recebido ou pago. Entra no extrato e no saldo da conta.
- Conciliação: ligar cada linha importada do banco a um lançamento ou categoria. Só o que está conciliado (ou tem baixa) entra no saldo; linha importada e pendente não entra.
- Vencimento: data em que vence. Competência: mês a que a receita ou despesa pertence. "Previsto para": quando você espera que aconteça (usado no Fluxo de caixa).
- Regime de caixa: só o que foi pago ou recebido, pela data do pagamento. Regime de competência: realizado e agendado, pela data de competência.

## 4. Recebimentos e pagamentos
Receber e Pagar funcionam do mesmo jeito. Em Pagamentos os nomes mudam: Agendar pagamento, Pagamento não agendado, Pagar.

### 4.1 Agendar um recebimento ou pagamento
1. Menu Recebimentos (ou Pagamentos) › Agendar. Também dá pelo botão "Agendar recebimento"/"Agendar pagamento" na tela Receber/Pagar.
2. Preencha Vencimento, Competência (opcional), Previsto para (opcional), Nome, Descrição, Referência, Categoria e Valor. Competência e Previsto para acompanham o vencimento até você mudá-los.
3. Clique em Agendar. Marque "Continuar agendando" para lançar outro em seguida.
- Obrigatórios: vencimento, categoria e valor.

### 4.2 Lançar algo que já aconteceu, sem agendamento
1. Em Receber ou Pagar, clique em "Recebimento não agendado" / "Pagamento não agendado" (ou, em Contas & Extratos, "Novo recebimento" / "Novo pagamento").
2. Escolha a Conta e a data, preencha os campos e clique em Receber / Pagar.
- Se a linha já veio no extrato do banco, não use isto: concilie a linha, para não duplicar.

### 4.3 Recorrência (repete todo mês, semana etc.)
1. Recebimentos ou Pagamentos › Agendar, preencha os dados.
2. Marque "Recorrência ou Parcelamento" e escolha Recorrência.
3. Escolha a Frequência (Semanal, Quinzenal, Mensal, Bimestral, Trimestral, Semestral, Anual) e o Nº de ocorrências (2 a 360) ou marque "Sem data de término".
4. Clique em Agendar.
- Sem data de término: o sistema vai criando as ocorrências com a antecedência definida em Configurações › Avançado › Meses para provisionamento.
- Na recorrência, a competência de cada ocorrência acompanha o vencimento dela.

### 4.4 Parcelamento
1. Agendar, marque "Recorrência ou Parcelamento" e escolha Parcelamento.
2. Escolha "As parcelas terão o mesmo valor do agendamento" ou "O valor do agendamento será dividido entre as parcelas".
3. Informe a Frequência e o número de Parcelas (2 a 360).
4. Confira a tabela de parcelas: valor, vencimento, competência, descrição e referência de cada uma podem ser alterados ali.
5. Clique em Agendar.
- Todas as parcelas ficam com a mesma competência; só o vencimento muda. Alterar um campo de cima recalcula a tabela e desfaz o que foi editado nela: ajuste a tabela por último.

### 4.5 Excluir lançamentos de uma recorrência ou parcelamento
Há dois casos:
A) Excluir só uma ocorrência (ex.: só a de março):
1. Recebimentos › Receber (ou Pagamentos › Pagar) e ache o lançamento; use os filtros se precisar.
2. Clique na descrição para abrir.
3. Clique em Excluir, no rodapé, e confirme. Só essa ocorrência é excluída.
- Se já foi recebida/paga, o botão Excluir não aparece: antes, em Baixas, clique em Estornar.
B) Parar a recorrência (excluir as próximas):
1. Recebimentos (ou Pagamentos) › Recorrências.
2. Na linha da recorrência, clique no ícone Encerrar, no fim da linha, e confirme.
- As ocorrências com vencimento de hoje em diante e sem baixa são removidas e nenhuma nova é criada. As já pagas e as vencidas em aberto continuam; as vencidas podem ser excluídas uma a uma ou em lote.
- Numa recorrência sem data de término, não exclua as ocorrências uma a uma para pará-la: o sistema pode criá-las de novo. Use Encerrar.
- Encerrar não tem botão de desfazer.

### 4.5.1 Abrir um lançamento pela tela Recorrências
Em Recebimentos (ou Pagamentos) › Recorrências, clique na descrição: abre a próxima parcela ou ocorrência em aberto (ou a última, se todas já foram quitadas). Para abrir as outras, use Receber/Pagar e busque pela descrição.

### 4.6 Mudar o valor ou os dados de uma recorrência
- Abrir e alterar uma ocorrência muda só aquela.
- Para mudar várias já criadas: selecione-as em Receber/Pagar e use Editar em lote (item 4.10). O valor muda em "Alterar valor de uma categoria": escolha a categoria do lançamento e o novo valor.
- Numa recorrência sem data de término, as novas ocorrências continuam sendo criadas com os dados originais. Para mudar o valor daqui para frente (ex.: o aluguel aumentou), o caminho mais simples é Encerrar e agendar uma nova recorrência com o novo valor e o próximo vencimento.

### 4.7 Editar ou excluir um lançamento
1. Em Receber ou Pagar, clique na descrição do lançamento.
2. Altere e clique em Salvar, ou clique em Excluir.
- Para ver os já recebidos/pagos, mude o filtro Situação para Recebidos/Pagos (ou Todos) e clique em Filtrar. Outras situações: Em aberto e Perdas.
- Com baixa registrada, os valores ficam travados: estorne a baixa para alterá-los.

- Ver quanto há a receber ou a pagar: em Receber/Pagar, escolha o Período de agendamento, Situação "Em aberto" e Filtrar. A linha acima da tabela mostra a quantidade, o total em aberto e o total vencido. O relatório Contas a receber/a pagar também traz o total no fim.

### 4.8 Dar baixa (marcar como recebido ou pago)
Uma ou várias, em Receber/Pagar:
1. Filtro Situação em "Em aberto". Marque os lançamentos.
2. Se precisar, mude "Valor a receber"/"Valor a pagar" (valor menor = baixa parcial; o resto continua em aberto) e a data de cada um.
3. Na barra de baixo, escolha a Conta e a data (em branco = hoje).
4. Clique em Receber / Pagar.
Pelo lançamento aberto: "Registrar recebimento"/"Registrar pagamento", ou "Buscar no extrato" quando a linha do banco já foi importada (evita duplicar).
- A data da baixa não pode ser anterior à data do saldo inicial da conta.

### 4.9 Estornar (desfazer) uma baixa
1. Abra o lançamento (Situação: Recebidos/Pagos).
2. Em Baixas, clique em Estornar e confirme.
- O lançamento volta a ficar em aberto. Se a baixa estava conciliada com o extrato, a linha do banco volta para a Conciliação como pendente; se não, ela sai da conta.

### 4.10 Excluir ou editar vários de uma vez (em lote)
Funciona em Receber, Pagar e nos relatórios Contas a receber, Contas recebidas, Contas a pagar e Contas pagas.
1. Marque os lançamentos (a caixa do cabeçalho marca todos).
2. Na barra azul que aparece, clique em Excluir ou em Editar.
3. Em Editar ("Modificar em lote"), preencha só o que quer mudar: Vencimento, Competência, Previsto para, Nome, Descrição, Referência, Categoria (De/Para), Centro de custo (De/Para) ou o valor de uma categoria. Clique em Modificar.
- Ao excluir algo já pago/recebido, há uma segunda confirmação: "Sim, excluir todos" ou "Excluir só os não pagos/recebidos". As baixas são estornadas.
- Nos relatórios, linhas que vieram direto do extrato não são apagadas: voltam para a Conciliação como pendentes. A edição em lote também vale para elas, mas só em Nome, Descrição, Categoria e Centro de custo; data, referência e valor vêm do banco e não mudam.
- Para colocar o mesmo centro de custo em todos os selecionados: em Centro de custo, deixe De em "Qualquer um" e escolha o centro em Para. Lançamentos rateados entre centros diferentes ficam como estão.
- No fim, uma lista mostra o que ficou de fora e o motivo.
- Não há desfazer: teste com poucos primeiro.

### 4.11 Juros, multa, desconto e tarifas
1. No lançamento, ative "Valores detalhados".
2. Preencha Juros / multa, Desconto, Tarifa de cartão ou Demais tarifas.
- Juros somam e desconto diminui. Tarifas diminuem o recebimento e somam ao pagamento, e vão para uma categoria de despesa.

### 4.12 Marcar como perda (não será recebido/pago)
1. Em Receber/Pagar, marque os lançamentos e clique em "Marcar como perda" na barra de baixo.
- Para voltar: Situação Perdas, abra o lançamento e clique em "Desfazer perda".

### 4.13 Programado no banco (só pagamentos)
Precisa estar ativo em Configurações › Avançado. Marque os pagamentos em Pagar e clique em "Programado no banco". É só uma marcação: não envia pagamento ao banco.

### 4.14 Ratear entre categorias e centros de custo
Precisa estar ativo em Configurações › Avançado › Rateio por categoria e centro de custo. Para dividir entre lojas, projetos ou áreas, também é preciso ter os Centros de custo habilitados e cadastrados (item 11.3).
1. No lançamento, clique em "Ratear entre categorias" (com centros de custo: "Ratear entre categorias / centros de custo").
2. Escolha "Por valor" ou "Por %", preencha as linhas e use "Adicionar linha" se precisar. A soma precisa fechar com o valor ("Completar na última linha" ajuda).
3. Salve. Para voltar a uma categoria só: "Remover rateio".

## 5. Contas & Extratos (Gestão de caixa › Contas & Extratos)
### 5.1 Cadastrar conta (Administrador)
1. Clique em "Adicionar conta".
2. Escolha o tipo: Conta bancária, Cartão de crédito, Caixinha ou Outras contas (poupança, investimento, maquininha).
3. Preencha banco, agência, conta, data de início, saldo inicial e nome, e salve.
- O saldo inicial é o valor na data de início; movimentos anteriores a essa data não entram no saldo.
### 5.2 Editar, corrigir saldo inicial ou arquivar conta (Administrador)
Selecione a conta, clique no lápis ao lado do nome, altere e clique em Salvar. "Arquivar conta" tira a conta da lista e mantém o histórico. Para reativar: ligue "Ver arquivadas", abra a conta, lápis › "Reativar conta". Não há como excluir uma conta.
### 5.3 Ver o extrato
Selecione a conta à esquerda e use o seletor de período (setas, ou clique no período para escolher mês ou intervalo e Aplicar). Clique na descrição para abrir o lançamento. "Exportar PDF" e o ícone de impressora ficam no topo.
### 5.4 Transferência entre contas
1. Clique em "Nova transferência".
2. Preencha Sai de, Entra em, Valor e Data, e clique em Salvar.
- Não conta como receita nem despesa. Para desfazer ou corrigir: ícone de desfazer (seta curva) na linha do extrato, e lance de novo.
### 5.5 Desfazer uma conciliação
No extrato, clique no ícone de desfazer (seta curva) no fim da linha. A linha volta para a Conciliação. Quando o ícone não aparece, é uma baixa feita no sistema: abra o lançamento e use Estornar.
### 5.6 Saldo diferente do banco: o que conferir
- Há linhas "a conciliar"? Elas ainda não entram no saldo.
- O saldo inicial e a data dele estão certos (lápis da conta)?
- Falta importar algum período do extrato? Há movimento lançado em duplicidade ou descartado?

## 6. Importar extrato e conciliar
### 6.1 Importar o extrato do banco
1. Contas & Extratos, selecione a conta e clique em "Conciliar extrato".
2. Clique em Importar e escolha: Extrato em OFX, Extrato em planilha, ou Extrato ou fatura em PDF.
3. Escolha o arquivo, confira a prévia e confirme.
- OFX é o melhor formato; baixe no site do banco. Planilha: colunas Data, Descrição e Valor (saída negativa), com "Baixar modelo".
- PDF: escolha o tipo (extrato ou fatura de cartão), o arquivo (até 20 MB) e clique em "Ler PDF com IA". Revise o rascunho e clique em "Confirmar importação". O PDF não é guardado.
- Linhas já importadas são reconhecidas e ficam de fora.
- Não há botão para desfazer uma importação de extrato: linhas erradas podem ser descartadas.
### 6.2 Conciliar (modo Manual)
Em cada linha há três abas:
- Sugestão: lançamento agendado, transferência ou regra que combina. Confira e clique em OK.
- Nova transação: escolha Recebimento/Pagamento ou Transferência, preencha Nome e Categoria e clique em OK. "Criar agendamento detalhado" abre o formulário completo.
- Buscar / Criar vários: "Buscar recebimentos/pagamentos em aberto" liga a linha a um ou mais lançamentos; "Criar vários (rateio)" divide entre categorias (se o rateio estiver ativo).
- Valor diferente do agendado: o sistema pergunta o motivo (Tarifa de cartão, Desconto, Demais tarifas, Juros/multa ou Pagamento parcial) e a categoria da diferença.
- "Exibir palpites" preenche categoria e nome com base em regras e no que você já conciliou.
### 6.3 Conciliar várias de uma vez
Na Conciliação, escolha o modo "Em lote", marque as linhas, escolha a categoria (vazio = usa o palpite de cada linha) e clique em "Conciliar selecionadas". Linhas ligadas a conta agendada devem ser conciliadas no modo Manual.
### 6.4 Descartar e restaurar linha
Clique no ícone de descartar da linha e confirme; ela não entra no saldo. Para voltar: filtro Mostrar › Descartadas, Filtrar e Restaurar.
### 6.5 Fatura de cartão de crédito
Cadastre a conta do tipo Cartão de crédito e importe a fatura nela. O pagamento da fatura é uma transferência da conta do banco para a conta do cartão.
### 6.6 Regras de conciliação
Na linha, "Criar regra" (escolha o texto, a categoria e o contato). Administradores gerenciam tudo em Configurações › Regras: Nova regra, editar, excluir, ativar/desativar e "Aplicar às linhas pendentes". Com "Conciliar automaticamente" marcado, a linha já entra conciliada; desmarcado, vem como sugestão.

## 7. Fluxo de caixa
Mostra o saldo realizado e o projetado pelos agendamentos. Marque as contas e o período. Agendamentos vencidos em aberto não entram na projeção: em "Agendamentos Passados", use Conciliar (já aconteceu) ou Reprogramar (escolher nova data prevista; não muda o vencimento). O botão Exportar gera Excel ou PDF.

## 8. Resumo
Saldo das contas marcadas, gráfico do fluxo de caixa e próximos recebimentos e pagamentos, com vencidos. Tem impressão e "Exportar PDF".

## 9. Contatos
### 9.1 Cadastrar cliente, fornecedor, funcionário ou sócio
1. Contatos › escolha o tipo › "Novo cliente" (ou fornecedor, funcionário, sócio).
2. Para CNPJ, digite o número e clique em Buscar para preencher os dados. Complete contato, endereço e dados bancários/Pix.
3. Clique em Cadastrar.
Cadastro rápido: no campo Nome de um lançamento ou da Conciliação, abra a lista, escolha "Criar novo", informe tipo e nome e clique em Criar.
### 9.2 Editar ou arquivar contato
Selecione o contato e use os ícones Editar ou Arquivar. Contato não é excluído, só arquivado; "Ver arquivados" mostra e permite reativar. "Nova anotação" guarda observações.
### 9.3 Exportar contatos
Configurações › Empresa › Exportar contatos (Administrador).

## 10. Relatórios
### 10.1 Painel de acompanhamento (DRE gerencial)
Resultado por mês do ano. Escolha o ano, o Regime (Caixa ou Competência) e o centro de custo; "Ocultar categorias zeradas" limpa a visão. Clique num valor para ver os lançamentos que o formam. Ordem: Receitas operacionais (A), Custos operacionais (B), Despesas operacionais e outras receitas (C), Atividades de investimento (E), Atividades de financiamento (F).
### 10.2 Contas a receber, recebidas, a pagar e pagas
Escolha o regime, o período e os filtros (Nome, Descrição ou Referência, Valor, Categoria, Centro de custo, Conta; alguns ficam em "Mais opções de filtro") e clique em Filtrar. Não há filtro Situação nos relatórios. A descrição abre o lançamento. Dá para selecionar, excluir e editar em lote (item 4.10).
### 10.3 Exportar ou enviar um relatório
Botão Exportar › Excel (.xlsx) ou PDF.
### 10.4 Ainda não disponíveis ("Em breve")
Envelhecimento de contas a receber/pagar, Análise vertical, Análise horizontal, Unificado por lançamento, Unificado por agendamento, Transferências e Recebimentos perdidos.

## 11. Configurações (Administrador ou Proprietário)
### 11.1 Empresa
Editar dados, sócios, endereço, contatos e início do contrato pelo ícone de editar; enviar a logo; exportar contatos.
- "Limpar dados da empresa": apaga todos os lançamentos, importações, contas a pagar/receber e recorrências; mantém contas, categorias, contatos, centros de custo e regras. "Excluir a empresa" (só Proprietário): apaga tudo. As duas pedem o CNPJ/CPF para confirmar e não podem ser desfeitas.
### 11.2 Categorias
"Adicionar" › Nova categoria ou Novo subgrupo; informe Nome, Tipo (Entrada/Saída), Grupo da DRE e Subgrupo. Lápis edita, lixeira exclui; arrastar muda a ordem. Categoria já usada é arquivada, e o histórico continua.
### 11.3 Centros de custo
Clique em "Habilitar centros de custo" e depois "Criar novo centro de custo". O campo passa a aparecer nos lançamentos. Centro já usado é arquivado ao excluir.
### 11.4 Usuários
1. "Convidar usuários", informe nome, e-mail e papel, e clique em Adicionar.
2. Copie o link de convite e envie à pessoa (o sistema não envia e-mail). Ele vale uma vez, por 7 dias.
- Mudar papel, remover o acesso e gerar link para redefinir senha: ícones na linha do usuário.
### 11.5 Avançado
Meses para provisionamento (1 a 60), Regime de competência, Rateio por categoria e centro de custo, Programado no banco.
### 11.6 Importar do NIBO
Três passos: 1. Plano de contas (PDF da tela Configurações › Categorias do Nibo); 2. Lançamentos (Excel do relatório "Unificado por lançamento", período inteiro); 3. Transferências (Excel do relatório "Transferências"). Há prévia antes de gravar e "Desfazer importação" no histórico.

## 12. Empresas e acesso
- Criar empresa: ícone SYC Empresas › "Adicionar empresa" (ou, no nome da empresa no topo, "Criar nova empresa"). Digite o CNPJ e busque os dados; depois Sócios e Contatos. Se o CNPJ já foi cadastrado por outro usuário, peça ao responsável que convide você.
- Alterar a própria senha: avatar no rodapé da barra escura › Alterar senha. Mínimo de 8 caracteres, com letras e números. Sair fica no mesmo menu.
- Esqueci a senha: peça a um administrador da empresa um link (Configurações › Usuários); vale 24 horas.
`;
