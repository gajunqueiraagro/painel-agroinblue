/**
 * PRODUTORES-TELA-02 (Chat 04/12 09:37 + 09:39; mock v1 aprovado) — o ENDEREÇO FISCAL em partes na Identificação do produtor.
 *   E1 os campos separados e o "s/n"; o CEP com máscara CONSULTA e preenche município/UF (e o bairro/logradouro só se vazios); falhou = manual
 *   E2 "Zona Rural · usar" preenche o bairro · E3 formato errado = frase vermelha NO campo, depois de sair dele (e-mail, CPF, CEP)
 *   E4 número e bairro vão ao Gravar (só o que mudou)
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { AbaIdentificacao } from './AbasDoProdutor';
import { dadosDoForm, FORM_VAZIO, type FormTitular } from '@/lib/fiscal/produtores';
import type { CepAchado } from '@/lib/validadores';

vi.mock('@/hooks/useProdutores', () => ({ useHistoricoDaCondicao: () => ({ data: [] }), useProdutoresApi: () => ({}) }));

function Ficha({ inicial, consulta }: { inicial: FormTitular; consulta: (c: string) => Promise<CepAchado | null> }) {
  const [form, setForm] = useState(inicial);
  return <>
    <AbaIdentificacao form={form} set={(k, v) => setForm(f => ({ ...f, [k]: v }))} erros={{}} fazendas={[]} frases={{ bairro: 'Endereço sem bairro' }} consultaCep={consulta} />
    <pre data-testid="estado">{JSON.stringify(form)}</pre>
  </>;
}
const estado = (): FormTitular => JSON.parse(screen.getByTestId('estado').textContent ?? '{}');

describe('PRODUTORES-TELA-02 — o endereço fiscal em partes', () => {
  it('E1 campos separados; o CEP consulta e preenche município/UF; falhou = manual', async () => {
    const consulta = vi.fn(async (c: string): Promise<CepAchado | null> => (c === '38010-000' ? { municipio: 'Uberaba', uf: 'MG', bairro: 'Centro', logradouro: 'Rua Sintética' } : null));
    render(<Ficha inicial={{ ...FORM_VAZIO, ies: [] }} consulta={consulta} />);
    for (const id of ['produtor-cep', 'produtor-logradouro', 'produtor-bairro', 'produtor-numero', 'produtor-municipio']) expect(screen.getByTestId(id)).toBeTruthy();
    fireEvent.change(screen.getByTestId('produtor-cep'), { target: { value: '38010000' } });
    await waitFor(() => expect(screen.getByTestId('produtor-frase-cep').textContent).toBe('achado: Uberaba/MG'));
    expect(consulta).toHaveBeenCalledWith('38010-000');
    expect(estado()).toMatchObject({ cep: '38010-000', municipio: 'Uberaba', uf: 'MG', bairro: 'Centro', endereco: 'Rua Sintética' });
    fireEvent.change(screen.getByTestId('produtor-cep'), { target: { value: '99999999' } });
    await waitFor(() => expect(screen.getByTestId('produtor-frase-cep').textContent).toContain('preencha à mão'));
    expect(estado().municipio).toBe('Uberaba');   // nada se apaga quando a consulta falha
    fireEvent.change(screen.getByTestId('produtor-numero'), { target: { value: 's/n' } });
    expect(estado().numero).toBe('s/n');
  });

  it('E2 "Zona Rural · usar" preenche o bairro (e some quando há bairro)', () => {
    render(<Ficha inicial={{ ...FORM_VAZIO, ies: [] }} consulta={async () => null} />);
    expect(screen.getByTestId('produtor-frase-bairro').textContent).toBe('Endereço sem bairro');
    fireEvent.click(screen.getByTestId('produtor-bairro-zona-rural'));
    expect(estado().bairro).toBe('Zona Rural');
    expect(screen.queryByTestId('produtor-bairro-zona-rural')).toBeNull();
  });

  it('E3 formato errado = frase vermelha NO campo, depois de sair dele', () => {
    render(<Ficha inicial={{ ...FORM_VAZIO, ies: [] }} consulta={async () => null} />);
    fireEvent.change(screen.getByTestId('produtor-email'), { target: { value: 'contador@exemplo' } });
    expect(screen.getByTestId('produtor-frase-email').textContent).toBe('');
    fireEvent.blur(screen.getByTestId('produtor-email'));
    expect(screen.getByTestId('produtor-frase-email').textContent).toContain('falta o domínio');
    expect(screen.getByTestId('produtor-frase-email').className).toContain('text-destructive');
    fireEvent.change(screen.getByTestId('produtor-documento'), { target: { value: '52998224724' } });
    expect(estado().documento).toBe('529.982.247-24');   // a máscara na digitação
    fireEvent.blur(screen.getByTestId('produtor-documento'));
    expect(screen.getByTestId('produtor-frase-documento').textContent).toContain('dígito verificador');
    fireEvent.change(screen.getByTestId('produtor-cep'), { target: { value: '3801' } });
    fireEvent.blur(screen.getByTestId('produtor-cep'));
    expect(screen.getByTestId('produtor-frase-cep').textContent).toContain('8 dígitos');
  });

  it('E4 número e bairro vão ao Gravar (no novo, tudo; na edição, só o que mudou)', () => {
    const antes: FormTitular = { ...FORM_VAZIO, nome: 'X', documento: '529.982.247-25', numero: '', bairro: '', ies: [] };
    expect(dadosDoForm(antes, { ...antes, numero: 's/n', bairro: 'Zona Rural' })).toEqual({ numero: 's/n', bairro: 'Zona Rural' });
    expect(dadosDoForm(null, { ...antes, numero: '10', bairro: 'Centro' })).toMatchObject({ numero: '10', bairro: 'Centro' });
  });
});
