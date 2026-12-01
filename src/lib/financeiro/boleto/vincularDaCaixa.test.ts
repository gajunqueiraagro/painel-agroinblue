/** CAIXA-VINCULAR-01 — a regra do "Vincular a um lançamento…" (casos sintéticos no formato dos da Vera, 27/11). */
import { describe, expect, it } from 'vitest';
import {
  avaliar, pelaProximidade, semLeitura, diferencasDoAlvo, filtrarNaTela, fraseDaDiferenca, filtrosIniciais, fraseDaSugestao, melhorSugestao, mesmoBeneficiario, ordenarCandidatos, sugestaoUnica,
  type LancamentoParaVincular, type LidoParaVincular,
} from './vincularDaCaixa';

const CNPJ = '12345678000190';
const lanc = (o: Partial<LancamentoParaVincular>): LancamentoParaVincular => ({
  id: 'l1', descricao: 'Locação de copiadora', fornecedor: 'ST Repro', documento: CNPJ, valor: 550, vencimento: '2025-01-03',
  pagamento: '2025-01-03', status: 'realizado', conta: 'Sicredi', ...o,
});
const lido: LidoParaVincular = { valor: 550, vencimento: '2025-01-06', documento: '12.345.678/0001-90', nome: 'ST Repro' };

describe('CAIXA-VINCULAR-01 — o porquê e a sugestão', () => {
  it('V1 o boleto antigo JÁ PAGO acha o lançamento: mesmo CNPJ, valor exato, −3 dias (a regra de hoje só olhava em aberto)', () => {
    const c = avaliar(lido, lanc({}));
    expect(c.exato).toBe(true);
    expect(c.porque).toBe('mesmo CNPJ · valor exato · −3 d');
    expect(fraseDaSugestao(c).selo).toBe('pago 03/01/2025');
    expect(fraseDaSugestao(c).titulo).toContain('Sicredi');
  });
  it('V2 Anexar num clique SÓ com UM exato; dois iguais (550 duas vezes no período) = nenhum (mutação: sem o "=== 1" o 1º vence)', () => {
    expect(sugestaoUnica(lido, [lanc({}), lanc({ id: 'l2', valor: 825 })])?.id).toBe('l1');
    expect(sugestaoUnica(lido, [lanc({}), lanc({ id: 'l2' })])).toBeNull();
  });
  it('V3 valor com juros/desconto só SUGERE (provável, nunca exato) e diz a diferença', () => {
    const c = avaliar({ ...lido, valor: 4358.13, vencimento: '2026-12-05' }, lanc({ valor: 4140.22, vencimento: '2026-12-03', status: 'previsto', pagamento: null }));
    expect(c.exato).toBe(false);
    expect(c.provavel).toBe(true);
    expect(c.porque).toBe('mesmo CNPJ · valor −217,91 · −2 d');
    expect(sugestaoUnica({ ...lido, valor: 4358.13, vencimento: '2026-12-05' }, [lanc({ valor: 4140.22, vencimento: '2026-12-03' })])).toBeNull();
    expect(fraseDaSugestao(c).selo).toBe('valor difere 5%');
  });
  it('V4 outro CNPJ nunca é provável, mesmo com valor e data iguais', () => {
    const c = avaliar(lido, lanc({ documento: '99999999000199', fornecedor: 'Papelaria' }));
    expect(c.provavel).toBe(false);
    expect(c.porque.startsWith('outro CNPJ')).toBe(true);
  });
  it('V5 filial (raiz igual) e nome sem documento contam como o mesmo beneficiário', () => {
    expect(mesmoBeneficiario(lido, lanc({ documento: '12345678000271' }))).toBe('raiz');
    expect(mesmoBeneficiario({ ...lido, documento: null, nome: 'Receita Federal' }, lanc({ documento: null, fornecedor: 'RECEITA FEDERAL' }))).toBe('nome');
    expect(mesmoBeneficiario({ ...lido, documento: null, nome: 'Receita Federal' }, lanc({ documento: null, fornecedor: 'Banco do Brasil' }))).toBeNull();
  });
  it('V6 fora dos ±10 dias não é provável; os prováveis vêm no topo', () => {
    const { maisProvaveis, outros } = ordenarCandidatos(lido, [lanc({ id: 'longe', vencimento: '2024-12-03' }), lanc({})]);
    expect(maisProvaveis.map((c) => c.id)).toEqual(['l1']);
    expect(outros[0].porque).toContain('fora dos ±10 dias');
    expect(melhorSugestao(lido, [lanc({ id: 'longe', vencimento: '2024-12-03' })])).toBeNull();
  });
  it('V7 os filtros iniciais: valor ±10% e período ±10 dias; o texto ignora acento', () => {
    expect(filtrosIniciais(lido)).toMatchObject({ valorDe: 495, valorAte: 605, de: '2024-12-27', ate: '2025-01-16', situacao: 'a_pagar' });
    const ls = [lanc({}), lanc({ id: 'b', status: 'previsto', descricao: 'Manutenção' })];
    expect(filtrarNaTela(ls, { busca: 'manutencao', fornecedor: '', situacao: 'todos' }).map((l) => l.id)).toEqual(['b']);
    expect(filtrarNaTela(ls, { busca: '', fornecedor: '', situacao: 'pago' }).map((l) => l.id)).toEqual(['l1']);
  });
  it('V8 guia SEM CNPJ (DARF da Receita Federal): o modal abre SEM filtro de valor, só o período (a guia de 3.121,00 acha o E-Social de 1.013,23)', () => {
    const f = filtrosIniciais({ valor: 3121, vencimento: '2026-12-18', documento: null, nome: 'Receita Federal' });
    expect(f.valorDe).toBeNull();
    expect(f.valorAte).toBeNull();
    expect(f.de).toBe('2026-12-08');
  });
  it('V9 (Gabriel 09:04) "valor difere 0%" com R$ 0,01 vira "valor difere R$ 0,01"; a diferença do alvo diz arquivo × lançamento', () => {
    expect(fraseDaDiferenca(0.01, 4618.36)).toBe('valor difere R$ 0,01');
    expect(fraseDaDiferenca(-217.91, 4358.13)).toBe('valor difere 5%');
    expect(diferencasDoAlvo({ ...lido, valor: 4358.13, vencimento: '2026-12-05' }, lanc({ valor: 4140.22, vencimento: '2026-12-05' })))
      .toEqual(['valor difere 5%: arquivo 4.358,13 × lançamento 4.140,22']);
  });
  it('V10 (Chat 10:27) sem leitura (escaneado): os outros vêm pela proximidade de HOJE; com leitura, do vencimento lido (mutação: ordem do banco)', () => {
    const vazio = { valor: null, vencimento: null, documento: null, nome: null };
    expect(semLeitura(vazio)).toBe(true);
    expect(semLeitura(lido)).toBe(false);
    const cs = [lanc({ id: 'velho', vencimento: '2020-01-06' }), lanc({ id: 'perto', vencimento: '2026-11-30' }), lanc({ id: 'medio', vencimento: '2026-10-01' })]
      .map((l) => avaliar(vazio, l));
    expect(pelaProximidade(cs, vazio, '2026-11-29').map((c) => c.id)).toEqual(['perto', 'medio', 'velho']);
    expect(pelaProximidade(cs, { ...vazio, vencimento: '2020-01-01' }, '2026-11-29')[0].id).toBe('velho');
  });
});


