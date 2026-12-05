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
  it('sem o leitor: TODO número "—" com o porquê no title (nunca zero); o resto em proximos30.test.tsx', () => {
    render(<LinhasProximos30 dados={null} hoje="2026-12-04" />);
    for (const id of ['vg-p30-caixa', 'vg-p30-a-pagar', 'vg-p30-a-receber', 'vg-p30-saldo']) {
      expect(screen.getByTestId(`${id}-valor`).textContent).toBe('—');
      expect(screen.getByTestId(id).getAttribute('title')).toBe(PORQUE_SEM_PROXIMOS_30);
    }
  });
});
