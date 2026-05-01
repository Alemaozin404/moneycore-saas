export type Transaction = {
  id: string;
  user_id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  description: string;
  created_at: string;
};

export type PremiumInsight = {
  title: string;
  value: string;
  detail: string;
  level: "good" | "warn" | "danger" | "info";
};

export function brl(value: number) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function sumBy(transactions: Transaction[], type: "income" | "expense") {
  return transactions
    .filter((t) => t.type === type)
    .reduce((s, t) => s + Number(t.amount), 0);
}

function daysBetween(a: Date, b: Date) {
  return Math.max(1, Math.ceil((b.getTime() - a.getTime()) / 86400000));
}

export function analyze(transactions: Transaction[]) {
  const income = sumBy(transactions, "income");
  const expense = sumBy(transactions, "expense");
  const balance = income - expense;

  const now = Date.now();
  const last7 = transactions.filter((t) => now - new Date(t.created_at).getTime() <= 7 * 86400000);
  const last30 = transactions.filter((t) => now - new Date(t.created_at).getTime() <= 30 * 86400000);

  const weeklyExpense = sumBy(last7, "expense");
  const monthlyExpense = sumBy(last30, "expense");
  const monthlyIncome = sumBy(last30, "income");
  const monthlyPrediction = (weeklyExpense / 7) * 30;
  const dailyBurn = monthlyExpense / 30;
  const runwayDays = dailyBurn > 0 ? Math.floor(Math.max(balance, 0) / dailyBurn) : 999;
  const savingsRate = income > 0 ? (balance / income) * 100 : 0;
  const expenseRatio = income > 0 ? (expense / income) * 100 : 0;

  let score = income > 0 ? 70 : 0;
  if (income > 0 && expense / income > 0.8) score -= 20;
  if (expense > income) score -= 35;
  if (balance < 0) score -= 25;
  if (income > 0 && balance >= income * 0.2) score += 15;
  if (income > 0 && monthlyPrediction < income * 0.65) score += 10;
  if (runwayDays >= 90 && runwayDays < 999) score += 10;
  if (runwayDays < 30) score -= 15;

  score = Math.max(0, Math.min(100, Math.round(score)));

  const alerts: string[] = [];
  if (income === 0) alerts.push("Cadastre sua primeira renda para a IA calcular sua estratégia.");
  if (expense > income && income > 0) alerts.push("Você está gastando mais do que ganha. Corte gastos não essenciais agora.");
  if (monthlyPrediction > income && income > 0) alerts.push("Seu ritmo atual aponta prejuízo no fim do mês.");
  if (income > 0 && expense / income > 0.8) alerts.push("Seus gastos passaram de 80% da renda. Margem de segurança baixa.");
  if (balance >= income * 0.2 && income > 0) alerts.push("Você está protegendo saldo. Transforme parte em reserva e futuro.");
  if (alerts.length === 0) alerts.push("Controle estável. Continue registrando tudo e revise semanalmente.");

  const premiumInsights: PremiumInsight[] = [
    {
      title: "Taxa de sobra",
      value: `${Math.max(0, savingsRate).toFixed(0)}%`,
      detail: savingsRate >= 20 ? "Boa margem para reserva/investimento." : "Meta recomendada: sobrar pelo menos 20% da renda.",
      level: savingsRate >= 20 ? "good" : savingsRate >= 10 ? "warn" : "danger",
    },
    {
      title: "Burn rate diário",
      value: brl(dailyBurn),
      detail: "Média de gasto por dia com base nos últimos 30 dias.",
      level: dailyBurn > 0 && income > 0 && dailyBurn * 30 > income * 0.8 ? "warn" : "info",
    },
    {
      title: "Autonomia estimada",
      value: runwayDays >= 999 ? "∞" : `${runwayDays} dias`,
      detail: runwayDays >= 90 ? "Reserva confortável." : runwayDays >= 30 ? "Reserva aceitável, mas precisa crescer." : "Reserva crítica. Priorize caixa.",
      level: runwayDays >= 90 ? "good" : runwayDays >= 30 ? "warn" : "danger",
    },
    {
      title: "Pressão de gastos",
      value: `${expenseRatio.toFixed(0)}%`,
      detail: "Quanto da renda total já foi consumida por gastos registrados.",
      level: expenseRatio <= 65 ? "good" : expenseRatio <= 85 ? "warn" : "danger",
    },
  ];

  const actionPlan = buildActionPlan({ income, expense, balance, monthlyPrediction, savingsRate, runwayDays });

  return {
    income,
    expense,
    balance,
    monthlyIncome,
    monthlyExpense,
    monthlyPrediction,
    dailyBurn,
    runwayDays,
    savingsRate,
    expenseRatio,
    score,
    alerts,
    premiumInsights,
    actionPlan,
  };
}

