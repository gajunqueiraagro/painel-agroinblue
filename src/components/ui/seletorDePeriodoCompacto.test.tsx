import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { atalhosDoPeriodo, type SafraDoCadastro } from '@/lib/periodo/intervaloDeDatas';

/* UI-PERIODO-01b (Gabriel 04/11 18:03) — o calendário compacto (modelo AgriWebb) e o "Esta safra · Última safra" onde a tela tem safra. */
const S = (id: string, atividade: SafraDoCadastro['atividade'], a: number, mesIni = '07'): SafraDoCadastro => ({
  id, codigo: `${String(a).slice(2)}/${String(a + 1).slice(2)}-${atividade === 'pecuaria' ? 'Pec' : 'Lav'}`, atividade,
  de: `${a}-${mesIni}-01`, ate: mesIni === '07' ? `${a + 1}-06-30` : `${a + 1}-${String(Number(mesIni) - 1).padStart(2, '0')}-28`,
});
const IGUAIS = [S('p27', 'pecuaria', 2026), S('p26', 'pecuaria', 2025), S('l27', 'agricultura', 2026), S('l26', 'agricultura', 2025)];
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ clienteAtual: { id: 'cli' } }) }));
let mockSafras: SafraDoCadastro[] = IGUAIS;
vi.mock('@/hooks/useSafrasDoCliente', () => ({ useSafrasDoCliente: () => ({ safras: mockSafras, carregando: false }) }));
const { SeletorDePeriodo, rotuloCompacto } = await import('./seletor-de-periodo');
const HOJE = '2026-11-04';
const safra = (l: ReturnType<typeof atalhosDoPeriodo>) => l.filter((a) => a.id.includes('safra')).map((a) => `${a.rotulo} = ${a.intervalo.nome}`);

describe('os atalhos de safra com as duas atividades', () => {
  it('as mesmas datas nas duas (jul–jun): UM "Safra", sem "· Pecuária"/"· Lavoura" (a "Última safra" saiu: PERIODO-MESES-ANOS-01)', () => {
    expect(safra(atalhosDoPeriodo({ hoje: HOJE, modo: 'datas', safras: IGUAIS, atividades: ['pecuaria', 'agricultura'] }))).toEqual([
      'Safra = Safra 26/27 · jul/26–jun/27']);
  });
  it('datas diferentes: um por atividade, com o nome da atividade', () => {
    const lav = [S('l27', 'agricultura', 2026, '09'), S('l26', 'agricultura', 2025, '09')];
    expect(safra(atalhosDoPeriodo({ hoje: HOJE, modo: 'datas', safras: [...IGUAIS.slice(0, 2), ...lav], atividades: ['pecuaria', 'agricultura'] }))).toEqual([
      'Safra · Pecuária = Safra 26/27 · jul/26–jun/27 · Pecuária', 'Safra · Lavoura = Safra 26/27 · set/26–ago/27 · Lavoura']);
  });
  it('a safra anterior diferente também separa (a de hoje igual não basta)', () => {
    const lav = [S('l27', 'agricultura', 2026), S('l26', 'agricultura', 2025, '09')];
    expect(safra(atalhosDoPeriodo({ hoje: HOJE, modo: 'datas', safras: [...IGUAIS.slice(0, 2), ...lav], atividades: ['pecuaria', 'agricultura'] }))).toHaveLength(2);
  });
  /* HOTFIX 02/12 (Gabriel 14:16, Vera): o RÓTULO é "Safra" (fixo, não depende do cadastro: "Safra · Pecuária" tirava o "Todos" da caixa);
     a atividade fica no nome/title */
  it('duas atividades e só uma com safra: o rótulo é "Safra"; o nome diz de qual é', () => {
    expect(safra(atalhosDoPeriodo({ hoje: HOJE, modo: 'datas', safras: IGUAIS.slice(0, 2), atividades: ['pecuaria', 'agricultura'] }))[0])
      .toBe('Safra = Safra 26/27 · jul/26–jun/27 · Pecuária');
  });
});

