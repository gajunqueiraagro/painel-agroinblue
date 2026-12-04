/**
 * SEGURANCA-02 S5 · D5b (Chat 04/12 12:43) — o CAPTCHA (Cloudflare Turnstile) de quem fala com o Auth sem estar logado: entrar, esqueci a senha
 * e a conferência da senha atual no "Trocar senha". A regra mora aqui; o widget é `components/auth/Turnstile.tsx`.
 * ⚠ A SITE KEY É PÚBLICA por definição (vai no HTML de toda página com o widget; a Cloudflare a prende aos hostnames cadastrados:
 *   agroinblue-proto.vercel.app e gestao.agroinblue.com.br). A SECRET KEY nunca entra aqui: fica só no painel do Supabase.
 * ⚠ ORDEM: com o CAPTCHA DESLIGADO no painel, o token mandado é ignorado — por isso a tela vai ao ar ANTES de o Gabriel ligar. Ligado, o
 *   Auth recusa toda tentativa sem token ("captcha …"): a frase da tela diz para marcar a caixa de novo.
 */

/** o widget "AGROinBLUE login" (modo Managed) */
export const SITE_KEY_TURNSTILE = '0x4AAAAAAGf4Em7GlzN5hloj';
/** a chave de TESTE pública da Cloudflare: sempre passa, em qualquer host (bancada, localhost, testes) — nunca protege nada */
export const SITE_KEY_TURNSTILE_TESTE = '1x00000000000000000000AA';

/** a chave do widget para este host: a variável do build manda; em localhost/127.0.0.1, a de teste; no resto, a do proto/produção */
export function siteKeyDoTurnstile(host: string, daVariavel?: string | null): string {
  if (daVariavel && daVariavel.trim()) return daVariavel.trim();
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(host)) return SITE_KEY_TURNSTILE_TESTE;
  return SITE_KEY_TURNSTILE;
}

export const FRASE_CAPTCHA = 'Não consegui confirmar que é uma pessoa. Marque a caixa "Confirme que é humano" e tente de novo.';

/** a recusa do Auth é do CAPTCHA? ("captcha verification process failed", "captcha protection: request disallowed (no captcha token)") */
export const ehRecusaDoCaptcha = (mensagem: string | null | undefined): boolean => /captcha/i.test(mensagem ?? '');

/** as opções do Auth com o token, SÓ quando existe (sem token, a chamada é a mesma de antes) */
export function comCaptcha<T extends object>(base: T, token: string | null | undefined): T | (T & { captchaToken: string }) {
  return token ? { ...base, captchaToken: token } : base;
}
