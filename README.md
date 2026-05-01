# MoneyCore SaaS 💰

Dashboard financeiro inteligente com IA, metas e previsões.

## 🚀 Quick Start

### Windows
```batch
start.bat
```

### Manual
```bash
# Instalar dependências
npm install

# Rodar desenvolvimento
npm run dev
```

Acesse: http://localhost:3000

## 📋 Configuração

Copie `.env.example` para `.env.local` e configure:

```env
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anonima
SUPABASE_SERVICE_ROLE_KEY=sua-chave-service-role
MERCADO_PAGO_ACCESS_TOKEN=seu-token-mercado-pago
MERCADO_PAGO_PREMIUM_PRICE=19.90
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## 📱 Funcionalidades

- 💳 Dashboard financeiro
- 🤖 IA com alertas e previsões
- 📈 Gráficos por categoria
- 🎯 Metas financeiras
- 🔒 Autenticação Supabase
- 💳 Pagamento Mercado Pago

## 🛠 Tech Stack

- Next.js 15
- React 19
- Supabase
- Mercado Pago
- Tailwind CSS
- Recharts
- Framer Motion

## Premium atualizado

Esta versão reforça a diferença entre Free e Premium:

- Free limitado a 50 lançamentos.
- Premium com lançamentos ilimitados.
- Cards premium com taxa de sobra, burn rate diário, autonomia estimada e pressão de gastos.
- Plano de ação financeiro automático.
- Botões premium para enviar resumo inteligente e dica para o WhatsApp do usuário.
- Envio automático de mensagem quando o Premium é ativado por key ou por pagamento aprovado do Mercado Pago.
- Logs de envio em `whatsapp_logs`.

### WhatsApp real

Para envio real, configure no `.env.local`:

```env
WHATSAPP_PHONE_ID=seu_phone_number_id
WHATSAPP_ACCESS_TOKEN=seu_token_da_meta
```

Sem essas variáveis, o sistema entra em modo demo: gera a mensagem e não quebra o app, mas não envia pela API da Meta.

### Supabase

Rode novamente o arquivo `supabase/schema.sql` no SQL Editor do Supabase para criar/atualizar:

- `premium_since` em `profiles`
- tabela `whatsapp_logs`
- policies atualizadas


## Expansão MoneyCore — Gerente IA

Esta versão adiciona módulos reais ao dashboard:

- Gerente IA programado com score cruzando transações, metas, contas, dívidas e orçamento.
- Orçamentos mensais por categoria com barra de risco e ordem automática.
- Metas financeiras com progresso e prazo.
- Calendário financeiro para contas futuras e status pago/pendente.
- Sistema de dívidas com total, pago, aberto, juros e vencimento.
- Simulador de compra: aprova, alerta ou bloqueia uma compra com motivo.
- Relatório executivo automático.
- Exportação CSV dos lançamentos.

### Banco de dados obrigatório

Depois de atualizar o projeto, rode no Supabase SQL Editor:

```sql
-- arquivo completo:
supabase/expansion-upgrade.sql
```

Sem esse SQL, os módulos de orçamento, calendário e dívidas não salvam no banco.
