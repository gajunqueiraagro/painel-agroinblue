/**
 * MAPA-IMPORT-KMZ-01 etapa 2 (Gabriel 01/12 12:49, Compadre: "o quadro Selecionar arquivo não abre o seletor; só arrastar funciona"):
 *   S1 clicar no quadro (e Enter no teclado — é um botão) chama o seletor do campo de arquivo
 *   S2 o campo NÃO filtra por extensão (`accept`): no Safari/macOS o .kmz/.geojson ficavam apagados no seletor
 *   S3 o escolhido segue o MESMO caminho do arrastar: arquivo de outro tipo é recusado com o motivo (a regra do mapa) e o campo zera
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { KmlUploadDialog } from './KmlUploadDialog';

const montar = () => render(<KmlUploadDialog open onOpenChange={vi.fn()} onUpload={vi.fn(async () => false)} pastos={[]} fazendaId="f1" fazendaCodigo="COMP" fazendaNome="Compadre" />);

describe('Importar mapa — o seletor de arquivo', () => {
  it('S1 clicar no quadro abre o seletor', () => {
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
    montar();
    fireEvent.click(screen.getByRole('button', { name: /Selecionar arquivo/ }));
    expect(click).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Selecionar arquivo/ }).textContent).toContain('Clique para escolher');
    click.mockRestore();
  });
  it('S2 sem filtro por extensão no seletor', () => {
    montar();
    expect(screen.getByTestId('importar-mapa-arquivo').hasAttribute('accept')).toBe(false);
  });
  it('S3 o escolhido passa pela regra do arrastar (recusa com motivo) e o campo zera', () => {
    montar();
    const campo = screen.getByTestId('importar-mapa-arquivo');
    const txt = new File(['oi'], 'leia-me.txt', { type: 'text/plain' });
    fireEvent.change(campo, { target: { files: [txt] } });
    expect(screen.getByTestId('importar-mapa').textContent).toContain('Só KML, KMZ ou GeoJSON.');
    expect(campo instanceof HTMLInputElement ? campo.value : null).toBe('');
  });
});
