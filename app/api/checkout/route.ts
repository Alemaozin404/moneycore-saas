import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  const token = process.env.MERCADO_PAGO_ACCESS_TOKEN;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const price = Number(process.env.MERCADO_PAGO_PREMIUM_PRICE || "19.90");

  if (!token) {
    return NextResponse.json({ error: "MERCADO_PAGO_ACCESS_TOKEN não configurado." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Usuário não autenticado." }, { status: 401 });
  }

  const response = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      items: [
        {
          title: "MoneyCore Premium",
          quantity: 1,
          currency_id: "BRL",
          unit_price: price
        }
      ],
      external_reference: user.id,
      back_urls: {
        success: `${appUrl}/dashboard?payment=success`,
        failure: `${appUrl}/pricing?payment=failure`,
        pending: `${appUrl}/dashboard?payment=pending`
      },
      auto_return: "approved"
    })
  });

  const data = await response.json();

  if (!response.ok) {
    return NextResponse.json({ error: data.message || "Erro ao criar checkout." }, { status: 400 });
  }

  return NextResponse.json({ url: data.init_point });
}