function buildActionPlan(input: {
  income: number;
  expense: number;
  balance: number;
  monthlyPrediction: number;
  savingsRate: number;
  runwayDays: number;
}) {
  const actions: string[] = [];

  if (input.income <= 0) {
    actions.push("Registre sua renda principal para liberar análise precisa.");
    actions.push("Cadastre seus gastos fixos primeiro: aluguel, energia, internet e alimentação.");
    actions.push("Depois registre gastos variáveis por 7 dias para calibrar a previsão.");
    return actions;
  }

  if (input.expense > input.income) {
    actions.push("Corte imediatamente qualquer gasto não essencial até o saldo voltar para positivo.");
  }

  if (input.monthlyPrediction > input.income) {
    const cut = input.monthlyPrediction - input.income;
    actions.push(`Reduza pelo menos ${brl(cut)} no mês para não fechar no negativo.`);
  }

  if (input.savingsRate < 20) {
    const target = input.income * 0.2;
    actions.push(`Separe ${brl(target)} como meta mínima de sobra mensal.`);
  }

  if (input.runwayDays < 90) {
    actions.push("Monte uma reserva de 3 meses antes de aumentar lazer, compras ou assinaturas.");
  }

  actions.push("Faça revisão semanal: renda, gastos, saldo, categoria que mais sangrou e decisão de corte.");

  return actions.slice(0, 5);
}

