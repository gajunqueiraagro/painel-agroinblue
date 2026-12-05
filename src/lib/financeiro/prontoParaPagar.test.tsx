/**
 * FIN-PRONTO-PAGAR-01 PR B — a tela só LÊ o código do banco (dados SINTÉTICOS).
 *   P1 o código da linha: só os 10 do banco; outro texto/ausente = sem ponto
 *   P2 a frase: pronto/falta, a forma ("em branco" sem ela), o motivo; falta pede o clique
 *   P3 a contagem do recorte: torta = nulo (nunca zeros inventados)
 *   P4 o filtro vai à RPC só quando não é "todos"; a página lê `pronto_pagar`; mudar a forma relê os totais
 *   P5 o ponto: verde/laranja, lugar reservado sem código, o clique abre e NÃO chega à linha
 */
import { describe, expect, it, vi } from 'vitest';
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: vi.fn(), from: vi.fn() } }));
import { fireEvent, render, screen } from '@testing-library/react';
import {
  acoesDoPronto, codigoProntoDaLinha, corProntoDaLinha, dicaDoPronto, ehPronto, faltaDoDocumentoDaLinha, faltaDocumento, faltaMeio,
  formaEfetivaDaLinha, fraseDoPronto, itensDoPronto, lerResumoPronto, oQueFalta, partesDoPronto, prazoDoVencimento, semNfDaLinha, siglaDaForma,
} from '@/lib/financeiro/prontoParaPagar';
import { FORMAS_PAGAMENTO_V2 } from '@/lib/financeiro/formasPagamentoV2';
import { filtrosDaPaginaV2, lerPaginaV2, precisaDosTotaisV2, type FiltrosDaTelaV2 } from '@/lib/financeiro/listaPaginaV2';
import { PontoProntoPagar } from '@/components/financeiro-v2/PontoProntoPagar';
import type { LancamentoV2 } from '@/hooks/useFinanceiroV2';

const linhaBase = { id: 'l1', cliente_id: 'cli', valor: 10, tipo_operacao: '2-Saídas', status_transacao: 'programado' };
const linha = (o: Record<string, unknown> = {}): LancamentoV2 => {
  const r = lerPaginaV2({ total_linhas: 1, linhas: [{ ...linhaBase, ...o }], totais: { entradas: 0, saidas: 0, transferencias: 0,
    entradas_sem_caixa: 0, saidas_sem_caixa: 0 }, sem_caixa: { linhas: 0, total: 0 }, fornecedores: {} });
  if (!r) throw new Error('fixture');
  return r.linhas[0];
};

