/**
 * MAPA-APAGAR-POLIGONO-01 (mock v1 aprovado, Gabriel 01/12 13:36) — o Apagar de um polígono LIGADO a pasto com os caminhos no próprio
 * diálogo (Florindo › São Judas: o import criou o PASTO "RESERVA" para a reserva legal; o "fica com…" vinha vazio e o Apagar travava):
 *   · Não apagar — é ÁREA da fazenda: o polígono vira o tipo escolhido e o pasto criado por engano é INATIVADO;
 *   · Apagar o polígono e inativar o pasto;
 *   · Apagar só o polígono: o pasto fica no cadastro SEM MAPA;
 *   · Outro polígono fica com o pasto — SÓ quando existe outro polígono sem pasto (o caminho de antes, pela prévia da barra).
 * Inativar só vale para o pasto SEM histórico (mês fechado, movimentação, vínculo): o banco diz por quê (`fn_mapa_apagar_poligono` simular)
 * e os dois caminhos ficam desligados com a frase. Tudo pelo `fn_mapa_apagar_poligono` (lote 117650): motivo, trilha, desfazer do polígono.
 * ALTURA FIXA (a família de diálogos do Unir/Apagar): o corpo rola por dentro, o rodapé fica à vista.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { opcoesDeTipoDeArea } from '@/lib/mapa/tiposDeArea';
import { numHa2 } from '@/lib/mapa/areaNaValidacao';

export type CaminhoDoApagar = 'reclassificar' | 'inativar' | 'so_poligono' | 'fica_com';
export interface PreviaDoApagar { podeInativar: boolean; frase: string | null }

interface Props {
  nome: string;
  pastoNome: string;
  pastoAreaHa: number | null;
  /** os outros polígonos SEM pasto (quem pode ficar com o pasto); vazio = o caminho não aparece */
  candidatos: { value: string; label: string }[];
  prever: () => Promise<PreviaDoApagar | string>;
  gravar: (caminho: Exclude<CaminhoDoApagar, 'fica_com'>, tipoArea: string | null, motivo: string) => Promise<string | null>;
  ficaCom: (geoId: string, motivo: string) => void;
  aoFechar: () => void;
}

const ROTULO_DO_BOTAO: Record<CaminhoDoApagar, string> = {
  reclassificar: 'Reclassificar e inativar', inativar: 'Apagar e inativar', so_poligono: 'Apagar', fica_com: 'Ver prévia',
};

