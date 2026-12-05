/**
 * VALIDADORES-UNICOS (Chat 04/12 09:39) — a fonte única dos formatos.
 *   V1 PARIDADE: o LCDPR passou a importar daqui (o boleto troca na próxima LEITOR_VERSAO do Code 1: a troca força reler a caixa) — e a fonte
 *      dá o MESMO resultado das duas cópias antigas (copiadas verbatim abaixo) em
 *      milhares de documentos (válidos, inválidos, repetidos, alfanuméricos, com pontuação, vazios) · V2 CEP: máscara, 8 dígitos, a consulta
 *      preenche município/UF e falhar/demorar/UF estranha = nulo (segue manual) · V3 e-mail · V4 telefone com DDD · V5 UF oficial
 */
import { describe, expect, it } from 'vitest';
import { consultarCep, documentoComDvValido, ehUfOficial, fraseDoCep, fraseDoDocumento, fraseDoEmail, fraseDoTelefone, mascararCep, mascararTelefone } from './index';
import { documentoValido as documentoValidoBoleto } from '@/lib/financeiro/boleto/lerBoleto';
import { cpfValido, cnpjValido, documentoValido as documentoValidoLcdpr } from '@/lib/fiscal/lcdpr/gerarLcdpr';

/* ── as cópias ANTIGAS, verbatim (só renomeadas), para a paridade ── */
const soDigitos = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '');
const valorDoCaractere = (c: string) => c.charCodeAt(0) - 48;

function cnpjOk(d: string): boolean {
  if (!/^[0-9A-Z]{12}\d{2}$/.test(d) || /^(\d)\1{13}$/.test(d)) return false;
  const dv = (base: string, pesos: number[]) => {
    const s = pesos.reduce((acc, p, i) => acc + valorDoCaractere(base[i]) * p, 0) % 11;
    return s < 2 ? 0 : 11 - s;
  };
  const p1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  return dv(d.slice(0, 12), p1) === Number(d[12]) && dv(d.slice(0, 13), [6, ...p1]) === Number(d[13]);
}

