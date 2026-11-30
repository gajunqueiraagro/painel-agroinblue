/**
 * OF-VERA-ITAU (Gabriel 30/11 08:10, Vera › Itaú Personalité › nov/26) — os dois consertos de TELA, presos na fonte:
 *   V1 a linha do Open Finance relê o último dia do extrato DEPOIS de gravar (mostrava "extrato até 26/11" com os Pix de 30/11 já gravados)
 *   V2 casar e desfazer (estação e lote do mês) AVISAM o canal que o resumo da conta escuta — o painel relê ("1 só no banco" depois de casar)
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ler = (f: string) => readFileSync(resolve(__dirname, f), 'utf8');
/** o corpo de uma função `const nome = async (...) => { ... };` (até o `};` no mesmo recuo) */
const corpo = (fonte: string, nome: string, recuo = '  ') => {
  const i = fonte.indexOf(`${recuo}const ${nome} = async`);
  if (i < 0) throw new Error(`sem ${nome}`);
  const f = fonte.indexOf(`\n${recuo}};`, i);
  return fonte.slice(i, f);
};

describe('OF-VERA-ITAU — telas', () => {
  it('V1 gravar relê o último dia do extrato', () => {
    const g = corpo(ler('TrazerDoBanco.tsx'), 'gravar');
    expect(g).toMatch(/if \(!\(await aoGravar\(\)\)\) return;[\s\S]*await lerUltimoDia\(\)[\s\S]*setUltimoDia\(u\)/);
  });
  it('V2 casar e desfazer avisam o canal (estação e lote do mês)', () => {
    const est = ler('EstacaoConciliar.tsx');
    expect(corpo(est, 'vincular')).toContain('notificarLancamentosMudaram(clienteAtual.id)');
    expect(corpo(est, 'desfazer')).toContain('notificarLancamentosMudaram(clienteAtual.id)');
    expect(corpo(ler('PalcoDoMes.tsx'), 'gravar')).toContain('notificarLancamentosMudaram(clienteId)');
  });
});
