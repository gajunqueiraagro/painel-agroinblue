/**
 * LIVRO CAIXA F2 (mock aprovado 29/11 12:49 — ui-validar/livro-caixa-lcdpr-01-aprovado.html, estados #livro · #demonstrativo · #entregue).
 * Financeiro › Fiscal › Livro Caixa: por PRODUTOR e ANO. Os números são do banco (`livroCaixa.ts`); a tela não soma lançamento.
 * Divisão (FILA 29/11 12:38): o gerador do .txt, a validação do PVA e os campos NIRF/CAEPF/IBGE do cadastro são do Code 2 (F3) — aqui o
 * "Gerar LCDPR" fica "em breve" com o porquê e o "o que falta" leva ao cadastro (Cadastros › Produtores). F4 (acesso do contador) não é aqui.
 * Nada se desloca: faixas e botões têm lugar reservado; régua da casa (rótulo ≤ 11px, botão ≤ 28px); "—" = ausente, com o porquê no title.
 */
import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Segmentado } from '@/components/ui/segmentado';
import { TabelaRolaInterna, type ColunaRolaInterna } from '@/components/ui/tabela-rola-interna';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useCliente } from '@/contexts/ClienteContext';
import { useTitulares } from '@/hooks/useProdutores';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { cn } from '@/lib/utils';
import {
  brl, chipDoProdutor, dataBR, demonstrativo, dividasDoTomador, mesCurto, oQueFalta, podeEntregar,
  type ContratoComTomador, type MesDoLivro, type ResumoDoLivro, type SituacaoDoExercicio, type Valor,
} from '@/lib/fiscal/livroCaixa';
import { entregarManual, lerDividas, lerLivro, lerSituacaoDoExercicio, reabrirExercicio } from '@/lib/fiscal/livroCaixaApi';
import { AreaDeArquivo } from '@/components/ui/area-de-arquivo';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

type Vista = 'livro' | 'demonstrativo';
const VISTAS = [{ valor: 'livro', rotulo: 'Livro' }, { valor: 'demonstrativo', rotulo: 'Demonstrativo' }] as const;
const FRASE_GERAR = 'Em breve — o gerador do .txt e a validação do PVA estão em construção (F3, Code 2).';
/* P5 (Chat 29/11 15:13): até o gerador do F3 (Code 2), a entrega é MANUAL — o .txt que o contador entregou + o recibo */
const FRASE_ENTREGAR = 'Registrar a entrega: suba o .txt do LCDPR que o contador entregou e o recibo.';

const ValorOuTraco = ({ v, testid }: { v: Valor; testid?: string }) => ("valor" in v
  ? <span className="tabular-nums" data-testid={testid}>{brl(v.valor)}</span>
  : <span className="text-muted-foreground" title={"porque" in v ? v.porque : undefined} data-testid={testid}>—</span>);

function Card({ rotulo, valor, testid, tom }: { rotulo: string; valor: number; testid: string; tom?: 'pos' | 'neg' }) {
  return (
    <div className="flex h-[52px] min-w-0 flex-col justify-center rounded-md border border-border bg-card px-2" data-testid={testid}>
      <span className="text-[10px] text-muted-foreground">{rotulo}</span>
      <span className={cn('text-[12px] font-semibold tabular-nums', tom === 'neg' && 'text-destructive')}>{brl(valor)}</span>
    </div>
  );
}

