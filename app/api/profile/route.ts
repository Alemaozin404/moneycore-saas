import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isValidWhatsAppPhone, normalizeBrazilPhone } from "@/lib/whatsapp";

export async function GET() {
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

  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, plan, phone, premium_since, created_at, updated_at")
    .eq("id", user.id)
    .single();

  if (error || !data) {
    return NextResponse.json({
      success: false,
      phone: "",
      plan: "free",
      email: user.email,
    });
  }

  return NextResponse.json({
    success: true,
    ...data,
  });
}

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

  const body = await req.json().catch(() => ({}));
  const phone = normalizeBrazilPhone(String(body?.phone || ""));

  if (!isValidWhatsAppPhone(phone)) {
    return NextResponse.json(
      {
        success: false,
        error: "Número de WhatsApp inválido. Use 85992401710 ou 5585992401710.",
      },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      email: user.email,
      phone,
      plan: body?.plan || undefined,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    phone,
  });
}
