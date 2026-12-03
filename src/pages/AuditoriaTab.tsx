/**
 * AUDITORIA-CENTRAL-01 (mock v1 aprovado, Gabriel 17:35) — a CENTRAL DE AUDITORIA: quem fez o quê, quando (nada se apaga). Tabela compacta
 * (RÉGUA DO CPR, hotfix Gabriel 14:43: título 14 · filtros 24/10 · cabeçalho 9,5 · texto 10 · data 9 · linha 24; cabeçalho e rodapé presos; só o corpo rola; o quadro tem altura até o fim da janela) com Data · Hora · Usuário · Ação · Tela ·
 * O quê · O que mudou, em português (`src/lib/auditoria/central.ts`, o MESMO dicionário da aba Auditoria do lançamento). Filtros: período ·
 * usuário · ação · tela (no banco) e a busca pelo registro (na página carregada). Clique na linha = o detalhe (Campo · Antes · Depois; o técnico
 * recolhido; "Abrir o lançamento"). Substitui a lista antiga de cards ("EDITOU · financeiro · —").
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useCliente } from '@/contexts/ClienteContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TITULO_MODAL } from '@/components/ui/regua-fontes';
import { useAlturaAteOFim } from '@/hooks/useAlturaAteOFim';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { SELO_DA_ACAO, dataDaLinha, horaDaLinha } from '@/lib/auditoria/linhasDaTrilha';
import {
  agruparDaCentral, eventoDaCentral, linhaCasaNaBusca, type EventoDaCentral, type LinhaDaCentral, type LinhaDoAuditLog, tabelasDaTela, TELAS_DO_FILTRO,
} from '@/lib/auditoria/central';

/** o teto da janela lida (os mais recentes do período); acima dele o rodapé diz "os N mais recentes de M" */
export const TETO_DA_CENTRAL = 2000;
const TODOS = '__all__';
const ACOES_DO_FILTRO = [
  { value: 'criou', label: 'Criou' }, { value: 'editou', label: 'Editou' }, { value: 'cancelou', label: 'Cancelou' }, { value: 'conciliou', label: 'Conciliou' },
];
const COLS: readonly number[] = [74, 40, 124, 70, 96];
const COL_MUDOU = 300;

const menosDias = (iso: string, dias: number) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() - dias); return d.toISOString().slice(0, 10); };
const emLotes = <T,>(xs: readonly T[], n: number): T[][] => { const out: T[][] = []; for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n)); return out; };
const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);
const juntos = (l: LinhaDoAuditLog): Record<string, unknown> => ({
  ...(l.dados_anteriores && typeof l.dados_anteriores === 'object' ? Object.fromEntries(Object.entries(l.dados_anteriores)) : {}),
  ...(l.dados_novos && typeof l.dados_novos === 'object' ? Object.fromEntries(Object.entries(l.dados_novos)) : {}),
});

