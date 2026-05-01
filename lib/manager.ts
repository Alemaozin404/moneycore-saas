import { brl, categoryData, Transaction, analyze } from "@/lib/money";

export type MoneyGoal = {
  id: string;
  user_id?: string;
  title: string;
  target_amount: number;
  current_amount: number;
  deadline?: string | null;
  created_at?: string;
};

export type Budget = {
  id: string;
  user_id?: string;
  category: string;
  limit_amount: number;
  created_at?: string;
};

export type Bill = {
  id: string;
  user_id?: string;
  title: string;
  amount: number;
  due_date: string;
  category: string;
  paid: boolean;
  created_at?: string;
};

export type Debt = {
  id: string;
  user_id?: string;
  title: string;
  total_amount: number;
  paid_amount: number;
  interest_rate: number;
  due_date?: string | null;
  created_at?: string;
};

export type PurchaseDecision = {
  decision: "approved" | "caution" | "denied";
  title: string;
  reason: string;
  impact: string;
  actions: string[];
};

const DEFAULT_BUDGET_RULES: Record<string, number> = {
  Necessidades: 0.5,
  Reserva: 0.2,
  Investimento: 0.15,
  Lazer: 0.1,
  "Amor/Presentes": 0.05,
  Livre: 0.05,
  Dívida: 0.15,
  Outros: 0.05,
};

export function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function currentMonthTransactions(transactions: Transaction[]) {
  const key = monthKey();
  return transactions.filter((t) => String(t.created_at || "").startsWith(key));
}

export function budgetRows(transactions: Transaction[], budgets: Budget[]) {
  const monthly = currentMonthTransactions(transactions);
  const spentByCategory = categoryData(monthly);
  const stats = analyze(monthly.length ? monthly : transactions);
  const income = Math.max(0, stats.income);
  const budgetMap = new Map(budgets.map((b) => [b.category, Number(b.limit_amount)]));
  const categories = Array.from(new Set([...Object.keys(DEFAULT_BUDGET_RULES), ...spentByCategory.map((x) => x.name), ...budgets.map((b) => b.category)]));

  return categories.map((category) => {
    const spent = spentByCategory.find((x) => x.name === category)?.value || 0;
    const fallbackLimit = income > 0 ? income * (DEFAULT_BUDGET_RULES[category] || 0.05) : 0;
    const limit = budgetMap.get(category) || fallbackLimit;
    const usage = limit > 0 ? (spent / limit) * 100 : spent > 0 ? 200 : 0;
    let status = "Seguro";
    let action = "Liberado";
    if (usage >= 100) { status = "Estourado"; action = "Cortar novos gastos"; }
    else if (usage >= 85) { status = "Risco"; action = "Exigir aprovação"; }
    else if (usage >= 70) { status = "Atenção"; action = "Reduzir ritmo"; }
    return { category, spent, limit, remaining: Math.max(0, limit - spent), usage: Math.round(usage), status, action };
  }).sort((a, b) => b.usage - a.usage);
}

