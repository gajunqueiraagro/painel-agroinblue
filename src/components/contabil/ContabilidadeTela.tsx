/**
 * CONTADOR-CONTATOS-01 (Gabriel 29/11 12:04, mock v1 aprovado) — Cadastros › Contabilidade: o ESCRITÓRIO de contabilidade do cliente (UM;
 * o `fiscal_contador` do fiscal/LCDPR, agora com tela; CNPJ opcional — D1) e os CONTATOS por ÁREA (Nome · Áreas · E-mail · Telefone/WhatsApp · ✎).
 * Quem usa as áreas: Declaração (Rebanho), Notas 90 dias (Fiscal), Folha (Folha), LCDPR (IR) — o "Enviar ao contador" de cada tela já
 * abre com o contato da área. Gravar = prévia (simular) e depois grava, com trilha; tirar um contato = inativo (nunca apaga).
 * A ficha do Produtor mostra o MESMO quadro (aba Contabilidade, só leitura + link para cá).
 */
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { BlocoFormulario, CorpoFormulario, GRADE_FORMULARIO, Rotulo, REGUA_CAMPO } from '@/components/ui/bloco-formulario';
import { QUADRO_REGUA, TD_REGUA, TD_REGUA_TEXTO, TH_REGUA } from '@/components/ui/regua-tabela';
import { useCliente } from '@/contexts/ClienteContext';
import { useContabilidade } from '@/hooks/useContabilidade';
import { foneParaLer, type AreaContabil, type ContatoContabil, type DadosContabil, type Escritorio } from '@/lib/contabil/contabil';
import type { ContabilApi } from '@/lib/contabil/contabilApi';
import { cn } from '@/lib/utils';

const camposDoEscritorio = (e: Escritorio | null): [string, string | null | undefined][] => [['Nome', e?.nome], ['CNPJ', e?.documento], ['CRC', e?.crc],
  ['E-mail geral', e?.email], ['Telefone', e ? foneParaLer(e.fone) : null], ['Cidade', e?.cidade ? `${e.cidade}${e.uf ? ` / ${e.uf}` : ''}` : e?.uf]];

export function ContabilidadeTela({ api }: { api?: ContabilApi }) {
  const { clienteAtual } = useCliente();
  return <Contabilidade clienteId={clienteAtual?.id ?? null} clienteNome={clienteAtual?.nome ?? ''} api={api} />;
}

export function Contabilidade({ clienteId, clienteNome, api }: { clienteId: string | null; clienteNome: string; api?: ContabilApi }) {
  const c = useContabilidade(clienteId, api);
  const [editarEscritorio, setEditarEscritorio] = useState(false);
  const [contato, setContato] = useState<ContatoContabil | 'novo' | null>(null);
  if (!clienteId) return <p className="p-4 text-[11px] text-muted-foreground">Escolha o cliente.</p>;
  return (
    <div className="flex h-full min-h-0 flex-col gap-2 p-2" data-testid="contabilidade">
      <div className="flex h-[40px] shrink-0 items-center gap-3 rounded-lg bg-primary px-3 text-primary-foreground">
        <span className="text-[13px] font-semibold">Contabilidade</span>
        <span className="min-w-0 flex-1 truncate text-[10px] opacity-80" title={clienteNome}>{clienteNome} · um escritório por cliente · serve à Declaração, às Notas, à Folha e ao LCDPR</span>
      </div>
      {c.erro ? <p className="text-[11px] text-destructive" data-testid="contabilidade-erro">{c.erro}</p>
        : !c.dados ? <p className="text-[11px] text-muted-foreground">Carregando…</p>
        : <QuadroDaContabilidade dados={c.dados} aoEditarEscritorio={() => setEditarEscritorio(true)} aoContato={setContato} />}
      {c.dados && (
        <>
          <EscritorioDialog aberto={editarEscritorio} atual={c.dados.escritorio} ocupado={c.ocupado} aoFechar={() => setEditarEscritorio(false)}
            aoGravar={(d) => c.gravarEscritorio(d)} />
          <ContatoDialog contato={contato} areas={c.dados.areas} ocupado={c.ocupado} aoFechar={() => setContato(null)}
            aoGravar={(id, d) => c.gravarContato(id, d)} />
        </>
      )}
    </div>
  );
}

