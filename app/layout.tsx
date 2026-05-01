import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MoneyCore — Sistema Financeiro Inteligente",
  description: "Controle financeiro inteligente com metas, alertas e previsões.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
