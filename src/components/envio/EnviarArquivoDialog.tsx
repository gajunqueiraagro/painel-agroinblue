/**
 * CONTADOR-CONTATOS-01 (Gabriel 29/11 11:55/12:04) — o MODAL ÚNICO de envio de um arquivo exportado (Exportar ▾ › Enviar ao contador ·
 * Enviar para…). Destinatários em chips (o "Para" já vem pela ÁREA da tela; trocável; contato do escritório ou e-mail digitado), assunto e
 * texto padrão editáveis, o anexo = o MESMO arquivo do Baixar. NADA SAI SOZINHO.
 * Hoje a saída de e-mail do sistema não existe (FASE 0) — o caminho é o MANUAL (D3): "Abrir no meu e-mail" baixa o arquivo e abre o programa
 * de e-mail do usuário com Para/Assunto/Texto prontos; "Marcar como enviada" grava para quem e quando (trilha da tela que chamou).
 * Validação nunca em toast (UX-TOAST-01): o e-mail digitado inválido fica vermelho com a frase embaixo.
 */
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { BlocoFormulario, CorpoFormulario, Rotulo, REGUA_CAMPO } from '@/components/ui/bloco-formulario';
import { cn } from '@/lib/utils';
import {
  ROTULO_DA_AREA, destinatariosDaArea, emailValido, linkDoEmail, quemRecebe,
  type AreaDoContador, type ContatoDoEnvio, type Destinatario,
} from '@/lib/envio/envioDeArquivo';

export interface PropsDoEnvio {
  aberto: boolean;
  aoFechar: () => void;
  /** 'contador' = o Para vem pela área; 'outro' = Para vazio (outro contato ou e-mail digitado) */
  modo: 'contador' | 'outro';
  area: AreaDoContador;
  contatos: readonly ContatoDoEnvio[];
  /** o escritório (só para dizer de onde vêm os contatos); null = sem cadastro */
  escritorio: string | null;
  assunto: string;
  texto: (para: readonly Destinatario[]) => string;
  arquivo: { nome: string; descricao: string; baixar: () => Promise<void> };
  /** grava "enviada" (para quem/quando); devolve a frase de erro ou null. Ausente = a tela não registra envio. */
  aoMarcarEnviada?: (para: Destinatario[]) => Promise<string | null>;
  /** por que não dá para marcar (ex.: "registre a evolução antes") — escrito ao lado do botão */
  motivoSemMarcar?: string | null;
  /** abre o link do programa de e-mail (injetável no teste) */
  abrirLink?: (url: string) => void;
}

const abrirPorAncora = (url: string) => { const a = document.createElement('a'); a.href = url; a.rel = 'noreferrer'; a.click(); };

