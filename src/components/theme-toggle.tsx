"use client";

import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";

const THEME_CHANGE_EVENT = "market-pulse-theme-change";

/**
 * Botão de alternar tema claro/escuro.
 *
 * Por que isso existe além do `prefers-color-scheme` automático (que já
 * está em `globals.css`): a skill de dataviz pede que o modo escuro seja
 * "selecionado" (uma escolha de verdade, com seus próprios valores
 * validados), não só um espelho automático do sistema — dar ao visitante a
 * opção de escolher é parte disso.
 *
 * Usa `useSyncExternalStore` em vez de `useState` + `useEffect` pra ler o
 * tema salvo: é o hook feito exatamente pra sincronizar React com um valor
 * que só existe no navegador (localStorage, aqui) sem cair no padrão
 * "setState dentro de effect" que o React 19 desencoraja (e o eslint acusa)
 * — o `getServerSnapshot` devolve `null` no servidor, e o React já resolve
 * sozinho a re-leitura no cliente após a hidratação.
 *
 * Quem realmente aplica o tema visualmente é o CSS (`globals.css`, seletor
 * `[data-theme]`) mais um script inline no `<head>` (ver `layout.tsx`) que
 * roda antes da primeira pintura — sem esse script, a página piscaria no
 * tema errado por uma fração de segundo enquanto o React ainda não hidratou.
 */
function getSnapshot(): Theme {
  const stored = window.localStorage.getItem("theme");
  if (stored === "light" || stored === "dark") {
    return stored;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getServerSnapshot(): Theme | null {
  return null;
}

function subscribe(onStoreChange: () => void): () => void {
  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);
  return () => window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function toggle() {
    const current = theme ?? getSnapshot();
    const next: Theme = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem("theme", next);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Alternar entre tema claro e escuro"
      className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
    >
      {theme === "dark" ? (
        // ícone de sol (mostrado no tema escuro, convidando a voltar pro claro)
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="12" cy="12" r="4" />
          <path
            strokeLinecap="round"
            d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
          />
        </svg>
      ) : (
        // ícone de lua (mostrado no tema claro, ou antes da hidratação, convidando a ir pro escuro)
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z"
          />
        </svg>
      )}
    </button>
  );
}
