import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { SafraDoCadastro } from '@/lib/periodo/intervaloDeDatas';

/* UI-PERIODO-01 — o componente único de período (mock aprovado 04/11 09:33): gatilho, atalhos, os dois calendários, Aplicar/Cancelar. */
const SAFRAS: SafraDoCadastro[] = [
  { id: 'p27', codigo: '26/27-Pec', atividade: 'pecuaria', de: '2026-07-01', ate: '2027-06-30' },
  { id: 'p26', codigo: '25/26-Pec', atividade: 'pecuaria', de: '2025-07-01', ate: '2026-06-30' },
];
vi.mock('@/contexts/ClienteContext', () => ({ useCliente: () => ({ clienteAtual: { id: 'cli' } }) }));
vi.mock('@/hooks/useSafrasDoCliente', () => ({ useSafrasDoCliente: (_c: unknown, at: readonly string[]) => ({ safras: at.length ? SAFRAS : [], carregando: false }) }));
const { SeletorDePeriodo } = await import('./seletor-de-periodo');

const HOJE = '2026-11-04';
const abrir = () => { fireEvent.click(screen.getByTestId('seletor-de-periodo')); return screen.getByTestId('seletor-de-periodo-popup'); };

describe('SeletorDePeriodo', () => {
  it('o gatilho mostra o período ("out/2026"); o popup tem as 4 vistas, os atalhos na ordem (o Redefinir no rodapé) e os dois calendários', () => {
    render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2026-10-01', ate: '2026-10-31' }} onChange={vi.fn()} atividades={['pecuaria']}
      padrao={{ de: '2026-10-01', ate: '2026-10-31' }} />);
    expect(screen.getByTestId('seletor-de-periodo').textContent).toBe('out/2026');
    const pop = abrir();
    expect([...pop.querySelectorAll('[data-vista]')].map((b) => b.textContent)).toEqual(['Dias', 'Meses', 'Anos', 'Safras']);
    expect([...screen.getByTestId('seletor-de-periodo-atalhos').querySelectorAll('[data-atalho]')].map((b) => b.textContent)).toEqual(
      ['Mês passado', 'Este mês', 'Próximo mês', 'Ano passado', 'Este ano', 'Próximo ano', 'Safra']);   // FIN-FILTROS-LAYOUT-01
    expect(screen.getByTestId('seletor-de-periodo-aplicar').parentElement?.querySelector('[data-atalho="redefinir"]')?.textContent).toBe('Redefinir');
    expect(pop.querySelector('[data-atalho="selecionar-ano"]')).toBeNull();
    expect(within(screen.getByTestId('seletor-de-periodo-cal-inicio')).getByText('outubro 2026')).toBeTruthy();
    expect(within(screen.getByTestId('seletor-de-periodo-cal-fim')).getByText('novembro 2026')).toBeTruthy();
  });

  it('"Safra" → as datas do cadastro, com o nome no gatilho, só depois de Aplicar', () => {
    const mudar = vi.fn();
    render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2026-10-01', ate: '2026-10-31' }} onChange={mudar} atividades={['pecuaria']} />);
    abrir();
    fireEvent.click(within(screen.getByTestId('seletor-de-periodo-atalhos')).getByText('Safra'));
    expect(mudar).not.toHaveBeenCalled();
    expect(screen.getByTestId('seletor-de-periodo-resumo').textContent).toBe('Safra 26/27 · jul/26–jun/27');
    fireEvent.click(screen.getByTestId('seletor-de-periodo-aplicar'));
    expect(mudar).toHaveBeenCalledWith({ de: '2026-07-01', ate: '2027-06-30', nome: 'Safra 26/27 · jul/26–jun/27' });
  });

  it('dois cliques nos calendários = início e fim; a faixa entre eles pinta; Aplicar grava as datas livres', () => {
    const mudar = vi.fn();
    render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2026-10-01', ate: '2026-10-31' }} onChange={mudar} />);
    const pop = abrir();
    fireEvent.click(within(screen.getByTestId('seletor-de-periodo-cal-inicio')).getAllByText('10')[0]);
    expect(screen.getByTestId('seletor-de-periodo-aplicar').hasAttribute('disabled')).toBe(true);
    fireEvent.click(pop.querySelector('[data-dia="2026-11-05"]') ?? pop);
    const meio = pop.querySelector('[data-dia="2026-10-20"]');
    expect(meio?.className).toContain('bg-primary/15');
    expect(pop.querySelector('[data-dia="2026-10-10"]')?.className).toContain('bg-primary');
    fireEvent.click(screen.getByTestId('seletor-de-periodo-aplicar'));
    expect(mudar).toHaveBeenCalledWith({ de: '2026-10-10', ate: '2026-11-05', nome: null });
  });

  it('o período lido da URL (sem nome) volta com o nome da safra que ele é (a passada saiu dos atalhos, o nome não) — no gatilho e no resumo', () => {
    render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2025-07-01', ate: '2026-06-30' }} onChange={vi.fn()} atividades={['pecuaria']} />);
    expect(screen.getByTestId('seletor-de-periodo').textContent).toBe('Safra 25/26 · jul/25–jun/26');
    abrir();
    expect(screen.getByTestId('seletor-de-periodo-resumo').textContent).toBe('Safra 25/26 · jul/25–jun/26');
  });

  it('porMes (DRE): sem a vista Dias, abre nos Meses; atalhos ocultos somem; o ajuste da tela vale no atalho', () => {
    const mudar = vi.fn();
    render(<SeletorDePeriodo hoje={HOJE} porMes valor={{ de: '2026-10-01', ate: '2026-10-31' }} onChange={mudar} atalhosOcultos={['este-mes', 'proximo-mes', 'mes-passado']}
      ajustarAtalho={(id, i) => (id === 'este-ano' ? { de: i.de, ate: '2026-10-31' } : i)} />);
    const pop = abrir();
    expect([...pop.querySelectorAll('[data-vista]')].map((b) => b.textContent)).toEqual(['Meses', 'Anos', 'Safras']);
    expect(pop.querySelector('[data-dia]')).toBeNull();
    expect(within(pop).queryByText('Este mês')).toBeNull();
    expect(within(pop).queryByText('Próximo mês')).toBeNull();
    fireEvent.click(pop.querySelector('[data-mes="2026-10"]') ?? pop);
    fireEvent.click(pop.querySelector('[data-mes="2026-11"]') ?? pop);
    fireEvent.click(screen.getByTestId('seletor-de-periodo-aplicar'));
    expect(mudar).toHaveBeenLastCalledWith({ de: '2026-10-01', ate: '2026-11-30', nome: null });
    abrir();
    fireEvent.click(within(screen.getByTestId('seletor-de-periodo-popup')).getByText('Este ano'));
    fireEvent.click(screen.getByTestId('seletor-de-periodo-aplicar'));
    expect(mudar).toHaveBeenLastCalledWith({ de: '2026-01-01', ate: '2026-10-31', nome: null });
  });

  it('Cancelar não muda nada', () => {
    const mudar = vi.fn();
    render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2026-10-01', ate: '2026-10-31' }} onChange={mudar} />);
    const pop = abrir();
    fireEvent.click(within(pop).getByText('Este ano'));
    fireEvent.click(within(pop).getByText('Cancelar'));
    expect(mudar).not.toHaveBeenCalled();
    expect(screen.getByTestId('seletor-de-periodo').textContent).toBe('out/2026');
  });

  /* CALENDARIO-ANOS-LIVRES (Gabriel 30/11 07:39): a vista Anos é uma página de 12 que abre com o ano na 7ª casa e anda SEM limite — o
     'do 1º ano com dado ao ano que vem' saiu (o Gabriel quer ver 2020 a 2035) */
  it('vista Anos: página de 12 (2026 → 2020–2031); 1º clique = ano inicial, 2º = final → 01/01 a 31/12 ("2024 a 2026")', () => {
    const mudar = vi.fn();
    render(<SeletorDePeriodo hoje={HOJE} valor={null} onChange={mudar} anoMaisAntigo={2023} />);
    const pop = abrir();
    fireEvent.click(pop.querySelector('[data-vista="anos"]') ?? pop);
    expect([...pop.querySelectorAll('[data-ano]')].map((b) => b.textContent)).toEqual(['2020', '2021', '2022', '2023', '2024', '2025', '2026', '2027', '2028', '2029', '2030', '2031']);
    fireEvent.click(within(pop).getByText('2026'));
    expect(screen.getByTestId('seletor-de-periodo-passo').textContent).toBe('Agora no ano final');
    fireEvent.click(within(pop).getByText('2024'));
    expect(pop.querySelector('[data-ano="2025"]')?.className).toContain('bg-primary/15');
    fireEvent.click(screen.getByTestId('seletor-de-periodo-aplicar'));
    expect(mudar).toHaveBeenCalledWith({ de: '2024-01-01', ate: '2026-12-31', nome: null });
  });

  it('vista Meses: atravessa o ano pelas setas; resultado = 1º dia do mês inicial ao último do final; o gatilho diz "set/2025 a mar/2026"', () => {
    const mudar = vi.fn();
    const { rerender } = render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2025-09-01', ate: '2025-09-30' }} onChange={mudar} />);
    const pop = abrir();
    fireEvent.click(pop.querySelector('[data-vista="meses"]') ?? pop);
    fireEvent.click(pop.querySelector('[data-mes="2025-9"]') ?? pop);
    fireEvent.click(within(pop).getByLabelText('próximo ano'));
    fireEvent.click(pop.querySelector('[data-mes="2026-3"]') ?? pop);
    expect(screen.getByTestId('seletor-de-periodo-resumo').textContent).toBe('set/2025 a mar/2026 · 01/09/2025 a 31/03/2026');
    fireEvent.click(screen.getByTestId('seletor-de-periodo-aplicar'));
    expect(mudar).toHaveBeenCalledWith({ de: '2025-09-01', ate: '2026-03-31', nome: null });
    rerender(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2025-09-01', ate: '2026-03-31' }} onChange={mudar} />);
    expect(screen.getByTestId('seletor-de-periodo').textContent).toBe('set/2025 a mar/2026');
  });

  it('vista Safras: as safras da PECUÁRIA do cadastro; início da 1ª ao fim da última, com o nome da faixa', () => {
    const mudar = vi.fn();
    render(<SeletorDePeriodo hoje={HOJE} valor={null} onChange={mudar} atividades={[]} />);
    const pop = abrir();
    fireEvent.click(pop.querySelector('[data-vista="safras"]') ?? pop);
    expect([...pop.querySelectorAll('[data-safra]')].map((b) => b.textContent)).toEqual(['25/26', '26/27']);
    fireEvent.click(pop.querySelector('[data-safra="25/26"]') ?? pop);
    fireEvent.click(pop.querySelector('[data-safra="26/27"]') ?? pop);
    fireEvent.click(screen.getByTestId('seletor-de-periodo-aplicar'));
    expect(mudar).toHaveBeenCalledWith({ de: '2025-07-01', ate: '2027-06-30', nome: 'Safras 25/26 a 26/27 · jul/25–jun/27' });
  });

  it('nada pula: o corpo tem ALTURA FIXA e é o mesmo nas 4 vistas; o atalho preenche sem trocar a vista', () => {
    render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2026-10-01', ate: '2026-10-31' }} onChange={vi.fn()} compacto />);
    const pop = abrir();
    const corpo = screen.getByTestId('seletor-de-periodo-corpo');
    expect(corpo.className).toContain('h-[168px]');
    expect(pop.className).toContain('w-[420px]');
    for (const v of ['meses', 'anos', 'safras', 'dias']) {
      fireEvent.click(pop.querySelector(`[data-vista="${v}"]`) ?? pop);
      expect(screen.getByTestId('seletor-de-periodo-corpo')).toBe(corpo);
    }
    fireEvent.click(pop.querySelector('[data-vista="anos"]') ?? pop);
    fireEvent.click(pop.querySelector('[data-atalho="este-mes"]') ?? pop);
    expect(screen.getByTestId('seletor-de-periodo-anos')).toBeTruthy();
  });

  it('"Todos" só onde a tela aceita sem período: Aplicar chama o `todos` (nunca o onChange); abre marcado quando a tela está sem período', () => {
    const mudar = vi.fn(); const semPeriodo = vi.fn();
    const { unmount } = render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2026-10-01', ate: '2026-10-31' }} onChange={mudar} />);
    expect(abrir().querySelector('[data-atalho="todos"]')).toBeNull();
    unmount();
    render(<SeletorDePeriodo hoje={HOJE} valor={{ de: '2026-10-01', ate: '2026-10-31' }} onChange={mudar} todos={{ ativo: false, aoEscolher: semPeriodo }} />);
    const pop = abrir();
    const chips = [...screen.getByTestId('seletor-de-periodo-atalhos').querySelectorAll('[data-atalho]')];
    expect(chips[chips.length - 1].textContent).toBe('Todos');
    fireEvent.click(pop.querySelector('[data-atalho="todos"]') ?? pop);
    expect(screen.getByTestId('seletor-de-periodo-resumo').textContent).toBe('Todos · sem filtro de data');
    expect(pop.querySelector('[data-dia="2026-11-10"]')?.className).not.toContain('bg-primary');
    fireEvent.click(screen.getByTestId('seletor-de-periodo-aplicar'));
    expect(semPeriodo).toHaveBeenCalledTimes(1);
    expect(mudar).not.toHaveBeenCalled();
  });

  it('"Todos" ativo: o popup abre com ele marcado; um dia desmarca', () => {
    render(<SeletorDePeriodo hoje={HOJE} valor={null} onChange={vi.fn()} todos={{ ativo: true, aoEscolher: vi.fn() }} />);
    const pop = abrir();
    expect(pop.querySelector('[data-atalho="todos"]')?.className).toContain('bg-primary');
    fireEvent.click(pop.querySelector('[data-dia="2026-11-10"]') ?? pop);
    expect(pop.querySelector('[data-atalho="todos"]')?.className).not.toContain('bg-primary text-primary-foreground');
  });

  it('modo mês: a grade de 12 meses e só os atalhos de mês; nada de safra nem de ano', () => {
    const mudar = vi.fn();
    render(<SeletorDePeriodo modo="mes" hoje={HOJE} valor={{ de: '2026-10-01', ate: '2026-10-31' }} onChange={mudar} atividades={['pecuaria']} />);
    const pop = abrir();
    expect([...pop.querySelectorAll('[data-atalho]')].map((b) => b.textContent)).toEqual(['Mês passado', 'Este mês']);
    expect(pop.querySelectorAll('[data-mes]')).toHaveLength(12);
    fireEvent.click(pop.querySelector('[data-mes="2026-3"]') ?? pop);
    fireEvent.click(screen.getByTestId('seletor-de-periodo-aplicar'));
    expect(mudar).toHaveBeenCalledWith({ de: '2026-03-01', ate: '2026-03-31', nome: null });
  });

  it('sem período, o gatilho diz o rótulo da tela ("Escolher datas" na CPR)', () => {
    render(<SeletorDePeriodo hoje={HOJE} valor={null} onChange={vi.fn()} rotuloVazio="Escolher datas" />);
    expect(screen.getByTestId('seletor-de-periodo').textContent).toBe('Escolher datas');
  });
});

