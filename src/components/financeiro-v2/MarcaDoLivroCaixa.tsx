/**
 * A MARCA DO LIVRO CAIXA NO MODAL DO LANÇAMENTO — NOTAS-ITENS-LIVRO-CAIXA-01 fatia 2 (mock ui-validar/livro-caixa-campo.html, aprovado 05/11).
 * Mora na FAIXA DE LEITURA do bloco Classificação, ao lado do "Compõe DRE" (as duas são consequência da conta): não soma altura à Geral.
 *   · selo Entra / Fora / Confirmar com o contador (+ "· exceção" ou "ao salvar"), o porquê no `title`;
 *   · "Mudar…" (só lançamento gravado): Entra | Fora + motivo obrigatório → `fn_livro_caixa_excecao_gravar`; "Voltar ao padrão da conta";
 *   · o ⓘ (`Ajuda`, o único) com o que entra, o que fica fora e por quê.
 * ⚠ QUEM DECIDE É O BANCO (a `vw_fin_livro_caixa`); aqui só se mostra e se pede a exceção.
 */
import { useEffect, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Segmentado } from '@/components/ui/segmentado';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Ajuda } from '@/components/ui/ajuda';
import { cn } from '@/lib/utils';
import {
  AJUDA_DO_LIVRO_CAIXA, gravarExcecao, lerMarcas, lerRegraDaConta, ROTULO_DO_LADO, seloDaLinha, voltarAoPadrao, type LadoDoLivro, type MarcaDoLivro,
  type SeloDaLinha,
} from '@/lib/financeiro/livroCaixa';
import { notificarLancamentosMudaram } from '@/hooks/useFinanceiroV2';

const COR: Record<LadoDoLivro | 'misto', string> = {
  entra: 'border-[#bbf7d0] bg-[#ecfdf3] text-[#15803d]', fora: 'border-border bg-muted text-muted-foreground',
  confirmar: 'border-amber-200 bg-amber-50 text-amber-800', misto: 'border-amber-200 bg-amber-50 text-amber-800',
};