export function buildMoneyScore(transactions: Transaction[], goals: MoneyGoal[], budgets: Budget[], bills: Bill[], debts: Debt[]) {
  const stats = analyze(transactions);
  const budgetsControl = budgetRows(transactions, budgets);
  const unpaidBills = bills.filter((b) => !b.paid).reduce((sum, b) => sum + Number(b.amount), 0);
  const openDebt = debts.reduce((sum, d) => sum + Math.max(0, Number(d.total_amount) - Number(d.paid_amount || 0)), 0);
  const goalProgress = goals.length ? goals.reduce((sum, g) => sum + Math.min(100, Number(g.current_amount) / Number(g.target_amount) * 100), 0) / goals.length : 0;

  let score = stats.score;
  if (stats.savingsRate >= 20) score += 12;
  if (stats.savingsRate < 5 && stats.income > 0) score -= 18;
  if (budgetsControl.some((b) => b.usage >= 100)) score -= 15;
  if (budgetsControl.some((b) => b.usage >= 85)) score -= 8;
  if (unpaidBills > stats.balance && unpaidBills > 0) score -= 12;
  if (openDebt > stats.income && stats.income > 0) score -= 10;
  if (goalProgress >= 50) score += 8;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function simulatePurchase(amount: number, description: string, transactions: Transaction[], bills: Bill[], debts: Debt[]): PurchaseDecision {
  const stats = analyze(transactions);
  const unpaidBills = bills.filter((b) => !b.paid).reduce((sum, b) => sum + Number(b.amount), 0);
  const openDebt = debts.reduce((sum, d) => sum + Math.max(0, Number(d.total_amount) - Number(d.paid_amount || 0)), 0);
  const afterBalance = stats.balance - amount;
  const safeReserve = Math.max(100, stats.income * 0.1);
  const label = description?.trim() || "essa compra";

  if (!amount || amount <= 0) {
    return { decision: "denied", title: "Valor inválido", reason: "Digite um valor real para simular.", impact: "Sem cálculo.", actions: ["Informe o valor da compra."] };
  }

  if (afterBalance < 0) {
    return {
      decision: "denied",
      title: `Não compre ${label}`,
      reason: "Essa compra deixaria seu saldo negativo.",
      impact: `Saldo após compra: ${brl(afterBalance)}.`,
      actions: ["Adie a compra.", "Procure renda extra ou corte outra categoria.", "Priorize contas obrigatórias."],
    };
  }

  if (unpaidBills > 0 && afterBalance < unpaidBills) {
    return {
      decision: "denied",
      title: `Compra bloqueada: ${label}`,
      reason: "Você tem contas futuras maiores que o saldo que sobraria.",
      impact: `Contas pendentes: ${brl(unpaidBills)}. Sobra após compra: ${brl(afterBalance)}.`,
      actions: ["Pague ou reserve dinheiro para as contas primeiro.", "Reduza o valor da compra.", "Reavalie depois da próxima entrada."],
    };
  }

  if (afterBalance < safeReserve || openDebt > stats.income) {
    return {
      decision: "caution",
      title: `Só compre com corte compensatório`,
      reason: "A compra não quebra o caixa, mas pressiona sua margem de segurança.",
      impact: `Saldo após compra: ${brl(afterBalance)}. Reserva mínima recomendada: ${brl(safeReserve)}.`,
      actions: [`Corte ${brl(amount)} em lazer/livre.`, "Não parcele se já tiver dívida aberta.", "Registre a compra imediatamente."],
    };
  }

  return {
    decision: "approved",
    title: `Compra aprovada com controle`,
    reason: "Seu saldo suporta a compra sem romper contas futuras nem reserva mínima.",
    impact: `Saldo após compra: ${brl(afterBalance)}.`,
    actions: ["Registre a despesa.", "Mantenha o limite diário.", "Não transforme aprovação única em gasto recorrente."],
  };
}

export function weeklyReport(transactions: Transaction[], goals: MoneyGoal[], budgets: Budget[], bills: Bill[], debts: Debt[]) {
  const stats = analyze(transactions);
  const top = categoryData(transactions)[0];
  const score = buildMoneyScore(transactions, goals, budgets, bills, debts);
  const rows = budgetRows(transactions, budgets);
  const worstBudget = rows[0];
  const unpaidBills = bills.filter((b) => !b.paid).reduce((s, b) => s + Number(b.amount), 0);
  const openDebt = debts.reduce((s, d) => s + Math.max(0, Number(d.total_amount) - Number(d.paid_amount || 0)), 0);

  return {
    title: "Relatório executivo MoneyCore",
    score,
    summary: [
      `Entradas: ${brl(stats.income)}`,
      `Gastos: ${brl(stats.expense)}`,
      `Saldo: ${brl(stats.balance)}`,
      `Previsão mensal: ${brl(stats.monthlyPrediction)}`,
      top ? `Maior vazamento: ${top.name} com ${brl(top.value)}` : "Maior vazamento: sem dados",
      worstBudget ? `Orçamento crítico: ${worstBudget.category} em ${worstBudget.usage}%` : "Orçamento crítico: sem dados",
      `Contas pendentes: ${brl(unpaidBills)}`,
      `Dívidas abertas: ${brl(openDebt)}`,
    ],
    orders: [
      score < 50 ? "Modo contenção: cortar gasto variável até recuperar score." : "Manter rotina de registro e revisão semanal.",
      stats.savingsRate < 20 && stats.income > 0 ? `Separar pelo menos ${brl(stats.income * 0.2)} como sobra/meta.` : "Preservar sobra mensal acima de 20%.",
      unpaidBills > stats.balance ? "Reservar dinheiro para contas futuras antes de qualquer compra." : "Contas futuras cabem no caixa atual.",
      openDebt > 0 ? "Acelerar quitação de dívidas antes de aumentar lazer." : "Sem dívida aberta cadastrada. Bom ponto de controle.",
    ],
  };
}

export function exportTransactionsCsv(transactions: Transaction[]) {
  const header = ["data", "tipo", "valor", "categoria", "descricao"];
  const rows = transactions.map((t) => [
    new Date(t.created_at).toLocaleDateString("pt-BR"),
    t.type,
    String(t.amount).replace(".", ","),
    t.category,
    t.description,
  ]);
  return [header, ...rows].map((row) => row.map((cell) => `"${String(cell || "").replace(/"/g, '""')}"`).join(";")).join("\n");
}
