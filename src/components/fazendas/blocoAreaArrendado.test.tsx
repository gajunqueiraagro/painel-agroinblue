/**
 * UI-PADRAO-01 piloto (Gabriel 29/11, item 7) — "Pastos desenhados × Soma dos pastos × Matrícula": quando a diferença soma × matrícula é a
 * área ARRENDADA (de terceiro), o bloco DIZ isso; a soma dos pastos é a OFICIAL (vale para as contas). Números sintéticos.
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BlocoArea } from './BlocosDoCadastro';

const base = { conferida: null, acaoConferir: null, desenho: null, uso: [], total: 843.5, totalPastos: 17 };
describe('BlocoArea — a área oficial e o arrendado', () => {
  it('diferença = arrendado: a frase explica (não é erro); a soma dos pastos diz "oficial"', () => {
    render(<BlocoArea {...base} matriculaHa={793.5} pastosHa={843.5} arrendadoHa={50} soMedidas />);
    expect(screen.getByTestId('cadastro-diferenca-arrendado').textContent).toContain('50,00 ha é a área ARRENDADA');
    expect(screen.getByTestId('cadastro-tres-medidas').textContent).toContain('Soma dos pastos · oficial');
    expect(screen.queryByTestId('cadastro-uso-da-area')).toBeNull();
  });
  it('diferença ≠ arrendado (ou sem arrendado): nenhuma explicação inventada', () => {
    render(<BlocoArea {...base} matriculaHa={793.5} pastosHa={843.5} arrendadoHa={30} />);
    expect(screen.queryByTestId('cadastro-diferenca-arrendado')).toBeNull();
    expect(screen.getByTestId('cadastro-uso-da-area')).toBeTruthy();
  });
});
