/**
 * CAIXA-BOLETO-CRIA-01 (Gabriel 04/12: D1 "Criar lançamento" = o Novo pré-preenchido + ligar ao salvar · D2 a 2ª passada LONGE, 119820). Valores
 * no formato do caso Allianz da Vera, nomes e CNPJ SINTÉTICOS.
 *   K1 nada parecido + quem lança: "Criar lançamento" antes do Guardar; sem quem lança, o de sempre (Guardar/Ignorar)
 *   K2 o achado LONGE (o caso de hoje): "Ligar e mover para 14/12" primeiro, "Criar mesmo assim" por último; o texto diz "11 dias antes"
 *   K3 o candidato 'longe' se lê da resposta do banco (com os dias); o exato não muda (sem "Criar")
 *   K4 o prefill: saída, Programado, Boleto, valor, vencimento, competência = o vencimento, a descrição e o fornecedor pelo CNPJ (só ativo)
 *   K5 a frase dos dias
 */
import { describe, it, expect, vi } from 'vitest';
/* a regra é pura; o cliente do banco entra pela cadeia de imports (o mesmo mock do ambiente dos testes da Caixa) */
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
import { linhaDoBoleto, prefillDoBoleto, rotuloDaAcaoNaLinha, type BoletoLido } from './caixaPorEmail';
import { candidatoDaLinha, respostaDeEntrar } from './caixaApi';
import { fraseDosDias } from './caixaDeBoletos';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const HOJE = '2026-12-04';
const CNPJ = '11.222.333/0001-81';
const bol = (vencimento = '2026-12-14', valor = 6317.76): BoletoLido => ({ codigoBarras: '1'.repeat(44), linha: '1'.repeat(47), vencimento, valor, beneficiario: 'Seguradora Sintética' });
const lanc = (id: string, vencimento: string) => ({ id, descricao: 'Seguro sintético', valor: 6317.76, status: 'programado', cancelado: false, vencimento });
const previa = (m: Record<string, unknown>) => respostaDeEntrar({
  ok: true, simulado: true, ja_existe: false, id: null, candidatos: [], avisos: [], situacao: { lancamentos: [], avisos: [] },
  boleto: { codigo_barras: '1'.repeat(44), situacao: 'novo', beneficiario_documento: CNPJ, beneficiario_nome: 'Seguradora Sintética' }, ...m,
});
const longe = () => previa({ candidatos: [{ tipo: 'longe', soma: 6317.76, dias: -11, lancamentos: [lanc('l-03', '2026-12-03')] }] });

