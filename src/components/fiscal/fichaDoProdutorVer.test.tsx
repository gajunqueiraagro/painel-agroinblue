/** CADASTROS-PADRAO-01 — a Identificação do Produtor em VER: o código IBGE pela tabela oficial (fora dela = dito em laranja), o opcional vazio
 *  não é desenhado, o representante legal só na PJ, e o que o banco diz que falta aparece como "falta". */
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FichaDoProdutorVer } from './FichaDoProdutorVer';
import { FORM_VAZIO, type FormTitular } from '@/lib/fiscal/produtores';
import type { MunicipioIbge } from '@/lib/validadores/municipio';

const TABELA: MunicipioIbge[] = [{ cod_ibge: '5002704', nome: 'Campo Grande', uf: 'MS' }];
const daUf = (uf: string) => ({ municipios: TABELA.filter(m => m.uf === uf), carregando: false, erro: false });
const PF: FormTitular = { ...FORM_VAZIO, ies: [], nome: 'Produtora Sintética', documento: '529.982.247-25', municipio: 'Campo Grande', uf: 'MS',
  email_pessoal: 'p@exemplo.com.br', celular: '(67) 99999-0000' };

describe('a Identificação do Produtor em VER', () => {
  it('F1 o município com o código IBGE da tabela; fora dela, dito em laranja', () => {
    const { unmount } = render(<FichaDoProdutorVer form={PF} frases={{}} municipiosDaUf={daUf} />);
    expect(screen.getByTestId('ver-produtor-ibge').textContent).toBe(' (IBGE 5002704)');
    unmount();
    render(<FichaDoProdutorVer form={{ ...PF, municipio: 'Vila Inventada' }} frases={{}} municipiosDaUf={daUf} />);
    expect(screen.getByTestId('ver-produtor-ibge').textContent).toContain('não está na tabela do IBGE');
    expect(screen.getByTestId('ver-produtor-ibge').className).toContain('text-orange-700');
  });
  it('F2 opcional vazio não é desenhado; o que o banco diz que falta aparece como "falta"', () => {
    render(<FichaDoProdutorVer form={PF} frases={{ bairro: 'Endereço sem bairro' }} municipiosDaUf={daUf} />);
    expect(screen.queryByTestId('ver-produtor-fixo')).toBeNull();
    expect(screen.getByTestId('ver-produtor-celular').textContent).toContain('(67) 99999-0000');
    expect(screen.getByTestId('ver-produtor-bairro').textContent).toContain('falta');
  });
  it('F3 o representante legal só na PJ (e marca o que falta para o Open Finance)', () => {
    const { unmount } = render(<FichaDoProdutorVer form={PF} frases={{}} municipiosDaUf={daUf} />);
    expect(screen.queryByTestId('ver-produtor-representante')).toBeNull();
    unmount();
    render(<FichaDoProdutorVer form={{ ...PF, documento: '12.345.678/0001-95' }} frases={{ rep_nome: 'Falta para o Open Finance: representante legal (nome, CPF e e-mail)' }} municipiosDaUf={daUf} />);
    expect(screen.getByTestId('ver-produtor-representante')).toBeTruthy();
    expect(screen.getByTestId('ver-produtor-rep-nome').textContent).toContain('falta');
  });
  it('F4 seção sem nada a mostrar não é desenhada; Contatos pessoais aparece SEMPRE (o termo do OF): na PF, e-mail pessoal e celular vazios = "falta"; na PJ vazia, a frase', () => {
    const vazio: FormTitular = { ...PF, email_pessoal: '', celular: '' };
    const { unmount } = render(<FichaDoProdutorVer form={vazio} frases={{}} municipiosDaUf={daUf} />);
    expect(screen.getByTestId('ver-produtor-contatos')).toBeTruthy();
    expect(screen.getByTestId('ver-produtor-email-pessoal').textContent).toContain('falta');
    expect(screen.getByTestId('ver-produtor-celular').textContent).toContain('falta');
    expect(screen.queryByTestId('ver-produtor-ies-bloco')).toBeNull();   // a seção de inscrições, vazia e sem falta, não aparece
    unmount();
    render(<FichaDoProdutorVer form={{ ...vazio, documento: '12.345.678/0001-95' }} frases={{}} municipiosDaUf={daUf} />);
    expect(screen.getByTestId('ver-produtor-contatos-vazia').textContent).toContain('representante legal');
  });
});
