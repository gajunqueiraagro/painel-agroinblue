/**
 * VISAO-GERAL-PERFIS-01 + VISAO-GERAL-3-BLOCOS-01 — a matriz dos 5 perfis (o mock aprovado, linha a linha), quem vê o "Ver a tela como", os
 * blocos ligados do perfil que a tela abre hoje e o "Próximos 30 dias" sem leitor ("—" com o porquê, nunca zero).
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MATRIZ_DOS_PERFIS, PERFIS_DA_VISAO, podeVerComo, BLOCOS_LIGADOS, blocosDoPerfil } from './matrizDosPerfis';
import { LinhasProximos30, PORQUE_SEM_PROXIMOS_30 } from './ProximosTrintaDias';

describe('a matriz dos 5 perfis (mock aprovado)', () => {
  it('os cinco perfis, na ordem do seletor', () => {
    expect([...PERFIS_DA_VISAO]).toEqual(['dono', 'financeiro', 'campeiro', 'contador', 'consultor']);
    expect(PERFIS_DA_VISAO.map((p) => MATRIZ_DOS_PERFIS[p].rotulo)).toEqual(['Dono / gestor', 'Financeiro', 'Campeiro', 'Contador', 'Consultor']);
  });

  it('os 3 blocos de baixo de cada perfil, da esquerda para a direita', () => {
    expect(blocosDoPerfil('dono')).toEqual(['caixa', 'rebanho', 'proximos-30']);
    expect(blocosDoPerfil('financeiro')).toEqual(['caixa', 'proximos-30', 'a-resolver']);
    expect(blocosDoPerfil('campeiro')).toEqual(['rebanho', 'pastos-a-fechar', 'agenda-do-campo']);
    expect(blocosDoPerfil('contador')).toEqual(['notas-e-faturamento', 'obrigacoes', 'documentos-do-mes']);
    expect(blocosDoPerfil('consultor')).toEqual(['caixa', 'proximos-30', 'rotina-do-cliente']);
  });

  it('cartões do topo, meio e valores em R$ de cada perfil', () => {
    expect(PERFIS_DA_VISAO.map((p) => MATRIZ_DOS_PERFIS[p].cartoes)).toEqual(['operacao', 'financeiro', 'campo', 'fiscal', 'operacao']);
    expect(PERFIS_DA_VISAO.map((p) => MATRIZ_DOS_PERFIS[p].meio))
      .toEqual(['mapa-e-pendencias', 'pagamentos-e-notas', 'mapa-e-pastos', 'livro-caixa-e-notas', 'mapa-e-pendencias-do-consultor']);
    expect(PERFIS_DA_VISAO.map((p) => MATRIZ_DOS_PERFIS[p].valoresEmReais)).toEqual(['todos', 'todos', 'nenhum', 'fiscais', 'todos']);
  });

  it('o campeiro não tem nenhum bloco de R$ (Caixa / Próximos 30 dias); o contador não tem o Caixa nem o Rebanho', () => {
    expect(blocosDoPerfil('campeiro').some((b) => b === 'caixa' || b === 'proximos-30')).toBe(false);
    expect(blocosDoPerfil('contador').some((b) => b === 'caixa' || b === 'rebanho')).toBe(false);
  });
});

describe('"Ver a tela como"', () => {
  it('só o dono/gestor e o consultor veem o seletor', () => {
    expect(PERFIS_DA_VISAO.filter(podeVerComo)).toEqual(['dono', 'consultor']);
  });
});

describe('os blocos ligados', () => {
  it('o perfil que a tela abre hoje (dono) tem os 3 blocos ligados — a linha nunca fica com buraco', () => {
    expect(blocosDoPerfil('dono').every((b) => BLOCOS_LIGADOS.has(b))).toBe(true);
  });
  it('os blocos sem leitor ainda NÃO estão ligados (esperam as perguntas do relatório)', () => {
    for (const b of ['a-resolver', 'pastos-a-fechar', 'agenda-do-campo', 'notas-e-faturamento', 'obrigacoes', 'documentos-do-mes', 'rotina-do-cliente'] as const) {
      expect(BLOCOS_LIGADOS.has(b)).toBe(false);
    }
  });
});

describe('Próximos 30 dias', () => {
  it('sem o leitor: TODA linha "—" com o porquê no title (nunca zero)', () => {
    render(<LinhasProximos30 dados={null} />);
    for (const id of ['vg-p30-a-pagar', 'vg-p30-prontos', 'vg-p30-faltando', 'vg-p30-a-receber', 'vg-p30-saldo']) {
      const l = screen.getByTestId(id);
      expect(l.lastElementChild?.textContent).toBe('—');
      expect(l.getAttribute('title')).toBe(PORQUE_SEM_PROXIMOS_30);
    }
  });

  it('com o dado: a pagar com "−", a receber sem sinal, a contagem no rótulo; zero é "0" (valor real) e sem title', () => {
    render(<LinhasProximos30 dados={{ aPagar: { n: 14, valor: 96420 }, prontos: { n: 9, valor: 61300 }, faltando: { n: 5, valor: 35120 },
      aReceber: { n: 0, valor: 0 }, saldoProjetado: -1234 }} />);
    const t = (id: string) => [screen.getByTestId(id).firstElementChild?.textContent, screen.getByTestId(id).lastElementChild?.textContent];
    expect(t('vg-p30-a-pagar')).toEqual(['A pagar · 14', '−96.420']);
    expect(t('vg-p30-prontos')).toEqual(['prontos (verde) · 9', '−61.300']);
    expect(t('vg-p30-faltando')).toEqual(['faltando (âmbar) · 5', '−35.120']);
    expect(t('vg-p30-a-receber')).toEqual(['A receber · 0', '0']);
    expect(t('vg-p30-saldo')).toEqual(['Saldo projetado', '−1.234']);
    expect(screen.getByTestId('vg-p30-saldo').getAttribute('title')).toBeNull();
  });
});
