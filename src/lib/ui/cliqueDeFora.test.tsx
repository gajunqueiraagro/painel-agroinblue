/**
 * UI-CLIQUE-FORA-01 (Gabriel 29/11 11:21) — com o minimodal (popover) aberto, o clique FORA só FECHA: o `onClick` da linha de baixo NÃO roda.
 * O gatilho aberto continua fechando no clique; a tela que marca "não fecha" (`preventDefault`) não tem o clique engolido.
 */
import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

beforeAll(() => {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
});

function Tela({ naoFecha = false, onLinha }: { naoFecha?: boolean; onLinha: () => void }) {
  const [aberto, setAberto] = useState(true);
  return (
    <div>
      <button type="button" data-testid="linha" onClick={onLinha}>a linha do lançamento</button>
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger data-testid="gatilho">📎</PopoverTrigger>
        <PopoverContent data-testid="minimodal" onInteractOutside={naoFecha ? (e) => e.preventDefault() : undefined}>1 documento</PopoverContent>
      </Popover>
    </div>
  );
}
/* o Radix registra o "clique de fora" um tique depois de abrir */
const tique = () => act(async () => { await new Promise((r) => setTimeout(r, 20)); });
/* fechado = fora do DOM ou com data-state="closed" (a animação de saída) */
const aberto = () => screen.queryByTestId('minimodal')?.getAttribute('data-state') === 'open';
const cliqueReal = async (el: Element) => {
  await act(async () => { fireEvent.pointerDown(el); fireEvent.mouseDown(el); fireEvent.pointerUp(el); fireEvent.mouseUp(el); fireEvent.click(el); });
};

describe('UI-CLIQUE-FORA-01 — o clique fora do minimodal só fecha', () => {
  it('clicar na linha com o minimodal aberto: fecha e a linha NÃO abre', async () => {
    const onLinha = vi.fn();
    render(<Tela onLinha={onLinha} />);
    await tique();
    expect(aberto()).toBe(true);
    await cliqueReal(screen.getByTestId('linha'));
    expect(aberto()).toBe(false);
    expect(onLinha).not.toHaveBeenCalled();
    /* fechado, o próximo clique na linha abre normal (o engolir vale uma vez) */
    await cliqueReal(screen.getByTestId('linha'));
    expect(onLinha).toHaveBeenCalledTimes(1);
  });
  it('o gatilho aberto continua FECHANDO no clique (não é engolido)', async () => {
    render(<Tela onLinha={vi.fn()} />);
    await tique();
    await cliqueReal(screen.getByTestId('gatilho'));
    expect(aberto()).toBe(false);
  });
  it('a tela que marca "não fecha" (preventDefault): fica aberto e o clique segue para a linha', async () => {
    const onLinha = vi.fn();
    render(<Tela naoFecha onLinha={onLinha} />);
    await tique();
    await cliqueReal(screen.getByTestId('linha'));
    expect(aberto()).toBe(true);
    expect(onLinha).toHaveBeenCalledTimes(1);
  });
});

describe('consumirOProximoClique · um gesto novo desarma (UI-CLIQUE-FORA-01)', () => {
  it('pointerdown antes do click: o click seguinte NÃO é engolido', async () => {
    const { consumirOProximoClique } = await import('./cliqueDeFora');
    const alvo = document.createElement('button');
    document.body.appendChild(alvo);
    let cliques = 0;
    alvo.addEventListener('click', () => { cliques += 1; });
    consumirOProximoClique();
    alvo.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    alvo.click();
    expect(cliques).toBe(1);
    consumirOProximoClique();
    alvo.click();
    expect(cliques).toBe(1);
    alvo.remove();
  });
});