describe('FIN-PRONTO-PAGAR-01 — a lib', () => {
  it('P1 o código da linha', () => {
    expect(codigoProntoDaLinha(linha({ pronto_pagar: 'falta_chave' }))).toBe('falta_chave');
    expect(codigoProntoDaLinha(linha({ pronto_pagar: 'nada_a_fazer' }))).toBe('nada_a_fazer');
    expect(codigoProntoDaLinha(linha({ pronto_pagar: 'pronto' }))).toBeNull();
    expect(codigoProntoDaLinha(linha({ pronto_pagar: null }))).toBeNull();
    expect(codigoProntoDaLinha(linha())).toBeNull();
    expect(formaEfetivaDaLinha(linha({ forma_efetiva: ' PIX ' }))).toBe('PIX');
    expect(formaEfetivaDaLinha(linha({ forma_efetiva: '' }))).toBeNull();
    expect(ehPronto('nada_a_fazer')).toBe(true);
    expect(ehPronto('falta_forma')).toBe(false);
  });
  it('P2 a frase', () => {
    expect(fraseDoPronto('pronto_boleto', 'Boleto')).toBe('Pronto para pagar\nForma: Boleto\nboleto ligado ou anexado');
    expect(fraseDoPronto('falta_forma', null)).toBe('Falta algo para pagar\nForma: em branco\nescolher a forma de pagamento\nClique para ver o que falta e resolver.');
    expect(fraseDoPronto('previsao', 'PIX')).toBe('Previsão — confirmar o valor\nForma: PIX');
    expect(fraseDoPronto('nada_a_fazer', 'Débito Automático')).toMatch(/pago na fatura\/débito: nada a fazer aqui/);  /* PAGAR-O-QUE-FALTA-01 D1 */
  });
  it('P2b a sigla da coluna Forma: as 8 formas, as grafias antigas, "Cart" não existe', () => {
    expect(FORMAS_PAGAMENTO_V2.map(siglaDaForma)).toEqual(['Pix', 'Créd', 'Bol', 'DA', 'Déb', 'TED', 'Din', 'Out']);
    expect(['PIX/Transferência Bancária', 'Cartão de Credito', 'Cartão', 'Credito', 'Débito em Conta', 'Cartão de Débito', 'Transferência Bancária', 'TED']
      .map(siglaDaForma)).toEqual(['Pix', 'Créd', 'Créd', 'Créd', 'Déb', 'Déb', 'TED', 'TED']);
    expect(siglaDaForma(null)).toBe('—');
    expect(siglaDaForma('  ')).toBe('—');
    expect(FORMAS_PAGAMENTO_V2.map(siglaDaForma)).not.toContain('Cart');
  });
  it('P3 a contagem do recorte', () => {
    expect(lerResumoPronto({ prontos: 106, prontos_valor: 97496.99, faltando: 370, faltando_valor: 1649659.83 }))
      .toEqual({ prontos: 106, prontosValor: 97496.99, faltando: 370, faltandoValor: 1649659.83, previsao: null, previsaoValor: null, faltas: null });
    expect(lerResumoPronto({ prontos: 1, prontos_valor: 2, faltando: 3, faltando_valor: 4, previsao: 840, previsao_valor: 2905080.77 }))
      .toEqual({ prontos: 1, prontosValor: 2, faltando: 3, faltandoValor: 4, previsao: 840, previsaoValor: 2905080.77, faltas: null });
    expect(lerResumoPronto({ prontos: 1, prontos_valor: 2, faltando: '3', faltando_valor: 4 })).toBeNull();
    expect(lerResumoPronto(null)).toBeNull();
    expect(lerResumoPronto([1, 2])).toBeNull();
  });
  it('P4 o filtro, a leitura da página e os totais', () => {
    const f: FiltrosDaTelaV2 = { fazendaId: '__all__', anos: ['2026'], meses: [], dimensao: 'financeira', tipoOperacao: '__all__', status: [],
      contaOrigem: '__all__', contaDestino: '__all__', macro: '__all__', grupo: '__all__', centro: '__all__', subcentro: '__all__',
      safra: '__all__', cultura: '__all__', atividade: '__all__', produto: '', documento: '', fornecedor: '__all__', modoSemCaixa: 'ocultar' };
    expect(filtrosDaPaginaV2(f).pronto_pagar).toBeUndefined();
    expect(filtrosDaPaginaV2({ ...f, prontoPagar: 'todos' }).pronto_pagar).toBeUndefined();
    expect(filtrosDaPaginaV2({ ...f, prontoPagar: 'faltando' }).pronto_pagar).toBe('faltando');
    const pag = lerPaginaV2({ total_linhas: 0, linhas: [], totais: { entradas: 0, saidas: 0, transferencias: 0, entradas_sem_caixa: 0,
      saidas_sem_caixa: 0 }, sem_caixa: { linhas: 0, total: 0 }, fornecedores: {}, pronto_pagar: { prontos: 2, prontos_valor: 5, faltando: 1, faltando_valor: 3 } });
    expect(pag?.prontoPagar).toEqual({ prontos: 2, prontosValor: 5, faltando: 1, faltandoValor: 3, previsao: null, previsaoValor: null, faltas: null });
    expect(precisaDosTotaisV2(linha({ forma_pagamento: null }), linha({ forma_pagamento: 'PIX' }), {})).toBe(true);
    expect(precisaDosTotaisV2(linha({ pronto_pagar: 'falta_boleto' }), linha({ pronto_pagar: 'pronto_boleto' }), {})).toBe(true);
    expect(precisaDosTotaisV2(linha({ descricao: 'a' }), linha({ descricao: 'b' }), {})).toBe(false);
  });
});