/** O quadro (a tela e a aba do Produtor): escritório + contatos. Sem `aoEditarEscritorio`/`aoContato` = só leitura. */
export function QuadroDaContabilidade({ dados, aoEditarEscritorio, aoContato, link }: {
  dados: DadosContabil; aoEditarEscritorio?: () => void; aoContato?: (c: ContatoContabil | 'novo') => void; link?: ReactNode;
}) {
  const e = dados.escritorio;
  const rotulo = (cod: string) => dados.areas.find((a) => a.codigo === cod)?.rotulo ?? cod;
  const inativos = dados.contatos.filter((x) => !x.ativo).length;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <BlocoFormulario titulo="Escritório" dica={e ? undefined : 'nenhum escritório cadastrado'} testId="contabilidade-escritorio"
        acao={aoEditarEscritorio ? <button type="button" className="text-[10px] font-medium text-primary hover:underline" onClick={aoEditarEscritorio}
          data-testid="contabilidade-editar-escritorio">{e ? '✎ Editar' : '+ Cadastrar'}</button> : link}>
        {/* fora de tabela nada termina em "…" (REGRA DE CORTE): 3 colunas × 2 linhas; o valor longo QUEBRA (2 linhas reservadas) */}
        <div className={cn(GRADE_FORMULARIO, 'grid-cols-[minmax(0,1.6fr)_minmax(0,1.2fr)_minmax(0,1fr)]')}>
          {camposDoEscritorio(e).map(([r, v]) => (
            <div key={r} className="min-w-0"><Rotulo texto={r} />
              <p className="h-[26px] overflow-hidden break-words text-[11px] leading-[13px]" title={v ?? undefined}>{v && v !== '—' ? v : <span className="text-muted-foreground">—</span>}</p></div>
          ))}
        </div>
      </BlocoFormulario>
      <div className={cn(QUADRO_REGUA, 'flex-1')} data-testid="contabilidade-contatos">
        <div className="flex h-[28px] shrink-0 items-center gap-2 px-2.5">
          <span className="text-[11px] font-semibold">Contatos por área</span>
          <span className="min-w-0 flex-1 truncate text-[10px] text-muted-foreground">
            {inativos ? `${inativos} inativo${inativos === 1 ? '' : 's'} (o histórico de envios continua dizendo para quem foi)` : 'cada envio já abre com o contato da área da tela'}
          </span>
          {aoContato && <Button size="sm" className="h-[22px] px-2 text-[10px]" onClick={() => aoContato('novo')} data-testid="contabilidade-novo-contato">+ Contato</Button>}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <table className="w-full table-fixed border-collapse">
            <colgroup><col style={{ width: 150 }} /><col /><col style={{ width: 220 }} /><col style={{ width: 120 }} /><col style={{ width: 24 }} /></colgroup>
            <thead className="sticky top-0 z-10 bg-primary"><tr>
              <th className={cn(TH_REGUA, 'text-left')}>Nome</th><th className={cn(TH_REGUA, 'text-left')}>Áreas</th>
              <th className={cn(TH_REGUA, 'text-left')}>E-mail</th><th className={cn(TH_REGUA, 'text-left')}>Telefone / WhatsApp</th><th className={TH_REGUA} />
            </tr></thead>
            <tbody>
              {dados.contatos.length === 0 && <tr><td colSpan={5} className={cn(TD_REGUA, 'h-[24px] text-muted-foreground')}>Nenhum contato. {aoContato ? 'Use “+ Contato”.' : ''}</td></tr>}
              {dados.contatos.map((x) => (
                <tr key={x.id} className={cn('border-b border-border/40', !x.ativo && 'text-muted-foreground')} data-testid="contabilidade-contato">
                  <td className={TD_REGUA_TEXTO} title={x.ativo ? x.nome : `${x.nome} (inativo)`}>{x.nome}{x.ativo ? '' : ' · inativo'}</td>
                  {/* em tabela: o texto numa linha com "…" e as áreas inteiras no title (chip cortado seco reprova) */}
                  <td className={TD_REGUA_TEXTO} title={x.areas.map(rotulo).join(' · ')} data-testid="contabilidade-areas">{x.areas.map(rotulo).join(' · ') || '—'}</td>
                  <td className={TD_REGUA_TEXTO} title={x.email ?? 'sem e-mail: não entra no envio'}>{x.email ?? <span className="italic text-muted-foreground">— sem e-mail</span>}</td>
                  <td className={cn(TD_REGUA, 'whitespace-nowrap tabular-nums')}>{foneParaLer(x.fone)}</td>
                  <td className={cn(TD_REGUA, 'text-center')}>{aoContato && (
                    <button type="button" className="text-muted-foreground hover:text-primary" title={`editar ${x.nome}`} onClick={() => aoContato(x)}
                      data-testid="contabilidade-editar-contato">✎</button>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function EscritorioDialog({ aberto, atual, ocupado, aoFechar, aoGravar }: {
  aberto: boolean; atual: Escritorio | null; ocupado: boolean; aoFechar: () => void; aoGravar: (d: Record<string, string>) => Promise<string | null>;
}) {
  const vazio = { nome: '', documento: '', crc: '', email: '', fone: '', cidade: '', uf: '' };
  const [f, setF] = useState(vazio);
  const [frase, setFrase] = useState<string | null>(null);
  const [aberta, setAberta] = useState(false);
  if (aberto && !aberta) {
    setAberta(true); setFrase(null);
    setF(atual ? { nome: atual.nome, documento: atual.documento ?? '', crc: atual.crc ?? '', email: atual.email ?? '', fone: atual.fone ?? '', cidade: atual.cidade ?? '', uf: atual.uf ?? '' } : vazio);
  }
  if (!aberto && aberta) setAberta(false);
  const campo = (k: keyof typeof vazio, r: string, extra?: string) => (
    <div className="min-w-0"><Rotulo texto={r} obrig={k === 'nome'} />
      <Input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={cn(REGUA_CAMPO, extra)} data-testid={`escritorio-${k}`} /></div>
  );
  return (
    <Dialog open={aberto} onOpenChange={(o) => { if (!o) aoFechar(); }}>
      <DialogContent className="w-[600px] max-w-[95vw] gap-0 p-0 [&>button.absolute]:hidden" data-testid="modal-escritorio" aria-describedby={undefined}>
        <div className="flex h-[40px] items-center bg-primary px-3.5 text-primary-foreground"><DialogTitle className="text-[12.5px] font-semibold">Escritório de contabilidade</DialogTitle></div>
        <CorpoFormulario>
          <BlocoFormulario titulo="Dados" dica="o CNPJ é opcional (o LCDPR avisa quando faltar)">
            <div className={cn(GRADE_FORMULARIO, 'grid-cols-[minmax(0,1fr)_150px_100px]')}>{campo('nome', 'Nome')}{campo('documento', 'CNPJ', 'tabular-nums')}{campo('crc', 'CRC')}</div>
            <div className={cn(GRADE_FORMULARIO, 'mt-1 grid-cols-[minmax(0,1fr)_130px_minmax(0,0.8fr)_50px]')}>{campo('email', 'E-mail geral')}{campo('fone', 'Telefone', 'tabular-nums')}{campo('cidade', 'Cidade')}{campo('uf', 'UF')}</div>
          </BlocoFormulario>
        </CorpoFormulario>
        <div className="flex h-[46px] items-center gap-2 border-t px-3.5">
          <span className="min-w-0 flex-1 truncate text-[10px] text-destructive" title={frase ?? undefined} data-testid="escritorio-frase">{frase ?? ''}</span>
          <Button variant="outline" size="sm" onClick={aoFechar}>Cancelar</Button>
          <Button size="sm" disabled={ocupado || !f.nome.trim()} title={!f.nome.trim() ? 'informe o nome' : undefined} data-testid="escritorio-salvar"
            onClick={() => { void aoGravar(f).then((fr) => { if (fr) setFrase(fr); else aoFechar(); }); }}>Salvar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ContatoDialog({ contato, areas, ocupado, aoFechar, aoGravar }: {
  contato: ContatoContabil | 'novo' | null; areas: AreaContabil[]; ocupado: boolean; aoFechar: () => void;
  aoGravar: (id: string | null, d: Record<string, unknown>) => Promise<string | null>;
}) {
  const [f, setF] = useState<{ nome: string; email: string; fone: string; areas: string[] }>({ nome: '', email: '', fone: '', areas: [] });
  const [frase, setFrase] = useState<string | null>(null);
  const [de, setDe] = useState<ContatoContabil | 'novo' | null>(null);
  if (contato !== de) {
    setDe(contato); setFrase(null);
    if (contato && contato !== 'novo') setF({ nome: contato.nome, email: contato.email ?? '', fone: contato.fone ?? '', areas: contato.areas });
    else setF({ nome: '', email: '', fone: '', areas: [] });
  }
  const id = contato && contato !== 'novo' ? contato.id : null;
  const ativo = contato && contato !== 'novo' ? contato.ativo : true;
  const gravar = (extra: Record<string, unknown> = {}) => { void aoGravar(id, { ...f, ativo, ...extra }).then((fr) => { if (fr) setFrase(fr); else aoFechar(); }); };
  const alterna = (cod: string) => setF({ ...f, areas: f.areas.includes(cod) ? f.areas.filter((a) => a !== cod) : [...f.areas, cod] });
  return (
    <Dialog open={contato !== null} onOpenChange={(o) => { if (!o) aoFechar(); }}>
      <DialogContent className="w-[560px] max-w-[95vw] gap-0 p-0 [&>button.absolute]:hidden" data-testid="modal-contato" aria-describedby={undefined}>
        <div className="flex h-[40px] items-center bg-primary px-3.5 text-primary-foreground">
          <DialogTitle className="text-[12.5px] font-semibold">{id ? `Contato — ${f.nome || '…'}` : 'Novo contato'}{ativo ? '' : ' (inativo)'}</DialogTitle>
        </div>
        <CorpoFormulario>
          <BlocoFormulario titulo="Contato">
            <div className={cn(GRADE_FORMULARIO, 'grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)_130px]')}>
              <div className="min-w-0"><Rotulo texto="Nome" obrig /><Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} className={REGUA_CAMPO} data-testid="contato-nome" /></div>
              <div className="min-w-0"><Rotulo texto="E-mail" /><Input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={REGUA_CAMPO} data-testid="contato-email" /></div>
              <div className="min-w-0"><Rotulo texto="Telefone / WhatsApp" /><Input value={f.fone} onChange={(e) => setF({ ...f, fone: e.target.value })} className={cn(REGUA_CAMPO, 'tabular-nums')} data-testid="contato-fone" /></div>
            </div>
          </BlocoFormulario>
          <BlocoFormulario titulo="Áreas" dica="pode ter várias; o envio de cada tela abre com quem tem a área dela">
            <div className="flex flex-wrap gap-1" data-testid="contato-areas">
              {areas.filter((a) => a.ativo || f.areas.includes(a.codigo)).map((a) => {
                const sel = f.areas.includes(a.codigo);
                return (
                  <button key={a.codigo} type="button" onClick={() => alterna(a.codigo)} aria-pressed={sel} data-testid={`contato-area-${a.codigo}`}
                    className={cn('h-[22px] rounded-full border px-2.5 text-[10px]', sel ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted')}>
                    {a.rotulo}
                  </button>
                );
              })}
            </div>
          </BlocoFormulario>
        </CorpoFormulario>
        <div className="flex h-[46px] items-center gap-2 border-t px-3.5">
          <span className="min-w-0 flex-1 truncate text-[10px] text-destructive" title={frase ?? undefined} data-testid="contato-frase">{frase ?? ''}</span>
          {id && (
            <Button variant="outline" size="sm" disabled={ocupado} onClick={() => gravar({ ativo: !ativo })} data-testid="contato-ativo"
              title={ativo ? 'tira dos envios; nunca apaga' : 'volta a valer nos envios'}>{ativo ? 'Inativar' : 'Reativar'}</Button>
          )}
          <Button variant="outline" size="sm" onClick={aoFechar}>Cancelar</Button>
          <Button size="sm" disabled={ocupado || !f.nome.trim()} title={!f.nome.trim() ? 'informe o nome' : undefined} onClick={() => gravar()} data-testid="contato-salvar">Salvar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