describe('o popup compacto', () => {
  it('2 calendários de casas FIXAS 32 × 28 px, dia 13 px, mês 14 px, chips 11 px (régua de fonte), rodapé de 30 px; ~481 px de largura', () => {
    render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2026-10-01', ate: '2026-10-31' }} onChange={vi.fn()} atividades={['pecuaria', 'agricultura']} />);
    fireEvent.click(screen.getByTestId('seletor-de-periodo'));
    const pop = screen.getByTestId('seletor-de-periodo-popup');
    expect(pop.className).toContain('w-[481px]');
    const dia = pop.querySelector('[data-dia="2026-10-15"]');
    expect(dia?.className).toContain('h-[28px] w-[32px]');
    expect(dia?.className).toContain('text-[13px]');
    expect(dia?.parentElement?.className).toContain('grid-cols-[repeat(7,32px)]');
    expect(screen.getByTestId('seletor-de-periodo-cal-inicio').querySelector('b')?.className).toContain('text-[14px]');
    /* RÉGUA COMPACTA (D1, Chat 30/11 07:12): o chip do atalho a 10 px (era 11) */
    expect(pop.querySelector('[data-atalho]')?.className).toContain('text-[10px]');
    expect(screen.getByTestId('seletor-de-periodo-aplicar').parentElement?.className).toContain('h-[30px]');
    expect([...pop.querySelectorAll('[data-atalho]')].map((b) => b.textContent)).toContain('Safra');
    expect(screen.getByTestId('seletor-de-periodo-corpo').className).toContain('h-[226px]');
  });
  it('PERIODO-MESES-ANOS-01 — `compacto` (Financeiro e DRE): 420 px nas 4 vistas, dias 26 × 20 a 10 px, os 8 atalhos NUMA linha a 9,5 px (rótulos curtos, o nome inteiro no title)', () => {
    render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2026-10-01', ate: '2026-10-31' }} onChange={vi.fn()} atividades={['pecuaria']} compacto
      todos={{ ativo: false, aoEscolher: vi.fn() }} />);
    fireEvent.click(screen.getByTestId('seletor-de-periodo'));
    const pop = screen.getByTestId('seletor-de-periodo-popup');
    expect(pop.className).toContain('w-[420px]');
    const dia = pop.querySelector('[data-dia="2026-10-15"]');
    expect(dia?.className).toContain('h-[20px] w-[26px]');
    expect(dia?.className).toContain('text-[10px]');
    expect(dia?.parentElement?.className).toContain('grid-cols-[repeat(7,26px)]');
    const chips = [...screen.getByTestId('seletor-de-periodo-atalhos').querySelectorAll('[data-atalho]')];
    expect(chips[0].parentElement?.className).toContain('flex-nowrap');
    expect(chips.map((b) => b.textContent)).toEqual(['Mês pass.', 'Este mês', 'Próx. mês', 'Ano pass.', 'Este ano', 'Próx. ano', 'Safra', 'Todos']);
    expect(chips.map((b) => b.getAttribute('title'))).toEqual(['Mês passado', null, 'Próximo mês', 'Ano passado', null, 'Próximo ano',
      'Safra 26/27 · jul/26–jun/27', 'Todos os períodos: sem filtro de data']);
    expect(chips[0].className).toContain('text-[9.5px]');
    expect(screen.getByTestId('seletor-de-periodo-aplicar').parentElement?.className).toContain('h-[26px]');
  });
  it('a DRE (porMes compacto): Meses · Anos · Safras, os atalhos dela', () => {
    render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2026-10-01', ate: '2026-10-31' }} onChange={vi.fn()} atividades={['pecuaria']} porMes compacto
      atalhosOcultos={['este-mes', 'proximo-mes', 'mes-passado']} />);
    fireEvent.click(screen.getByTestId('seletor-de-periodo'));
    const pop = screen.getByTestId('seletor-de-periodo-popup');
    expect([...pop.querySelectorAll('[data-vista]')].map((b) => b.textContent)).toEqual(['Meses', 'Anos', 'Safras']);
    expect([...screen.getByTestId('seletor-de-periodo-atalhos').querySelectorAll('[data-atalho]')].map((b) => b.textContent))
      .toEqual(['Ano pass.', 'Este ano', 'Próx. ano', 'Safra']);
  });
  it('a DRE pecuária e o CPR (UI-CLEAN-01, Gabriel 15:42: "compactar o popup") usam o compacto; o Painel por período não', () => {
    const ler = (f: string) => readFileSync(resolve(__dirname, '../..', f), 'utf8');
    expect(ler('pages/AgriDreLavouraTab.tsx')).toContain('<SeletorDePeriodo testid="dre-pec-periodo" porMes compacto');
    expect(ler('components/financeiro-v2/ContasPagarReceberTab.tsx')).toMatch(/<SeletorDePeriodo testid="cpr-periodo" [^>]*compacto/);
    for (const f of ['components/financeiro-v2/PainelPeriodoTab.tsx']) {
      const t = ler(f);
      const usa = t.slice(t.indexOf('<SeletorDePeriodo testid="'), t.indexOf('/>', t.indexOf('<SeletorDePeriodo testid="')));
      expect(usa).not.toContain('compacto');
    }
  });
  it('ancorado ABAIXO do botão (side bottom, 4 px)', () => {
    const src = readFileSync(resolve(__dirname, 'seletor-de-periodo.tsx'), 'utf8');
    expect(src).toContain('<PopoverContent align="start" side="bottom" sideOffset={4}');
  });
});

