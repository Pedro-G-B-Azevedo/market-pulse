import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeToggle } from "../components/theme-toggle";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Market Pulse — vagas e salário em tech",
  description:
    "Dashboard público com dados abertos de vagas e salário em tecnologia, agregados de fontes reais.",
};

// Roda antes da primeira pintura da página (bloqueante, de propósito) pra
// aplicar o tema salvo sem o "flash" de um tema errado por uma fração de
// segundo enquanto o React ainda não hidratou. Não interpola nenhum dado de
// usuário — é um script estático, sempre o mesmo texto.
const THEME_BOOT_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem("theme");
    if (stored === "light" || stored === "dark") {
      document.documentElement.setAttribute("data-theme", stored);
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--color-page)] text-[var(--color-text-primary)]">
        <header className="border-b border-[var(--color-border)]">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
            <div>
              <p className="font-semibold">Market Pulse</p>
              <p className="text-sm text-[var(--color-text-secondary)]">
                Vagas e salário em tecnologia, com dados abertos
              </p>
            </div>
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-[var(--color-border)] px-4 py-6 text-sm text-[var(--color-text-muted)] sm:px-6">
          <div className="mx-auto max-w-5xl">
            Projeto de portfólio de{" "}
            <a
              href="https://github.com/Pedro-G-B-Azevedo"
              className="underline decoration-[var(--color-border)] underline-offset-2 hover:text-[var(--color-text-secondary)]"
            >
              Pedro Gabriel Branco de Azevedo
            </a>
            . Código aberto (MIT).
          </div>
        </footer>
      </body>
    </html>
  );
}
