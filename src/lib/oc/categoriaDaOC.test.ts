import { describe, it, expect } from 'vitest';
import { categoriaDaOC } from '@/lib/oc/categoriaDaOC';

describe('OC-LISTA-LAYOUT-01 — a categoria da OC pelos lotes (D2)', () => {
  it('sem lote ou sem categoria = "—" (ausente), sem title', () => {
    expect(categoriaDaOC(undefined)).toEqual({ texto: '—', title: undefined });
    expect(categoriaDaOC([{ categoria_negociada: null, qtd_negociada: 10 }])).toEqual({ texto: '—', title: undefined });
  });
  it('uma categoria = o rótulo do sistema; lotes da mesma categoria somam as cabeças', () => {
    expect(categoriaDaOC([{ categoria_negociada: 'vacas', qtd_negociada: 30 }, { categoria_negociada: 'vacas', qtd_negociada: 28 }]))
      .toEqual({ texto: 'Vacas', title: 'Vacas 58' });
    expect(categoriaDaOC([{ categoria_negociada: 'desmama_m', qtd_negociada: 12 }])).toEqual({ texto: 'Desmama M', title: 'Desmama M 12' });
  });
  it('duas = "A + B" na ORDEM DO SISTEMA (não na dos lotes)', () => {
    expect(categoriaDaOC([{ categoria_negociada: 'vacas', qtd_negociada: 57 }, { categoria_negociada: 'bois', qtd_negociada: 64 }]))
      .toEqual({ texto: 'Bois + Vacas', title: 'Bois 64 · Vacas 57' });
    /* a ordem do sistema não é a alfabética: Touros vem antes de Novilhas (machos, depois fêmeas) */
    expect(categoriaDaOC([{ categoria_negociada: 'novilhas', qtd_negociada: 5 }, { categoria_negociada: 'touros', qtd_negociada: 2 }]))
      .toEqual({ texto: 'Touros + Novilhas', title: 'Touros 2 · Novilhas 5' });
  });
  it('três ou mais = "misto (N)", o title com todas', () => {
    const r = categoriaDaOC([{ categoria_negociada: 'novilhas', qtd_negociada: 25 }, { categoria_negociada: 'bois', qtd_negociada: 40 },
      { categoria_negociada: 'vacas', qtd_negociada: 31 }]);
    expect(r).toEqual({ texto: 'misto (3)', title: 'Bois 40 · Novilhas 25 · Vacas 31' });
  });
  it('lote sem quantidade: a categoria conta, a cabeça fica "—" (nunca zero)', () => {
    expect(categoriaDaOC([{ categoria_negociada: 'touros', qtd_negociada: null }])).toEqual({ texto: 'Touros', title: 'Touros —' });
  });
});
