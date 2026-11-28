/**
 * FOLHA-EXPORTAR-01 (opção A, Gabriel 28/11 09:28) — o "Exportar ▾" da Folha do mês: PDF e Excel do relatório (`relatorioDaFolha.ts`), no
 * padrão dos outros "Exportar ▾" da casa (o Popover do de Contas bancárias, `triggerXlsxDownload`, o chassi do PDF).
 * ⚠ SÓ LÊ: o mês que a tela já tem + o ano mês a mês (`fn_folha_mes` mensal, jan → o mês) + as férias (`fn_folha_ferias_lista`), lidos no
 *   clique. Uma leitura que falha PARA o exportar com a frase (nunca um relatório com um mês faltando calado).
 */
import { useState } from 'react';
import { Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { useFolhaMesApi } from '@/hooks/useFolhaMes';
import { triggerXlsxDownload } from '@/lib/xlsxDownload';
import { carregarLogoBase64, criarDocRetratoA4 } from '@/lib/pdf/pdfChassi';
import type { FolhaDoMes } from '@/lib/folha/folhaMes';
import type { FuncionarioDaLista } from '@/lib/folha/folhaTela';
import type { CodigoDaFazenda } from '@/lib/folha/fazendaDaAtuacao';
import { competenciasDoAno, montarRelatorioDaFolha, planilhaDoRelatorio, type MesDoAno, type RelatorioDaFolha } from '@/lib/folha/relatorioDaFolha';
import { desenharPdfDaFolha } from '@/lib/folha/pdfDaFolha';
import { cn } from '@/lib/utils';
import { BOTAO_CONTORNO_F } from './reguaFolha';

const agora = (): string => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function ExportarFolhaMes({ clienteId, clienteNome, folha, funcionarios, codigo, onErro }: {
  clienteId: string; clienteNome: string; folha: FolhaDoMes | null | undefined; funcionarios: readonly FuncionarioDaLista[];
  codigo: CodigoDaFazenda; onErro: (frase: string | null) => void;
}) {
  const api = useFolhaMesApi();
  const [aberto, setAberto] = useState(false);
  const [gerando, setGerando] = useState(false);
  const vazio = !folha || folha.linhas.length === 0;

  /** o relatório inteiro (o ano e as férias lidos agora); `null` = uma leitura falhou (a frase já foi dita) */
  const montar = async (): Promise<RelatorioDaFolha | null> => {
    if (!folha) return null;
    const [meses, ferias] = await Promise.all([
      Promise.all(competenciasDoAno(folha.competencia).map(async (c): Promise<MesDoAno | string> => {
        const r = await api.mes(clienteId, c, 'mensal');
        return r.ok && r.dados ? { competencia: c, pessoas: r.dados.totais.pessoas, previsto: r.dados.totais.previsto, recibo: r.dados.totais.recibo }
          : `${c}: ${r.erro ?? 'não li a folha do mês'}`;
      })),
      api.ferias(clienteId),
    ]);
    const falhou = meses.find((m): m is string => typeof m === 'string');
    if (falhou) { onErro(`Não exportei: ${falhou}. Tente de novo.`); return null; }
    if (!ferias.ok) { onErro(`Não exportei: ${ferias.erro ?? 'não li as férias'}. Tente de novo.`); return null; }
    return montarRelatorioDaFolha({ cliente: clienteNome, folha, funcionarios, codigo, meses: meses.filter((m): m is MesDoAno => typeof m !== 'string'),
      ferias: ferias.dados ?? null, emitidoEm: agora() });
  };

  const exportar = async (tipo: 'pdf' | 'excel') => {
    setGerando(true); onErro(null);
    try {
      const r = await montar();
      if (!r) return;
      if (tipo === 'excel') triggerXlsxDownload(planilhaDoRelatorio(r));
      else {
        const logo = await carregarLogoBase64().catch(() => undefined);
        desenharPdfDaFolha(criarDocRetratoA4(), r, logo).save(`${r.arquivo}.pdf`);
      }
      setAberto(false);
    } catch (e) {
      console.error('[FOLHA-EXPORTAR-01]', e);
      onErro('Não consegui gerar o arquivo. Tente de novo.');
    } finally { setGerando(false); }
  };

  return (
    <Popover open={aberto && !vazio} onOpenChange={o => { if (!vazio) setAberto(o); }}>
      <PopoverTrigger asChild>
        <button type="button" className={cn(BOTAO_CONTORNO_F, 'inline-flex w-[96px] shrink-0 items-center justify-center gap-1 disabled:pointer-events-none disabled:opacity-50')}
          disabled={gerando || vazio} title={vazio ? 'Ninguém nesta folha: nada para exportar' : 'PDF ou Excel da folha do mês'} data-testid="folha-mes-exportar">
          {gerando ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}{gerando ? 'Gerando…' : 'Exportar ▾'}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-32 p-1" align="end">
        <Button variant="ghost" className="h-7 w-full justify-start gap-2 text-[11px]" disabled={gerando} onClick={() => void exportar('pdf')} data-testid="folha-mes-exportar-pdf">
          <FileText className="h-3.5 w-3.5 text-destructive" /> PDF
        </Button>
        <Button variant="ghost" className="h-7 w-full justify-start gap-2 text-[11px]" disabled={gerando} onClick={() => void exportar('excel')} data-testid="folha-mes-exportar-excel">
          <FileSpreadsheet className="h-3.5 w-3.5 text-primary" /> Excel
        </Button>
      </PopoverContent>
    </Popover>
  );
}