describe('FIN-PRONTO-PAGAR-01/02 — o ponto', () => {
  it('P5 âmbar/verde, lugar reservado; o clique abre o MINIMODAL e não chega à linha; o botão de resolver abre a aba', () => {
    const abrir = vi.fn(); const daLinha = vi.fn();
    const { rerender } = render(<div onClick={daLinha}><PontoProntoPagar codigo="falta_chave" forma="PIX" onAbrir={abrir} /></div>);
    const p = screen.getByTestId('ponto-pronto');
    expect(p.dataset.pronto).toBe('nao');
    expect(p.dataset.cor).toBe('ambar');
    expect(p.textContent).toBe('Pix');
    expect(p.getAttribute('title')).toBe('falta chave Pix');  /* PAGAR-O-QUE-FALTA-01 D1 */
    fireEvent.click(p);
    expect(daLinha).not.toHaveBeenCalled();
    expect(abrir).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('ponto-pronto-acao-pagamento'));
    expect(abrir).toHaveBeenCalledWith('pagamento');
    expect(daLinha).not.toHaveBeenCalled();
    rerender(<div onClick={daLinha}><PontoProntoPagar codigo="pronto_chave_cadastro" forma="PIX" onAbrir={abrir} /></div>);
    expect(screen.getByTestId('ponto-pronto').dataset.pronto).toBe('sim');
    rerender(<div onClick={daLinha}><PontoProntoPagar codigo={null} forma={null} onAbrir={abrir} /></div>);
    expect(screen.queryByTestId('ponto-pronto')).toBeNull();
    expect(screen.getByTestId('forma-sem-ponto').textContent).toBe('—');
    expect(screen.getByTestId('ponto-pronto-vazio').className).toContain('w-1.5');
  });
});