describe('Chat 01/12 08:52 (3) — o selo nunca diz "valor difere R$ 0,00"', () => {
  /* o boleto do FIDC (outro CNPJ) com o valor IGUAL ao da parcela: não é "exato" (outro beneficiário), mas o VALOR é exato */
  const fidc: LidoParaVincular = { valor: 464.10, vencimento: '2025-04-26', documento: '99.888.777/0001-66', nome: 'SB CREDITO FIDC' };
  const parcela = lanc({ id: 'p', descricao: 'Medicamentos Bovinos 1/4', fornecedor: 'Agro Exemplo', documento: CNPJ, valor: 464.10, vencimento: '2025-04-26', status: 'realizado' });
  it('diferença 0,00 → "valor exato"; até R$ 0,05 → "valor exato (centavos R$ 0,02)"; acima → "valor difere"', () => {
    expect(fraseDaSugestao(avaliar(fidc, parcela)).selo).toBe('valor exato');
    expect(fraseDaSugestao(avaliar({ ...fidc, valor: 942.21 }, lanc({ ...parcela, valor: 942.23 }))).selo).toBe('valor exato (centavos R$ 0,02)');
    expect(fraseDaSugestao(avaliar({ ...fidc, valor: 942.00 }, lanc({ ...parcela, valor: 942.23 }))).selo).toBe('valor difere R$ 0,23');
  });
});
