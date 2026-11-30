/**
 * LIVRO-CAIXA-ONDA2 · I3 — a tela da conferência com o LCDPR de outro sistema, com o arquivo e o livro SINTÉTICOS (lcdprSintetico.ts).
 */
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ConferenciaLcdpr } from '@/components/fiscal/ConferenciaLcdpr';
import { ARQUIVO_SINTETICO, CPF_SINTETICO, SISTEMA_SINTETICO } from '@/lib/fiscal/lcdpr/lcdprSintetico';

const abrir = (cpf: string | null = CPF_SINTETICO) =>
  render(<ConferenciaLcdpr sistema={SISTEMA_SINTETICO} cpfDoProdutor={cpf} ano={2026} textoInicial={ARQUIVO_SINTETICO} nomeInicial="lcdpr-2026.txt" />);
const card = (g: string) => screen.getByTestId('lcdpr-cards').querySelector(`[data-card="${g}"]`)?.textContent ?? '';

describe('conferência com o LCDPR de outro sistema (I3)', () => {
  it('os 5 grupos: batem 2 · com diferença 3 · coincidência 1 · só no arquivo 1 · só aqui 1', () => {
    abrir();
    expect(card('bate')).toContain('2');
    expect(card('divergente')).toContain('3');
    expect(card('coincidencia')).toContain('1');
    expect(card('arquivo')).toContain('1');
    expect(card('sistema')).toContain('1');
  });

  it('com diferença: o par fica junto, nas mesmas colunas, e diz o campo que difere', () => {
    abrir();
    const linhas = [...screen.getByTestId('lcdpr-linhas').querySelectorAll('tbody tr')];
    expect(linhas.map(l => l.getAttribute('data-lado'))).toEqual(['arquivo', 'sistema', 'arquivo', 'sistema', 'arquivo', 'sistema']);
    expect(linhas[0].textContent).toContain('05/10/2026');
    expect(linhas[0].textContent).toContain('data, documento');
    expect(linhas[4].textContent).toContain('conta');
  });

  it('toda coluna ordena (aria-sort) e o par não se separa', () => {
    abrir();
    const saida = screen.getByText('Saída');
    fireEvent.click(saida);
    expect(saida.getAttribute('aria-sort')).toBe('ascending');
    const lados = [...screen.getByTestId('lcdpr-linhas').querySelectorAll('tbody tr')].map(l => l.getAttribute('data-lado'));
    expect(lados).toEqual(['arquivo', 'sistema', 'arquivo', 'sistema', 'arquivo', 'sistema']);
    expect(screen.getByTestId('lcdpr-linhas').querySelector('tbody tr')?.textContent).toContain('7.125,00');
    fireEvent.click(saida);
    expect(saida.getAttribute('aria-sort')).toBe('descending');
    /* por Documento os dois lados do par diferem ('7720' × vazio; 'NF 9001' × '9001'): ainda assim o par fica junto */
    fireEvent.click(screen.getByText('Documento'));
    expect([...screen.getByTestId('lcdpr-linhas').querySelectorAll('tbody tr')].map(l => l.getAttribute('data-lado')))
      .toEqual(['arquivo', 'sistema', 'arquivo', 'sistema', 'arquivo', 'sistema']);
  });

  it('só no arquivo / só aqui; o mês que não bate diz a diferença, o que bate diz "confere"', () => {
    abrir();
    fireEvent.click(screen.getByText('Só no arquivo (1)'));
    expect(screen.getByTestId('lcdpr-linhas').textContent).toContain('DIARIA DE CAMPEIRO');
    fireEvent.click(screen.getByText('Só aqui (1)'));
    expect(screen.getByTestId('lcdpr-linhas').textContent).toContain('Energia elétrica da sede');
    const out = screen.getByTestId('lcdpr-meses').querySelector('tr[data-mes="2026-10"]')?.textContent ?? '';
    expect(out).toContain('confere');
    expect(out).toContain('−537,60'.replace('−', '-'));
  });

  it('Chat 13/11 00:40: CPF/CNPJ com máscara (CPF com começo e fim escondidos) e TODA coluna das duas tabelas ordena', () => {
    abrir();
    expect(screen.getByTestId('lcdpr-linhas').textContent).toContain('98.765.432/0001-10');
    fireEvent.click(screen.getByText('Coincidência (1)'));
    expect(screen.getByTestId('lcdpr-linhas').textContent).toContain('***.111.111-**');
    expect(screen.getByTestId('lcdpr-linhas').textContent).not.toContain('11111111191');
    for (const id of ['lcdpr-linhas', 'lcdpr-meses']) {
      const ths = [...screen.getByTestId(id).querySelectorAll('thead th')];
      expect(ths.length).toBeGreaterThan(5);
      expect(ths.every(t => t.hasAttribute('aria-sort'))).toBe(true);
    }
    const origem = screen.getByText('Origem'); fireEvent.click(origem);
    expect(origem.getAttribute('aria-sort')).toBe('ascending');
    const difSaidas = screen.getByText('Diferença saídas'); fireEvent.click(difSaidas);
    expect(difSaidas.getAttribute('aria-sort')).toBe('ascending');
  });

  it('arquivo de OUTRO CPF: para e não compara nada', () => {
    abrir('22233344405');
    expect(screen.getByTestId('lcdpr-outro-produtor').textContent).toContain('outro CPF');
    expect(screen.queryByTestId('lcdpr-cards')).toBeNull();
  });
});