export function MarcaDoLivroCaixa({ clienteId, lancamentoId, planoContaId, contaMudou, desabilitado }: {
  clienteId: string | null;
  /** O lançamento gravado; `null` = novo (vale a regra da conta, "ao salvar"; a exceção só depois de salvar). */
  lancamentoId: string | null;
  planoContaId: string | null;
  /** A conta foi trocada no modal: vale a regra da conta NOVA, "ao salvar" (a exceção gravada continua valendo). */
  contaMudou: boolean;
  desabilitado?: boolean;
}) {
  const [marca, setMarca] = useState<MarcaDoLivro | null>(null);
  const [regra, setRegra] = useState<{ lado: LadoDoLivro; motivo: string } | null>(null);
  const [aberto, setAberto] = useState(false);
  const [lado, setLado] = useState<'entra' | 'fora'>('fora');
  const [motivo, setMotivo] = useState('');
  const [recusa, setRecusa] = useState<string | null>(null);
  const [gravando, setGravando] = useState(false);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let vivo = true;
    if (!lancamentoId) { setMarca(null); return; }
    void lerMarcas([lancamentoId]).then((m) => { if (vivo) setMarca(m.get(lancamentoId) ?? null); });
    return () => { vivo = false; };
  }, [lancamentoId, versao]);
  useEffect(() => {
    let vivo = true;
    if (!clienteId || !planoContaId || (lancamentoId && !contaMudou)) { setRegra(null); return; }
    void lerRegraDaConta(clienteId, planoContaId).then((r) => { if (vivo) setRegra(r); });
    return () => { vivo = false; };
  }, [clienteId, planoContaId, lancamentoId, contaMudou]);

  /* o que se mostra: a exceção gravada sempre manda; senão a marca da visão; com conta nova ou lançamento novo, a regra "ao salvar" */
  const excecao = marca?.excecao ?? null;
  const mostrado: { lado: LadoDoLivro | 'misto'; motivo: string; sufixo: string | null } | null = excecao
    ? { lado: excecao.lado, motivo: excecao.motivo, sufixo: 'exceção' }
    : (!lancamentoId || contaMudou) ? (regra ? { lado: regra.lado, motivo: regra.motivo, sufixo: 'ao salvar' } : null)
    : marca ? { lado: marca.lado, motivo: marca.motivo, sufixo: null } : null;
  if (!mostrado) return null;

  const aplicar = async (fn: () => Promise<string | null>) => {
    setGravando(true); setRecusa(null);
    const erro = await fn();
    setGravando(false);
    if (erro) { setRecusa(erro); return; }
    setAberto(false); setMotivo(''); setVersao((v) => v + 1);
    /* LIVRO CAIXA F1 — a lista relê SÓ esta linha (P73): a coluna LC mostra a exceção sem F5 */
    if (clienteId && lancamentoId) notificarLancamentosMudaram(clienteId, null, [lancamentoId]);
  };

  /* o "·" de irmã do "Compõe DRE" mora AQUI: sem marca, nada (nem o ponto) aparece na faixa */
  return (
    <>
    <span className="text-muted-foreground/50">·</span>
    <span className="inline-flex min-w-0 items-center gap-1 text-muted-foreground" data-testid="marca-livro-caixa">
      Livro caixa:
      <span className={cn('inline-flex h-[16px] flex-none items-center rounded-full border px-1.5 text-[9.5px] font-medium', COR[mostrado.lado])}
        title={mostrado.motivo} data-testid="marca-livro-caixa-selo" data-lado={mostrado.lado}>
        {ROTULO_DO_LADO[mostrado.lado]}{mostrado.sufixo ? ` · ${mostrado.sufixo}` : ''}
      </span>
      {lancamentoId && !desabilitado && (
        <Popover open={aberto} onOpenChange={(o) => { setAberto(o); if (o) { setRecusa(null); setLado(excecao?.lado === 'fora' ? 'entra' : 'fora'); } }}>
          <PopoverTrigger asChild>
            <button type="button" className="flex-none text-[10px] text-blue-700 hover:underline" data-testid="marca-livro-caixa-mudar">Mudar…</button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-[300px] p-2.5 text-[11px]" data-testid="marca-livro-caixa-popover">
            <div className="font-semibold">Livro caixa deste lançamento</div>
            <div className="text-[10.5px] text-muted-foreground">
              A conta diz <b>{ROTULO_DO_LADO[marca?.ladoDaConta ?? mostrado.lado]}</b>. Mude só este lançamento:
            </div>
            <Segmentado<'entra' | 'fora'> altura={22} valor={lado} onEscolher={setLado} className="my-1.5"
              opcoes={[{ valor: 'entra', rotulo: 'Entra' }, { valor: 'fora', rotulo: 'Fora' }]} />
            <div className="text-[10px]">Motivo *</div>
            <Textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} className="h-14 min-h-0 resize-none text-[11px]"
              placeholder="Por que este lançamento é diferente da conta?" data-testid="marca-livro-caixa-motivo" />
            <div className="h-[14px] text-[10px] text-destructive" data-testid="marca-livro-caixa-recusa">{recusa ?? ''}</div>
            <div className="mt-1 flex items-center gap-1.5">
              {excecao && (
                <button type="button" className="text-[10.5px] text-blue-700 hover:underline disabled:opacity-50" disabled={gravando || motivo.trim().length < 3}
                  onClick={() => { void aplicar(() => voltarAoPadrao(lancamentoId, motivo.trim())); }} data-testid="marca-livro-caixa-voltar">
                  Voltar ao padrão da conta
                </button>
              )}
              <span className="ml-auto" />
              <Button type="button" size="sm" variant="outline" className="h-[24px] px-2.5 text-[10.5px]" onClick={() => setAberto(false)}>Cancelar</Button>
              <Button type="button" size="sm" className="h-[24px] px-2.5 text-[10.5px]" disabled={gravando || motivo.trim().length < 3}
                onClick={() => { void aplicar(() => gravarExcecao(lancamentoId, lado, motivo.trim())); }} data-testid="marca-livro-caixa-aplicar">
                {gravando ? 'Gravando…' : 'Aplicar'}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      )}
      <Ajuda {...AJUDA_DO_LIVRO_CAIXA} />
    </span>
    </>
  );
}

/** LIVRO CAIXA F1 — a célula "LC" da lista (mock livro-caixa-selo-lista-v2): ✓ verde · ○ cinza · ? e ± âmbar · ◆ = exceção. Sem marca, vazia. */
const COR_DO_SIMBOLO: Record<SeloDaLinha['lado'], string> = { entra: 'text-[#15803d] font-bold', fora: 'text-slate-400', confirmar: 'text-amber-700 font-bold', misto: 'text-amber-700 font-bold' };
export function CelulaDoLivro({ livro }: { livro: unknown }) {
  const selo = seloDaLinha(livro);
  return (
    <td className="px-0 py-1 align-middle text-center text-[10px] leading-none whitespace-nowrap" title={selo?.titulo} data-testid="celula-livro-caixa"
      data-lado={selo?.lado}>
      {selo && <><span className={COR_DO_SIMBOLO[selo.lado]}>{selo.simbolo}</span>{selo.excecao && <span className="align-super text-[7px] text-amber-700">◆</span>}</>}
    </td>
  );
}