describe('as telas com safra', () => {
  const ler = (f: string) => readFileSync(resolve(__dirname, '../..', f), 'utf8');
  it('Painel por período e CPR passam as duas atividades; a DRE pecuária segue com a dela', () => {
    for (const f of ['components/financeiro-v2/PainelPeriodoTab.tsx', 'components/financeiro-v2/ContasPagarReceberTab.tsx']) {
      const t = ler(f);
      expect(t).toContain("const AS_DUAS_ATIVIDADES: readonly AtividadeDaSafra[] = ['pecuaria', 'agricultura'];");
      const usa = t.slice(t.indexOf('<SeletorDePeriodo testid="'), t.indexOf('/>', t.indexOf('<SeletorDePeriodo testid="')));
      expect(usa).toContain('atividades={AS_DUAS_ATIVIDADES}');
    }
    expect(ler('pages/AgriDreLavouraTab.tsx')).toContain('atividades={ATIVIDADE_PEC}');
  });
});

/* HOTFIX 02/12 (Gabriel 14:16, print VERA › Lançamentos › Período, modo Dias): o "Todos" saía da caixa porque o atalho da safra era
   "Safra · Pecuária" (só a Vera tem safra só da pecuária). O rótulo do compacto é FIXO — a fileira é a MESMA em todo cliente. */
describe('HOTFIX 02/12 — os atalhos do compacto não dependem do cadastro', () => {
  const rotulos = () => {
    render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2026-10-01', ate: '2026-10-31' }} onChange={vi.fn()} compacto todos={{ ativo: false, aoEscolher: vi.fn() }}
      atividades={['pecuaria', 'agricultura']} />);
    fireEvent.click(screen.getByTestId('seletor-de-periodo'));
    const fila = screen.getByTestId('seletor-de-periodo-atalhos');
    return Array.from(fila.querySelectorAll('button')).map((b) => `${b.textContent}|${b.getAttribute('title') ?? ''}`);
  };
  it('Vera (safra só da pecuária) = NJ (as duas iguais): os mesmos 8 rótulos, "Safra" com a atividade no title', () => {
    mockSafras = IGUAIS.filter((x) => x.atividade === 'pecuaria');
    const vera = rotulos();
    cleanup();
    mockSafras = IGUAIS;
    const nj = rotulos();
    expect(vera.map((r) => r.split('|')[0])).toEqual(['Mês pass.', 'Este mês', 'Próx. mês', 'Ano pass.', 'Este ano', 'Próx. ano', 'Safra', 'Todos']);
    expect(nj.map((r) => r.split('|')[0])).toEqual(vera.map((r) => r.split('|')[0]));
    expect(vera[6]).toBe('Safra|Safra 26/27 · jul/26–jun/27 · Pecuária');
  });
  it('duas safras de datas diferentes: "Safra Pec." e "Safra Lav." (curtos e fixos)', () => {
    expect(rotuloCompacto('esta-safra-pecuaria', 'Safra · Pecuária')).toBe('Safra Pec.');
    expect(rotuloCompacto('esta-safra-agricultura', 'Safra · Lavoura')).toBe('Safra Lav.');
    expect(rotuloCompacto('esta-safra-pecuaria', 'Safra')).toBe('Safra');
    expect(rotuloCompacto('proximo-ano', 'Próximo ano')).toBe('Próx. ano');
  });
});

describe('PERIODO-POPUP-VISUAL-01 (Chat 02/12 14:40) — faixa navy nas abas, atalhos em fundo próprio, "Este mês"/"Este ano" mais escuros', () => {
  it('a faixa das vistas é navy com o Segmentado claro; a fileira dos atalhos tem fundo; Este mês/Este ano desligados em cinza escuro', () => {
    render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2026-09-01', ate: '2026-09-30' }} onChange={vi.fn()} compacto todos={{ ativo: false, aoEscolher: vi.fn() }}
      atividades={['pecuaria']} />);
    fireEvent.click(screen.getByTestId('seletor-de-periodo'));
    const faixa = screen.getByTestId('seletor-de-periodo-faixa-vistas');
    expect(faixa.className).toContain('bg-navy');
    const vistaLigada = faixa.querySelector('[data-vista="dias"]')?.parentElement;
    expect(vistaLigada?.className).toContain('bg-white');
    expect(vistaLigada?.className).toContain('text-navy');
    const fila = screen.getByTestId('seletor-de-periodo-atalhos');
    expect(fila.className).toContain('bg-muted/70');
    const chip = (id: string) => fila.querySelector(`[data-atalho="${id}"]`)?.className ?? '';
    expect(chip('este-mes')).toContain('bg-zinc-200');
    expect(chip('este-ano')).toContain('bg-zinc-200');
    expect(chip('mes-passado')).not.toContain('bg-zinc-200');
    /* ligado: o escolhido é navy, nunca o cinza */
    const esteMes = fila.querySelector('[data-atalho="este-mes"]');
    expect(esteMes).not.toBeNull();
    if (esteMes) fireEvent.click(esteMes);
    expect(chip('este-mes')).toContain('bg-primary');
    expect(chip('este-mes')).not.toContain('bg-zinc-200');
  });
});