export function categoryData(transactions: Transaction[]) {
  const map = new Map<string, number>();
  transactions
    .filter((t) => t.type === "expense")
    .forEach((t) => map.set(t.category, (map.get(t.category) || 0) + Number(t.amount)));

  return Array.from(map.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function buildFinancialWhatsAppSummary(transactions: Transaction[]) {
  const stats = analyze(transactions);
  const topCategory = categoryData(transactions)[0];

  return `💎 *MoneyCore Premium - Resumo inteligente*

Entradas: ${brl(stats.income)}
Gastos: ${brl(stats.expense)}
Saldo: ${brl(stats.balance)}
Score financeiro: ${stats.score}%
Previsão mensal de gastos: ${brl(stats.monthlyPrediction)}
Autonomia estimada: ${stats.runwayDays >= 999 ? "sem risco calculado" : `${stats.runwayDays} dias`}
${topCategory ? `Categoria que mais gastou: ${topCategory.name} (${brl(topCategory.value)})` : "Categoria que mais gastou: sem dados ainda"}

*Plano de ação:*
${stats.actionPlan.map((a, i) => `${i + 1}. ${a}`).join("\n")}

Acesse seu dashboard para atualizar seus lançamentos.`;
}

export type ManagerSeverity = "safe" | "attention" | "risk" | "critical";

export type BudgetControl = {
  category: string;
  spent: number;
  limit: number;
  remaining: number;
  usage: number;
  status: ManagerSeverity;
  decision: string;
};

export type AIFinancialManager = {
  title: string;
  status: ManagerSeverity;
  score: number;
  verdict: string;
  diagnosis: string;
  monthlyIncome: number;
  monthlyExpense: number;
  currentBalance: number;
  projectedExpense: number;
  projectedEndBalance: number;
  maxDailySpend: number;
  emergencyMode: boolean;
  topLeak?: { category: string; amount: number; share: number };
  orders: string[];
  watchlist: string[];
  budget: BudgetControl[];
};

const budgetRules: Record<string, number> = {
  Necessidades: 0.5,
  Reserva: 0.2,
  Investimento: 0.15,
  Lazer: 0.1,
  "Amor/Presentes": 0.05,
  Livre: 0.05,
  Dívida: 0.15,
  Outros: 0.05,
};

function severityFromUsage(usage: number): ManagerSeverity {
  if (usage >= 1.15) return "critical";
  if (usage >= 1) return "risk";
  if (usage >= 0.75) return "attention";
  return "safe";
}

function managerStatus(score: number): ManagerSeverity {
  if (score < 35) return "critical";
  if (score < 55) return "risk";
  if (score < 75) return "attention";
  return "safe";
}

function statusLabel(status: ManagerSeverity) {
  const labels = {
    safe: "Controle saudável",
    attention: "Atenção necessária",
    risk: "Risco financeiro",
    critical: "Modo emergência",
  } satisfies Record<ManagerSeverity, string>;

  return labels[status];
}

export function buildAIFinancialManager(transactions: Transaction[]): AIFinancialManager {
  const stats = analyze(transactions);
  const expensesByCategory = categoryData(transactions);
  const income = stats.income;
  const expense = stats.expense;
  const balance = stats.balance;
  const dailyBurn = stats.dailyBurn;
  const daysLeft = Math.max(1, 30 - new Date().getDate());
  const projectedExpense = stats.monthlyPrediction;
  const projectedEndBalance = income - projectedExpense;
  const emergencyMode = income > 0 && (expense > income || projectedEndBalance < 0 || stats.expenseRatio >= 95);

  let score = stats.score;
  if (emergencyMode) score -= 20;
  if (stats.savingsRate >= 20) score += 10;
  if (stats.expenseRatio >= 90) score -= 15;
  if (stats.runwayDays < 30) score -= 15;
  score = Math.max(0, Math.min(100, Math.round(score)));

  const status = managerStatus(score);
  const maxDailySpend = income > 0 ? Math.max(0, (income * 0.8 - expense) / daysLeft) : 0;
  const top = expensesByCategory[0];
  const topLeak = top && expense > 0 ? { category: top.name, amount: top.value, share: (top.value / expense) * 100 } : undefined;

  const budget = Object.entries(budgetRules).map(([category, percent]) => {
    const spent = expensesByCategory.find((item) => item.name === category)?.value || 0;
    const limit = income > 0 ? income * percent : 0;
    const usage = limit > 0 ? spent / limit : spent > 0 ? 2 : 0;
    const status = severityFromUsage(usage);

    let decision = "Liberado";
    if (status === "attention") decision = "Acompanhar de perto";
    if (status === "risk") decision = "Pausar novos gastos";
    if (status === "critical") decision = "Cortar imediatamente";

    return {
      category,
      spent,
      limit,
      remaining: Math.max(0, limit - spent),
      usage: Math.round(usage * 100),
      status,
      decision,
    };
  }).sort((a, b) => b.usage - a.usage);

  const orders: string[] = [];
  const watchlist: string[] = [];

  if (income <= 0) {
    orders.push("Registrar renda principal. Sem renda cadastrada, nenhum gerente financeiro consegue controlar limite real.");
    orders.push("Cadastrar gastos fixos primeiro: moradia, internet, energia, alimentação, transporte e dívidas.");
  }

  if (emergencyMode) {
    orders.push("Ativar modo emergência: bloquear lazer, livre e compras não essenciais até o saldo projetado ficar positivo.");
  }

  if (projectedEndBalance < 0) {
    orders.push(`Cortar pelo menos ${brl(Math.abs(projectedEndBalance))} neste mês para não fechar negativo.`);
  }

  if (topLeak && topLeak.share >= 35) {
    orders.push(`Atacar vazamento principal: ${topLeak.category} concentra ${topLeak.share.toFixed(0)}% dos gastos.`);
    watchlist.push(`${topLeak.category}: gasto dominante detectado. Exigir justificativa antes de novos lançamentos.`);
  }

  if (stats.savingsRate < 10 && income > 0) {
    orders.push(`Criar sobra mínima: separar ${brl(income * 0.1)} antes de qualquer gasto variável.`);
  } else if (stats.savingsRate < 20 && income > 0) {
    orders.push(`Subir reserva: mirar ${brl(income * 0.2)} de sobra mensal.`);
  }

  const criticalBudgets = budget.filter((item) => item.status === "critical" || item.status === "risk").slice(0, 3);
  criticalBudgets.forEach((item) => {
    watchlist.push(`${item.category}: ${item.usage}% do limite usado. Decisão: ${item.decision}.`);
  });

  if (maxDailySpend <= 0 && income > 0) {
    orders.push("Gasto diário permitido zerado. Só registre despesas obrigatórias até virar o mês ou entrar nova renda.");
  } else if (income > 0) {
    orders.push(`Limite operacional diário recomendado: no máximo ${brl(maxDailySpend)} até o fim do mês.`);
  }

  if (orders.length === 0) {
    orders.push("Manter rotina: registrar tudo, revisar categorias e preservar pelo menos 20% da renda.");
  }

  if (watchlist.length === 0) {
    watchlist.push("Nenhum vazamento crítico detectado. Continue alimentando o sistema para a IA ficar mais precisa.");
  }

  return {
    title: "Gerente IA Programado",
    status,
    score,
    verdict: statusLabel(status),
    diagnosis: emergencyMode
      ? "Seu dinheiro precisa de contenção. O sistema detectou risco de fechar negativo ou consumo excessivo da renda."
      : score >= 75
        ? "Seu fluxo está controlado. O foco agora é proteger reserva, reduzir desperdícios e acelerar metas."
        : "Seu fluxo ainda não está ruim, mas existe pressão de gastos. O gerente vai limitar categorias e priorizar caixa.",
    monthlyIncome: income,
    monthlyExpense: expense,
    currentBalance: balance,
    projectedExpense,
    projectedEndBalance,
    maxDailySpend,
    emergencyMode,
    topLeak,
    orders: orders.slice(0, 6),
    watchlist: watchlist.slice(0, 5),
    budget,
  };
}