export function ApagarPoligonoLigadoDialog({ nome, pastoNome, pastoAreaHa, candidatos, prever, gravar, ficaCom, aoFechar }: Props) {
  const [previa, setPrevia] = useState<PreviaDoApagar | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [caminho, setCaminho] = useState<CaminhoDoApagar | null>(null);
  const [tipoArea, setTipoArea] = useState<string>('reserva_legal');
  const [destino, setDestino] = useState<string>('');
  const [motivo, setMotivo] = useState('');
  const [gravando, setGravando] = useState(false);

  useEffect(() => {
    let vivo = true;
    void prever().then(r => {
      if (!vivo) return;
      if (typeof r === 'string') { setErro(r); return; }
      setPrevia(r);
      setCaminho(r.podeInativar ? 'reclassificar' : 'so_poligono');
    });
    return () => { vivo = false; };
  }, [prever]);

  const area = pastoAreaHa != null && pastoAreaHa > 0 ? ` (${numHa2(pastoAreaHa)} ha)` : '';
  const podeInativar = previa?.podeInativar ?? false;
  const faltando = !caminho ? 'Escolha um caminho.'
    : motivo.trim().length < 3 ? 'Diga o motivo.'
    : caminho === 'reclassificar' && !tipoArea ? 'Escolha o tipo de área.'
    : caminho === 'fica_com' && !destino ? 'Escolha o polígono que fica com o pasto.' : null;

  const confirmar = async () => {
    if (!caminho || faltando || gravando) return;
    if (caminho === 'fica_com') { ficaCom(destino, motivo.trim()); return; }
    setGravando(true); setErro(null);
    try {
      const recusa = await gravar(caminho, caminho === 'reclassificar' ? tipoArea : null, motivo.trim());
      if (recusa) setErro(recusa);
    } finally { setGravando(false); }
  };

  /* uma função (não um componente): o seletor de dentro não remonta a cada tecla do motivo */
  const opcao = (valor: CaminhoDoApagar, titulo: string, frase: string, desligada = false, children: ReactNode = null) => {
    const marcada = caminho === valor;
    return (
      <div key={valor} className={`rounded border px-2 py-1 ${marcada ? 'border-primary' : 'border-border'} ${desligada ? 'opacity-60' : ''}`}>
        <button type="button" disabled={desligada || gravando} onClick={() => setCaminho(valor)} data-testid={`apagar-ligado-${valor}`}
          aria-pressed={marcada}
          title={titulo}
          className={`h-[22px] w-full truncate whitespace-nowrap rounded px-1.5 text-left text-[11px] font-semibold ${marcada ? 'bg-primary text-primary-foreground' : 'text-foreground'}`}>
          {titulo}
        </button>
        <p className={`mt-0.5 px-1.5 text-[10px] ${desligada ? 'text-red-700' : 'text-muted-foreground'}`}>{frase}</p>
        {marcada && children}
      </div>
    );
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !gravando) aoFechar(); }}>
      <DialogContent className="flex h-[min(470px,90vh)] max-w-md flex-col [&>button]:hidden" data-testid="apagar-ligado-dialogo">
        <DialogHeader className="flex-none">
          <DialogTitle className="text-[13px]">Apagar "{nome}" — ligado ao pasto {pastoNome}{area}</DialogTitle>
          <DialogDescription className="text-[11px]">Escolha o caminho. Nada é gravado antes de confirmar.</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto" data-testid="apagar-ligado-corpo">
          {!previa && !erro && <p className="text-[11px] text-muted-foreground">Conferindo o pasto…</p>}
          {previa && (
            <>
              {opcao('reclassificar', 'Não apagar — é ÁREA da fazenda (reclassificar)',
                podeInativar ? `O polígono vira o tipo escolhido · o pasto ${pastoNome} (criado por engano) é INATIVADO, com motivo.` : previa.frase ?? '',
                !podeInativar,
                <div className="mt-1 w-[230px] px-1.5">
                  <SearchableSelect dense semTodos value={tipoArea} onValueChange={(v) => setTipoArea(v)} placeholder="Tipo de área…" triggerClassName="h-[26px] min-h-0 py-0 text-[10.5px]"
                    options={opcoesDeTipoDeArea().filter(o => o.value !== 'area_fazenda')} />
                </div>)}
              {opcao('inativar', 'Apagar o polígono e inativar o pasto',
                podeInativar ? 'O pasto sai do cadastro; fica na trilha com o motivo (dá para reativar).' : previa.frase ?? '', !podeInativar)}
              {opcao('so_poligono', 'Apagar só o polígono', `O pasto ${pastoNome} continua no cadastro, SEM MAPA.`)}
              {candidatos.length > 0 && opcao('fica_com', 'Outro polígono fica com o pasto', 'O pasto passa para o polígono escolhido; a prévia mostra antes de gravar.', false,
                <div className="mt-1 w-[230px] px-1.5">
                  <SearchableSelect dense semTodos value={destino} onValueChange={(v) => setDestino(v)} placeholder="Fica com…" options={candidatos} triggerClassName="h-[26px] min-h-0 py-0 text-[10.5px]" />
                </div>)}
            </>
          )}
          {erro && <p className="text-[11px] font-medium text-red-600" data-testid="apagar-ligado-erro">{erro}</p>}
        </div>
        <Input value={motivo} onChange={ev => setMotivo(ev.target.value)} placeholder="Motivo (obrigatório)" className="h-7 flex-none text-[11px]"
          data-testid="apagar-ligado-motivo" />
        <DialogFooter className="flex-none">
          <Button variant="outline" size="sm" disabled={gravando} onClick={aoFechar}>Cancelar</Button>
          <Button size="sm" variant={caminho === 'fica_com' ? 'default' : 'destructive'} disabled={!!faltando || gravando || !previa}
            title={faltando ?? undefined} onClick={() => void confirmar()} data-testid="apagar-ligado-confirmar">
            {gravando ? 'Gravando…' : ROTULO_DO_BOTAO[caminho ?? 'so_poligono']}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
