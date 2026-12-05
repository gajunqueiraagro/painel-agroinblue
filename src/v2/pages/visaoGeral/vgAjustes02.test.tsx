/**
 * VG-AJUSTES-02 itens 1 e 2 (Gabriel 07:49/07:50, NJ Global out/26):
 *   (1) os modais de detalhe da Visão geral no padrão da casa (faixa azul, título 14, UM ✕ branco, valor no corpo) e UMA cor por atividade;
 *   (2) o bloco Rebanho/Safra/Floresta com TÍTULO FIXO quando há abas (o título que mudava empurrava as abas e cortava "Silvicultura").
 */
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { ModalDaVisaoGeral } from './ModalDaVisaoGeral';
import { COR_DA_ATIVIDADE, coresDasFatias } from './coresDaAtividade';

const V2HOME = readFileSync('src/v2/pages/V2Home.tsx', 'utf8');
const PALETA = [{ stroke: 'stroke-primary', bola: 'bg-primary' }, { stroke: 'stroke-success', bola: 'bg-success' }, { stroke: 'stroke-cta', bola: 'bg-cta' },
  { stroke: 'stroke-destructive/70', bola: 'bg-destructive/70' }, { stroke: 'stroke-muted-foreground/60', bola: 'bg-muted-foreground/60' }];

describe('(1) uma cor por atividade em toda a tela', () => {
  it('a fatia de uma atividade tem a cor dela, qualquer que seja a ordem (era: a 1ª fatia azul, Pecuária ou não)', () => {
    const a = coresDasFatias(['Pecuária', 'Silvicultura', 'Agricultura'], PALETA).map((c) => c.bola);
    const b = coresDasFatias(['Silvicultura', 'Agricultura', 'Pecuária'], PALETA).map((c) => c.bola);
    expect(a).toEqual(['bg-success', 'bg-primary', 'bg-cta']);
    expect(b).toEqual(['bg-primary', 'bg-cta', 'bg-success']);
  });
  it('a fatia que não é atividade nunca repete a cor de uma atividade presente', () => {
    const c = coresDasFatias(['Pecuária', 'Outras receitas', 'Silvicultura', 'Agricultura'], PALETA).map((x) => x.bola);
    expect(c[1]).toBe('bg-destructive/70');
    expect(COR_DA_ATIVIDADE.Pecuária.bola).toBe('bg-success');
  });
  it('o bloco Área e o donut do Caixa leem a MESMA fonte (nada de cor de atividade escrita à mão na tela)', () => {
    expect(V2HOME).toContain("cor: COR_DA_ATIVIDADE['Pecuária'].bola");
    expect(V2HOME).toContain("cor: COR_DA_ATIVIDADE['Silvicultura'].bola");
    expect(V2HOME).toContain('const coresDoDonut = coresDasFatias(comValor.map(i => i.label), PALETA);');
    expect(V2HOME).not.toMatch(/label: 'Pecuária',\s+valor: areaPec\s+\?\? 0, cor: 'bg-/);
  });
});

describe('(1) o modal de detalhe da casa', () => {
  it('a faixa azul com o título a 14 e UM ✕ (branco, na faixa); o ✕ padrão do DialogContent fica escondido; fechar chama onFechar', () => {
    const fechar = vi.fn();
    render(<ModalDaVisaoGeral aberto onFechar={fechar} titulo="Receitas" testid="m"><span data-testid="corpo">R$ 1.142.530</span></ModalDaVisaoGeral>);
    const faixa = screen.getByTestId('vg-modal-faixa');
    expect(faixa.className).toContain('bg-primary');
    expect(faixa.className).toContain('text-primary-foreground');
    expect(screen.getByText('Receitas').className).toContain('text-[14px]');
    expect(screen.getByTestId('m').className).toContain('[&>button.absolute]:hidden');
    /* o valor no CORPO, fora da faixa (nunca debaixo do ✕) */
    expect(faixa.contains(screen.getByTestId('corpo'))).toBe(false);
    fireEvent.click(screen.getByTestId('vg-modal-fechar'));
    expect(fechar).toHaveBeenCalledTimes(1);
  });
  it('a Visão geral não monta mais Dialog cru: os 3 modais de detalhe (fechamento, por fazenda, linha do Caixa) usam o da casa', () => {
    expect(V2HOME).not.toMatch(/from '@\/components\/ui\/dialog'/);
    for (const id of ['vg-modal-fechamento', 'vg-modal-por-fazenda', 'vg-modal-caixa']) expect(V2HOME).toContain(`testid="${id}"`);
  });
});

describe('(2) o bloco do meio com abas: título fixo, abas que não se deslocam nem cortam', () => {
  it('com 2+ atividades os três usam o MESMO título e nenhum subtítulo; as abas encolhem (rolam no lugar) em vez de cortar', () => {
    expect(V2HOME).toContain("const tituloComAbas = gruposVG.length > 1 ? (isPeriodo ? 'Atividades no período' : 'Atividades no mês') : null;");
    for (const id of ['vg-rebanho', 'vg-safra-andamento', 'vg-floresta']) {
      const i = V2HOME.indexOf(`testid="${id}"`);
      const trecho = V2HOME.slice(V2HOME.lastIndexOf('<SectionBlock', i), i + 80);
      expect(trecho).toContain('title={tituloComAbas ??');
      expect(trecho).toMatch(/subtitle=\{tituloComAbas \? undefined :/);
      expect(trecho).toContain('acaoEncolhe');
    }
  });
});