export function LivroCaixaTela() {
  const { clienteAtual } = useCliente();
  const cliente = clienteAtual?.id ?? null;
  const { data: titulares = [] } = useTitulares(cliente);
  const produtores = useMemo(() => titulares.filter((t) => t.ativo && t.papel === 'produtor'), [titulares]);
  const anoAtual = Number(hojeLocal().slice(0, 4));
  const ANOS = useMemo(() => [anoAtual - 2, anoAtual - 1, anoAtual].map((a) => ({ valor: String(a), rotulo: String(a) })), [anoAtual]);
  const [ano, setAno] = useState(String(anoAtual - 1));
  const [vista, setVista] = useState<Vista>('livro');
  const [produtorId, setProdutorId] = useState<string | null>(null);
  useEffect(() => { if (!produtorId && produtores[0]) setProdutorId(produtores[0].id); }, [produtores, produtorId]);
  const produtor = produtores.find((p) => p.id === produtorId) ?? null;
  const qc = useQueryClient();

  const livro = useQuery({ queryKey: ['livro-caixa', cliente, produtorId, ano], enabled: !!cliente && !!produtorId,
    queryFn: async () => { const r = await lerLivro(cliente ?? '', produtorId ?? '', Number(ano)); if (!r.ok) throw new Error(r.erro); return r.dados; } });
  const situacao = useQuery({ queryKey: ['livro-caixa-situacao', cliente, produtorId, ano], enabled: !!cliente && !!produtorId,
    queryFn: () => lerSituacaoDoExercicio(cliente ?? '', produtorId ?? '', Number(ano)) });
  /* P2 — a dívida é do TOMADOR do contrato (o titular da conta do contrato), não da fazenda */
  const documento = produtor?.documento ?? '';
  const dividas = useQuery({ queryKey: ['livro-caixa-dividas', cliente, documento, ano], enabled: !!cliente && !!documento && vista === 'demonstrativo',
    queryFn: async () => { const r = await lerDividas(cliente ?? '', documento, Number(ano)); if (!r.ok) throw new Error(r.erro); return dividasDoTomador(r.dados, documento); } });

  const sit = situacao.data;
  const travado = !!sit && sit.lida && sit.travado;
  const [reabrir, setReabrir] = useState(false);
  const [entregar, setEntregar] = useState(false);

  if (!cliente) return <div className="p-3 text-[10px] text-muted-foreground">Escolha um cliente.</div>;
  return (
    <div className="flex h-full min-h-0 flex-col gap-2 p-2" data-testid="livro-caixa">
      {/* topo: produtores (chip com % do limite) · ano · vista — tudo em lugar fixo */}
      <div className="flex h-[28px] flex-none items-center gap-2" data-testid="livro-caixa-topo">
        {/* ACERTO DO GATE (30/11): o nome do produtor INTEIRO no chip (fora de tabela nada de "…"); muitos produtores = a fila rola no lugar */}
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto" data-testid="livro-caixa-produtores">
          {produtores.length === 0 && <span className="text-[10px] text-muted-foreground">Nenhum produtor cadastrado (Cadastros › Produtores).</span>}
          {produtores.map((p) => (
            <ChipDoProdutor key={p.id} nome={p.nome} ativo={p.id === produtorId} onClick={() => setProdutorId(p.id)}
              resumo={p.id === produtorId ? livro.data ?? null : null} />
          ))}
        </div>
        <Segmentado valor={ano} onEscolher={setAno} opcoes={ANOS} altura={24} />
        <Segmentado valor={vista} onEscolher={setVista} opcoes={VISTAS} altura={24} />
        <Button size="sm" className="h-[24px] px-2 text-[10px]" disabled title={FRASE_GERAR} data-testid="livro-caixa-gerar">Gerar LCDPR</Button>
      </div>

      {/* a faixa do exercício: lugar reservado de 24px (entregue · sem trava no banco · aberto) */}
      <FaixaDoExercicio sit={sit} ano={ano} onReabrir={() => setReabrir(true)} onEntregar={() => setEntregar(true)} />

      {livro.isError && <div className="text-[10px] text-destructive">{livro.error instanceof Error ? livro.error.message : 'Não consegui ler o Livro Caixa.'}</div>}
      {livro.data && (vista === 'livro'
        ? <VistaDoLivro r={livro.data} travado={travado} />
        : <VistaDoDemonstrativo r={livro.data} dividas={dividas.data ?? null} dividasErro={dividas.isError} />)}

      {produtorId && sit?.lida && (
        <DialogoDeReabrir aberto={reabrir} onFechar={() => setReabrir(false)} ano={Number(ano)}
          onReabrir={async (motivo) => {
            const r = await reabrirExercicio(cliente, produtorId, Number(ano), motivo, false);
            if (r.ok) await qc.invalidateQueries({ queryKey: ['livro-caixa-situacao'] });
            return r.ok ? null : r.erro;
          }} />
      )}
      {produtorId && sit?.lida && !sit.travado && (
        <DialogoDeEntrega aberto={entregar} onFechar={() => setEntregar(false)} ano={Number(ano)}
          onEntregar={async (p) => {
            const r = await entregarManual({ cliente, titular: produtorId, ano: Number(ano), ...p });
            if (r.ok) await qc.invalidateQueries({ queryKey: ['livro-caixa-situacao'] });
            return r.ok ? null : r.erro;
          }} />
      )}
    </div>
  );
}

