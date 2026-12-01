/**
 * RODAPE-MODAL-01 (Gabriel 30/11 09:28) — cada atalho do rodapé do lançamento segue a CONTA: "ligar a um funcionário" só nas de mão de obra
 * de uma pessoa (nunca em Manutenção Máquinas, o print), como o Financiamento (juros/amortização) e o Patrimônio (investimento).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contaPedeFuncionario } from './patrimonioDoLancamento';

describe('o atalho "ligar a um funcionário" segue a conta', () => {
  it('mão de obra de uma pessoa: sim (com o sufixo da atividade)', () => {
    for (const s of ['Salários e Encargos', 'Salários e Encargos Silvicultura', 'Rescisões e Acertos', 'Benefícios e Premiações', 'Diaristas e Empreita'])
      expect(contaPedeFuncionario(s)).toBe(true);
  });
  it('o resto: não — Manutenção Máquinas (o print), Alimentação e Cantina (mão de obra, mas não de UMA pessoa), vazio', () => {
    for (const s of ['Manutenção Máquinas Lavoura', 'Alimentação e Cantina', 'Investimento em Uniformes e EPI', 'Investimento em Uniformes e EPI Pecuária', '', null, undefined])
      expect(contaPedeFuncionario(s)).toBe(false);
  });
  it('o modal passa a regra à peça, e a peça mostra o JÁ ligado sempre (só o "ligar…" depende da conta)', () => {
    const modal = readFileSync(resolve(__dirname, '../../components/financeiro-v2/LancamentoV2Dialog.tsx'), 'utf8');
    expect(modal).toContain('podeLigar={contaPedeFuncionario(lancamento.subcentro)}');
    const peca = readFileSync(resolve(__dirname, '../../components/folha/FuncionarioDoLancamento.tsx'), 'utf8');
    expect(peca).toContain('if (!atual && !podeLigar) return null;');
  });
});