export function AuditoriaTab() {
  const { clienteAtual } = useCliente();
  const clienteId = clienteAtual?.id ?? null;
  const [, setSearchParams] = useSearchParams();
  const hoje = hojeLocal();
  const [de, setDe] = useState(() => menosDias(hoje, 6));
  const [ate, setAte] = useState(hoje);
  const [usuario, setUsuario] = useState(TODOS);
  const [acao, setAcao] = useState(TODOS);
  const [tela, setTela] = useState(TODOS);
  const [busca, setBusca] = useState('');
  const [eventos, setEventos] = useState<EventoDaCentral[] | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [usuarios, setUsuarios] = useState<{ value: string; label: string }[]>([]);
  const [aberta, setAberta] = useState<LinhaDaCentral | null>(null);
  const pedido = useRef(0);
  const quadro = useAlturaAteOFim();

  /* os usuários do cliente (o filtro) */
  useEffect(() => {
    if (!clienteId) return;
    let vivo = true;
    void (async () => {
      const { data } = await (supabase as any).from('cliente_membros').select('user_id').eq('cliente_id', clienteId).eq('ativo', true);
      const ids = (Array.isArray(data) ? data : []).map((m: { user_id: unknown }) => texto(m.user_id)).filter((x: string | null): x is string => x !== null);
      if (!ids.length) { if (vivo) setUsuarios([]); return; }
      const { data: perfis } = await supabase.from('profiles').select('user_id, nome').in('user_id', ids);
      if (!vivo) return;
      setUsuarios((perfis ?? []).map((p) => ({ value: p.user_id, label: p.nome || 'Sem nome' })).sort((a, b) => a.label.localeCompare(b.label, 'pt-BR')));
    })();
    return () => { vivo = false; };
  }, [clienteId]);

  const carregar = useCallback(async () => {
    if (!clienteId) return;
    const meu = ++pedido.current;
    setEventos(null); setFalhou(false);
    try {
      let q = (supabase as any).from('audit_log')
        .select('id, created_at, usuario_id, modulo, acao, tabela_origem, registro_id, resumo, dados_anteriores, dados_novos', { count: 'exact' })
        .eq('cliente_id', clienteId).gte('created_at', `${de}T00:00:00`).lte('created_at', `${ate}T23:59:59.999`)
        .order('created_at', { ascending: false }).limit(TETO_DA_CENTRAL);
      if (usuario !== TODOS) q = q.eq('usuario_id', usuario);
      if (tela !== TODOS) q = q.in('tabela_origem', tabelasDaTela(tela));
      if (acao === 'conciliou') q = q.eq('tabela_origem', 'conciliacao_bancaria_itens').eq('acao', 'criou');
      else if (acao !== TODOS) q = q.eq('acao', acao);
      const { data, error, count } = await q;
      if (error) throw error;
      const linhas: LinhaDoAuditLog[] = Array.isArray(data) ? data : [];
      /* o que a página precisa para dizer o registro em português: os lançamentos (do documento, do vínculo, da conciliação), os fornecedores e os nomes */
      const idsLanc = new Set<string>(); const idsForn = new Set<string>(); const idsUser = new Set<string>();
      for (const l of linhas) {
        if (l.usuario_id) idsUser.add(l.usuario_id);
        const p = juntos(l);
        const lanc = texto(p.lancamento_id); if (lanc) idsLanc.add(lanc);
        const forn = texto(p.favorecido_id); if (forn) idsForn.add(forn);
      }
      const lancs = new Map<string, { descricao: string | null; valor: number | null; favorecidoId: string | null }>();
      for (const lote of emLotes([...idsLanc], 200)) {
        const { data: ls } = await (supabase as any).from('financeiro_lancamentos_v2').select('id, descricao, valor, favorecido_id').eq('cliente_id', clienteId).in('id', lote);
        for (const x of Array.isArray(ls) ? ls : []) {
          const v = Number(x.valor);
          lancs.set(x.id, { descricao: texto(x.descricao), valor: x.valor !== null && Number.isFinite(v) ? v : null, favorecidoId: texto(x.favorecido_id) });
          if (texto(x.favorecido_id)) idsForn.add(x.favorecido_id);
        }
      }
      const forns = new Map<string, string>();
      for (const lote of emLotes([...idsForn], 200)) {
        const { data: fs } = await (supabase as any).from('financeiro_fornecedores').select('id, nome').eq('cliente_id', clienteId).in('id', lote);
        for (const f of Array.isArray(fs) ? fs : []) if (texto(f.nome)) forns.set(f.id, f.nome);
      }
      const nomes = new Map<string, string>(usuarios.map((u) => [u.value, u.label]));
      const faltam = [...idsUser].filter((id) => !nomes.has(id));
      if (faltam.length) {
        const { data: ps } = await supabase.from('profiles').select('user_id, nome').in('user_id', faltam);
        for (const p of ps ?? []) if (p.nome) nomes.set(p.user_id, p.nome);
      }
      if (meu !== pedido.current) return;
      const ctx = {
        autor: (id: string | null) => (id ? nomes.get(id) ?? 'Usuário' : 'Sistema'),
        lancamento: (id: string) => lancs.get(id), fornecedor: (id: string) => forns.get(id),
        catalogos: { fornecedor: (id: string) => forns.get(id) },
      };
      setEventos(linhas.map((l) => eventoDaCentral(l, ctx)).filter((e): e is EventoDaCentral => e !== null));
      setTotal(typeof count === 'number' ? count : linhas.length);
    } catch (e) {
      console.error('[Central de Auditoria] leitura falhou', e);
      if (meu === pedido.current) { setFalhou(true); setEventos([]); setTotal(null); }
    }
  }, [clienteId, de, ate, usuario, acao, tela, usuarios]);

  useEffect(() => { void carregar(); }, [carregar]);

  const linhas = useMemo(() => (eventos ? agruparDaCentral(eventos).filter((l) => linhaCasaNaBusca(l, busca)) : null), [eventos, busca]);
  const eventosNaTela = linhas ? linhas.reduce((s, l) => s + l.eventos, 0) : 0;

  const abrirLancamento = (id: string) => {
    setAberta(null);
    setSearchParams((p) => { const n = new URLSearchParams(p); n.set('flancId', id); return n; });
  };

  return (
    <div className="flex min-h-0 flex-col gap-2 p-2 text-[10px]" data-testid="central-auditoria">
      <div className="flex h-[26px] flex-none items-baseline gap-2">
        <h2 className="text-[14px] font-semibold">Central de Auditoria</h2>
        <span className="text-[10px] text-muted-foreground">quem fez o quê, quando — nada se apaga</span>
      </div>
      {/* os filtros: período · usuário · ação · tela · busca (lugares fixos; nada se desloca) */}
      <div className="flex h-[24px] flex-none items-center gap-2" data-testid="central-filtros">
        <span className="flex-none text-muted-foreground">Período</span>
        <DatePicker value={de} onChange={(v) => { if (v) setDe(v); }} size="compact" className="h-[24px] w-[104px] flex-none text-[10px]" data-testid="central-de" />
        <span className="flex-none text-muted-foreground">a</span>
        <DatePicker value={ate} onChange={(v) => { if (v) setAte(v); }} size="compact" className="h-[24px] w-[104px] flex-none text-[10px]" data-testid="central-ate" />
        <div className="w-[150px] flex-none" data-testid="central-usuario">
          <SearchableSelect value={usuario} onValueChange={setUsuario} options={usuarios} allLabel="Usuário: todos" allValue={TODOS} dense triggerClassName="h-[24px] min-h-0 py-0 text-[10px]" placeholder="Buscar usuário…" />
        </div>
        <div className="w-[130px] flex-none" data-testid="central-acao">
          <SearchableSelect value={acao} onValueChange={setAcao} options={ACOES_DO_FILTRO} allLabel="Ação: todas" allValue={TODOS} dense triggerClassName="h-[24px] min-h-0 py-0 text-[10px]" placeholder="Buscar ação…" />
        </div>
        <div className="w-[150px] flex-none" data-testid="central-tela">
          <SearchableSelect value={tela} onValueChange={setTela} options={TELAS_DO_FILTRO.map((t) => ({ value: t, label: t }))} allLabel="Tela: todas" allValue={TODOS} dense triggerClassName="h-[24px] min-h-0 py-0 text-[10px]" placeholder="Buscar tela…" />
        </div>
        <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar no registro: lançamento, fornecedor, NF, valor…"
          className="h-[24px] min-w-0 flex-1 text-[10px]" data-testid="central-busca" />
      </div>

      <div ref={quadro.ref} style={{ height: quadro.altura }} className="flex min-h-0 flex-col overflow-hidden rounded-md border border-border bg-card" data-testid="central-quadro">
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full table-fixed border-collapse">
            <colgroup>{COLS.map((w, i) => <col key={i} style={{ width: w }} />)}<col /><col style={{ width: COL_MUDOU }} /></colgroup>
            <thead className="sticky top-0 z-10 bg-primary"><tr className="h-[22px] bg-primary text-left text-[9.5px] font-medium text-primary-foreground">
              <th className="px-1.5">Data</th><th className="px-1.5">Hora</th><th className="px-1.5">Usuário</th><th className="px-1.5">Ação</th>
              <th className="px-1.5">Tela</th><th className="px-1.5">O quê</th><th className="px-1.5">O que mudou</th></tr></thead>
            <tbody>
              {linhas === null && <tr><td colSpan={7} className="h-[24px] px-2 text-muted-foreground">Lendo a trilha…</td></tr>}
              {falhou && <tr><td colSpan={7} className="h-[24px] px-2 text-[#b42318]" data-testid="central-falhou">Não consegui ler a trilha. <button type="button" className="underline" onClick={() => void carregar()}>Tentar de novo</button></td></tr>}
              {linhas !== null && !falhou && linhas.length === 0 && <tr><td colSpan={7} className="h-[24px] px-2 text-muted-foreground" data-testid="central-vazio">Nenhum evento no período com estes filtros.</td></tr>}
              {linhas?.map((l) => {
                const selo = SELO_DA_ACAO[l.acao];
                return (
                  <tr key={l.chave} className="h-[24px] cursor-pointer hover:bg-muted/50 [&>td]:shadow-[inset_0_-1px_0_hsl(var(--border))]" onClick={() => setAberta(l)} data-testid="central-linha" data-acao={l.acao}>
                    <td className="whitespace-nowrap px-1.5 text-[9px] tabular-nums text-muted-foreground" data-celula-data="">{dataDaLinha(l.quando)}</td>
                    <td className="whitespace-nowrap px-1.5 text-[9px] tabular-nums text-muted-foreground">{horaDaLinha(l.quando)}</td>
                    <td className="truncate px-1.5" title={l.autor}>{l.autor}</td>
                    <td className="px-1.5"><span className={`inline-block h-4 whitespace-nowrap rounded-[3px] px-1.5 text-[9.5px] font-bold leading-4 ${selo.classe}`}>{selo.rotulo}</span></td>
                    <td className="truncate px-1.5 text-muted-foreground" title={l.tela}>{l.tela}</td>
                    <td className="truncate px-1.5" title={l.oQue} data-testid="central-oque">{l.oQue}</td>
                    <td className="px-1.5" data-testid="central-mudou">
                      <span className="flex min-w-0 items-center gap-1">
                        {l.eventos > 1 && <span className="flex-none text-[9px] tabular-nums text-muted-foreground" title={`${l.eventos} eventos do mesmo registro no mesmo minuto`}>{l.eventos}</span>}
                        <span className="min-w-0 truncate" title={l.mudou}>{l.mudou}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex h-[23px] flex-none items-center gap-3 bg-primary px-2 text-[10px] tabular-nums text-primary-foreground" data-testid="central-rodape">
          <span>{linhas === null ? '—' : `${eventosNaTela.toLocaleString('pt-BR')} ${eventosNaTela === 1 ? 'evento' : 'eventos'} no período (os do mesmo registro e minuto numa linha)${total !== null && total > TETO_DA_CENTRAL ? ` · os ${TETO_DA_CENTRAL.toLocaleString('pt-BR')} mais recentes de ${total.toLocaleString('pt-BR')}` : ''}`}</span>
          <span className="flex-1" />
          <span className="opacity-80">clique numa linha para o detalhe</span>
        </div>
      </div>

      <DetalheDaCentral linha={aberta} onFechar={() => setAberta(null)} onAbrirLancamento={abrirLancamento} />
    </div>
  );
}

/** o DETALHE: a frase grande, quando · quem · tela, o registro; Campo · Antes · Depois; o técnico recolhido; Fechar · Abrir o lançamento */
export function DetalheDaCentral({ linha, onFechar, onAbrirLancamento }: { linha: LinhaDaCentral | null; onFechar: () => void; onAbrirLancamento: (id: string) => void }) {
  const [tecnico, setTecnico] = useState(false);
  useEffect(() => { setTecnico(false); }, [linha]);
  const meta = linha ? `${dataDaLinha(linha.quando)} ${horaDaLinha(linha.quando)} · ${linha.autor} · ${linha.tela} — ${linha.oQue}` : '';
  return (
    <Dialog open={linha !== null} onOpenChange={(v) => { if (!v) onFechar(); }}>
      <DialogContent className="flex h-[440px] max-w-[640px] flex-col gap-2 text-[10px]" data-testid="central-detalhe">
        <DialogHeader>
          <DialogTitle className={`${TITULO_MODAL} break-words`}>{linha?.mudou ?? ''}</DialogTitle>
          <DialogDescription className="break-words text-[10px]">{meta}</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-auto rounded-md border">
          <table className="w-full table-fixed border-collapse">
            <colgroup><col style={{ width: 150 }} /><col /><col /></colgroup>
            <thead className="sticky top-0 bg-primary"><tr className="h-[22px] bg-primary text-left text-[9.5px] font-medium text-primary-foreground">
              <th className="px-1.5">Campo</th><th className="px-1.5">Antes</th><th className="px-1.5">Depois</th></tr></thead>
            <tbody>
              {linha && linha.campos.length === 0 && <tr><td colSpan={3} className="h-[24px] px-1.5 text-muted-foreground">Sem campo de gente mudado (o resto está no detalhe técnico).</td></tr>}
              {linha?.campos.map((c, i) => (
                <tr key={`${c.campo}-${i}`} className="h-[24px] [&>td]:shadow-[inset_0_-1px_0_hsl(var(--border))]" data-testid="central-detalhe-campo">
                  <td className="truncate px-1.5 text-muted-foreground" title={c.campo}>{c.campo}</td>
                  <td className="truncate px-1.5 text-muted-foreground" title={c.antes}>{c.antes}</td>
                  <td className="truncate px-1.5 font-semibold text-[#1e7a4e]" title={c.depois}>{c.depois}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {tecnico && linha && (
            <pre className="whitespace-pre-wrap break-all border-t px-1.5 py-1 text-[9.5px] text-muted-foreground" data-testid="central-tecnico">
              {linha.tecnico.map((t) => `${t.rotulo}: ${typeof t.valor === 'string' ? t.valor : JSON.stringify(t.valor)}`).join('\n')}
            </pre>
          )}
        </div>
        <div className="flex h-[26px] flex-none items-center gap-2">
          <button type="button" className="text-[10px] text-muted-foreground underline-offset-2 hover:underline" onClick={() => setTecnico((v) => !v)} data-testid="central-ver-tecnico">
            {tecnico ? '▾ Detalhe técnico' : `▸ Detalhe técnico (${linha?.eventos ?? 0} ${linha?.eventos === 1 ? 'evento' : 'eventos'}) — recolhido`}
          </button>
          <span className="flex-1" />
          <Button size="sm" variant="ghost" className="h-[22px] text-[9.5px]" onClick={onFechar}>Fechar</Button>
          <Button size="sm" className="h-[22px] w-[140px] text-[9.5px]" disabled={!linha?.lancamentoId}
            title={linha?.lancamentoId ? '' : 'Este evento não é de um lançamento.'}
            onClick={() => { if (linha?.lancamentoId) onAbrirLancamento(linha.lancamentoId); }} data-testid="central-abrir-lancamento">Abrir o lançamento</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
