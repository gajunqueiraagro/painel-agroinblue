/**
 * SEGURANCA-02 S5 · D5b — o widget do Cloudflare Turnstile (modo Managed: quase sempre passa sozinho; às vezes pede um clique). Carrega o
 * script UMA vez (render explícito), devolve o token em `onToken` e o anula quando expira/falha. O token é de USO ÚNICO: depois de cada
 * tentativa quem usa chama `reiniciar()` (ref). Sem rede/bloqueado: `onToken(null)` e a frase do Auth diz o que fazer (nada trava a tela).
 * A chave vem de `siteKeyDoTurnstile` (a de teste da Cloudflare em localhost). Lugar fixo de 65 px (nada se desloca quando ele aparece).
 */
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { siteKeyDoTurnstile } from '@/lib/auth/turnstile';

interface ApiTurnstile {
  render: (el: HTMLElement, opcoes: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id: string) => void;
}
declare global { interface Window { turnstile?: ApiTurnstile } }

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let carregando: Promise<ApiTurnstile> | null = null;

function carregarScript(): Promise<ApiTurnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!carregando) {
    carregando = new Promise<ApiTurnstile>((ok, falha) => {
      const s = document.createElement('script');
      s.src = SCRIPT; s.async = true; s.defer = true;
      s.onload = () => (window.turnstile ? ok(window.turnstile) : falha(new Error('turnstile sem api')));
      s.onerror = () => { carregando = null; falha(new Error('turnstile não carregou')); };
      document.head.appendChild(s);
    });
  }
  return carregando;
}

export interface TurnstileRef { reiniciar: () => void }

export const Turnstile = forwardRef<TurnstileRef, { onToken: (token: string | null) => void; className?: string; testId?: string }>(
  function Turnstile({ onToken, className, testId = 'turnstile' }, ref) {
    const caixa = useRef<HTMLDivElement | null>(null);
    const id = useRef<string | null>(null);
    const avisar = useRef(onToken);
    avisar.current = onToken;

    useImperativeHandle(ref, () => ({
      reiniciar: () => { avisar.current(null); if (id.current && window.turnstile) window.turnstile.reset(id.current); },
    }), []);

    useEffect(() => {
      let vivo = true;
      carregarScript().then((api) => {
        if (!vivo || !caixa.current || id.current) return;
        id.current = api.render(caixa.current, {
          sitekey: siteKeyDoTurnstile(window.location.hostname, import.meta.env.VITE_TURNSTILE_SITE_KEY),
          language: 'pt-br', appearance: 'always', size: 'flexible',
          callback: (t: string) => avisar.current(t),
          'expired-callback': () => avisar.current(null),
          'error-callback': () => { avisar.current(null); },
        });
      }).catch((e) => { console.warn('[turnstile]', e instanceof Error ? e.message : e); avisar.current(null); });
      return () => { vivo = false; if (id.current && window.turnstile) window.turnstile.remove(id.current); id.current = null; };
    }, []);

    return <div ref={caixa} className={className} style={{ minHeight: 65 }} data-testid={testId} />;
  },
);