function cpfOk(d: string): boolean {
  if (!/^\d{11}$/.test(d) || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

/** O documento só com letras e dígitos, em caixa alta — a MESMA chave do banco (`_fn_fornecedor_chave_documento`). */
const chaveDoDocumentoBoleto = (s: string) => s.replace(/[^0-9A-Za-z]/g, '').toUpperCase();

/** CPF ou CNPJ (numérico ou alfanumérico) com DV certo. */
function documentoValidoBoletoAntigo(s: string): boolean {
  const d = chaveDoDocumentoBoleto(s);
  return d.length === 11 ? cpfOk(d) : d.length === 14 ? cnpjOk(d) : false;
}

function cpfValidoLcdprAntigo(cpf: string): boolean {
  const d = soDigitos(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}
function cnpjValidoLcdprAntigo(cnpj: string): boolean {
  const d = soDigitos(cnpj);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const dv = (n: number) => { const pesos = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const s = pesos.reduce((a, w, i) => a + Number(d[i]) * w, 0); const r = s % 11; return r < 2 ? 0 : 11 - r; };
  return dv(12) === Number(d[12]) && dv(13) === Number(d[13]);
}
const documentoValidoLcdprAntigo = (s: string | null | undefined) => { const d = soDigitos(s); return d.length === 11 ? cpfValidoLcdprAntigo(d) : d.length === 14 ? cnpjValidoLcdprAntigo(d) : false; };


/* gerador determinístico (sem Math.random: o teste repete igual) */
let semente = 20261204;
const aleat = () => { semente = (semente * 1103515245 + 12345) % 2147483648; return semente / 2147483648; };
const digitos = (n: number) => Array.from({ length: n }, () => Math.floor(aleat() * 10)).join('');
const dvCpf = (b: string) => { let s = 0; for (let i = 0; i < b.length; i++) s += Number(b[i]) * (b.length + 1 - i); const r = s % 11; return r < 2 ? 0 : 11 - r; };
const cpfValidoGerado = () => { const b = digitos(9); const d1 = dvCpf(b); return b + d1 + dvCpf(b + d1); };
const dvCnpj = (b: string) => { let s = 0, p = 2; for (let i = b.length - 1; i >= 0; i--) { s += (b.charCodeAt(i) - 48) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return r < 2 ? 0 : 11 - r; };
const cnpjGerado = (alfa: boolean) => { const c = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'; const b = Array.from({ length: 12 }, () => c[Math.floor(aleat() * (alfa ? 36 : 10))]).join(''); const d1 = dvCnpj(b); return b + d1 + dvCnpj(b + d1); };

const CASOS: string[] = ['', '000.000.000-00', '111.111.111-11', '00.000.000/0000-00', '529.982.247-25', '12.ABC.345/01DE-35', '12ABC34501DE35', 'abc', '123'];
for (let i = 0; i < 1500; i++) {
  CASOS.push(cpfValidoGerado(), digitos(11), cnpjGerado(false), digitos(14), cnpjGerado(true));
  const v = cpfValidoGerado(); CASOS.push(`${v.slice(0, 3)}.${v.slice(3, 6)}.${v.slice(6, 9)}-${v.slice(9)}`);
}

describe('VALIDADORES-UNICOS — a fonte única dos formatos', () => {
  it('V1 paridade: boleto e LCDPR dão o MESMO resultado das cópias antigas em todos os casos', () => {
    expect(CASOS.length).toBeGreaterThan(9000);   // o conjunto não é vazio (prova de identidade com tamanho)
    let validos = 0;
    for (const c of CASOS) {
      expect(documentoValidoBoleto(c), `boleto ${c}`).toBe(documentoValidoBoletoAntigo(c));
      expect(documentoComDvValido(c), `fonte × boleto ${c}`).toBe(documentoValidoBoletoAntigo(c));
      expect(documentoValidoLcdpr(c), `lcdpr ${c}`).toBe(documentoValidoLcdprAntigo(c));
      expect(cpfValido(c), `cpf ${c}`).toBe(cpfValidoLcdprAntigo(c));
      expect(cnpjValido(c), `cnpj ${c}`).toBe(cnpjValidoLcdprAntigo(c));
      if (documentoValidoBoletoAntigo(c)) validos++;
    }
    expect(validos).toBeGreaterThan(4000);   // há muitos VÁLIDOS no conjunto (senão a paridade só provaria "falso = falso")
    expect(documentoComDvValido('')).toBe(false);
    expect(fraseDoDocumento('529.982.247-24')).toContain('dígito verificador');
    expect(fraseDoDocumento('')).toBeNull();
  });

  it('V2 CEP: máscara, tamanho e a consulta (achou / não achou / caiu / UF estranha)', async () => {
    expect(mascararCep('38010000')).toBe('38010-000');
    expect(mascararCep('3801')).toBe('3801');
    expect(fraseDoCep('3801-00')).toContain('8 dígitos');
    expect(fraseDoCep('38010-000')).toBeNull();
    const resp = (ok: boolean, j: unknown) => async () => ({ ok, json: async () => j });
    let pedida = '';
    expect(await consultarCep('38010-000', async (u) => { pedida = u; return resp(true, { city: 'Uberaba', state: 'mg', neighborhood: 'Centro', street: 'Rua X' })(); }))
      .toEqual({ municipio: 'Uberaba', uf: 'MG', bairro: 'Centro', logradouro: 'Rua X' });
    expect(pedida).toBe('https://brasilapi.com.br/api/cep/v2/38010000');
    expect(await consultarCep('38010-000', resp(false, {}))).toBeNull();
    expect(await consultarCep('38010-000', async () => { throw new Error('rede'); })).toBeNull();
    expect(await consultarCep('38010-000', resp(true, { city: 'X', state: 'ZZ' }))).toBeNull();
    expect(await consultarCep('123', resp(true, { city: 'X', state: 'MG' }))).toBeNull();
  });

  it('V3 e-mail: a regra do banco, com a frase do que falta', () => {
    expect(fraseDoEmail('contador@exemplo.com.br')).toBeNull();
    expect(fraseDoEmail('contador@exemplo')).toContain('falta o domínio');
    expect(fraseDoEmail('contador.exemplo.com')).toContain('@');
    expect(fraseDoEmail('a b@c.com')).toContain('espaço');
    expect(fraseDoEmail('')).toBeNull();
  });

  it('V4 telefone com DDD que existe; celular com 9', () => {
    expect(mascararTelefone('34999998888')).toBe('(34) 99999-8888');
    expect(mascararTelefone('3433334444')).toBe('(34) 3333-4444');
    expect(fraseDoTelefone('(34) 99999-8888')).toBeNull();
    expect(fraseDoTelefone('(20) 99999-8888')).toContain('DDD 20');
    expect(fraseDoTelefone('34 9999')).toContain('DDD');
    expect(fraseDoTelefone('(34) 89999-8888')).toContain('começa com 9');
  });

  it('V5 UF oficial', () => {
    expect(ehUfOficial('ms')).toBe(true);
    expect(ehUfOficial('XX')).toBe(false);
  });
});
