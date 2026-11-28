/**
 * OF-TRAZER-DO-BANCO-01 — "Conferir um período com o banco" (o menu ⋯ do Importar banco; mock aprovado 26/11): o "Conferir com o banco"
 * de sempre (OPENFINANCE-P3b · OF-CONFERIR-CASAMENTO-01), MOVIDO VERBATIM do `BuscarDoBanco` — 'conferir' (SÓ LEITURA, período já no
 * extrato) → banco × sistema por dia + valor, num diálogo. Nada grava. Cada `pedido` novo (um número maior) abre uma conferência.
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { X } from 'lucide-react';
import { formatMoeda } from '@/lib/calculos/formatters';
import { TITULO_MODAL } from '@/components/ui/regua-fontes';
import { cn } from '@/lib/utils';
import { lerRespostaDaBorda } from '@/lib/openfinance/openfinanceTela';
import {
  conferirComSistema, ddmmaaaa, fonteDaBusca, FRASE_ATUALIZAR_FALHOU, FRASE_BUSCA_FALHOU, fraseDaConferencia,
  lerBuscaDoBanco, type CasouComOutraData, type ItemDoBanco, type ResultadoConferencia,
} from '@/lib/openfinance/extratoDoBanco';

/** A conferência começa no dia 1º do mês da última linha do extrato (o caso do piloto: 01–13/11). */
const inicioDoMes = (dia: string) => `${dia.slice(0, 7)}-01`;