describe('CAIXA-BOLETO-CRIA-01', () => {
  it('K1 nada parecido: com quem lança, "Criar lançamento" antes do Guardar; sem, o de sempre', () => {
    expect(linhaDoBoleto('k', ['f'], 'b.pdf', 'b.pdf', bol(), previa({}), HOJE, null, true).acoes).toEqual(['criar_boleto', 'guardar', 'ignorar']);
    expect(linhaDoBoleto('k', ['f'], 'b.pdf', 'b.pdf', bol(), previa({}), HOJE, null).acoes).toEqual(['guardar', 'ignorar']);
    /* guardado (já na caixa): Criar + Ignorar */
    expect(linhaDoBoleto('k', ['f'], 'b.pdf', 'b.pdf', bol(), previa({}), HOJE, 'g1', true).acoes).toEqual(['criar_boleto', 'ignorar']);
  });
  it('K2 o achado LONGE: "Ligar e mover para 14/12" primeiro, "Criar mesmo assim" por último; "11 dias antes"', () => {
    const l = linhaDoBoleto('k', ['f'], 'b.pdf', 'b.pdf', bol(), longe(), HOJE, null, true);
    expect(l.acoes).toEqual(['vincular_boleto', 'criar_boleto', 'ignorar']);
    expect(rotuloDaAcaoNaLinha('vincular_boleto', l)).toBe('Ligar e mover para 14/12');
    expect(rotuloDaAcaoNaLinha('criar_boleto', l)).toBe('Criar mesmo assim');
    expect(l.noSistema.texto).toBe('programado 03/12/2026 (11 dias antes)');
    expect(l.noSistema.selo?.texto).toBe('mesmo valor');
    expect(l.noSistema.selo?.tom).toBe('ambar');
    /* sem quem lança: só ligar */
    expect(linhaDoBoleto('k', ['f'], 'b.pdf', 'b.pdf', bol(), longe(), HOJE, null).acoes).toEqual(['vincular_boleto', 'ignorar']);
  });
  it('K3 o candidato longe se lê com os dias; o exato segue sem "Criar" e com o rótulo de sempre', () => {
    expect(candidatoDaLinha({ tipo: 'longe', soma: 10, dias: -11, lancamentos: [] })).toEqual({ tipo: 'longe', soma: 10, lancamentos: [], dias: -11 });
    const exato = linhaDoBoleto('k', ['f'], 'b.pdf', 'b.pdf', bol(), previa({ candidatos: [{ tipo: 'exato', soma: 6317.76, lancamentos: [lanc('l1', '2026-12-14')] }] }), HOJE, null, true);
    expect(exato.acoes).toEqual(['vincular_boleto', 'ignorar']);
    expect(rotuloDaAcaoNaLinha('vincular_boleto', exato)).toBeNull();
  });
  it('K4 o prefill do Novo: saída, Programado, Boleto, valor, vencimento, competência = vencimento, descrição e o fornecedor ATIVO do CNPJ', () => {
    const l = linhaDoBoleto('k', ['f'], 'b.pdf', 'b.pdf', bol(), previa({}), HOJE, null, true);
    const forns = [{ id: 'inativo', cpf_cnpj: '11222333000181', ativo: false }, { id: 'f-ok', cpf_cnpj: CNPJ, ativo: true }, { id: 'outro', cpf_cnpj: '99.999.999/0001-99', ativo: true }];
    expect(prefillDoBoleto(l, forns)).toEqual({
      tipo_operacao: '2-Saídas', status_transacao: 'programado', forma_pagamento: 'Boleto', valor: 6317.76,
      data_vencimento: '2026-12-14', data_competencia: '2026-12-14', descricao: 'Seguradora Sintética · boleto 14/12/2026', favorecido_id: 'f-ok',
    });
    /* CNPJ sem cadastro (D5): sem fornecedor — o operador cria pelo campo */
    expect(prefillDoBoleto(l, [{ id: 'outro', cpf_cnpj: '99.999.999/0001-99', ativo: true }]).favorecido_id).toBeUndefined();
  });
  it('K6 boleto VENCIDO não ganha "Criar" (o caminho é ligar ou ignorar)', () => {
    expect(linhaDoBoleto('k', ['f'], 'b.pdf', 'b.pdf', bol('2025-04-04'), previa({}), HOJE, null, true).acoes).not.toContain('criar_boleto');
  });
  it('K7 o Novo pelo boleto: o botão diz "Salvar e ligar o boleto" e a tela passa o doBoleto (o mock aprovado)', () => {
    const dlg = readFileSync(resolve(__dirname, '../../../components/financeiro-v2/LancamentoV2Dialog.tsx'), 'utf8');
    expect(dlg).toContain("if (doBoleto) return 'Salvar e ligar o boleto';");
    const tela = readFileSync(resolve(__dirname, '../../../pages/FinanceiroV2Tab.tsx'), 'utf8');
    expect(tela).toContain('doBoleto={novoPeloBoleto}');
    expect(tela).toContain('setPrefillXml(prefillDoBoleto(l, hook.fornecedores))');
  });
  it('K5 a frase dos dias', () => {
    expect([fraseDosDias(-11), fraseDosDias(1), fraseDosDias(0), fraseDosDias(null)]).toEqual([' (11 dias antes)', ' (1 dia depois)', '', '']);
  });
});
