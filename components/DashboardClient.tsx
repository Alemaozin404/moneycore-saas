"use client";

import { useEffect, useMemo, useState } from "react";
import type React from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { analyze, brl, categoryData, Transaction } from "@/lib/money";
import { Budget, Bill, Debt, MoneyGoal, budgetRows, buildMoneyScore, exportTransactionsCsv, simulatePurchase, weeklyReport } from "@/lib/manager";
import {
  Crown,
  Key,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  CalendarDays,
  CreditCard,
  FileDown,
  Gauge,
  Landmark,
  WalletCards,
  Zap,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

const categories = ["Necessidades", "Reserva", "Investimento", "Lazer", "Amor/Presentes", "Livre", "Dívida", "Outros"];
const FREE_TRANSACTION_LIMIT = 50;

export default function DashboardClient({
  userEmail,
  plan,
  initialTransactions,
}: {
  userEmail: string;
  plan: string;
  initialTransactions: Transaction[];
}) {
  const supabase = createClient();
  const isPremium = plan === "premium";
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [form, setForm] = useState({ type: "income", amount: "", category: "Necessidades", description: "" });
  const [phone, setPhone] = useState("");
  const [phoneForm, setPhoneForm] = useState("");
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyForm, setKeyForm] = useState("");
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error" | "info"; message: string } | null>(null);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [goals, setGoals] = useState<MoneyGoal[]>([]);
  const [budgetForm, setBudgetForm] = useState({ category: "Necessidades", limit_amount: "" });
  const [billForm, setBillForm] = useState({ title: "", amount: "", due_date: "", category: "Necessidades" });
  const [debtForm, setDebtForm] = useState({ title: "", total_amount: "", paid_amount: "0", interest_rate: "0", due_date: "" });
  const [goalForm, setGoalForm] = useState({ title: "", target_amount: "", current_amount: "0", deadline: "" });
  const [purchaseForm, setPurchaseForm] = useState({ description: "", amount: "" });

  const stats = useMemo(() => analyze(transactions), [transactions]);
  const chart = useMemo(() => categoryData(transactions), [transactions]);
  const expandedScore = useMemo(() => buildMoneyScore(transactions, goals, budgets, bills, debts), [transactions, goals, budgets, bills, debts]);
  const budgetControl = useMemo(() => budgetRows(transactions, budgets), [transactions, budgets]);
  const report = useMemo(() => weeklyReport(transactions, goals, budgets, bills, debts), [transactions, goals, budgets, bills, debts]);
  const purchaseDecision = useMemo(() => simulatePurchase(Number(purchaseForm.amount), purchaseForm.description, transactions, bills, debts), [purchaseForm, transactions, bills, debts]);
  const unpaidBillsTotal = bills.filter((b) => !b.paid).reduce((sum, b) => sum + Number(b.amount), 0);
  const openDebtTotal = debts.reduce((sum, d) => sum + Math.max(0, Number(d.total_amount) - Number(d.paid_amount || 0)), 0);
  const freeLimitReached = !isPremium && transactions.length >= FREE_TRANSACTION_LIMIT;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const payment = params.get("payment");

    if (payment === "success") setNotification({ type: "success", message: "Pagamento aprovado. Premium ativado." });
    if (payment === "failure") setNotification({ type: "error", message: "Pagamento falhou. Tente novamente." });
    if (payment === "pending") setNotification({ type: "info", message: "Pagamento pendente. Aguarde a confirmação." });
    if (payment) window.history.replaceState({}, "", window.location.pathname);
  }, []);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 5000);
    return () => clearTimeout(timer);
  }, [notification]);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((data) => {
        if (data?.phone) {
          setPhone(data.phone);
          setPhoneForm(data.phone);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    async function loadExpansionData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [budgetRes, billRes, debtRes, goalRes] = await Promise.all([
        supabase.from("budgets").select("*").eq("user_id", user.id).order("category"),
        supabase.from("bills").select("*").eq("user_id", user.id).order("due_date", { ascending: true }),
        supabase.from("debts").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("goals").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      if (budgetRes.data) setBudgets(budgetRes.data as Budget[]);
      if (billRes.data) setBills(billRes.data as Bill[]);
      if (debtRes.data) setDebts(debtRes.data as Debt[]);
      if (goalRes.data) setGoals(goalRes.data as MoneyGoal[]);
    }
    loadExpansionData();
  }, [supabase]);

  async function savePhone() {
    const cleanPhone = phoneForm.replace(/\D/g, "");

    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: cleanPhone }),
    });
    const data = await res.json();

    if (!res.ok || !data.success) {
      setNotification({ type: "error", message: data.error || "Erro ao salvar telefone." });
      return;
    }

    setPhone(data.phone);
    setPhoneForm(data.phone);
    setShowPhoneModal(false);
    setNotification({ type: "success", message: "WhatsApp salvo com sucesso." });
  }

  async function activateKey() {
    if (!keyForm.trim()) {
      setNotification({ type: "error", message: "Digite uma key válida." });
      return;
    }

    const res = await fetch("/api/activate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: keyForm.trim() }),
    });
    const data = await res.json();

    if (!res.ok || !data.success) {
      setNotification({ type: "error", message: data.error || "Key inválida ou já usada." });
      return;
    }

    setNotification({ type: "success", message: data.whatsappDemo ? "Premium ativado. WhatsApp em modo demo." : "Premium ativado com sucesso." });
    setShowKeyModal(false);
    setTimeout(() => window.location.reload(), 900);
  }

  async function sendPremiumWhatsApp(mode: "summary" | "tip" = "summary") {
    if (!isPremium) {
      setNotification({ type: "error", message: "Envio para WhatsApp é exclusivo do Premium." });
      return;
    }
    if (!phone) {
      setShowPhoneModal(true);
      setNotification({ type: "info", message: "Cadastre seu WhatsApp primeiro." });
      return;
    }

    setSendingWhatsApp(true);
    const res = await fetch("/api/whatsapp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    const data = await res.json();
    setSendingWhatsApp(false);

    if (!res.ok || !data.success) {
      setNotification({ type: "error", message: data.error || "Erro ao enviar WhatsApp." });
      return;
    }

    if (data.url) {
      window.open(data.url, "_blank", "noopener,noreferrer");
    }

    setNotification({
      type: "success",
      message: "WhatsApp aberto com a mensagem pronta.",
    });
  }

  async function addTransaction(e: React.FormEvent) {
    e.preventDefault();

    if (freeLimitReached) {
      setNotification({ type: "error", message: `Plano Free limitado a ${FREE_TRANSACTION_LIMIT} lançamentos. Ative Premium.` });
      return;
    }

    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setNotification({ type: "error", message: "Valor inválido." });
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return (location.href = "/login");

    const payload = {
      user_id: user.id,
      type: form.type,
      amount,
      category: form.category,
      description: form.description || "Sem descrição",
    };

    const { data, error } = await supabase.from("transactions").insert(payload).select("*").single();
    if (error) {
      setNotification({ type: "error", message: error.message });
      return;
    }

    setTransactions([data, ...transactions]);
    setForm({ type: "income", amount: "", category: "Necessidades", description: "" });
  }

  async function remove(id: string) {
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) {
      setNotification({ type: "error", message: error.message });
      return;
    }
    setTransactions(transactions.filter((t) => t.id !== id));
  }

  async function requireUserId() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      location.href = "/login";
      return null;
    }
    return user.id;
  }

  async function saveBudget(e: React.FormEvent) {
    e.preventDefault();
    const userId = await requireUserId();
    if (!userId) return;
    const limit = Number(budgetForm.limit_amount);
    if (!Number.isFinite(limit) || limit < 0) return setNotification({ type: "error", message: "Limite de orçamento inválido." });
    const { data, error } = await supabase.from("budgets").upsert({ user_id: userId, category: budgetForm.category, limit_amount: limit }, { onConflict: "user_id,category" }).select("*").single();
    if (error) return setNotification({ type: "error", message: error.message });
    setBudgets([data as Budget, ...budgets.filter((b) => b.category !== budgetForm.category)]);
    setBudgetForm({ category: "Necessidades", limit_amount: "" });
    setNotification({ type: "success", message: "Orçamento salvo." });
  }

  async function saveBill(e: React.FormEvent) {
    e.preventDefault();
    const userId = await requireUserId();
    if (!userId) return;
    const amount = Number(billForm.amount);
    if (!billForm.title || !billForm.due_date || amount <= 0) return setNotification({ type: "error", message: "Preencha conta, valor e vencimento." });
    const { data, error } = await supabase.from("bills").insert({ user_id: userId, title: billForm.title, amount, due_date: billForm.due_date, category: billForm.category, paid: false }).select("*").single();
    if (error) return setNotification({ type: "error", message: error.message });
    setBills([...bills, data as Bill].sort((a, b) => String(a.due_date).localeCompare(String(b.due_date))));
    setBillForm({ title: "", amount: "", due_date: "", category: "Necessidades" });
  }

  async function toggleBillPaid(bill: Bill) {
    const { data, error } = await supabase.from("bills").update({ paid: !bill.paid }).eq("id", bill.id).select("*").single();
    if (error) return setNotification({ type: "error", message: error.message });
    setBills(bills.map((b) => b.id === bill.id ? data as Bill : b));
  }

  async function saveDebt(e: React.FormEvent) {
    e.preventDefault();
    const userId = await requireUserId();
    if (!userId) return;
    const total = Number(debtForm.total_amount);
    if (!debtForm.title || total <= 0) return setNotification({ type: "error", message: "Preencha a dívida e o valor total." });
    const payload = { user_id: userId, title: debtForm.title, total_amount: total, paid_amount: Number(debtForm.paid_amount || 0), interest_rate: Number(debtForm.interest_rate || 0), due_date: debtForm.due_date || null };
    const { data, error } = await supabase.from("debts").insert(payload).select("*").single();
    if (error) return setNotification({ type: "error", message: error.message });
    setDebts([data as Debt, ...debts]);
    setDebtForm({ title: "", total_amount: "", paid_amount: "0", interest_rate: "0", due_date: "" });
  }

  async function saveGoal(e: React.FormEvent) {
    e.preventDefault();
    const userId = await requireUserId();
    if (!userId) return;
    const target = Number(goalForm.target_amount);
    if (!goalForm.title || target <= 0) return setNotification({ type: "error", message: "Preencha meta e valor alvo." });
    const { data, error } = await supabase.from("goals").insert({ user_id: userId, title: goalForm.title, target_amount: target, current_amount: Number(goalForm.current_amount || 0), deadline: goalForm.deadline || null }).select("*").single();
    if (error) return setNotification({ type: "error", message: error.message });
    setGoals([data as MoneyGoal, ...goals]);
    setGoalForm({ title: "", target_amount: "", current_amount: "0", deadline: "" });
  }

  async function deleteRecord(table: "budgets" | "bills" | "debts" | "goals", id: string) {
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) return setNotification({ type: "error", message: error.message });
    if (table === "budgets") setBudgets(budgets.filter((x) => x.id !== id));
    if (table === "bills") setBills(bills.filter((x) => x.id !== id));
    if (table === "debts") setDebts(debts.filter((x) => x.id !== id));
    if (table === "goals") setGoals(goals.filter((x) => x.id !== id));
  }

  function downloadCsv() {
    const csv = exportTransactionsCsv(transactions);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "moneycore-lancamentos.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function logout() {
    await supabase.auth.signOut();
    location.href = "/";
  }

  async function goPremium() {
    const res = await fetch("/api/checkout", { method: "POST" });
    const data = await res.json();
    if (data.url) location.href = data.url;
    else setNotification({ type: "error", message: data.error || "Configure Mercado Pago no .env.local." });
  }

  const notificationStyles = {
    success: "border-core-green/40 bg-core-green/10 text-core-green",
    error: "border-red-400/40 bg-red-400/10 text-red-200",
    info: "border-core-blue/40 bg-core-blue/10 text-core-blue",
  };

  return (
    <main className="min-h-screen px-5 py-6">
      {notification && (
        <div className={`fixed right-4 top-4 z-50 max-w-md rounded-2xl border p-4 shadow-2xl backdrop-blur ${notificationStyles[notification.type]}`}>
          <p className="font-medium">{notification.message}</p>
        </div>
      )}

      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.06] px-3 py-1 text-xs uppercase tracking-[.18em] text-white/55">
              {isPremium ? <Crown size={14} className="text-core-green" /> : <Lock size={14} />} Plano {isPremium ? "Premium" : "Free"}
            </div>
            <h1 className="text-4xl font-black tracking-[-.07em]">Dashboard MoneyCore</h1>
            <p className="mt-1 text-white/55">{userEmail}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a href="#gerente" className="btn btn-ghost inline-flex items-center gap-2"><Gauge size={18} /> Gerente IA</a>
            <a href="#orcamentos" className="btn btn-ghost inline-flex items-center gap-2"><WalletCards size={18} /> Orçamentos</a>
            <Link href="/dashboard/goals" className="btn btn-ghost inline-flex items-center gap-2">
              <Target size={18} /> Metas
            </Link>
            <button onClick={() => setShowPhoneModal(true)} className={`btn btn-ghost inline-flex items-center gap-2 ${phone ? "text-core-green" : ""}`}>
              <MessageCircle size={18} /> {phone ? "WhatsApp OK" : "WhatsApp"}
            </button>
            {isPremium && (
              <button onClick={() => sendPremiumWhatsApp("summary")} disabled={sendingWhatsApp} className="btn btn-primary inline-flex items-center gap-2 disabled:opacity-60">
                <Send size={18} /> {sendingWhatsApp ? "Enviando..." : "Enviar resumo"}
              </button>
            )}
            {!isPremium && (
              <>
                <button onClick={() => setShowKeyModal(true)} className="btn btn-ghost inline-flex items-center gap-2">
                  <Key size={18} /> Key
                </button>
                <button onClick={goPremium} className="btn btn-primary inline-flex items-center gap-2">
                  <Crown size={18} /> Premium
                </button>
              </>
            )}
            <button onClick={logout} className="btn btn-ghost inline-flex items-center gap-2">
              <LogOut size={18} /> Sair
            </button>
          </div>
        </header>

        {!isPremium && (
          <section className="mb-5 rounded-3xl border border-core-yellow/25 bg-core-yellow/10 p-5">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="text-xl font-black tracking-[-.04em]">Premium libera o produto completo</h2>
                <p className="mt-1 text-white/65">
                  Free: {transactions.length}/{FREE_TRANSACTION_LIMIT} lançamentos. Premium: ilimitado, diagnóstico avançado, plano de ação e WhatsApp inteligente.
                </p>
              </div>
              <button onClick={goPremium} className="btn btn-primary inline-flex items-center justify-center gap-2">
                <Crown size={18} /> Ativar Premium
              </button>
            </div>
          </section>
        )}

        <section className="mb-5 grid gap-4 md:grid-cols-6">
          <Stat title="Entradas" value={brl(stats.income)} />
          <Stat title="Gastos" value={brl(stats.expense)} />
          <Stat title="Saldo" value={brl(stats.balance)} />
          <Stat title="Score IA" value={`${expandedScore}%`} />
          <Stat title="Contas futuras" value={brl(unpaidBillsTotal)} />
          <Stat title="Dívidas abertas" value={brl(openDebtTotal)} />
        </section>

        {isPremium && (
          <section className="mb-5 grid gap-4 md:grid-cols-4">
            {stats.premiumInsights.map((item) => (
              <div key={item.title} className="card border-core-green/20 p-5">
                <div className="mb-3 flex items-center gap-2 text-core-green">
                  <Sparkles size={16} /> <span className="text-xs font-black uppercase tracking-[.18em]">Premium</span>
                </div>
                <p className="text-sm text-white/55">{item.title}</p>
                <strong className="mt-2 block text-2xl font-black tracking-[-.06em]">{item.value}</strong>
                <p className="mt-2 text-sm text-white/55">{item.detail}</p>
              </div>
            ))}
          </section>
        )}

        <section className="grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
          <div className="card p-6">
            <h2 className="mb-4 text-xl font-black tracking-[-.04em]">Novo lançamento</h2>
            <form onSubmit={addTransaction} className="grid gap-3">
              <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="income">Entrada</option>
                <option value="expense">Gasto</option>
              </select>
              <input className="input" placeholder="Valor" type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {categories.map((c) => <option key={c}>{c}</option>)}
              </select>
              <input className="input" placeholder="Descrição" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <button className="btn btn-primary inline-flex items-center justify-center gap-2 disabled:opacity-60" disabled={freeLimitReached}>
                <Plus size={18} /> {freeLimitReached ? "Limite Free atingido" : "Adicionar"}
              </button>
            </form>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-black tracking-[-.04em]">
              {isPremium ? <Zap className="text-core-green" /> : <Lock className="text-white/45" />} IA Financeira
            </h2>
            <div className="grid gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[.06] p-4">
                Previsão mensal pelo ritmo atual: <strong className="text-core-yellow">{brl(stats.monthlyPrediction)}</strong>
              </div>
              {stats.alerts.map((a) => (
                <div key={a} className="rounded-2xl border border-white/10 bg-white/[.06] p-4 text-white/75">{a}</div>
              ))}
              {isPremium ? (
                <div className="rounded-2xl border border-core-green/25 bg-core-green/10 p-4">
                  <strong className="mb-2 block text-core-green">Plano de ação premium</strong>
                  <ol className="grid list-decimal gap-2 pl-5 text-white/75">
                    {stats.actionPlan.map((action) => <li key={action}>{action}</li>)}
                  </ol>
                  <button onClick={() => sendPremiumWhatsApp("tip")} className="btn btn-ghost mt-4 inline-flex items-center gap-2">
                    <MessageCircle size={16} /> Enviar dica premium
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-white/[.04] p-4 text-white/55">
                  <Lock className="mb-2" size={18} /> O plano de ação automático, autonomia, burn rate e WhatsApp inteligente ficam liberados no Premium.
                </div>
              )}
            </div>
          </div>

          <div className="card min-h-[320px] p-6">
            <h2 className="mb-4 text-xl font-black tracking-[-.04em]">Gastos por categoria</h2>
            {chart.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={chart} dataKey="value" nameKey="name" outerRadius={95} label>
                    {chart.map((_, i) => <Cell key={i} />)}
                  </Pie>
                  <Tooltip formatter={(value) => brl(Number(value))} />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-white/55">Cadastre gastos para gerar gráfico.</p>}
          </div>

          <div className="card p-6">
            <h2 className="mb-4 text-xl font-black tracking-[-.04em]">Histórico</h2>
            <div className="grid max-h-[360px] gap-3 overflow-auto pr-1">
              {transactions.length === 0 && <p className="text-white/55">Nenhum lançamento ainda.</p>}
              {transactions.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[.06] p-4">
                  <div>
                    <strong>{t.type === "income" ? "+" : "-"} {brl(Number(t.amount))}</strong>
                    <p className="text-sm text-white/55">{t.category} · {t.description}</p>
                  </div>
                  <button onClick={() => remove(t.id)} className="rounded-xl border border-red-400/20 bg-red-400/10 p-2 text-red-200">
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="gerente" className="mt-5 grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
          <div className="card border-core-green/25 p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-2xl font-black tracking-[-.05em]"><Gauge className="text-core-green" /> Gerente IA Programado</h2>
                <p className="mt-1 text-white/55">Cruza saldo, contas, dívidas, metas e orçamento antes de liberar decisão.</p>
              </div>
              <strong className={`rounded-2xl px-4 py-2 text-xl ${expandedScore >= 70 ? "bg-core-green/15 text-core-green" : expandedScore >= 45 ? "bg-core-yellow/15 text-core-yellow" : "bg-red-400/15 text-red-200"}`}>{expandedScore}%</strong>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {report.summary.map((item) => <div key={item} className="rounded-2xl border border-white/10 bg-white/[.06] p-4 text-white/75">{item}</div>)}
            </div>
            <div className="mt-5 rounded-2xl border border-core-green/20 bg-core-green/10 p-4">
              <strong className="mb-3 block text-core-green">Ordens automáticas</strong>
              <ol className="grid list-decimal gap-2 pl-5 text-white/75">{report.orders.map((x) => <li key={x}>{x}</li>)}</ol>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-black tracking-[-.04em]"><Landmark className="text-core-blue" /> Simulador de compra</h2>
            <div className="grid gap-3">
              <input className="input" placeholder="O que quer comprar?" value={purchaseForm.description} onChange={(e) => setPurchaseForm({ ...purchaseForm, description: e.target.value })} />
              <input className="input" placeholder="Valor" type="number" step="0.01" value={purchaseForm.amount} onChange={(e) => setPurchaseForm({ ...purchaseForm, amount: e.target.value })} />
              <div className={`rounded-2xl border p-4 ${purchaseDecision.decision === "approved" ? "border-core-green/30 bg-core-green/10" : purchaseDecision.decision === "caution" ? "border-core-yellow/30 bg-core-yellow/10" : "border-red-400/30 bg-red-400/10"}`}>
                <strong className="block text-lg">{purchaseDecision.title}</strong>
                <p className="mt-2 text-white/70">{purchaseDecision.reason}</p>
                <p className="mt-2 text-sm text-white/50">{purchaseDecision.impact}</p>
                <ul className="mt-3 grid list-disc gap-1 pl-5 text-sm text-white/65">{purchaseDecision.actions.map((a) => <li key={a}>{a}</li>)}</ul>
              </div>
              <button onClick={downloadCsv} className="btn btn-ghost inline-flex items-center justify-center gap-2"><FileDown size={18} /> Exportar CSV</button>
            </div>
          </div>
        </section>

        <section id="orcamentos" className="mt-5 grid gap-5 xl:grid-cols-2">
          <div className="card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-black tracking-[-.04em]"><WalletCards className="text-core-green" /> Orçamentos por categoria</h2>
            <form onSubmit={saveBudget} className="mb-4 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
              <select className="input" value={budgetForm.category} onChange={(e) => setBudgetForm({ ...budgetForm, category: e.target.value })}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
              <input className="input" type="number" step="0.01" placeholder="Limite mensal" value={budgetForm.limit_amount} onChange={(e) => setBudgetForm({ ...budgetForm, limit_amount: e.target.value })} />
              <button className="btn btn-primary">Salvar</button>
            </form>
            <div className="grid max-h-[390px] gap-3 overflow-auto pr-1">{budgetControl.map((b) => (
              <div key={b.category} className="rounded-2xl border border-white/10 bg-white/[.06] p-4">
                <div className="flex justify-between gap-3"><strong>{b.category}</strong><span className="text-sm text-white/55">{b.status} · {b.usage}%</span></div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/[.08]"><div className={`h-full ${b.usage >= 100 ? "bg-red-400" : b.usage >= 75 ? "bg-core-yellow" : "bg-core-green"}`} style={{ width: `${Math.min(100, b.usage)}%` }} /></div>
                <p className="mt-2 text-sm text-white/55">Gasto {brl(b.spent)} / Limite {brl(b.limit)} · {b.action}</p>
              </div>
            ))}</div>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-black tracking-[-.04em]"><Target className="text-core-blue" /> Metas financeiras</h2>
            <form onSubmit={saveGoal} className="mb-4 grid gap-3 md:grid-cols-2">
              <input className="input" placeholder="Meta: notebook, reserva..." value={goalForm.title} onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })} />
              <input className="input" type="number" step="0.01" placeholder="Valor alvo" value={goalForm.target_amount} onChange={(e) => setGoalForm({ ...goalForm, target_amount: e.target.value })} />
              <input className="input" type="number" step="0.01" placeholder="Valor atual" value={goalForm.current_amount} onChange={(e) => setGoalForm({ ...goalForm, current_amount: e.target.value })} />
              <input className="input" type="date" value={goalForm.deadline} onChange={(e) => setGoalForm({ ...goalForm, deadline: e.target.value })} />
              <button className="btn btn-primary md:col-span-2">Criar meta</button>
            </form>
            <div className="grid max-h-[390px] gap-3 overflow-auto pr-1">{goals.map((g) => { const progress = Math.min(100, Number(g.current_amount) / Number(g.target_amount) * 100); return (
              <div key={g.id} className="rounded-2xl border border-white/10 bg-white/[.06] p-4">
                <div className="flex justify-between gap-3"><strong>{g.title}</strong><button onClick={() => deleteRecord("goals", g.id)} className="text-red-200"><Trash2 size={16} /></button></div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/[.08]"><div className="h-full bg-core-blue" style={{ width: `${progress}%` }} /></div>
                <p className="mt-2 text-sm text-white/55">{brl(Number(g.current_amount))} / {brl(Number(g.target_amount))} · {progress.toFixed(0)}%</p>
              </div>
            )})}</div>
          </div>
        </section>

        <section className="mt-5 grid gap-5 xl:grid-cols-2">
          <div className="card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-black tracking-[-.04em]"><CalendarDays className="text-core-yellow" /> Calendário financeiro</h2>
            <form onSubmit={saveBill} className="mb-4 grid gap-3 md:grid-cols-2">
              <input className="input" placeholder="Conta: internet, aluguel..." value={billForm.title} onChange={(e) => setBillForm({ ...billForm, title: e.target.value })} />
              <input className="input" type="number" step="0.01" placeholder="Valor" value={billForm.amount} onChange={(e) => setBillForm({ ...billForm, amount: e.target.value })} />
              <input className="input" type="date" value={billForm.due_date} onChange={(e) => setBillForm({ ...billForm, due_date: e.target.value })} />
              <select className="input" value={billForm.category} onChange={(e) => setBillForm({ ...billForm, category: e.target.value })}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
              <button className="btn btn-primary md:col-span-2">Adicionar conta</button>
            </form>
            <div className="grid max-h-[390px] gap-3 overflow-auto pr-1">{bills.map((b) => (
              <div key={b.id} className={`rounded-2xl border p-4 ${b.paid ? "border-core-green/20 bg-core-green/10" : "border-white/10 bg-white/[.06]"}`}>
                <div className="flex items-center justify-between gap-3"><strong>{b.title}</strong><span>{brl(Number(b.amount))}</span></div>
                <p className="mt-1 text-sm text-white/55">Vence: {new Date(`${b.due_date}T00:00:00`).toLocaleDateString("pt-BR")} · {b.category}</p>
                <div className="mt-3 flex gap-2"><button onClick={() => toggleBillPaid(b)} className="btn btn-ghost text-sm">{b.paid ? "Marcar pendente" : "Marcar paga"}</button><button onClick={() => deleteRecord("bills", b.id)} className="btn btn-ghost text-sm text-red-200">Excluir</button></div>
              </div>
            ))}</div>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-black tracking-[-.04em]"><CreditCard className="text-red-200" /> Sistema de dívidas</h2>
            <form onSubmit={saveDebt} className="mb-4 grid gap-3 md:grid-cols-2">
              <input className="input" placeholder="Dívida/cartão/empréstimo" value={debtForm.title} onChange={(e) => setDebtForm({ ...debtForm, title: e.target.value })} />
              <input className="input" type="number" step="0.01" placeholder="Total" value={debtForm.total_amount} onChange={(e) => setDebtForm({ ...debtForm, total_amount: e.target.value })} />
              <input className="input" type="number" step="0.01" placeholder="Já pago" value={debtForm.paid_amount} onChange={(e) => setDebtForm({ ...debtForm, paid_amount: e.target.value })} />
              <input className="input" type="number" step="0.01" placeholder="Juros % ao mês" value={debtForm.interest_rate} onChange={(e) => setDebtForm({ ...debtForm, interest_rate: e.target.value })} />
              <input className="input md:col-span-2" type="date" value={debtForm.due_date} onChange={(e) => setDebtForm({ ...debtForm, due_date: e.target.value })} />
              <button className="btn btn-primary md:col-span-2">Cadastrar dívida</button>
            </form>
            <div className="grid max-h-[390px] gap-3 overflow-auto pr-1">{debts.map((d) => { const open = Math.max(0, Number(d.total_amount) - Number(d.paid_amount || 0)); return (
              <div key={d.id} className="rounded-2xl border border-red-400/20 bg-red-400/10 p-4">
                <div className="flex justify-between gap-3"><strong>{d.title}</strong><button onClick={() => deleteRecord("debts", d.id)} className="text-red-200"><Trash2 size={16} /></button></div>
                <p className="mt-2 text-sm text-white/65">Aberto: {brl(open)} / Total: {brl(Number(d.total_amount))}</p>
                <p className="mt-1 text-sm text-white/45">Juros: {Number(d.interest_rate || 0)}% ao mês {d.due_date ? `· vence ${new Date(`${d.due_date}T00:00:00`).toLocaleDateString("pt-BR")}` : ""}</p>
              </div>
            )})}</div>
          </div>
        </section>

        {showPhoneModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-5" onClick={() => setShowPhoneModal(false)}>
            <div className="card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-xl font-black tracking-[-.04em]">WhatsApp</h2>
              <p className="mt-2 text-white/55">Cadastre o número do usuário para receber resumos, dicas e confirmação premium.</p>
              <input
                className="input mt-4"
                placeholder="Ex: 85992401710"
                type="tel"
                inputMode="numeric"
                value={phoneForm}
                onChange={(e) => setPhoneForm(e.target.value.replace(/\D/g, ""))}
              />
              <p className="mt-2 text-xs text-white/45">Pode digitar 85992401710 ou 5585992401710. O sistema salva no formato correto.</p>
              <button onClick={savePhone} className="btn btn-primary mt-4 flex w-full items-center justify-center gap-2">
                <Send size={16} /> Salvar WhatsApp
              </button>
              <button onClick={() => setShowPhoneModal(false)} className="btn btn-ghost mt-2 w-full">Cancelar</button>
            </div>
          </div>
        )}

        {showKeyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-5" onClick={() => setShowKeyModal(false)}>
            <div className="card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-xl font-black tracking-[-.04em]">Ativar Premium</h2>
              <p className="mt-2 text-white/55">Digite sua licença key para liberar todas as funções especiais.</p>
              <input className="input mt-4" placeholder="MC-XXXX-XXXX-XXXX-XXXX" value={keyForm} onChange={(e) => setKeyForm(e.target.value.toUpperCase())} />
              <button onClick={activateKey} className="btn btn-primary mt-4 flex w-full items-center justify-center gap-2">
                <Key size={16} /> Ativar
              </button>
              <button onClick={() => setShowKeyModal(false)} className="btn btn-ghost mt-2 w-full">Cancelar</button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function Stat({ title, value }: { title: string; value: string }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-white/55">{title}</p>
      <strong className="mt-2 block text-2xl font-black tracking-[-.06em]">{value}</strong>
    </div>
  );
}