function ChipDoProdutor({ nome, ativo, onClick, resumo }: { nome: string; ativo: boolean; onClick: () => void; resumo: ResumoDoLivro | null }) {
  const chip = resumo ? chipDoProdutor(resumo.obrigacao) : null;
  const titulo = resumo?.obrigacao.frase ?? (chip?.tom === 'obrigado' ? 'Acima do limite do LCDPR: obrigado a entregar.'
    : chip?.tom === 'perto' ? 'Perto do limite do LCDPR.' : chip?.tom === 'sem-limite' ? 'Sem limite do LCDPR cadastrado para o ano.' : undefined);
  return (
    <button type="button" onClick={onClick} title={titulo} data-testid="livro-caixa-produtor"
      className={cn('inline-flex h-[22px] flex-none items-center gap-1 whitespace-nowrap rounded-full border px-2 text-[10px]',
        ativo ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted')}>
      <span className="whitespace-nowrap" data-testid="livro-caixa-produtor-nome">{nome}</span>
      {/* o % tem lugar reservado (nada pula quando chega) */}
      <span className={cn('inline-block w-[44px] text-right tabular-nums', chip?.tom === 'obrigado' && !ativo && 'text-destructive',
        chip?.tom === 'perto' && !ativo && 'text-amber-600')} data-testid="livro-caixa-produtor-pct">{chip?.texto ?? ''}</span>
    </button>
  );
}

function FaixaDoExercicio({ sit, ano, onReabrir, onEntregar }: { sit: SituacaoDoExercicio | undefined; ano: string; onReabrir: () => void; onEntregar: () => void }) {
  return (
    <div className="flex h-[24px] flex-none items-center gap-2 rounded-md px-2 text-[10px]" data-testid="livro-caixa-faixa">
      {!sit ? null : "porque" in sit ? (
        <span className="text-muted-foreground" data-testid="livro-caixa-faixa-sem-trava">{sit.porque}</span>
      ) : sit.travado ? (
        <>
          <Lock className="h-3.5 w-3.5 flex-none" />
          <span className="min-w-0 flex-1 truncate text-[10px] font-semibold" data-testid="livro-caixa-faixa-entregue"
            title={`Exercício ${ano} entregue em ${dataBR(sit.entregueEm)}${sit.recibo ? ` · recibo ${sit.recibo}` : ''}: o livro fica só leitura.`}>
            Exercício {ano} entregue em {dataBR(sit.entregueEm)}{sit.recibo ? ` · recibo ${sit.recibo}` : ''} — só leitura
          </span>
          <Button size="sm" variant="outline" className="h-[22px] flex-none px-2 text-[10px]" disabled={!sit.podeReabrir}
            title={sit.podeReabrir ? 'Reabrir o exercício com motivo (fica na trilha).' : 'Só o consultor AgroinBlue reabre um exercício entregue (D3); peça a ele.'}
            onClick={onReabrir} data-testid="livro-caixa-reabrir">Reabrir com motivo…</Button>
        </>
      ) : (
        <>
          <span className="min-w-0 flex-1 truncate text-muted-foreground">Exercício {ano} aberto{sit.reaberturas ? ` (reaberto ${sit.reaberturas}×)` : ''}</span>
          <Button size="sm" variant="outline" className="h-[22px] flex-none px-2 text-[10px]" title={FRASE_ENTREGAR} onClick={onEntregar}
            data-testid="livro-caixa-entregar">Marcar como entregue…</Button>
        </>
      )}
    </div>
  );
}

const COLUNAS_MES: ColunaRolaInterna<MesDoLivro>[] = [
  { chave: 'mes', titulo: 'Mês', largura: 76, tipo: 'data', valor: (m) => mesCurto(m.anoMes) },
  { chave: 'receita', titulo: 'Receitas (R$)', largura: 110, tipo: 'numero', valor: (m) => brl(m.receita) },
  { chave: 'custeio', titulo: 'Custeio (R$)', largura: 110, tipo: 'numero', valor: (m) => brl(m.custeio) },
  { chave: 'investimento', titulo: 'Investimento (R$)', largura: 120, tipo: 'numero', valor: (m) => brl(m.investimento) },
  { chave: 'saldo', titulo: 'Resultado (R$)', tipo: 'numero', valor: (m) => brl(m.receita - m.saidas) },
];

function VistaDoLivro({ r, travado }: { r: ResumoDoLivro; travado: boolean }) {
  const falta = oQueFalta(r);
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[1fr_260px] gap-2" data-testid="livro-caixa-livro">
      <div className="flex min-h-0 flex-col gap-2">
        <div className="grid flex-none grid-cols-5 gap-2">
          <Card rotulo="Receitas" valor={r.totais.receita} testid="livro-card-receita" />
          <Card rotulo="Custeio" valor={r.totais.custeio} testid="livro-card-custeio" />
          <Card rotulo="Investimento" valor={r.totais.investimento} testid="livro-card-investimento" />
          <Card rotulo="Resultado" valor={r.totais.resultado} testid="livro-card-resultado" tom={r.totais.resultado < 0 ? 'neg' : 'pos'} />
          <Card rotulo={`Fora do livro (${r.fora.linhas})`} valor={r.fora.entradas + r.fora.saidas} testid="livro-card-fora" />
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card">
          <TabelaRolaInterna testid="livro-caixa-meses" colunas={COLUNAS_MES} linhas={r.meses} chaveDaLinha={(m) => m.anoMes}
            rodape={{ rotulo: `Total ${r.ano}${travado ? ' · 🔒' : ''}`, valores: { receita: brl(r.totais.receita), custeio: brl(r.totais.custeio),
              investimento: brl(r.totais.investimento), saldo: brl(r.totais.resultado) } }} />
        </div>
      </div>
      <div className="flex min-h-0 flex-col gap-1 overflow-auto rounded-lg border border-border bg-card p-2" data-testid="livro-caixa-falta">
        <span className="text-[10px] font-semibold">O que falta para entregar</span>
        {falta.length === 0 ? <span className="text-[10px] text-muted-foreground">Nada pendente no livro.</span> : falta.map((f) => (
          <div key={f.chave} className="flex items-start gap-1 text-[10px]" data-testid={`livro-falta-${f.chave}`}>
            <span className="mt-[3px] h-1.5 w-1.5 flex-none rounded-full bg-amber-500" />
            <span className="min-w-0 flex-1">{f.frase}
              <span className="ml-1 text-muted-foreground">({f.dono === 'cadastro' ? 'Cadastros › Produtores' : f.dono === 'contador' ? 'contador' : 'Lançamentos'})</span>
            </span>
          </div>
        ))}
        <span className="mt-1 text-[9.5px] text-muted-foreground">Financiamento liberado, amortização, aplicação, resgate e rendimento ficam fora do livro pela regra da conta; juros e encargos pagos entram.</span>
      </div>
    </div>
  );
}

type Dividas = { meus: ContratoComTomador[]; semTomador: number; total: Valor };
function VistaDoDemonstrativo({ r, dividas, dividasErro }: { r: ResumoDoLivro; dividas: Dividas | null; dividasErro: boolean }) {
  const d = demonstrativo(r);
  const linhaD = (rotulo: string, v: number, testid: string, negrito?: boolean) => (
    <div className={cn('flex h-[20px] items-center justify-between text-[10px]', negrito && 'font-semibold')} data-testid={testid}>
      <span>{rotulo}</span><span className="tabular-nums">{brl(v)}</span>
    </div>
  );
  return (
    <div className="grid min-h-0 flex-1 grid-cols-2 gap-2" data-testid="livro-caixa-demonstrativo">
      <div className="flex min-h-0 flex-col gap-1 rounded-lg border border-border bg-card p-2">
        <span className="text-[10px] font-semibold">Demonstrativo da Atividade Rural · {r.ano}</span>
        {linhaD('Receita bruta', d.receita, 'dem-receita')}
        {linhaD('(−) Custeio', d.custeio, 'dem-custeio')}
        {linhaD('(−) Investimento', d.investimento, 'dem-investimento')}
        {linhaD('Resultado (real)', d.resultado, 'dem-resultado', true)}
        {linhaD('Resultado presumido (20% da receita)', d.presumido20, 'dem-presumido')}
        <span className="text-[9.5px] text-muted-foreground">Real × presumido: a escolha é do contador (D5); o sistema mostra os dois.</span>
      </div>
      <div className="flex min-h-0 flex-col gap-1 overflow-auto rounded-lg border border-border bg-card p-2" data-testid="dem-dividas">
        <span className="text-[10px] font-semibold">Dívidas vinculadas à atividade rural · 31/12/{r.ano}</span>
        {dividasErro && <span className="text-[10px] text-destructive">Não consegui ler os financiamentos.</span>}
        {dividas?.meus.length === 0 && <span className="text-[10px] text-muted-foreground">Nenhum contrato com este produtor como tomador.</span>}
        {/* ACERTO DO GATE (30/11): os contratos numa TABELA da régua — o nome corta com "…" e o inteiro no title; o saldo nunca corta */}
        {!!dividas?.meus.length && (
          <table className="w-full table-fixed border-separate border-spacing-0 text-[10px] tabular-nums" data-testid="dem-dividas-tabela">
            <colgroup><col /><col style={{ width: 104 }} /></colgroup>
            <tbody>
              {dividas.meus.map((c) => (
                <tr key={c.id} className="h-[19px]" data-testid="dem-divida">
                  <td className="truncate px-1" title={c.nome}>{c.nome}</td>
                  <td className="whitespace-nowrap px-1 text-right"><ValorOuTraco v={c.saldo} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {/* contrato sem tomador (a conta do contrato sem titular): não entra no total de ninguém — "—" com o porquê */}
        {!!dividas?.semTomador && (
          <div className="flex h-[19px] items-center justify-between gap-2 text-[10px] text-muted-foreground" data-testid="dem-divida-sem-tomador">
            <span className="min-w-0 flex-1 whitespace-nowrap">{dividas.semTomador} contrato(s) sem tomador</span>
            <span title="A conta do contrato não tem titular (Cadastros › Contas bancárias): não sei de quem é a dívida.">— ⓘ</span>
          </div>
        )}
        <div className="flex h-[20px] items-center justify-between text-[10px] font-semibold" data-testid="dem-dividas-total">
          <span>Total do produtor (tomador)</span>
          {dividas ? <ValorOuTraco v={dividas.total} testid="dem-dividas-total-valor" /> : <span className="text-muted-foreground">—</span>}
        </div>
      </div>
    </div>
  );
}

function DialogoDeReabrir({ aberto, onFechar, ano, onReabrir }: { aberto: boolean; onFechar: () => void; ano: number; onReabrir: (motivo: string) => Promise<string | null> }) {
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [gravando, setGravando] = useState(false);
  const curto = motivo.trim().length < 3;
  return (
    <Dialog open={aberto} onOpenChange={(v) => { if (!v) onFechar(); }}>
      <DialogContent className="w-[420px]" data-testid="livro-caixa-reabrir-modal">
        <DialogHeader><DialogTitle className="text-[12px]">Reabrir o exercício {ano}</DialogTitle></DialogHeader>
        <label className="text-[10px]" htmlFor="motivo-reabrir">Motivo (fica na trilha)</label>
        <Textarea id="motivo-reabrir" className="h-[64px] min-h-0 p-1 text-[10px]" value={motivo}
          onChange={(e) => { setMotivo(e.target.value); setErro(null); }} data-testid="livro-caixa-reabrir-motivo" />
        {/* a linha da recusa é reservada (nada pula) */}
        <span className="h-[14px] text-[10px] text-destructive" data-testid="livro-caixa-reabrir-erro">{erro ?? ''}</span>
        <DialogFooter>
          <Button size="sm" variant="outline" className="h-[22px] text-[10px]" onClick={onFechar}>Cancelar</Button>
          <Button size="sm" className="h-[22px] text-[10px]" disabled={curto || gravando} title={curto ? 'Diga por que o exercício vai ser reaberto.' : undefined}
            data-testid="livro-caixa-reabrir-confirmar"
            onClick={async () => { setGravando(true); const e = await onReabrir(motivo.trim()); setGravando(false); if (e) setErro(e); else onFechar(); }}>
            Reabrir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** P5 — a ENTREGA MANUAL (até o F3): o .txt que o contador entregou + o recibo + a data; sem os três, o botão diz por quê.
    Os arquivos vão ao armazenamento de documentos que já existe (fin-documentos, pasta do cliente) pela `entregarManual`. */
function DialogoDeEntrega({ aberto, onFechar, ano, onEntregar }: {
  aberto: boolean; onFechar: () => void; ano: number;
  onEntregar: (p: { txt: File; recibo: File; entregueEm: string; reciboNumero: string }) => Promise<string | null>;
}) {
  const [txt, setTxt] = useState<File | null>(null);
  const [recibo, setRecibo] = useState<File | null>(null);
  const [data, setData] = useState('');
  const [numero, setNumero] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [gravando, setGravando] = useState(false);
  const pode = podeEntregar({ txt, recibo, data });
  return (
    <Dialog open={aberto} onOpenChange={(v) => { if (!v) onFechar(); }}>
      {/* text-[10px] no modal: o "Close" (sr-only) do X da casa herda a fonte daqui — a régua compacta (D1, Chat 30/11 07:12) é 10 */}
      <DialogContent className="w-[460px] text-[10px]" data-testid="livro-caixa-entrega-modal">
        <DialogHeader><DialogTitle className="text-[12px]">Registrar a entrega do LCDPR {ano}</DialogTitle></DialogHeader>
        <span className="text-[10px] text-muted-foreground">Até o gerador do sistema (F3), suba o .txt que o contador entregou e o recibo da Receita.</span>
        <AreaDeArquivo regra={{ tipos: ['txt'] }} onArquivos={(a) => { setTxt(a[0] ?? null); setErro(null); }}
          convite="Clique ou arraste o .txt do LCDPR" conteudo={txt?.name} tituloDoConteudo={txt?.name} onRemover={txt ? () => setTxt(null) : undefined}
          testId="livro-caixa-entrega-txt" />
        <AreaDeArquivo regra={{ tipos: ['pdf', 'jpg', 'png'] }} onArquivos={(a) => { setRecibo(a[0] ?? null); setErro(null); }}
          convite="Clique ou arraste o recibo da entrega" conteudo={recibo?.name} tituloDoConteudo={recibo?.name} onRemover={recibo ? () => setRecibo(null) : undefined}
          testId="livro-caixa-entrega-recibo" />
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-0.5 text-[10px]">Data da entrega
            <DatePicker value={data} onChange={setData} className="h-[22px] text-[10px]" size="compact" />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]">Nº do recibo (opcional)
            <Input className="h-[22px] px-1 text-[10px]" value={numero} onChange={(e) => setNumero(e.target.value)}
              data-testid="livro-caixa-entrega-numero" />
          </label>
        </div>
        {/* a linha do porquê/recusa é reservada (nada pula) */}
        <span className="h-[14px] text-[10px] text-destructive" data-testid="livro-caixa-entrega-erro">{erro ?? ("porque" in pode ? pode.porque : '')}</span>
        <DialogFooter>
          <Button size="sm" variant="outline" className="h-[22px] text-[10px]" onClick={onFechar}>Cancelar</Button>
          <Button size="sm" className="h-[22px] text-[10px]" disabled={!pode.ok || gravando} title={"porque" in pode ? pode.porque : undefined}
            data-testid="livro-caixa-entrega-confirmar"
            onClick={async () => {
              if (!txt || !recibo) return;
              setGravando(true); const e = await onEntregar({ txt, recibo, entregueEm: data, reciboNumero: numero }); setGravando(false);
              if (e) setErro(e); else onFechar();
            }}>
            Registrar a entrega
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
