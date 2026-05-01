import { NextRequest, NextResponse } from "next/server";
import { createWhatsAppUrl, isValidWhatsAppPhone, normalizeBrazilPhone } from "@/lib/whatsapp";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const phone = normalizeBrazilPhone(String(body?.phone || ""));
    const message = String(body?.message || "Olá! Aqui está seu resumo financeiro MoneyCore Premium.");

    if (!isValidWhatsAppPhone(phone)) {
      return NextResponse.json(
        {
          success: false,
          error: "Número de WhatsApp inválido. Use 85992401710 ou 5585992401710.",
        },
        { status: 400 }
      );
    }

    const url = createWhatsAppUrl(phone, message);

    return NextResponse.json({
      success: true,
      phone,
      url,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Erro ao gerar link do WhatsApp." },
      { status: 500 }
    );
  }
}
