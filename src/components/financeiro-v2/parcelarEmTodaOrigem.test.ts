/**
 * PARCELAR-EM-TODA-ORIGEM (Gabriel 30/11 08:54, "ainda sem opção de parcelar!"; Chat 08:56) — CONTRATO: toda abertura do LancamentoV2Dialog
 * para SAÍDA mostra o Pagamento inteiro (Modalidade · Nº de parcelas · Parcelas livres), venha de onde vier (Lançamentos, Da nota, Caixa, linha do
 * extrato, Criar igual, Casar, fatura). O Parcelar só some pelo `ocultarParcelamento`, e só onde está DECLARADO aqui, com o motivo:
 *   · CriarLancamentoDaLinha — a ENTRADA (o parcelamento da casa é de compra) e o "pela diferença" com algo já levado (cria SEM vincular; a
 *     diferença de verdade é à vista e vincula no grupo).
 * Hospedeiro novo que esconda o Parcelar reprova aqui até ser declarado (e o Gabriel concordar).
 */
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const RAIZ = resolve(__dirname, '../../..');
const DECLARADOS: Record<string, string> = {
  'src/components/conciliacao/CriarLancamentoDaLinha.tsx': 'ocultarParcelamento={!!semVinculo || ehEntrada}',
};

function arquivos(d: string, out: string[] = []): string[] {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) arquivos(p, out);
    else if (/\.tsx$/.test(n) && !/\.test\.tsx$/.test(n)) out.push(relative(RAIZ, p).split('\\').join('/'));
  }
  return out;
}

describe('o Parcelar em toda origem do lançamento de saída', () => {
  const quemEsconde = arquivos(join(RAIZ, 'src'))
    .filter((a) => a !== 'src/components/financeiro-v2/LancamentoV2Dialog.tsx')
    .flatMap((a) => [...readFileSync(join(RAIZ, a), 'utf8').matchAll(/ocultarParcelamento=\{[^}]*\}/g)].map((m) => ({ a, uso: m[0] })));

  it('a busca sabe achar (o caso declarado existe)', () => {
    expect(quemEsconde.length).toBeGreaterThan(0);
  });
  it('só os hospedeiros DECLARADOS escondem o Parcelar, e do jeito declarado', () => {
    expect(quemEsconde).toEqual(Object.entries(DECLARADOS).map(([a, uso]) => ({ a, uso })));
  });
  it('o Casar com o banco nunca esconde o Parcelar sozinho: com nada levado, o Criar é o da LINHA (semVinculo falso)', () => {
    const casar = readFileSync(join(RAIZ, 'src/components/financeiro-v2/CasarComBancoModal.tsx'), 'utf8');
    expect(casar).toContain('semVinculo={!criandoDaLinha}');
    expect(casar.match(/setCriandoDaLinha\(levados(?:Ref\.current)?\.length === 0\)/g)?.length).toBe(2);
  });
});
