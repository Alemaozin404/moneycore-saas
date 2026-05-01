import { NextRequest, NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getPremiumWelcomeMessage, sendWhatsAppMessage } from "@/lib/whatsapp";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const key = String(body?.key || "").trim().toUpperCase();

  if (!key) {
    return NextResponse.json({ error: "Key é obrigatória." }, { status: 400 });
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY não configurada." }, { status: 500 });
  }

  const authSupabase = await createClient();
  const { data: { user } } = await authSupabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Usuário não autenticado." }, { status: 401 });
  }

  const supabase = createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: licenseKey, error: keyError } = await supabase
    .from("license_keys")
    .select("*")
    .eq("key", key)
    .single();

  if (keyError || !licenseKey) {
    return NextResponse.json({ error: "Key inválida." }, { status: 400 });
  }

  if (licenseKey.used) {
    return NextResponse.json({ error: "Key já foi utilizada." }, { status: 400 });
  }

  await supabase
    .from("license_keys")
    .update({ used: true, used_by: user.id, used_at: new Date().toISOString() })
    .eq("key", key);

  const { data: profile } = await supabase
    .from("profiles")
    .update({ plan: "premium", premium_since: new Date().toISOString() })
    .eq("id", user.id)
    .select("phone, email")
    .single();

  await supabase.from("subscriptions").insert({
    user_id: user.id,
    plan: "premium",
    status: "active",
    provider: "license_key",
    provider_payment_id: key,
  });

  let whatsappDemo = false;
  if (profile?.phone) {
    const result = await sendWhatsAppMessage(profile.phone, getPremiumWelcomeMessage(profile.email || user.email || "usuário"));
    whatsappDemo = !!result.demo;

    await supabase.from("whatsapp_logs").insert({
      user_id: user.id,
      phone: profile.phone,
      message_type: "premium_welcome",
      status: result.ok ? (result.demo ? "demo" : "sent") : "failed",
      error: result.error || null,
    });
  }

  return NextResponse.json({ success: true, plan: "premium", whatsappDemo });
}
