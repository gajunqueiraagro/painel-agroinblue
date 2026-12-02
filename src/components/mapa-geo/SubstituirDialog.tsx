/**
 * MAPA-SUBSTITUI-01 (mock v1 aprovado, Gabriel 01/12 15:44; regra das 15:22) — o polígono SEM VÍNCULO vira pasto/talhão NOVO "a partir de
 * <mês>" (o "+ Novo a partir de…") e, no "Substitui estes a partir de…", os antigos escolhidos ENCERRAM no mês anterior. O mesmo que o lote
 * da Sta. Luzia fez, na tela, para qualquer cliente. UM gravador: `fn_mapa_substituir` (lote 117650) — a prévia é ele com simular
 * (a trava de mês fechado e o "não depois do mês atual" são do banco, a recusa aparece aqui, nunca em toast).
 * ALTURA FIXA: os campos no topo; a lista dos antigos e o quadro mês × antes/depois rolam por dentro; motivo e rodapé sempre à vista.
 * ⚠ Diferença do mock (registrada no relatório): os campos "nome · uso · a partir de · substitui N" ficam no topo deste diálogo, não na
 *   barra do polígono (o popover do Classificar tem 300 px; na barra eles cortavam).
 */
import { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { CampoDoMes } from '@/components/mapa-geo/CampoDoMes';
import { supabase } from '@/integrations/supabase/client';
import { hojeLocal } from '@/lib/datas/hojeLocal';
import { TIPOS_USO_OPTIONS_AGRUPADAS } from '@/lib/pastos/tiposUso';
import { numHa2 } from '@/lib/mapa/areaNaValidacao';
import { linhasDoQuadro, mesBR, type MesDoQuadro } from '@/lib/mapa/substituir';
import { talhaoPeloNome } from '@/lib/mapa/destinoDoPoligono';

export type ModoDoNovo = 'novo' | 'substitui';
interface PastoDaLista { id: string; nome: string; ativo: boolean; tipo_uso?: string | null; areaHa?: number | null; data_fim?: string | null }

interface Props {
  modo: ModoDoNovo;
  geo: { id: string; nome: string; areaHa: number | null };
  pastos: readonly PastoDaLista[];
  aoFechar: () => void;
  aoGravou: () => void;
}

interface Previa { encerraEm: string | null; meses: MesDoQuadro[] }

const OPCOES_DE_USO = TIPOS_USO_OPTIONS_AGRUPADAS.flatMap(g => g.options.map(o => ({ value: o.value, label: o.label, grupo: g.label })));

function fraseDoErro(e: { code?: string; message?: string } | null): string {
  if (e?.code && ['P0001', '22023', '40001'].includes(e.code) && e.message) return e.message;
  if (e?.code === '42501') return 'Sem acesso: só a equipe AGROinBLUE grava no mapa.';
  return 'Não consegui conferir agora. Tente de novo.';
}

export function SubstituirDialog({ modo, geo, pastos, aoFechar, aoGravou }: Props) {
  const mesDeHoje = hojeLocal().slice(0, 7);
  const [nome, setNome] = useState(geo.nome);
  /* o uso nasce do nome quando ele diz ("Eucalipto", "SOJA 25/26": a mesma regra do Importar); senão, escolher */
  const [uso, setUso] = useState<string>(talhaoPeloNome(geo.nome) ?? '');
  const [mes, setMes] = useState<string | null>(mesDeHoje);
  const [escolhidos, setEscolhidos] = useState<Set<string>>(new Set());
  const [motivo, setMotivo] = useState('');
  const [previa, setPrevia] = useState<Previa | null>(null);
  const [recusa, setRecusa] = useState<string | null>(null);
  const [gravando, setGravando] = useState(false);

  const ativos = useMemo(() => pastos.filter(p => p.ativo && !p.data_fim).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')), [pastos]);
  const antigos = useMemo(() => [...escolhidos], [escolhidos]);
  const faltaParaPrever = !nome.trim() ? 'Digite o nome.' : !uso ? 'Escolha o uso.' : !mes ? 'Escolha o mês.'
    : modo === 'substitui' && antigos.length === 0 ? 'Escolha os que este desenho substitui.' : null;

  /* a prévia do banco a cada escolha completa; a leitura atrasada não escreve */
  useEffect(() => {
    let vivo = true;
    setPrevia(null); setRecusa(null);
    if (faltaParaPrever || !mes) return;
    const t = setTimeout(() => {
      void (supabase as any).rpc('fn_mapa_substituir', {
        p_geometria: geo.id, p_antigos: antigos, p_campos: { nome: nome.trim(), tipo_uso: uso }, p_mes: mes, p_motivo: 'prévia', p_simular: true,
      }).then(({ data, error }: { data: { encerra_em?: string | null; meses?: unknown } | null; error: { code?: string; message?: string } | null }) => {
        if (!vivo) return;
        if (error) { console.error('[substituir] prévia', error); setRecusa(fraseDoErro(error)); return; }
        setPrevia({ encerraEm: data?.encerra_em ?? null, meses: linhasDoQuadro(data?.meses, { mes, nomeNovo: nome.trim(), nAntigos: antigos.length }) });
      });
    }, 250);
    return () => { vivo = false; clearTimeout(t); };
  }, [geo.id, antigos, nome, uso, mes, faltaParaPrever]);

  const faltaParaGravar = faltaParaPrever ?? (recusa ? recusa : !previa ? 'Conferindo…'
    : modo === 'substitui' && motivo.trim().length < 3 ? 'Diga o motivo.' : null);

  const gravar = async () => {
    if (faltaParaGravar || gravando || !mes) return;
    setGravando(true);
    try {
      const { error } = await (supabase as any).rpc('fn_mapa_substituir', {
        p_geometria: geo.id, p_antigos: antigos, p_campos: { nome: nome.trim(), tipo_uso: uso }, p_mes: mes,
        p_motivo: motivo.trim() || null, p_simular: false,
      });
      if (error) { console.error('[substituir] gravar', error); setRecusa(fraseDoErro(error)); return; }
      aoGravou();
    } finally { setGravando(false); }
  };

  const alternar = (id: string) => setEscolhidos(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const titulo = modo === 'novo' ? `"${geo.nome}" vira pasto/talhão novo` : `"${geo.nome}" substitui ${antigos.length || '…'} a partir de ${mes ? mesBR(mes) : '…'}`;
  const anoDeHoje = Number(mesDeHoje.slice(0, 4));
  const anos = Array.from({ length: 6 }, (_, i) => anoDeHoje - 4 + i);

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !gravando) aoFechar(); }}>
      <DialogContent className="flex h-[min(560px,90vh)] max-w-lg flex-col [&>button]:hidden" data-testid="substituir-dialogo">
        <DialogHeader className="flex-none">
          <DialogTitle className="text-[13px]">{titulo}</DialogTitle>
          <DialogDescription className="text-[11px]">
            {modo === 'novo' ? 'Cria no cadastro com a área do mapa, em uso a partir do mês escolhido, e liga a este polígono.'
              : 'Os escolhidos encerram no mês anterior (último mês de uso); o novo nasce no mês escolhido. Nenhum mês tem os dois.'}
            {geo.areaHa != null && ` Área do mapa: ${numHa2(geo.areaHa)} ha.`}
          </DialogDescription>
        </DialogHeader>

        <div className="grid flex-none grid-cols-[1fr_190px] gap-x-2 gap-y-1 text-[11px]">
          <Input value={nome} onChange={ev => setNome(ev.target.value)} placeholder="Nome do pasto/talhão" className="h-[26px] text-[11px]" data-testid="substituir-nome" />
          <SearchableSelect dense semTodos value={uso} onValueChange={setUso} options={OPCOES_DE_USO} placeholder="Uso…" triggerClassName="h-[26px] min-h-0 py-0 text-[10.5px]" />
          <span className="self-center text-muted-foreground">A partir de (1º mês do novo):</span>
          <CampoDoMes valor={mes} onMudar={setMes} anos={anos} anoDeReferencia={anoDeHoje} testid="substituir-mes" />
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto" data-testid="substituir-corpo">
          {modo === 'substitui' && (
            <div>
              <p className="text-[11px] font-semibold">Substitui estes ({antigos.length} escolhidos):</p>
              <div className="max-h-[150px] overflow-y-auto rounded border border-border" data-testid="substituir-antigos">
                <table className="w-full table-fixed text-[10px]"><colgroup><col className="w-[22px]" /><col /><col className="w-[70px]" /><col className="w-[64px]" /></colgroup>
                  <tbody>
                    {ativos.map(p => (
                      <tr key={p.id} className="h-[19px] cursor-pointer" onClick={() => alternar(p.id)}>
                        <td className="pl-1.5" onClick={(ev) => ev.stopPropagation()}>
                          <Checkbox checked={escolhidos.has(p.id)} onCheckedChange={() => alternar(p.id)} data-testid={`substituir-antigo-${p.id}`} />
                        </td>
                        <td className="truncate" title={p.nome}>{p.nome}</td>
                        <td className="truncate text-muted-foreground" title={p.tipo_uso ?? ''}>{p.tipo_uso ?? ''}</td>
                        <td className="pr-1.5 text-right tabular-nums">{p.areaHa != null ? numHa2(p.areaHa) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {previa && (
            <>
              {previa.encerraEm && (
                <p className="text-[10.5px] text-muted-foreground">
                  Meses já FECHADOS não mudam: o mês fechado guarda os antigos. Para mudar um mês fechado, reabra pelo fechamento primeiro.
                </p>
              )}
              <table className="w-full table-fixed text-[10px] tabular-nums" data-testid="substituir-quadro">
                <colgroup><col className="w-[64px]" /><col /><col className="w-[72px]" /><col className="w-[72px]" /></colgroup>
                <thead className="sticky top-0 bg-background"><tr className="text-left text-muted-foreground">
                  <th className="font-medium">Mês</th><th className="font-medium">Fica no mapa do mês</th>
                  <th className="text-right font-medium">antes (ha)</th><th className="text-right font-medium">depois (ha)</th></tr></thead>
                <tbody>
                  {previa.meses.map(l => (
                    <tr key={l.anoMes} className="h-[18px]">
                      <td>{mesBR(l.anoMes)}</td>
                      <td className="truncate" title={l.texto}>{l.texto}</td>
                      <td className="text-right">{numHa2(l.antesHa)}</td>
                      <td className="text-right">{numHa2(l.depoisHa)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          {recusa && <p className="text-[11px] font-medium text-red-600" data-testid="substituir-recusa">{recusa}</p>}
        </div>

        <Input value={motivo} onChange={ev => setMotivo(ev.target.value)} placeholder={modo === 'substitui' ? 'Motivo (obrigatório)' : 'Motivo (opcional)'}
          className="h-7 flex-none text-[11px]" data-testid="substituir-motivo" />
        <DialogFooter className="flex-none items-center">
          {faltaParaGravar && <span className="mr-auto text-[10px] text-muted-foreground" data-testid="substituir-falta">{faltaParaGravar === recusa ? '' : faltaParaGravar}</span>}
          <Button variant="outline" size="sm" disabled={gravando} onClick={aoFechar}>Cancelar</Button>
          <Button size="sm" disabled={!!faltaParaGravar || gravando} onClick={() => void gravar()} data-testid="substituir-gravar">
            {gravando ? 'Gravando…' : 'Gravar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