/* FIN-PRONTO-PAGAR-02 — a regra final (Gabriel 28/11 06:50 + decisões 07:59/08:02; mock v2 aprovado 08:25). Dados SINTÉTICOS. */
describe('FIN-PRONTO-PAGAR-02 — a lib', () => {
  it('N1 o código: uma parte ou "meio+documento"; parte desconhecida, 3 partes ou vazio = sem ponto (nunca o código cru)', () => {
    expect(partesDoPronto('falta_boleto+falta_nota')).toEqual(['falta_boleto', 'falta_nota']);
    expect(partesDoPronto('previsao')).toEqual(['previsao']);
    expect(partesDoPronto('falta_boleto+pronto')).toBeNull();
    expect(partesDoPronto('falta_boleto+falta_nota+falta_guia')).toBeNull();
    expect(partesDoPronto('')).toBeNull();
    expect(codigoProntoDaLinha(linha({ pronto_pagar: 'falta_chave+falta_recibo' }))).toBe('falta_chave+falta_recibo');
    expect(codigoProntoDaLinha(linha({ pronto_pagar: 'falta_x' }))).toBeNull();
  });
  it('N2 PREVISTO NUNCA É VERDE: não é pronto; a cor reserva (sem `pronto_cor`) é cinza; a do banco manda quando vem', () => {
    expect(ehPronto('previsao')).toBe(false);
    expect(ehPronto('falta_nota')).toBe(false);
    expect(ehPronto('pronto_boleto')).toBe(true);
    expect(corProntoDaLinha(linha({ pronto_pagar: 'previsao' }))).toBe('cinza');
    expect(corProntoDaLinha(linha({ pronto_pagar: 'falta_nota' }))).toBe('ambar');
    expect(corProntoDaLinha(linha({ pronto_pagar: 'falta_nota', pronto_cor: 'vermelho' }))).toBe('vermelho');
    expect(corProntoDaLinha(linha({ pronto_pagar: 'nada_a_fazer', pronto_cor: 'verde' }))).toBe('verde');
    expect(corProntoDaLinha(linha({ pronto_pagar: null }))).toBeNull();
  });
  it('N3 o que falta: o documento primeiro ("falta NF e boleto"); os gestos inteiros; o documento sozinho para o clipe', () => {
    expect(oQueFalta('falta_boleto+falta_nota')).toBe('falta NF e boleto');
    expect(oQueFalta('falta_chave+falta_nota')).toBe('falta NF e chave Pix');  /* D1 */
    expect(oQueFalta('falta_chave')).toBe('falta chave Pix');
    expect(oQueFalta('falta_guia')).toBe('falta guia');
    expect(faltaDocumento('falta_chave+falta_holerite')).toBe(true);
    expect(faltaDocumento('falta_chave')).toBe(false);
    expect(faltaMeio('falta_nota')).toBe(false);
    expect(faltaMeio('falta_boleto+falta_nota')).toBe(true);
    expect(faltaDoDocumentoDaLinha(linha({ pronto_pagar: 'falta_boleto+falta_nota' }))).toBe('falta NF');
    expect(faltaDoDocumentoDaLinha(linha({ pronto_pagar: 'falta_boleto' }))).toBeNull();
    expect(faltaDoDocumentoDaLinha(linha({ pronto_pagar: 'previsao' }))).toBeNull();
  });
  it('N4 a dica: o prazo só no VERMELHO (D4); previsão e pronto têm a sua', () => {
    expect(prazoDoVencimento('2026-11-30', '2026-11-28')).toBe('vence em 2 dias');
    expect(prazoDoVencimento('2026-11-28', '2026-11-28')).toBe('vence hoje');
    expect(prazoDoVencimento('2026-11-29', '2026-11-28')).toBe('vence amanhã');
    expect(prazoDoVencimento('2026-11-25', '2026-11-28')).toBe('venceu há 3 dias');
    expect(prazoDoVencimento(null, '2026-11-28')).toBe('');
    expect(dicaDoPronto('falta_boleto+falta_nota', 'vermelho', '2026-11-30', '2026-11-28')).toBe('vence em 2 dias · falta NF e boleto');
    expect(dicaDoPronto('falta_boleto+falta_nota', 'ambar', '2026-12-30', '2026-11-28')).toBe('falta NF e boleto');
    expect(dicaDoPronto('previsao', 'cinza', '2026-11-30', '2026-11-28')).toBe('previsão — confirmar o valor');
    expect(dicaDoPronto('pronto_boleto', 'verde', '2026-11-30', '2026-11-28')).toBe('pronto para pagar');
  });
  it('N5 os botões: o documento primeiro; "Sem NF…" só onde a conta pede NF/recibo (D2c); nunca na guia/holerite', () => {
    expect(acoesDoPronto('falta_boleto+falta_nota')).toEqual([
      { rotulo: 'Anexar NF', vai: 'documentos' }, { rotulo: 'Anexar boleto', vai: 'documentos' }, { rotulo: 'Sem NF…', vai: 'sem_nf' }]);
    expect(acoesDoPronto('falta_chave')).toEqual([{ rotulo: 'Cadastrar chave Pix', vai: 'pagamento' }]);
    expect(acoesDoPronto('falta_guia').map((a) => a.vai)).toEqual(['documentos']);
    expect(acoesDoPronto('falta_holerite').map((a) => a.vai)).toEqual(['documentos']);
    expect(acoesDoPronto('pronto_boleto')).toEqual([]);
    expect(acoesDoPronto('previsao')).toEqual([]);
  });
  it('N6 os itens do minimodal: pagamento e documento ✓/✗; o "Sem NF" gravado aparece no documento; previsão não confere', () => {
    expect(itensDoPronto('falta_boleto+falta_nota', null)).toEqual([
      { ok: false, rotulo: 'Pagamento', detalhe: 'falta boleto' }, { ok: false, rotulo: 'Documento', detalhe: 'falta NF' }]);
    expect(itensDoPronto('falta_nota', null)).toEqual([
      { ok: true, rotulo: 'Pagamento', detalhe: 'em ordem' }, { ok: false, rotulo: 'Documento', detalhe: 'falta NF' }]);
    expect(itensDoPronto('nada_a_fazer', 'compra no comércio')).toEqual([
      { ok: true, rotulo: 'Pagamento', detalhe: 'pago na fatura/débito' }, { ok: true, rotulo: 'Documento', detalhe: 'Sem NF · compra no comércio' }]);
    expect(itensDoPronto('previsao', null)).toEqual([]);
  });
  it('N7 o "Sem NF" da linha: só com a data; sem motivo = "sem motivo"', () => {
    expect(semNfDaLinha(linha({ sem_nf_em: '2026-11-28T10:00:00Z', sem_nf_motivo: ' comércio ' }))).toBe('comércio');
    expect(semNfDaLinha(linha({ sem_nf_em: '2026-11-28T10:00:00Z', sem_nf_motivo: null }))).toBe('sem motivo');
    expect(semNfDaLinha(linha({ sem_nf_em: null, sem_nf_motivo: 'x' }))).toBeNull();
  });
});

