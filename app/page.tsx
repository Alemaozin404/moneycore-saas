import Link from "next/link";
import { ArrowRight, Brain, Shield, TrendingUp } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen px-5 py-6">
      <nav className="mx-auto flex max-w-7xl items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-core-green to-core-blue font-black text-[#031014]">
            MC
          </div>
          <div>
            <strong className="text-xl tracking-[-.04em]">MoneyCore</strong>
            <p className="text-sm text-white/55">Finanças com inteligência</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link className="btn btn-ghost" href="/login">Entrar</Link>
          <Link className="btn btn-primary" href="/register">Criar conta</Link>
        </div>
      </nav>

      <section className="mx-auto grid max-w-7xl items-center gap-10 py-20 lg:grid-cols-[1.15fr_.85fr]">
        <div>
          <p className="mb-4 font-black uppercase tracking-[.22em] text-core-green">Produto SaaS financeiro</p>
          <h1 className="max-w-4xl text-5xl font-black leading-[.92] tracking-[-.08em] md:text-7xl">
            Controle seu dinheiro como uma empresa controla caixa.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-white/62">
            Dashboard, metas, score financeiro, previsão mensal e alertas inteligentes para impedir que seu dinheiro desapareça sem explicação.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className="btn btn-primary inline-flex items-center gap-2">
              Começar agora <ArrowRight size={18} />
            </Link>
            <Link href="/pricing" className="btn btn-ghost">Ver planos</Link>
          </div>
        </div>

        <div className="card p-6">
          <div className="grid gap-4">
            {[
              [Brain, "IA por regras", "Alertas baseados no seu comportamento financeiro."],
              [TrendingUp, "Previsão mensal", "Projeção automática pelo ritmo dos últimos 7 dias."],
              [Shield, "RLS seguro", "Dados protegidos por usuário no Supabase."]
            ].map(([Icon, title, desc]: any) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-white/[.06] p-5">
                <Icon className="mb-4 text-core-green" />
                <h3 className="text-xl font-black tracking-[-.04em]">{title}</h3>
                <p className="mt-2 text-white/55">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
