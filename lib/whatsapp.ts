export function onlyNumbers(value: string) {
  return String(value || "").replace(/\D/g, "");
}

export function normalizeBrazilPhone(value: string) {
  let phone = onlyNumbers(value);

  if (!phone) return "";

  // Remove prefixos duplicados digitados por engano, ex: 555585...
  while (phone.startsWith("5555")) {
    phone = phone.slice(2);
  }

  // Se já veio com código do Brasil, mantém.
  if (phone.startsWith("55")) {
    return phone;
  }

  // Se veio como DDD + número, adiciona 55.
  if (phone.length === 10 || phone.length === 11) {
    return `55${phone}`;
  }

  return phone;
}

export function isValidWhatsAppPhone(value: string) {
  const phone = normalizeBrazilPhone(value);

  // Brasil: 55 + DDD(2) + número(8 ou 9 dígitos)
  return phone.startsWith("55") && (phone.length === 12 || phone.length === 13);
}

export function createWhatsAppUrl(phone: string, message: string) {
  const normalizedPhone = normalizeBrazilPhone(phone);

  if (!isValidWhatsAppPhone(normalizedPhone)) {
    return null;
  }

  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

export function getDailyTip(): string {
  const tips = [
    "💡 Dica Premium: separe primeiro a reserva, depois gaste.",
    "📊 Dica Premium: revise a categoria que mais gastou na semana.",
    "🎯 Dica Premium: meta boa tem valor, prazo e contribuição mensal.",
    "⚠️ Alerta Premium: se os gastos passaram de 80% da renda, sua margem está baixa.",
    "💰 Dica Premium: antes de comprar, veja se isso atrasa uma meta importante.",
  ];

  return tips[Math.floor(Date.now() / 86400000) % tips.length];
}

export function getPremiumWelcomeMessage(emailOrName: string) {
  return `💎 MoneyCore Premium ativado\n\nOlá, ${emailOrName}. Seu plano Premium foi liberado com sucesso. Agora você tem acesso ao diagnóstico avançado, plano de ação financeiro e resumos pelo WhatsApp.`;
}

export function getPaymentConfirmedMessage() {
  return "✅ Pagamento confirmado. Seu MoneyCore Premium foi ativado com sucesso.";
}

export async function sendWhatsAppMessage(phone: string, message: string) {
  const url = createWhatsAppUrl(phone, message);

  if (!url) {
    return {
      ok: false,
      demo: true,
      error: "Número de WhatsApp inválido.",
      url: null,
    };
  }

  // Modo sem API: não envia automaticamente; devolve link wa.me para abrir no navegador.
  return {
    ok: true,
    demo: true,
    error: null,
    url,
  };
}
