/**
 * UI-CLIQUE-FORA-01 (Gabriel 29/11 11:21, PADRAO seção 4) — minimodal/popover/menu ABERTO: o clique FORA só FECHA e é CONSUMIDO. Antes, o
 * clique que fechava o minimodal do 📎 também chegava à linha de baixo e ABRIA o lançamento.
 *
 * O Radix fecha no `pointerdown` de fora, mas o `click` que vem depois (no mesmo lugar) segue para o elemento de baixo. Aqui: no fechamento
 * por clique de fora, o PRÓXIMO `click` do documento é engolido na captura (antes de qualquer `onClick`). Vale uma vez e some sozinho
 * (o `click` pode nem vir: arrastar, soltar fora — some no próximo pointerdown ou em 600 ms). Esc continua fechando (não é clique).
 */
export function consumirOProximoClique(janelaMs = 600): void {
  if (typeof document === 'undefined') return;
  let t: ReturnType<typeof setTimeout> | undefined;
  function soltar() {
    document.removeEventListener('click', engolir, true);
    document.removeEventListener('pointerdown', soltar, true);
    clearTimeout(t);
  }
  function engolir(e: Event) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); soltar(); }
  document.addEventListener('click', engolir, true);
  /* um NOVO gesto (outro pointerdown) antes do click = o click do fechamento não veio (arrastou, soltou fora): nada a engolir — senão o
     clique seguinte, de outra coisa, seria comido (o achado do searchableSelectPortal: abrir outro seletor logo depois não abria) */
  document.addEventListener('pointerdown', soltar, true);
  t = setTimeout(soltar, janelaMs);
}

/**
 * o evento do Radix é um fechamento por CLIQUE de fora (e não por foco que saiu) que ninguém impediu? O clique no GATILHO aberto
 * (`aria-expanded="true"`) não conta: o Radix o reconhece depois deste ponto e é o clique do gatilho que fecha (engoli-lo deixaria aberto).
 */
export function ehCliqueDeForaQueFecha(e: { type: string; defaultPrevented: boolean; target?: EventTarget | null; detail?: unknown }): boolean {
  if (e.defaultPrevented || e.type !== 'dismissableLayer.pointerDownOutside') return false;
  const original: unknown = e.detail && typeof e.detail === 'object' ? Reflect.get(e.detail, 'originalEvent') : null;
  const alvo: unknown = original && typeof original === 'object' ? Reflect.get(original, 'target') : e.target;
  return !(alvo instanceof Element && alvo.closest('[aria-expanded="true"]'));
}
