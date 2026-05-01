#!/usr/bin/env node

/**
 * MoneyCore License Key Generator
 *
 * Comandos:
 *   npm run key:generate
 *   node scripts/generate-key.js
 *   node scripts/generate-key.js --list
 *   node scripts/generate-key.js --verify MC-XXXX-XXXX-XXXX-XXXX
 *   node scripts/generate-key.js --use MC-XXXX-XXXX-XXXX-XXXX USER_ID
 */

const path = require("path");
const { createClient } = require("@supabase/supabase-js");
const dotenv = require("dotenv");

// Carrega .env.local corretamente, mesmo rodando pelo npm
dotenv.config({
  path: path.resolve(process.cwd(), ".env.local"),
});

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("\n❌ Variáveis ausentes no .env.local");
  console.error("\nConfigure exatamente assim:\n");
  console.error("NEXT_PUBLIC_SUPABASE_URL=https://SEU_PROJECT_ID.supabase.co");
  console.error("NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_SUA_CHAVE");
  console.error("SUPABASE_SERVICE_ROLE_KEY=sb_secret_SUA_CHAVE\n");
  process.exit(1);
}

if (!supabaseUrl.startsWith("https://")) {
  console.error("❌ NEXT_PUBLIC_SUPABASE_URL inválida. Ela precisa começar com https://");
  process.exit(1);
}

if (!supabaseKey.startsWith("sb_secret_")) {
  console.error("❌ SUPABASE_SERVICE_ROLE_KEY inválida. Ela precisa começar com sb_secret_");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

function generateKey() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const parts = ["MC"];

  for (let i = 0; i < 4; i++) {
    let block = "";
    for (let j = 0; j < 4; j++) {
      block += chars[Math.floor(Math.random() * chars.length)];
    }
    parts.push(block);
  }

  return parts.join("-");
}

async function createKey(count = 1) {
  console.log("\n🎫 Gerando license key(s)...\n");

  for (let i = 0; i < count; i++) {
    const key = generateKey();

    const { error } = await supabase.from("license_keys").insert({
      key,
      plan: "premium",
      used: false,
    });

    if (error) {
      console.error("❌ Erro ao criar key:", error.message);
      continue;
    }

    console.log(`✅ ${key}`);
  }

  console.log("\nFinalizado.\n");
}

async function listKeys() {
  const { data, error } = await supabase
    .from("license_keys")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("❌ Erro ao listar keys:", error.message);
    return;
  }

  console.log("\n📋 Keys existentes:\n");
  console.log("Key                       | Plano    | Usada | Usuário                  | Criada em");
  console.log("-".repeat(95));

  for (const item of data || []) {
    const used = item.used ? "Sim" : "Não";
    const user = item.used_by ? `${item.used_by.substring(0, 8)}...` : "-";
    const created = item.created_at
      ? new Date(item.created_at).toLocaleString("pt-BR")
      : "-";

    console.log(
      `${String(item.key).padEnd(25)} | ${String(item.plan).padEnd(8)} | ${used.padEnd(5)} | ${user.padEnd(24)} | ${created}`
    );
  }

  console.log(`\nTotal: ${(data || []).length} key(s)\n`);
}

async function verifyKey(key) {
  const { data, error } = await supabase
    .from("license_keys")
    .select("*")
    .eq("key", key)
    .maybeSingle();

  if (error) {
    console.error("❌ Erro ao verificar key:", error.message);
    return false;
  }

  if (!data) {
    console.log("❌ Key inválida ou não encontrada.");
    return false;
  }

  if (data.used) {
    console.log("⚠️ Key já foi utilizada.");
    if (data.used_at) {
      console.log("Usada em:", new Date(data.used_at).toLocaleString("pt-BR"));
    }
    return false;
  }

  console.log("✅ Key válida.");
  console.log("Plano:", data.plan);
  return true;
}

async function useKey(key, userId) {
  if (!key || !userId) {
    console.error("Uso correto:");
    console.error("node scripts/generate-key.js --use MC-XXXX-XXXX-XXXX-XXXX USER_ID");
    return;
  }

  const valid = await verifyKey(key);
  if (!valid) return;

  const { error: keyError } = await supabase
    .from("license_keys")
    .update({
      used: true,
      used_by: userId,
      used_at: new Date().toISOString(),
    })
    .eq("key", key)
    .eq("used", false);

  if (keyError) {
    console.error("❌ Erro ao ativar key:", keyError.message);
    return;
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      plan: "premium",
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (profileError) {
    console.error("❌ Key marcada como usada, mas falhou ao atualizar profile:", profileError.message);
    return;
  }

  console.log("✅ Premium ativado com sucesso.");
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (command === "--list") {
    await listKeys();
    return;
  }

  if (command === "--verify") {
    if (!args[1]) {
      console.error("Uso correto: node scripts/generate-key.js --verify KEY");
      process.exit(1);
    }

    await verifyKey(args[1]);
    return;
  }

  if (command === "--use") {
    if (!args[1] || !args[2]) {
      console.error("Uso correto: node scripts/generate-key.js --use KEY USER_ID");
      process.exit(1);
    }

    await useKey(args[1], args[2]);
    return;
  }

  const count = Number(args[0] || 1);

  if (!Number.isInteger(count) || count < 1 || count > 100) {
    console.error("❌ Quantidade inválida. Use um número entre 1 e 100.");
    process.exit(1);
  }

  await createKey(count);
}

main().catch((error) => {
  console.error("❌ Erro inesperado:", error.message);
  process.exit(1);
});