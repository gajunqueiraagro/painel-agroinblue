/** CONTADOR-CONTATOS-01 — o modal ÚNICO de envio (caminho manual). Dados FICTÍCIOS. */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { EnviarArquivoDialog } from './EnviarArquivoDialog';
import type { ContatoDoEnvio } from '@/lib/envio/envioDeArquivo';

const CONTATOS: ContatoDoEnvio[] = [
  { nome: 'Fulano', email: 'fulano@escritorio.test', areas: ['rebanho', 'ir'] },
  { nome: 'Beltrano', email: 'beltrano@escritorio.test', areas: ['fiscal'] },
];
const montar = (extra: Partial<Parameters<typeof EnviarArquivoDialog>[0]> = {}) => {
  const baixar = vi.fn(async () => {});
  const abrirLink = vi.fn<(url: string) => void>();
  const marcar = vi.fn(async () => null);
  const aoFechar = vi.fn();
  render(<EnviarArquivoDialog aberto aoFechar={aoFechar} modo="contador" area="rebanho" contatos={CONTATOS} escritorio="Escritório Teste"
    assunto="Evolução nov/2026" texto={(p) => `Olá, ${p.map((d) => d.nome ?? d.email).join(' e ')}.`}
    arquivo={{ nome: 'evolucao.pdf', descricao: 'Evolução', baixar }} aoMarcarEnviada={marcar} abrirLink={abrirLink} {...extra} />);
  return { baixar, abrirLink, marcar, aoFechar };
};

describe('o modal de envio (Exportar ▾ › Enviar ao contador)', () => {
  it('"ao contador": o Para já vem com o contato da ÁREA da tela e o texto o cumprimenta', () => {
    montar();
    expect(screen.getAllByTestId('envio-chip').map((c) => c.textContent)).toEqual(['Fulano✕']);
    expect(screen.getByTestId('envio-texto').textContent).toBe('Olá, Fulano.');
  });
  it('"Enviar para…": o Para começa vazio; tirar o último contato apaga os dois botões', () => {
    montar({ modo: 'outro' });
    expect(screen.queryAllByTestId('envio-chip')).toHaveLength(0);
    expect(screen.getByTestId('envio-abrir-email').hasAttribute('disabled')).toBe(true);
    expect(screen.getByTestId('envio-marcar').hasAttribute('disabled')).toBe(true);
  });
  it('Abrir no meu e-mail: BAIXA o arquivo e abre o mailto com Para/Assunto/Texto; Marcar grava para quem e fecha', async () => {
    const m = montar();
    fireEvent.click(screen.getByTestId('envio-abrir-email'));
    await waitFor(() => expect(m.abrirLink).toHaveBeenCalledTimes(1));
    expect(m.baixar).toHaveBeenCalledTimes(1);
    expect(m.abrirLink.mock.calls[0][0]).toBe('mailto:fulano@escritorio.test?subject=Evolu%C3%A7%C3%A3o%20nov%2F2026&body=Ol%C3%A1%2C%20Fulano.');
    expect(screen.getByTestId('envio-frase').textContent).toMatch(/aberto no seu e-mail para Fulano/);
    fireEvent.click(screen.getByTestId('envio-marcar'));
    await waitFor(() => expect(m.marcar).toHaveBeenCalledWith([{ nome: 'Fulano', email: 'fulano@escritorio.test' }]));
    await waitFor(() => expect(m.aoFechar).toHaveBeenCalled());
  });
  it('o motivo de não poder marcar fica ESCRITO no rodapé (botão apagado diz por quê)', () => {
    montar({ motivoSemMarcar: 'registre a evolução antes' });
    expect(screen.getByTestId('envio-marcar').hasAttribute('disabled')).toBe(true);
    expect(screen.getByTestId('envio-frase').textContent).toBe('para marcar: registre a evolução antes');
  });
  it('a recusa ao marcar fica na frase e o modal NÃO fecha', async () => {
    const marcar = vi.fn(async () => 'Outra pessoa mudou esta declaração: abra de novo.');
    const m = montar({ aoMarcarEnviada: marcar });
    fireEvent.click(screen.getByTestId('envio-marcar'));
    await waitFor(() => expect(screen.getByTestId('envio-frase').textContent).toMatch(/Outra pessoa mudou/));
    expect(m.aoFechar).not.toHaveBeenCalled();
  });
});
