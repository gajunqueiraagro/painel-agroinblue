import { describe, it, expect } from 'vitest';
import { camposDaParcelaParaLevar, semFracaoDaParcela, type CamposDaParcela } from '@/lib/financiamentos/levarDaParcela';

const BASE: CamposDaParcela = { descricao: 'Calcário dolomítico 2/4', plano_conta_id: 'p1', safra_id: 's1', cultura: null, fase: 'recria', fazenda_id: 'f1' };

describe('PARCELA-LEVAR-ALTERACAO-01 — o que a parcela leva às outras', () => {
  it('nada mudou = nada a levar (o Salvar de sempre)', () => {
    expect(camposDaParcelaParaLevar(BASE, { ...BASE }, false)).toEqual({});
  });
  it('D4: a descrição vai sem o "k/N" do fim; só trocar a fração não conta como mudança', () => {
    expect(semFracaoDaParcela('Calcário dolomítico 2/4')).toBe('Calcário dolomítico');
    expect(semFracaoDaParcela('Lote 2/4 de calcário')).toBe('Lote 2/4 de calcário');
    expect(camposDaParcelaParaLevar(BASE, { ...BASE, descricao: 'Calcário calcítico 2/4' }, false)).toEqual({ descricao: 'Calcário calcítico' });
    expect(camposDaParcelaParaLevar(BASE, { ...BASE, descricao: 'Calcário dolomítico 3/4' }, false)).toEqual({});
  });
  it('classificação, safra, fase, cultura e fazenda vão quando mudam (apagar safra/fase vai como nulo)', () => {
    expect(camposDaParcelaParaLevar(BASE, { ...BASE, plano_conta_id: 'p2', safra_id: null, fazenda_id: 'f2' }, false))
      .toEqual({ plano_conta_id: 'p2', safra_id: null, fazenda_id: 'f2' });
  });
  it('D6: com a classificação DIVIDIDA a classificação não vai; o resto segue', () => {
    expect(camposDaParcelaParaLevar(BASE, { ...BASE, plano_conta_id: 'p2', fase: 'engorda' }, true)).toEqual({ fase: 'engorda' });
  });
});