describe('FIN-PRONTO-PAGAR-02 — o ponto', () => {
  it('N8 a cor do banco (vermelho), a dica com o prazo, o minimodal com os itens e "Anexar NF" → aba Documentos', () => {
    const abrir = vi.fn();
    render(<PontoProntoPagar codigo="falta_boleto+falta_nota" cor="vermelho" forma="Boleto" vencimento="2099-01-01" status="programado"
      clienteId="cli" lancamentoId="l1" descricao="Vacinas" onAbrir={abrir} />);
    const p = screen.getByTestId('ponto-pronto');
    expect(p.dataset.cor).toBe('vermelho');
    expect(screen.getByTestId('ponto-pronto-cor').className).toContain('bg-[#D23B2F]');
    expect(p.getAttribute('title')).toMatch(/· falta NF e boleto$/);
    fireEvent.click(p);
    expect(screen.getByTestId('ponto-pronto-titulo').textContent).toBe('Falta NF e boleto');
    expect(screen.getByTestId('ponto-pronto-status').textContent).toMatch(/^Programado · Boleto · vence 01\/01\/2099/);
    expect([...screen.getByTestId('ponto-pronto-itens').querySelectorAll('tr[data-ok]')].map((tr) => tr.getAttribute('data-ok'))).toEqual(['nao', 'nao']);
    expect(screen.getAllByTestId(/^ponto-pronto-acao-/).map((b) => b.textContent)).toEqual(['Anexar NF', 'Anexar boleto', 'Sem NF…']);
    fireEvent.click(screen.getAllByTestId('ponto-pronto-acao-documentos')[0]);
    expect(abrir).toHaveBeenCalledWith('documentos');
  });
  it('N9 previsto: cinza, a dica "previsão", nada a conferir, só "Abrir o lançamento"', () => {
    const abrir = vi.fn();
    render(<PontoProntoPagar codigo="previsao" cor="cinza" forma="PIX" onAbrir={abrir} />);
    const p = screen.getByTestId('ponto-pronto');
    expect([p.dataset.cor, p.dataset.pronto, p.getAttribute('title')]).toEqual(['cinza', 'nao', 'previsão — confirmar o valor']);
    fireEvent.click(p);
    expect(screen.getByTestId('ponto-pronto-titulo').textContent).toBe('Previsão — confirmar o valor');
    expect(screen.queryAllByTestId(/^ponto-pronto-acao-/)).toHaveLength(0);
    fireEvent.click(screen.getByTestId('ponto-pronto-abrir'));
    expect(abrir).toHaveBeenCalledWith('pagamento');
  });
  it('N10 "Sem NF…" sem o lançamento (sem ids) não aparece; com o Sem NF gravado, "Desfazer Sem NF"', () => {
    const { rerender } = render(<PontoProntoPagar codigo="falta_nota" cor="ambar" forma="Débito" />);
    fireEvent.click(screen.getByTestId('ponto-pronto'));
    expect(screen.queryByTestId('ponto-pronto-acao-sem_nf')).toBeNull();
    rerender(<PontoProntoPagar codigo="nada_a_fazer" cor="verde" forma="Débito" semNfMotivo="comércio" clienteId="cli" lancamentoId="l1" />);
    expect(screen.getByTestId('ponto-pronto-desfazer-sem-nf')).toBeTruthy();
  });
});
