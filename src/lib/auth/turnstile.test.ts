import { describe, expect, it } from 'vitest';
import { FRASE_CAPTCHA, SITE_KEY_TURNSTILE, SITE_KEY_TURNSTILE_TESTE, comCaptcha, ehRecusaDoCaptcha, siteKeyDoTurnstile } from './turnstile';
import { fraseDoErroDoLogin } from './senhaEConvite';

describe('SEGURANCA-02 S5 · D5b — o CAPTCHA (Turnstile)', () => {
  it('a chave: a variável do build manda; localhost usa a de TESTE da Cloudflare; o proto e a produção, a real', () => {
    expect(siteKeyDoTurnstile('localhost')).toBe(SITE_KEY_TURNSTILE_TESTE);
    expect(siteKeyDoTurnstile('127.0.0.1')).toBe(SITE_KEY_TURNSTILE_TESTE);
    expect(siteKeyDoTurnstile('agroinblue-proto.vercel.app')).toBe(SITE_KEY_TURNSTILE);
    expect(siteKeyDoTurnstile('gestao.agroinblue.com.br')).toBe(SITE_KEY_TURNSTILE);
    expect(siteKeyDoTurnstile('agroinblue-proto.vercel.app', ' outra-chave ')).toBe('outra-chave');
    expect(siteKeyDoTurnstile('localhost', '')).toBe(SITE_KEY_TURNSTILE_TESTE);
  });
  it('a recusa do Auth com o CAPTCHA ligado vira a frase de marcar a caixa (no login e em qualquer tela)', () => {
    expect(ehRecusaDoCaptcha('captcha verification process failed')).toBe(true);
    expect(ehRecusaDoCaptcha('captcha protection: request disallowed (no captcha token)')).toBe(true);
    expect(ehRecusaDoCaptcha('Invalid login credentials')).toBe(false);
    expect(fraseDoErroDoLogin('captcha verification process failed')).toBe(FRASE_CAPTCHA);
    expect(fraseDoErroDoLogin('Invalid login credentials')).toBe('E-mail ou senha incorretos.');
  });
  it('o token vai SÓ quando existe — sem ele, as opções são as mesmas de antes', () => {
    expect(comCaptcha({ redirectTo: 'x' }, null)).toEqual({ redirectTo: 'x' });
    expect(comCaptcha({ redirectTo: 'x' }, '')).toEqual({ redirectTo: 'x' });
    expect(comCaptcha({ redirectTo: 'x' }, 'tok')).toEqual({ redirectTo: 'x', captchaToken: 'tok' });
  });
});
