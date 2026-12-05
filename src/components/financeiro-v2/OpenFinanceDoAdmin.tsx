/**
 * OF-TELA-ORDEM-01 + OF-PLUGGY-SAIR-01 (Gabriel 05/12 06:55; mock v1 aprovado) — o Open Finance do cliente em Contas bancárias e na Conciliação:
 * UM modal só, "Bancos conectados · TecnoSpeed", de TAMANHO FIXO (1000 × 600, ou a janela menos 24 px quando ela é menor: nunca muda com o
 * conteúdo), corpo rolando por dentro e o rodapé preso com a ação do passo (`PassosDoOpenFinance`). A Pluggy saiu da tela (abas, o "Conectar
 * Itaú" com o termo v1, escolher contas, desconectar); o histórico dela fica no banco (extratos importados, eventos, saldos lidos).
 *  · QUEM: o selo e o "Conectar" aparecem ao admin AGROinBLUE, ao PROPRIETÁRIO e ao GESTOR (`podeVerOpenFinance`); os passos da TecnoSpeed são
 *    do admin (a borda confere de novo) — os outros veem a frase de quem conduz.
 *  · "Conectar" NA LINHA da conta (`pedido` 'conectar'): o mesmo modal, com o titular DAQUELA conta e ela marcada.
 */
import { useEffect, useState } from 'react';
import { useCliente } from '@/contexts/ClienteContext';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { PassosDoOpenFinance } from '@/components/openfinance/PassosDoOpenFinance';
import { podeVerOpenFinance, podeConectarOpenFinance } from '@/lib/openfinance/openfinanceTela';

/** o que a tela pediu: o selo (a lista) ou o "Conectar" de uma linha (a conta já escolhida) */
export type PedidoOpenFinance = { tipo: 'lista' } | { tipo: 'conectar'; contaId: string };

/** quem não é o admin AGROinBLUE vê o porquê (a TecnoSpeed é conduzida pela equipe; a borda só aceita o admin) */
export const FRASE_SO_ADMIN = 'O Open Finance deste cliente é conduzido pela equipe AGROinBLUE: peça pelo seu contato. Aqui você acompanha as contas na coluna Open Finance.';

/** quem VÊ o Open Finance do cliente aberto (o admin AGROinBLUE, o proprietário e o gestor) */
export function usePodeOpenFinance(): boolean {
  const { isAdmin, clienteAtual } = useCliente();
  return podeVerOpenFinance(isAdmin, clienteAtual?.perfil);
}
/** quem CONECTA (o admin AGROinBLUE e o proprietário; o gestor só vê) */
export function usePodeConectarOpenFinance(): boolean {
  const { isAdmin, clienteAtual } = useCliente();
  return podeConectarOpenFinance(isAdmin, clienteAtual?.perfil);
}

/** o selo do título: "Open Finance · N bancos conectados ⓘ" — abre o modal */
export function SeloOpenFinance({ n, onAbrir }: { n: number | null; onAbrir: () => void }) {
  const pode = usePodeOpenFinance();
  if (!pode) return null;
  const texto = n === null ? 'Open Finance · …' : `Open Finance · ${n} ${n === 1 ? 'banco conectado' : 'bancos conectados'}`;
  return (
    <button type="button" onClick={onAbrir} data-testid="openfinance-selo"
      title="O Open Finance deste cliente pela TecnoSpeed: titular, contas, termo, cadastro, chave e as contas no banco"
      className="flex h-[18px] flex-none items-center gap-1 whitespace-nowrap rounded-full border border-blue-200 bg-blue-50 px-2 text-[10px] text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200">
      <span className="tabular-nums">{texto}</span><span aria-hidden>ⓘ</span>
    </button>
  );
}

export function OpenFinanceDoAdmin({ clienteId, pedido, onFechar, onMudou }: {
  clienteId: string | null; pedido: PedidoOpenFinance | null; onFechar: () => void; onMudou?: () => void;
}) {
  const { isAdmin } = useCliente();
  const pode = usePodeOpenFinance();
  const [aberto, setAberto] = useState<{ contaId: string | null; chave: number } | null>(null);

  /* cada pedido é um objeto novo: abre o modal (o "Conectar" leva a conta da linha); a chave remonta o corpo (relê tudo ao abrir) */
  useEffect(() => {
    if (!pedido || !pode) return;
    setAberto({ contaId: pedido.tipo === 'conectar' ? pedido.contaId : null, chave: Date.now() });
    onFechar();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reage SÓ a um pedido novo
  }, [pedido]);

  if (!pode) return null;
  return (
    <Dialog open={aberto !== null} onOpenChange={(v) => { if (!v) setAberto(null); }}>
      {/* TAMANHO FIXO (OF-TELA-ORDEM-01): a altura e a largura não dependem do passo nem do número de contas; o X único, em BRANCO */}
      <DialogContent className="flex h-[min(600px,calc(100vh-24px))] w-[min(1000px,calc(100vw-24px))] max-w-none flex-col gap-0 overflow-hidden p-0 text-[10px] [&>button]:top-2.5 [&>button]:text-primary-foreground"
        data-testid="openfinance-modal">
        <div className="flex h-[34px] flex-none items-center gap-2 bg-primary px-3 pr-10" data-testid="openfinance-cabecalho">
          <DialogTitle className="truncate text-[14px] font-semibold text-primary-foreground">Bancos conectados · TecnoSpeed</DialogTitle>
        </div>
        <DialogDescription className="sr-only">O Open Finance deste cliente: o titular, as contas, o termo, o cadastro na TecnoSpeed, a chave e as contas no banco.</DialogDescription>
        {aberto && clienteId && isAdmin
          ? <PassosDoOpenFinance key={aberto.chave} clienteId={clienteId} contaInicial={aberto.contaId} onMudou={onMudou} />
          : <p className="p-3 text-[10px] text-muted-foreground" data-testid="openfinance-so-admin">{clienteId ? FRASE_SO_ADMIN : 'Escolha o cliente antes de abrir os bancos conectados.'}</p>}
      </DialogContent>
    </Dialog>
  );
}