export function EnviarArquivoDialog(p: PropsDoEnvio) {
  const [para, setPara] = useState<Destinatario[]>([]);
  const [digitado, setDigitado] = useState('');
  const [erroDigitado, setErroDigitado] = useState<string | null>(null);
  const [assunto, setAssunto] = useState(p.assunto);
  const [texto, setTexto] = useState('');
  const [textoEditado, setTextoEditado] = useState(false);
  const [abriu, setAbriu] = useState(false);
  const [frase, setFrase] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  /* ao abrir: o Para pela área (modo contador), o assunto e o texto padrão */
  useEffect(() => {
    if (!p.aberto) return;
    const inicial = p.modo === 'contador' ? destinatariosDaArea(p.contatos, p.area) : [];
    setPara(inicial); setDigitado(''); setErroDigitado(null); setAssunto(p.assunto); setTexto(p.texto(inicial)); setTextoEditado(false);
    setAbriu(false); setFrase(null); setOcupado(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.aberto]);

  const mudarPara = (novo: Destinatario[]) => { setPara(novo); if (!textoEditado) setTexto(p.texto(novo)); };
  const jaTem = (email: string) => para.some((d) => d.email.toLowerCase() === email.trim().toLowerCase());
  const adicionarDigitado = () => {
    const e = digitado.trim();
    if (!e) return;
    if (!emailValido(e)) { setErroDigitado('E-mail inválido: confira (um por vez).'); return; }
    if (!jaTem(e)) mudarPara([...para, { nome: null, email: e }]);
    setDigitado(''); setErroDigitado(null);
  };
  const outros = p.contatos.filter((c) => c.email && emailValido(c.email) && !jaTem(c.email));

  const abrirNoEmail = async () => {
    setFrase(null);
    try { await p.arquivo.baixar(); } catch (e) { console.error('[envio] baixar', e); setFrase('Não consegui gerar o arquivo. Tente de novo.'); return; }
    (p.abrirLink ?? abrirPorAncora)(linkDoEmail(para, assunto, texto));
    setAbriu(true);
  };
  const marcar = async () => {
    if (!p.aoMarcarEnviada) return;
    setOcupado(true);
    const fr = await p.aoMarcarEnviada(para);
    setOcupado(false);
    if (fr) { setFrase(fr); return; }
    p.aoFechar();
  };
  const semPara = para.length === 0;
  const motivoMarcar = p.motivoSemMarcar ?? (semPara ? 'escolha para quem foi' : null);

  return (
    <Dialog open={p.aberto} onOpenChange={(o) => { if (!o) p.aoFechar(); }}>
      <DialogContent className="w-[640px] max-w-[95vw] gap-0 p-0 text-[11px] [&>button.absolute]:hidden" data-testid="modal-envio" aria-describedby={undefined}>
        <div className="flex h-[40px] items-center gap-2 bg-primary px-3.5 text-primary-foreground">
          <DialogTitle className="min-w-0 flex-1 truncate text-[12.5px] font-semibold" title={assunto}>
            {p.modo === 'contador' ? 'Enviar ao contador' : 'Enviar para…'} — {p.arquivo.descricao}
          </DialogTitle>
          <span className="shrink-0 text-[10px] opacity-80">{p.modo === 'contador' ? ROTULO_DA_AREA[p.area] : ''}</span>
        </div>
        <CorpoFormulario>
          <BlocoFormulario titulo="Para" dica={p.escritorio ? `contatos de ${p.escritorio}` : 'sem escritório de contabilidade cadastrado: digite o e-mail'}>
            <div className="flex min-h-[24px] flex-wrap items-center gap-1" data-testid="envio-para">
              {para.map((d) => (
                <span key={d.email} className="inline-flex h-[20px] items-center gap-1 rounded-full border border-[#b9c8e3] bg-[#eef3fb] px-2 text-[10px]"
                  title={d.email} data-testid="envio-chip">
                  {d.nome ?? d.email}
                  <button type="button" className="text-muted-foreground hover:text-destructive" aria-label={`tirar ${d.nome ?? d.email}`}
                    onClick={() => mudarPara(para.filter((x) => x.email !== d.email))}>✕</button>
                </span>
              ))}
              {semPara && <span className="text-[10px] text-muted-foreground">ninguém ainda</span>}
            </div>
            <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto_200px] items-start gap-2">
              <div>
                <Input value={digitado} placeholder="digite um e-mail e Enter" data-testid="envio-digitado"
                  className={cn(REGUA_CAMPO, erroDigitado && 'border-destructive')}
                  onChange={(e) => { setDigitado(e.target.value); setErroDigitado(null); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); adicionarDigitado(); } }} />
                <p className="h-[13px] text-[9.5px] leading-[13px] text-destructive" data-testid="envio-erro-digitado">{erroDigitado ?? ''}</p>
              </div>
              <Button type="button" variant="outline" size="sm" className="h-7 text-[10.5px]" onClick={adicionarDigitado} data-testid="envio-adicionar">+ adicionar</Button>
              <SearchableSelect value="" onValueChange={(v) => { const c = outros.find((x) => x.email === v); if (c?.email) mudarPara([...para, { nome: c.nome, email: c.email }]); }}
                semTodos allLabel={outros.length ? '+ outro contato' : 'nenhum outro contato'} allValue="" disabled={!outros.length}
                options={outros.map((c) => ({ value: c.email ?? '', label: `${c.nome} · ${c.areas.map((a) => ROTULO_DA_AREA[a]).join(', ')}` }))} triggerClassName={REGUA_CAMPO} />
            </div>
          </BlocoFormulario>
          <BlocoFormulario titulo="Mensagem" dica="sai do seu programa de e-mail; responde para você">
            <Rotulo texto="Assunto" />
            <Input value={assunto} onChange={(e) => setAssunto(e.target.value)} className={REGUA_CAMPO} data-testid="envio-assunto" />
            <Rotulo texto="Texto" className="mt-1" />
            <Textarea value={texto} onChange={(e) => { setTexto(e.target.value); setTextoEditado(true); }} className="h-[150px] resize-none p-2 text-[11px] leading-snug" data-testid="envio-texto" />
            <div className="mt-1 flex h-[24px] items-center gap-2 rounded border border-dashed px-2 text-[10px]" data-testid="envio-anexo">
              <span className="min-w-0 flex-1 truncate" title={p.arquivo.nome}>📎 {p.arquivo.nome}</span>
              <button type="button" className="shrink-0 text-primary hover:underline" onClick={() => { void p.arquivo.baixar(); }} data-testid="envio-baixar">baixar</button>
            </div>
            <p className="mt-1 text-[9.5px] leading-snug text-amber-800" data-testid="envio-manual">
              O envio pelo sistema ainda não está ligado: <b>Abrir no meu e-mail</b> baixa o arquivo e abre o seu programa de e-mail com Para,
              Assunto e Texto prontos — anexe o arquivo baixado e envie. Depois, <b>Marcar como enviada</b>.
            </p>
          </BlocoFormulario>
        </CorpoFormulario>
        <div className="flex h-[46px] items-center gap-2 border-t px-3.5">
          <span className="min-w-0 flex-1 truncate text-[10px] text-muted-foreground" title={frase ?? undefined} data-testid="envio-frase">
            {frase ?? (abriu ? `aberto no seu e-mail para ${quemRecebe(para)} — envie e marque` : p.aoMarcarEnviada && p.motivoSemMarcar ? `para marcar: ${p.motivoSemMarcar}` : 'nada sai sem você')}
          </span>
          <Button variant="outline" size="sm" onClick={p.aoFechar}>Cancelar</Button>
          <Button size="sm" variant={abriu ? 'outline' : 'default'} disabled={semPara || ocupado} onClick={() => { void abrirNoEmail(); }}
            title={semPara ? 'escolha para quem' : undefined} data-testid="envio-abrir-email">Abrir no meu e-mail</Button>
          {p.aoMarcarEnviada && (
            <Button size="sm" variant={abriu ? 'default' : 'outline'} disabled={!!motivoMarcar || ocupado} onClick={() => { void marcar(); }}
              title={motivoMarcar ?? undefined} data-testid="envio-marcar">Marcar como enviada</Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
