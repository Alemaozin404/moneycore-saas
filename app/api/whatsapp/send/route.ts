import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildFinancialWhatsAppSummary } from "@/lib/money";
import { createWhatsAppUrl, getDailyTip } from "@/lib/whatsapp";

export async function POST(req: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { success: false, error: "Usuário não autenticado." },
      { status: 401 }
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("phone, plan")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return NextResponse.json(
      { success: false, error: "Perfil não encontrado. Saia e entre novamente." },
      { status: 404 }
    );
  }

  if (profile.plan !== "premium") {
    return NextResponse.json(
      { success: false, error: "Esta função é exclusiva do Premium." },
      { status: 403 }
    );
  }

  if (!profile.phone) {
    return NextResponse.json(
      { success: false, error: "Cadastre seu WhatsApp primeiro." },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const mode = body?.mode === "tip" ? "tip" : "summary";

  const { data: transactions } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const message =
    mode === "tip"
      ? getDailyTip()
      : buildFinancialWhatsAppSummary(transactions || []);

  const url = createWhatsAppUrl(profile.phone, message);

  if (!url) {
    return NextResponse.json(
      { success: false, error: "Número de WhatsApp inválido. Cadastre novamente." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: true,
    demo: true,
    url,
    message,
  });
}