/* UI-PERIODO-01 passo 2 — as telas: a DRE pecuária (por mês, sem mês solto, "Este ano" até o mês fechado) e a CPR (os 3 botões + o
   componente no "Escolher datas") ligadas ao componente único. */
describe('as telas do passo 2 ligadas ao componente', () => {
  const ler = (f: string) => readFileSync(resolve(__dirname, '../..', f), 'utf8');
  it('DRE pecuária: SeletorDePeriodo porMes, sem os atalhos de mês, com a regra do ano corrente; o seletor antigo saiu da tela', () => {
    const dre = ler('pages/AgriDreLavouraTab.tsx');
    expect(dre).toMatch(/<SeletorDePeriodo testid="dre-pec-periodo" porMes compacto atividades=\{ATIVIDADE_PEC\} atalhosOcultos=\{SEM_MES_SOLTO\}\s+ajustarAtalho=\{anoAteMesFechado\}/);
    expect(dre).toContain("const SEM_MES_SOLTO: readonly string[] = ['este-mes', 'proximo-mes', 'mes-passado'];");
    expect(dre).toContain("(id === 'este-ano' ? intervaloDoPeriodo(periodoDoAno(");
    expect(dre).not.toMatch(/<SeletorPeriodoPecuaria/);
  });
  it('CPR: os 3 botões de mês (sem o "Escolher datas" no Segmentado) e o componente com rótulo "Escolher datas"', () => {
    const cpr = ler('components/financeiro-v2/ContasPagarReceberTab.tsx');
    expect(cpr).toContain("opcoes={ATALHOS_CPR.filter((a) => a.valor !== 'datas')");
    expect(cpr).toMatch(/<SeletorDePeriodo testid="cpr-periodo" valor=\{atalho === 'datas' \? periodo : null\} onChange=\{escolherDatas\} rotuloVazio="Escolher datas"/);
    expect(cpr).not.toContain('<DatePicker');
  });
});
