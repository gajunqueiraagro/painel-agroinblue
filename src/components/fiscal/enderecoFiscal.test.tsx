/**
 * PRODUTORES-TELA-02 (Chat 04/12 09:37 + 09:39; mock v1 aprovado) — o ENDEREÇO FISCAL em partes na Identificação do produtor.
 *   E1 os campos separados e o "s/n"; o CEP com máscara CONSULTA e preenche município/UF (e o bairro/logradouro só se vazios); falhou = manual
 *   E2 "Zona Rural · usar" preenche o bairro · E3 formato errado = frase vermelha NO campo, depois de sair dele (e-mail, CPF, CEP)
 *   E4 número e bairro vão ao Gravar (só o que mudou)
 *   CADASTROS-PADRAO-01 (município do IBGE): E5 sem UF o município não abre · E6 o CEP vira a grafia OFICIAL · E7 fora da tabela = dito
 *   · E8 trocar a UF limpa o município · E9 a regra de casar (sem acento) e o gravado fora da tabela nunca some
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { AbaIdentificacao } from './AbasDoProdutor';
import { dadosDoForm, FORM_VAZIO, type FormTitular } from '@/lib/fiscal/produtores';
import { municipioDaTabela, opcoesDoMunicipio, type CepAchado, type MunicipioIbge } from '@/lib/validadores';

/* a tabela do IBGE SINTÉTICA da bancada de teste (só MG e SP; o teste nunca vai ao banco) */
const TABELA: MunicipioIbge[] = [
  { cod_ibge: '3170107', nome: 'Uberaba', uf: 'MG' }, { cod_ibge: '3170206', nome: 'Uberlândia', uf: 'MG' },
  { cod_ibge: '3541406', nome: 'Presidente Prudente', uf: 'SP' },
];
const daUf = (uf: string) => ({ municipios: TABELA.filter(m => m.uf === uf), carregando: false, erro: false });

vi.mock('@/hooks/useProdutores', () => ({ useHistoricoDaCondicao: () => ({ data: [] }), useProdutoresApi: () => ({}) }));

function Ficha({ inicial, consulta }: { inicial: FormTitular; consulta: (c: string) => Promise<CepAchado | null> }) {
  const [form, setForm] = useState(inicial);
  return <>
    <AbaIdentificacao form={form} set={(k, v) => setForm(f => ({ ...f, [k]: v }))} erros={{}} fazendas={[]} frases={{ bairro: 'Endereço sem bairro' }} consultaCep={consulta} municipiosDaUf={daUf} />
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

  it('E5 sem UF o município não abre e diz por quê', () => {
    render(<Ficha inicial={{ ...FORM_VAZIO, ies: [] }} consulta={async () => null} />);
    const gatilho = screen.getByTestId('produtor-municipio').querySelector('button');
    expect(gatilho?.hasAttribute('disabled')).toBe(true);
    expect(screen.getByTestId('produtor-municipio').textContent).toContain('escolha a UF primeiro');
  });

  it('E6 o município do CEP vira a grafia OFICIAL da tabela (sem acento no CEP = com acento no cadastro)', async () => {
    const consulta = async (): Promise<CepAchado | null> => ({ municipio: 'UBERLANDIA', uf: 'MG', bairro: null, logradouro: null });
    render(<Ficha inicial={{ ...FORM_VAZIO, ies: [] }} consulta={consulta} />);
    fireEvent.change(screen.getByTestId('produtor-cep'), { target: { value: '38400000' } });
    await waitFor(() => expect(estado().municipio).toBe('Uberlândia'));
    expect(estado().uf).toBe('MG');
  });

  it('E7 o município do CEP fora da tabela do IBGE: fica escrito e o campo diz (nunca chute)', async () => {
    const consulta = async (): Promise<CepAchado | null> => ({ municipio: 'Vila Inventada', uf: 'MG', bairro: null, logradouro: null });
    render(<Ficha inicial={{ ...FORM_VAZIO, ies: [] }} consulta={consulta} />);
    fireEvent.change(screen.getByTestId('produtor-cep'), { target: { value: '38400001' } });
    await waitFor(() => expect(screen.getByTestId('produtor-frase-cep').textContent).toContain('não está na tabela do IBGE'));
    expect(estado().municipio).toBe('Vila Inventada');
    expect(screen.getByTestId('produtor-frase-municipio').textContent).toContain('não está na tabela do IBGE');
  });

  it('E8 trocar a UF limpa o município (o de outra UF não vale)', () => {
    render(<Ficha inicial={{ ...FORM_VAZIO, ies: [], uf: 'MG', municipio: 'Uberaba' }} consulta={async () => null} />);
    expect(screen.getByTestId('produtor-municipio').textContent).toContain('Uberaba');
    const gatilhoUf = screen.getByTestId('produtor-frase-uf').parentElement?.querySelector('button');
    if (!gatilhoUf) throw new Error('sem o seletor de UF');
    fireEvent.click(gatilhoUf);
    fireEvent.click(within(screen.getByTestId('searchable-select-painel')).getByRole('button', { name: 'SP' }));
    expect(estado()).toMatchObject({ uf: 'SP', municipio: '' });
  });

  it('E9 a regra de casar ignora acento e maiúscula; o gravado fora da tabela aparece dito, nunca some', () => {
    expect(municipioDaTabela('presidente  prudente'.replace('  ', ' '), TABELA)?.cod_ibge).toBe('3541406');
    expect(municipioDaTabela('UBERLANDIA', TABELA)?.nome).toBe('Uberlândia');
    expect(municipioDaTabela('Uberabinha', TABELA)).toBeNull();
    expect(opcoesDoMunicipio('Itapiru', TABELA.filter(m => m.uf === 'MG'))[0]).toEqual({ value: 'Itapiru', label: 'Itapiru · não está na tabela do IBGE' });
    expect(opcoesDoMunicipio('Uberaba', TABELA.filter(m => m.uf === 'MG'))).toHaveLength(2);
  });
});