export function ConferirComOBanco({ clienteId, contaId, pedido, aoFrase, aoSituacao }: {
  clienteId: string; contaId: string;
  /** cada pedido (um número novo) abre uma conferência; 0 = nada */
  pedido: number;
  /** a recusa (sem diálogo) escrita na linha, como a da importação (UX-TOAST-01) */
  aoFrase: (r: { tipo: 'ok' | 'erro'; texto: string }) => void;
  /** a situação do banco que a leitura trouxe (a linha do Open Finance se atualiza) */
  aoSituacao?: (item: ItemDoBanco | null) => void;
}) {
  const [, setOcupado] = useState<'buscar' | 'conferir' | null>(null);
  const [conferencia, setConferencia] = useState<{ r: ResultadoConferencia; de: string; ate: string } | null>(null);
  const setSituacao = (item: ItemDoBanco | null) => aoSituacao?.(item);

  const pedir = async (acao: 'buscar' | 'conferir' | 'atualizar' | 'situacao', periodo?: { de: string; ate: string }) =>
    lerRespostaDaBorda(await supabase.functions.invoke('openfinance-extrato', {
      body: { acao, cliente_id: clienteId, conta_bancaria_id: contaId, ...(periodo ?? {}) },
    }), acao === 'atualizar' || acao === 'situacao' ? FRASE_ATUALIZAR_FALHOU : FRASE_BUSCA_FALHOU);

  const conferir = async () => {
    setOcupado('conferir');
    try {
      /* o período: do 1º do mês da última linha até ela (o que o extrato já cobre) */
      const { data: ult, error: eUlt } = await supabase.from('extrato_bancario_v2').select('data_movimento')
        .eq('conta_bancaria_id', contaId).is('cancelado_em', null).order('data_movimento', { ascending: false }).limit(1);
      const ultimo = !eUlt && ult && ult.length > 0 ? String(ult[0].data_movimento).slice(0, 10) : null;
      if (!ultimo) { aoFrase({ tipo: 'erro', texto: 'Esta conta ainda não tem extrato no sistema para conferir.' }); return; }
      const de = inicioDoMes(ultimo); const ate = ultimo;
      const r = await pedir('conferir', { de, ate });
      if (r.ok === false) { aoFrase({ tipo: 'erro', texto: r.frase }); return; }
      const b = lerBuscaDoBanco(r.corpo);
      if (b) setSituacao(b.item);
      const f = b ? fonteDaBusca(b) : null;
      if (!b || !f || f.ok === false) { aoFrase({ tipo: 'erro', texto: f && f.ok === false ? f.frase : FRASE_BUSCA_FALHOU }); return; }
      const { data: linhas, error } = await supabase.from('extrato_bancario_v2').select('data_movimento, valor, descricao')
        .eq('conta_bancaria_id', contaId).is('cancelado_em', null).is('ignorado_em', null)
        .gte('data_movimento', de).lte('data_movimento', ate).limit(5000);
      if (error) { aoFrase({ tipo: 'erro', texto: 'Não consegui ler o extrato do sistema para comparar. Nada foi gravado.' }); return; }
      const sistema = (linhas ?? []).map((l) => ({ data: String(l.data_movimento).slice(0, 10), valor: Number(l.valor), descricao: l.descricao ?? null }));
      setConferencia({ r: conferirComSistema(f.fonte.movimentos, sistema), de, ate });
    } catch { aoFrase({ tipo: 'erro', texto: FRASE_BUSCA_FALHOU }); } finally { setOcupado(null); }
  };

  useEffect(() => { if (pedido > 0) void conferir(); }, [pedido]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {/* OF-CONFERIR-CASAMENTO-01 (Gabriel 17/11 09:04): o diálogo era pequeno (tabelas de 120px rolando à toa). Agora usa a altura da tela
          (até 90vh), UMA rolagem só (o corpo) e os cabeçalhos presos; "Casam com outra data" em cima, inteira; "Só no banco" e "Só no
          sistema" lado a lado de 1280px para cima, uma embaixo da outra abaixo disso. */}
      <Dialog open={conferencia !== null} onOpenChange={(v) => { if (!v) setConferencia(null); }}>
        {/* OF-TRAZER-DO-BANCO-01: no menu ⋯ o diálogo entrou no gate de fontes — título na régua dos modais e o ✕ próprio (o padrão do
            diálogo tinha 16px); o resto segue verbatim do `BuscarDoBanco` */}
        <DialogContent className="flex h-[90vh] max-h-[90vh] max-w-[min(1200px,95vw)] flex-col gap-2 overflow-hidden [&>button.absolute]:hidden" data-testid="openfinance-conferencia">
          <DialogHeader className="flex shrink-0 flex-row items-start gap-2 space-y-0">
            <DialogTitle className={cn(TITULO_MODAL, 'flex-1')}>Conferir um período com o banco</DialogTitle>
            <button type="button" className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted"
              aria-label="Fechar" title="Fechar" onClick={() => setConferencia(null)} data-testid="conferencia-fechar"><X className="h-3.5 w-3.5" /></button>
          </DialogHeader>
          <DialogHeader className="shrink-0">
            <DialogDescription>Só leitura: o que o Open Finance diz × o extrato já no sistema, pelo valor e pela data (até 3 dias úteis depois). Nada foi gravado.</DialogDescription>
          </DialogHeader>
          {conferencia && (
            <>
              <p className="shrink-0 text-[11px]" data-testid="openfinance-conferencia-frase">{fraseDaConferencia(conferencia.r, conferencia.de, conferencia.ate)}</p>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1 text-[10px]" data-testid="openfinance-conferencia-corpo">
                <TabelaOutraData linhas={conferencia.r.outraData} />
                <div className="grid grid-cols-1 gap-3 min-[1280px]:grid-cols-2">
                  <TabelaSobra titulo="Só no banco" testId="openfinance-so-no-banco"
                    linhas={conferencia.r.soNoBanco.map((m) => ({ data: m.data, valor: m.valor, texto: m.descricao }))} />
                  <TabelaSobra titulo="Só no sistema" testId="openfinance-so-no-sistema"
                    linhas={conferencia.r.soNoSistema.map((l) => ({ data: l.data, valor: l.valor, texto: l.descricao ?? '' }))} />
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

const CABECALHO = 'sticky top-0 z-10 bg-primary text-primary-foreground';
const valorCls = (v: number) => `px-1 text-right tabular-nums whitespace-nowrap ${v < 0 ? 'text-destructive' : 'text-success'}`;

/** As sobras da conferência na régua da casa: Data (dd/mm/aaaa) · Nome do extrato · Valor; vazia = "nenhuma". Sem altura própria: rola
 *  o corpo do diálogo (um só), o cabeçalho fica preso. */
function TabelaSobra({ titulo, linhas, testId }: { titulo: string; linhas: { data: string; valor: number; texto: string }[]; testId: string }) {
  return (
    <div data-testid={testId}>
      <div className="mb-0.5 font-medium">{titulo} ({linhas.length})</div>
      <table className="w-full border-separate border-spacing-0 rounded border" style={{ tableLayout: 'fixed', fontSize: '10px' }}>
        <colgroup><col style={{ width: '76px' }} /><col /><col style={{ width: '108px' }} /></colgroup>
        <thead className={CABECALHO}>
          <tr className="h-[22px]"><th className="px-1 text-left font-medium">Data</th><th className="px-1 text-left font-medium">Nome do extrato</th><th className="px-1 text-right font-medium">Valor</th></tr>
        </thead>
        <tbody>
          {linhas.length === 0
            ? <tr className="h-[19px]"><td colSpan={3} className="px-1 text-muted-foreground">nenhuma</td></tr>
            : linhas.map((l, i) => (
              <tr key={`${l.data}-${i}`} className="h-[19px]">
                <td className="border-b border-border/60 px-1 tabular-nums whitespace-nowrap">{ddmmaaaa(l.data)}</td>
                <td className="truncate border-b border-border/60 px-1" title={l.texto}>{l.texto}</td>
                <td className={`border-b border-border/60 ${valorCls(l.valor)}`}>{formatMoeda(l.valor)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

/** "Casam com outra data": a data do BANCO (Open Finance, a da transação) × a do EXTRATO (OFX, a contábil), cada uma na sua coluna. */
function TabelaOutraData({ linhas }: { linhas: CasouComOutraData[] }) {
  return (
    <div data-testid="openfinance-outra-data">
      <div className="mb-0.5 font-medium">Casam com outra data ({linhas.length})</div>
      <table className="w-full border-separate border-spacing-0 rounded border" style={{ tableLayout: 'fixed', fontSize: '10px' }}>
        <colgroup><col style={{ width: '92px' }} /><col style={{ width: '96px' }} /><col /><col style={{ width: '108px' }} /></colgroup>
        <thead className={CABECALHO}>
          <tr className="h-[22px]"><th className="px-1 text-left font-medium">Data do banco</th><th className="px-1 text-left font-medium">Data do extrato</th>
            <th className="px-1 text-left font-medium">Nome do extrato</th><th className="px-1 text-right font-medium">Valor</th></tr>
        </thead>
        <tbody>
          {linhas.length === 0
            ? <tr className="h-[19px]"><td colSpan={4} className="px-1 text-muted-foreground">nenhuma</td></tr>
            : linhas.map((p, i) => (
              <tr key={`${p.banco.data}-${i}`} className="h-[19px]">
                <td className="border-b border-border/60 px-1 tabular-nums whitespace-nowrap">{ddmmaaaa(p.banco.data)}</td>
                <td className="border-b border-border/60 px-1 tabular-nums whitespace-nowrap">{ddmmaaaa(p.sistema.data)}</td>
                <td className="truncate border-b border-border/60 px-1" title={p.sistema.descricao ?? p.banco.descricao}>{p.sistema.descricao ?? p.banco.descricao}</td>
                <td className={`border-b border-border/60 ${valorCls(p.banco.valor)}`}>{formatMoeda(p.banco.valor)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
