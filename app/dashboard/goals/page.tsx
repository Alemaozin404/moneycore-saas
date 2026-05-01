"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { brl } from "@/lib/money";
import { ArrowLeft, Plus, Target, TrendingUp, Trash2, Edit2 } from "lucide-react";

type Goal = {
  id: string;
  title: string;
  target_amount: number;
  current_amount: number;
  created_at: string;
};

export default function GoalsPage() {
  const supabase = createClient();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [form, setForm] = useState({ title: "", target_amount: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadGoals();
  }, []);

  async function loadGoals() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return location.href = "/login";

    const { data } = await supabase
      .from("goals")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    setGoals(data || []);
    setLoading(false);
  }

  async function addGoal(e: React.FormEvent) {
    e.preventDefault();
    const title = form.title.trim();
    const target_amount = Number(form.target_amount);

    if (!title || !target_amount || target_amount <= 0) {
      return alert("Título e valor objetivo são obrigatórios.");
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return location.href = "/login";

    const { data, error } = await supabase
      .from("goals")
      .insert({
        user_id: user.id,
        title,
        target_amount,
        current_amount: 0
      })
      .select("*")
      .single();

    if (error) return alert(error.message);

    setGoals([data, ...goals]);
    setForm({ title: "", target_amount: "" });
  }

  async function updateProgress(id: string, amount: number) {
    const { error } = await supabase
      .from("goals")
      .update({ current_amount: amount })
      .eq("id", id);

    if (error) return alert(error.message);
    setGoals(goals.map(g => g.id === id ? { ...g, current_amount: amount } : g));
  }

  async function removeGoal(id: string) {
    if (!confirm("Tem certeza que deseja excluir esta meta?")) return;

    const { error } = await supabase.from("goals").delete().eq("id", id);
    if (error) return alert(error.message);
    setGoals(goals.filter(g => g.id !== id));
  }

  return (
    <main className="min-h-screen px-5 py-6">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <Link href="/dashboard" className="inline-flex items-center gap-2 text-white/55 hover:text-white">
              <ArrowLeft size={18} /> Voltar
            </Link>
            <h1 className="mt-2 text-4xl font-black tracking-[-.07em]">Metas Financeiras</h1>
            <p className="mt-1 text-white/55">Defina objetivos e acompanhe seu progresso.</p>
          </div>
        </header>

        <section className="grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
          <div className="card p-6">
            <h2 className="mb-4 text-xl font-black tracking-[-.04em]">Nova meta</h2>
            <form onSubmit={addGoal} className="grid gap-3">
              <input
                className="input"
                placeholder="Título da meta (ex: Viagem, Emergência)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
              <input
                className="input"
                placeholder="Valor objetivo"
                type="number"
                step="0.01"
                value={form.target_amount}
                onChange={(e) => setForm({ ...form, target_amount: e.target.value })}
                required
              />
              <button className="btn btn-primary inline-flex items-center justify-center gap-2">
                <Plus size={18} /> Criar meta
              </button>
            </form>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 text-xl font-black tracking-[-.04em]">Suas metas</h2>
            {loading ? (
              <p className="text-white/55">Carregando...</p>
            ) : goals.length === 0 ? (
              <p className="text-white/55">Nenhuma meta ainda. Crie sua primeira meta!</p>
            ) : (
              <div className="grid gap-4">
                {goals.map((goal) => {
                  const progress = goal.target_amount > 0
                    ? Math.min(100, (goal.current_amount / goal.target_amount) * 100)
                    : 0;
                  const isComplete = progress >= 100;

                  return (
                    <div key={goal.id} className="rounded-2xl border border-white/10 bg-white/[.06] p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Target size={18} className={isComplete ? "text-core-green" : "text-core-blue"} />
                          <strong>{goal.title}</strong>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => updateProgress(goal.id, goal.current_amount + 100)}
                            className="rounded-lg border border-white/10 bg-white/[.06] p-2 hover:bg-white/[.12]"
                            title="Adicionar +100"
                          >
                            <Plus size={15} />
                          </button>
                          <button
                            onClick={() => removeGoal(goal.id)}
                            className="rounded-lg border border-red-400/20 bg-red-400/10 p-2 text-red-200 hover:bg-red-400/20"
                            title="Excluir"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="text-white/55">{brl(goal.current_amount)}</span>
                        <span className="text-white/55">{brl(goal.target_amount)}</span>
                      </div>
                      <div className="h-3 overflow-hidden rounded-full bg-white/[.08]">
                        <div
                          className={`h-full transition-all duration-500 ${
                            isComplete ? "bg-core-green" : "bg-core-blue"
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <p className="mt-2 text-right text-sm text-white/55">
                        {progress.toFixed(0)}% completo
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
