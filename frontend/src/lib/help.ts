/** Perguntas prontas da Ajuda, conforme a tela (o começo do nome do módulo decide o grupo) */
const BY_SCREEN: [RegExp, string[]][] = [
  [/^recorrencias-/, ['Como excluir um lançamento de recorrência?', 'Como parar uma recorrência?', 'Como mudar o valor de uma recorrência?']],
  [/^agendar-/, ['Como lançar uma conta que se repete todo mês?', 'Como parcelar um lançamento?', 'Qual a diferença entre vencimento e competência?']],
  [/^contas-(receber|pagar)$/, ['Como dar baixa em vários lançamentos?', 'Como excluir um lançamento de recorrência?', 'Como desfazer uma baixa?', 'Como editar vários de uma vez?']],
  [/^contas-extratos$/, ['Como importar o extrato do banco?', 'Como conciliar o extrato?', 'Por que o saldo está diferente do banco?', 'Como lançar uma transferência entre contas?']],
  [/^fluxo-caixa$/, ['Por que os vencidos não entram na projeção?', 'Como mudar a data prevista de um lançamento?', 'Como exportar o fluxo de caixa?']],
  [/^(clientes|fornecedores|funcionarios|socios)$/, ['Como cadastrar um contato?', 'Como arquivar um contato?', 'Como exportar meus contatos?']],
  [/^rel-/, ['Qual a diferença entre caixa e competência?', 'Como exportar um relatório em PDF?', 'Como trocar a categoria de vários lançamentos?']],
  [/^config-/, ['Como convidar um usuário?', 'Como criar uma categoria?', 'Como usar centros de custo?', 'Como criar uma regra de conciliação?']],
  [/^empresas$/, ['Como cadastrar uma empresa?', 'Como convidar um usuário?', 'Como trocar de empresa?']],
];

const DEFAULT = ['Como importar o extrato do banco?', 'Como agendar um pagamento?', 'Como excluir um lançamento de recorrência?', 'Como cadastrar um fornecedor?'];

export const helpSuggestions = (module: string) => BY_SCREEN.find(([re]) => re.test(module))?.[1] ?? DEFAULT;
