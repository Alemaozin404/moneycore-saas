import Link from "next/link";
import { Crown, Lock, MessageCircle, Sparkles, Target, TrendingUp, Zap } from "lucide-react";

export default function PricingPage() {
  return (
    <main className="grid min-h-screen place-items-center px-5 py-10">
      <section className="mx-auto max-w-6xl">
        <p className="text-center font-black uppercase tracking-[.22em] text-core-green">MoneyCore SaaS</p>
        <h1 className="mt-3 text-center text-5xl font-black tracking-[-.08em]">Planos</h1>
        <p className="mx-auto mt-4 max-w-2xl text-center text-white/55">Free para testar. Premium para usar o painel como assistente financeiro real, com plano de ação e WhatsApp.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="card p-7">
            <h2 className="text-2xl font-black">Free</h2>
            <p className="mt-2 text-white/55">Para começar o controle.</p>
            <strong className="my-6 block text-4xl">R$ 0</strong>
            <ul className="grid gap-3 text-white/70">
              <li className="flex gap-2"><Lock size={18} /> Até 50 lançamentos</li>
              <li className="flex gap-2"><TrendingUp size={18} /> Dashboard básico</li>
              <li className="flex gap-2"><Zap size={18} /> Score financeiro simples</li>
            </ul>
            <Link href="/register" className="btn btn-ghost mt-7 block text-center">Começar</Link>
          </div>
          <div className="card border-core-green/40 p-7 shadow-2xl shadow-core-green/10">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-core-green/30 bg-core-green/10 px-3 py-1 text-xs font-black uppercase tracking-[.18em] text-core-green"><Crown size={14} /> Premium real</div>
            <h2 className="text-2xl font-black">Premium</h2>
            <p className="mt-2 text-white/55">Para usar como sistema completo e especial.</p>
            <strong className="my-6 block text-4xl">R$ 19,90/mês</strong>
            <ul className="grid gap-3 text-white/75">
              <li className="flex gap-2"><Sparkles size={18} className="text-core-green" /> Lançamentos ilimitados</li>
              <li className="flex gap-2"><Zap size={18} className="text-core-green" /> IA financeira com plano de ação</li>
              <li className="flex gap-2"><TrendingUp size={18} className="text-core-green" /> Burn rate, autonomia e pressão de gastos</li>
              <li className="flex gap-2"><Target size={18} className="text-core-green" /> Metas financeiras completas</li>
              <li className="flex gap-2"><MessageCircle size={18} className="text-core-green" /> Resumo e dica por WhatsApp</li>
            </ul>
            <Link href="/register" className="btn btn-primary mt-7 block text-center">Virar Premium</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
