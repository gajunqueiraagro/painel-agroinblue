/**
 * CONC-CONFERENCIA-MES-01 — o Tipo e a NF da Conferência (D1/D4, Gabriel 25/11; dados SINTÉTICOS):
 *   T1 avulso = "—"; recorrente = R; parcela = "3/10"; a ordem F · R · P · O · ⇄ · FP (o 1º mostra, todos no title)
 *   T2 transferência (as pontas) = ⇄; folha = FP; OC (parte viva) = O
 *   N1 o nº do próprio lançamento; clicável só com documento (D4); sem arquivo, o title diz
 *   N2 sem nº: o de uma IRMÃ do parcelamento (o nº vive só na 1/N); sem nada, vazio
 */
import { describe, expect, it } from 'vitest';
import { nfDaLinha, tipoDaLinha } from './tipoENfDaConferencia';
import type { EspSis } from './mesaDoDia';

const S = (o: Partial<EspSis> = {}): EspSis => ({ lancamento_id: 'l1', data: '2026-11-10', descricao: 'x', centro: null, subcentro: null,
  valor_assinado: -10, sinal: null, status: 'conciliado', ...o });

describe('CONC-CONFERENCIA-MES-01 — Tipo', () => {
  it('T1 avulso, recorrente, parcela e a ordem', () => {
    expect(tipoDaLinha(S(), {}).simbolo).toBe('—');
    expect(tipoDaLinha(S({ recorrencia_id: 'r' }), {}).texto).toBe('R');
    expect(tipoDaLinha(S({ financiamento_id: 'f' }), { parcela: { numero: 3, total: 10 } }).texto).toBe('3/10');
    const varios = tipoDaLinha(S({ recorrencia_id: 'r', eh_folha: true }), { oc: 'Compra 034' });
    expect(varios.texto).toBe('R');
    expect(varios.titulo).toBe('Recorrência · Compra 034 · Folha de pagamento');
  });
  it('T2 transferência, folha e OC', () => {
    expect(tipoDaLinha(S({ pontas: { origem: true, destino: false, frase: 'x' } }), {}).texto).toBe('⇄');
    expect(tipoDaLinha(S({ eh_folha: true }), {}).texto).toBe('FP');
    expect(tipoDaLinha(S(), { oc: 'Venda 12' }).texto).toBe('O');
  });
});

describe('CONC-CONFERENCIA-MES-01 — NF', () => {
  const NF = { documento_id: 'd', nome: 'nota.pdf', tipo: 'application/pdf', url: 'c/x.pdf', especie: 'nf', numero: '48211', cancelado: false };
  it('N1 o nº do lançamento; clicável só com documento', () => {
    const com = nfDaLinha(S({ numero_documento: '48211', tipo_documento: 'nota_fiscal' }), [NF], null);
    expect(com.rotulo).toMatch(/48\.?211/);
    expect(com.clicavel).toBe(true);
    const sem = nfDaLinha(S({ numero_documento: '48211', tipo_documento: 'nota_fiscal' }), [], null);
    expect(sem.clicavel).toBe(false);
    expect(sem.titulo).toContain('sem arquivo anexado');
  });
  it('N2 sem nº: o da irmã; sem nada, vazio', () => {
    const irma = nfDaLinha(S({ financiamento_id: 'f' }), [], { numero: '121332', tipo: 'nota_fiscal' });
    expect(irma.rotulo).toMatch(/121\.?332/);
    expect(irma.titulo).toContain('parcela irmã');
    expect(nfDaLinha(S(), [], null).rotulo).toBe('');
  });
});
