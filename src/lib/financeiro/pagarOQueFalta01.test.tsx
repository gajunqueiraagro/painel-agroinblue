/**
 * PAGAR-O-QUE-FALTA-01 (Gabriel 05/12 07:59; mock v1 aprovado, D1–D5, D5 ajustado) — o que falta para PAGAR, pela MESMA regra da bolinha.
 *   T1 D1 as frases do pedido (falta boleto · NF · chave Pix · dados bancários · pago na fatura/débito · pronto para pagar)
 *   T2 D3 a linha "Para pagar" (✓/✗ do documento e do pagamento + o atalho); previsto cinza, nunca verde
 *   T3 D2 o filtro: a regra da CPR (`casaFaltaParaPagar`) = a lista de partes do lote 113900
 *   T4 D5 o resumo `faltas` (sem a NF) e o seletor ("NF: ver")
 *   T5 a CPR filtra pelo código inteiro
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { casaFaltaParaPagar, dicaDoPronto, lerResumoPronto, oQueFalta, paraPagar, textoParaPagar } from './prontoParaPagar';
import { passaNosFiltrosCpr, SEM_FILTROS_CPR, type FiltrosCpr } from './cprFiltros';
import { LinhaParaPagar } from '@/components/financeiro-v2/ClipeDaLinha';
import { contagemDaFalta, valorDoSegmentado } from '@/components/financeiro-v2/FaltaParaPagarSelect';
import { detalheDoFaltando } from '@/components/financeiro-v2/ResumoDaListaV2';

describe('PAGAR-O-QUE-FALTA-01', () => {
  it('T1 D1 as frases do pedido', () => {
    expect(oQueFalta('falta_boleto')).toBe('falta boleto');
    expect(oQueFalta('falta_chave')).toBe('falta chave Pix');
    expect(oQueFalta('falta_dados_bancarios')).toBe('falta dados bancários');
    expect(oQueFalta('falta_boleto+falta_nota')).toBe('falta NF e boleto');
    expect(oQueFalta('falta_chave+falta_nota')).toBe('falta NF e chave Pix');
    expect(dicaDoPronto('nada_a_fazer', 'verde', null, '2026-12-05')).toBe('pronto para pagar');
    expect(textoParaPagar(paraPagar('pronto_boleto', null))).toBe('pronto para pagar');
  });

  it('T2 D3 a linha "Para pagar": NF + Boleto sem boleto = "✓ NF · ✗ falta boleto" + Anexar boleto; previsto cinza', () => {
    const p = paraPagar('falta_boleto', null, 'NF');
    expect(textoParaPagar(p)).toBe('✓ NF · ✗ falta boleto');
    expect(p.acao?.rotulo).toBe('Anexar boleto');
    expect(textoParaPagar(paraPagar('falta_boleto+falta_nota', null))).toBe('✗ falta NF · ✗ falta boleto');
    expect(textoParaPagar(paraPagar('falta_chave', null, 'NF'))).toBe('✓ NF · ✗ falta chave Pix');
    expect(textoParaPagar(paraPagar('falta_nota', 'compra no comércio'))).toBe('✗ falta NF · ✓ pagamento');
    expect(textoParaPagar(paraPagar('pronto_boleto', 'compra no comércio'))).toBe('pronto para pagar');
    const prev = paraPagar('previsao', null);
    expect(prev.previsao).toBe(true);
    expect(textoParaPagar(prev)).toBe('previsão — confirmar o valor');

    const onResolver = vi.fn();
    const { rerender } = render(<LinhaParaPagar p={p} onResolver={onResolver} />);
    expect(screen.getByTestId('clipe-para-pagar').getAttribute('title')).toBe('✓ NF · ✗ falta boleto');
    const itens = screen.getAllByTestId('clipe-para-pagar-item');
    expect(itens.map((i) => i.getAttribute('data-ok'))).toEqual(['sim', 'nao']);
    fireEvent.click(screen.getByTestId('clipe-para-pagar-acao'));
    expect(onResolver).toHaveBeenCalledWith('documentos');
    rerender(<LinhaParaPagar p={paraPagar('falta_chave', null)} onResolver={onResolver} />);
    fireEvent.click(screen.getByTestId('clipe-para-pagar-acao'));
    expect(onResolver).toHaveBeenLastCalledWith('pagamento');
    /* o previsto: sem verde, sem botão */
    rerender(<LinhaParaPagar p={prev} onResolver={onResolver} />);
    expect(screen.getByTestId('clipe-para-pagar-item').className).toContain('text-muted-foreground');
    expect(screen.getByTestId('clipe-para-pagar-item').className).not.toContain('15803d');
    expect(screen.queryByTestId('clipe-para-pagar-acao')).toBeNull();
  });

  it('T3 D2 o filtro: as partes de cada opção (o espelho do lote 113900)', () => {
    expect(casaFaltaParaPagar('falta_boleto+falta_nota', 'falta_boleto')).toBe(true);
    expect(casaFaltaParaPagar('falta_boleto+falta_nota', 'falta_documento')).toBe(true);
    expect(casaFaltaParaPagar('falta_boleto', 'falta_documento')).toBe(false);
    expect(casaFaltaParaPagar('falta_guia', 'falta_documento')).toBe(true);
    expect(casaFaltaParaPagar('falta_chave+falta_nota_ou_recibo', 'falta_chave')).toBe(true);
    expect(casaFaltaParaPagar('falta_dados_bancarios', 'falta_dados')).toBe(true);
    expect(casaFaltaParaPagar('falta_outro', 'falta_forma')).toBe(true);
    expect(casaFaltaParaPagar('pronto_boleto', 'falta_boleto')).toBe(false);
    expect(casaFaltaParaPagar('previsao', 'faltando')).toBe(false);
    expect(casaFaltaParaPagar('previsao', 'prontos')).toBe(false);
    expect(casaFaltaParaPagar(null, 'falta_boleto')).toBe(false);
    expect(casaFaltaParaPagar(null, 'todos')).toBe(true);
    expect(valorDoSegmentado('falta_chave')).toBe('faltando');
    expect(valorDoSegmentado('prontos')).toBe('prontos');
  });

  it('T4 D5 o resumo `faltas` (sem a NF) e o seletor ("NF: ver")', () => {
    const r = lerResumoPronto({ prontos: 211, prontos_valor: 1, faltando: 265, faltando_valor: 2, previsao: 160, previsao_valor: 3,
      faltas: { boleto: 193, chave: 28, dados: 6, forma: 32 } });
    expect(r?.faltas).toEqual({ boleto: 193, chave: 28, dados: 6, forma: 32 });
    expect(contagemDaFalta('falta_boleto', r)).toBe('193');
    expect(contagemDaFalta('falta_documento', r)).toBe('ver');
    expect(contagemDaFalta('falta_chave', null)).toBe('—');
    expect(lerResumoPronto({ prontos: 1, prontos_valor: 1, faltando: 1, faltando_valor: 1, faltas: { boleto: 1 } })?.faltas).toBeNull();
    expect(detalheDoFaltando(r)).toContain('boleto 193 · chave Pix 28 · dados bancários 6 · forma 32 · NF: ver');
    expect(detalheDoFaltando(null)).not.toContain('NF: ver');
  });

  it('T5 a CPR filtra pelo código inteiro (o mesmo da bolinha)', () => {
    const f: FiltrosCpr = { ...SEM_FILTROS_CPR, pagamento: ['falta_documento'] };
    expect(passaNosFiltrosCpr({}, f, { codigo: 'falta_boleto+falta_nota' })).toBe(true);
    expect(passaNosFiltrosCpr({}, f, { codigo: 'falta_boleto' })).toBe(false);
    expect(passaNosFiltrosCpr({}, f, { codigo: null })).toBe(false);
    /* sem o código lido, não filtra (nunca esconder por falta de leitura) */
    expect(passaNosFiltrosCpr({}, f, {})).toBe(true);
    /* Prontos/Faltando pelo código também */
    expect(passaNosFiltrosCpr({}, { ...SEM_FILTROS_CPR, pagamento: ['faltando'] }, { codigo: 'falta_chave' })).toBe(true);
  });
});
