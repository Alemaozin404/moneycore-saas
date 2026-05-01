import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPaymentConfirmedMessage, sendWhatsAppMessage } from "@/lib/whatsapp";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const paymentId = body?.data?.id;

  if (!paymentId) return NextResponse.json({ ok: true });

  const token = process.env.MERCADO_PAGO_ACCESS_TOKEN;
  if (!token) return NextResponse.json({ ok: false, error: "MERCADO_PAGO_ACCESS_TOKEN ausente." }, { status: 500 });

  const paymentRes = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const payment = await paymentRes.json();

  if (payment.status === "approved" && payment.external_reference) {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    await supabase
      .from("profiles")
      .update({ plan: "premium", premium_since: new Date().toISOString() })
      .eq("id", payment.external_reference);

    await supabase.from("subscriptions").insert({
      user_id: payment.external_reference,
      plan: "premium",
      status: "active",
      provider: "mercadopago",
      provider_payment_id: String(paymentId),
    });

    const { data: profile } = await supabase
      .from("profiles")
      .select("phone")
      .eq("id", payment.external_reference)
      .single();

    if (profile?.phone) {
      const result = await sendWhatsAppMessage(profile.phone, getPaymentConfirmedMessage());
      await supabase.from("whatsapp_logs").insert({
        user_id: payment.external_reference,
        phone: profile.phone,
        message_type: "payment_confirmed",
        status: result.ok ? (result.demo ? "demo" : "sent") : "failed",
        error: result.error || null,
      });
    }
  }

  return NextResponse.json({ ok: true });
}
