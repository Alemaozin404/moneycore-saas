"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");

    const action =
      mode === "login"
        ? supabase.auth.signInWithPassword({ email, password })
        : supabase.auth.signUp({ email, password });

    const { error } = await action;
    if (error) {
      setMsg(error.message);
      return;
    }

    location.href = "/dashboard";
  }

  return (
    <main className="grid min-h-screen place-items-center px-5">
      <form onSubmit={submit} className="card w-full max-w-md p-7">
        <div className="mb-7">
          <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-core-green to-core-blue font-black text-[#031014]">
            MC
          </div>
          <h1 className="text-3xl font-black tracking-[-.06em]">
            {mode === "login" ? "Entrar" : "Criar conta"}
          </h1>
          <p className="mt-2 text-white/55">
            {mode === "login" ? "Acesse seu painel financeiro." : "Comece seu controle inteligente."}
          </p>
        </div>

        <label className="mb-2 block text-sm font-bold text-white/75">Email</label>
        <input className="input mb-4" value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />

        <label className="mb-2 block text-sm font-bold text-white/75">Senha</label>
        <input className="input mb-5" value={password} onChange={(e) => setPassword(e.target.value)} type="password" minLength={6} required />

        {msg && <p className="mb-4 rounded-2xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{msg}</p>}

        <button className="btn btn-primary w-full" type="submit">
          {mode === "login" ? "Entrar" : "Criar conta"}
        </button>

        <p className="mt-5 text-center text-sm text-white/55">
          {mode === "login" ? (
            <>Não tem conta? <Link className="text-core-green" href="/register">Criar agora</Link></>
          ) : (
            <>Já tem conta? <Link className="text-core-green" href="/login">Entrar</Link></>
          )}
        </p>
      </form>
    </main>
  );
}
