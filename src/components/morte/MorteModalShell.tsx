/**
 * MorteModalShell — o modal da Morte, um só, para registrar e para editar.
 *
 * ⚠ DIVIDA PAGA — este cabeçalho descrevia o mundo anterior e ficou para trás.
 * O envelope (cabeçalho azul, corpo `grid lg:grid-cols-[1fr_280px]` em
 * `h-[calc(69vh + 38px)]`, rodapé azul) saiu para `LancamentoModalEnvelope` em
 * PR-ZOO-META-ENVELOPE-01, e este shell o consome desde então — a medida mora num lugar
 * só. Corrigido em [OC-PADRAO-01] 114c, quando o texto obsoleto quase fez alguém extrair
 * de novo o que já estava extraído.
 * ⚠ O QUE AINDA É CÓPIA aqui é o par `LinhaResumo`/`LinhaResumoFazenda`, agora também
 * disponível em `@/components/lancamento/LinhaResumo`. Esta tela NÃO migrou de
 * propósito: ela ainda não passou por homologação, e trocar o resumo dela junto com a
 * criação de três telas novas misturaria duas mudanças num diff só.
 * ⚠ O que NÃO se copia é o miolo: campos, resumo e regras são por tipo, e é por isso
 * que o shell não virou um componente com prop de tipo — seriam quatro slots para
 * dois usuários.
 *
 * DIFERENÇAS REAIS CONTRA O NASCIMENTO, e por quê:
 *  - oito campos em quatro linhas, não seis em três: entram Motivo (obrigatório) e
 *    Valor (opcional, monetário);
 *  - o resumo ganha `Motivo` na Identificação e o bloco Financeiro deixa de ser frase
 *    fixa para carregar o Valor;
 *  - o peso NÃO tem padrão. Os 30,00 kg são sugestão de bezerro recém-nascido; num
 *    animal morto o peso é o que era, e sugerir número seria inventar dado.
 *
 * ⚠ SEM SELETOR DE CENÁRIO, como no Nascimento: este caminho registra realizado, e
 * meta tem caminho próprio. A pílula do cabeçalho é ROTULO, não controle — e por isso
 * ela diz o cenário REAL (ver `cenarioRotulo`), nunca um "Realizado" cravado.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Segmentado } from '@/components/ui/segmentado';
import { DatePicker } from '@/components/ui/date-picker';
import { CampoMoeda, brl } from '@/components/ui/campo-moeda';
import { ROTULO_DA_BASE, totalDoValor, trocarDeBase, type BaseDoValor } from '@/lib/rebanho/valorDaMovimentacao';
import type { Categoria } from '@/types/cattle';
import { META_VISUAL } from '@/lib/statusOperacional';
import { LancamentoModalEnvelope } from '@/components/lancamento/LancamentoModalEnvelope';
import { LinhaResumo, SecaoResumo } from '@/components/ui/linha-resumo';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { useStatusPilares } from '@/hooks/useStatusPilares';
import { ReabrirP1Dialog } from '@/components/ReabrirP1Dialog';
import { anoMesDaData, mesFechadoMotivo, tituloDaTrava } from '@/lib/zootecnico/mesFechadoP1';
import { AvisoMesFechado } from '@/components/lancamento/AvisoMesFechado';
import { useAoVoltarAoFoco } from '@/hooks/useAoVoltarAoFoco';

/* O par rotulo-valor e' o `LinhaResumo` de `ui/linha-resumo` desde o MODAIS-PADRAO-01d — esta copia
   local saiu (mesma API, mesmo texto). A variante da Fazenda FICA: ela pinta o "—" de vermelho quando a
   fazenda falta, e o par compartilhado so' colore valor presente. */
/* A fazenda no resumo tem um estado que os outros pares nao tem: ela pode estar
   FALTANDO e bloquear o registro. Traco cinza diria "ausente, tudo bem"; aqui a
   ausencia e' erro a resolver, e a cor precisa dizer isso. */
function LinhaResumoFazenda({ valor, falta }: { valor: string | null; falta: boolean }) {
  return (
    <div className="px-2.5 py-px flex items-baseline justify-between gap-1.5 leading-tight">
      <span className="text-muted-foreground shrink-0">Fazenda</span>
      {/* UI-SELETOR-PADRAO-01 (gate 28/11) — fora de tabela, nada de "…": o nome longo da fazenda QUEBRA a linha (inteiro) */}
      <span className={`min-w-0 font-medium text-right break-words ${falta ? 'text-destructive' : ''}`}>{valor || '—'}</span>
    </div>
  );
}

/** Campo de máscara (useIntegerInput / useDecimalInput). */
interface MascaraInput {
  displayValue: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur: () => void;
  onFocus: () => void;
}

export interface MorteModalShellProps {
  modo: 'criacao' | 'edicao';
  data: string;
  setData: (v: string) => void;
  qtdInput: MascaraInput;
  pesoInput: MascaraInput;
  categoria: string;
  setCategoria: (v: Categoria) => void;
  categoriasDisponiveis: { value: string; label: string }[];
  observacao: string;
  setObservacao: (v: string) => void;
  morteFazendaId: string;
  setMorteFazendaId: (v: string) => void;
  fazendasOC: { id: string; nome: string }[];
  morteFazendaNome: string | null;
  morteFazendaFalta: boolean;
  /** Motivo escolhido na lista, ou o sentinel '__custom__'. */
  motivoMorte: string;
  setMotivoMorte: (v: string) => void;
  motivoMorteCustom: string;
  setMotivoMorteCustom: (v: string) => void;
  motivosDisponiveis: string[];
  /** Valor de referência. NULL = não informado, e grava null — nunca zero. */
  valorMorte: number | null;
  setValorMorte: (v: number | null) => void;
  morteQtd: number;
  mortePeso: number;
  /** Cenário DO REGISTRO. Fonte única: dele saem o rótulo da pílula E a cor da faixa.
   *  ⚠ Eram duas coisas separadas e foi assim que a pílula do Nascimento passou a
   *  mentir — um literal 'Realizado' num caminho que grava meta. Com uma fonte só,
   *  rótulo e cor não têm como discordar. */
  cenario?: 'meta' | 'realizado';
  submitting: boolean;
  /** ZOOT-MES-FECHADO-MODAL-01 — a frase da trava master (o MESMO estado que recusava o clique); nula quando não trava. */
  motivoTravaMaster?: string | null;
  handleRequestRegister: () => void;
  fecharModalOCComAutosave: () => void;
}

/* ⚠ IDIOMA CANONICO DE CAMPO TRAVADO, copiado do CompraModalShell (CAMPO_TRAVADO).
   Um campo travado tem de PARECER travado em toda tela do sistema. */
const CAMPO_TRAVADO = 'bg-muted border-border/60 text-muted-foreground';

export function MorteModalShell({
  modo, data, setData, qtdInput, pesoInput, categoria, setCategoria,
  categoriasDisponiveis, observacao, setObservacao,
  morteFazendaId, setMorteFazendaId, fazendasOC, morteFazendaNome, morteFazendaFalta,
  motivoMorte, setMotivoMorte, motivoMorteCustom, setMotivoMorteCustom, motivosDisponiveis,
  valorMorte, setValorMorte,
  morteQtd, mortePeso, cenario = 'realizado', submitting,
  handleRequestRegister, fecharModalOCComAutosave, motivoTravaMaster = null,
}: MorteModalShellProps) {
  const isEdicao = modo === 'edicao';
  /* ⚠ SO OS SINAIS MUDAM: faixa, pilula, rotulo de data, titulo do resumo e botao.
     O corpo do formulario continua igual — meta e' rotina, e tela colorida inteira
     cansa quem lanca o dia todo. */
  /* ⚠ SO `isMeta` FICA AQUI. A cor da faixa e o rotulo da pilula passaram para o
     LancamentoModalEnvelope em PR-ZOO-META-ENVELOPE-01 — eram identicos nos dois
     shells. O que sobra e' o que muda POR TIPO: rotulo de data, titulo do resumo,
     texto do botao e a linha "Cenário". */
  const isMeta = cenario === 'meta';
  /* ─── MÊS FECHADO (P1) — FAZ-ATIVIDADE-01c ───────────────────────────────────
     Mesmo idioma de Abate/Venda/Compra: mês da DATA DIGITADA × FAZENDA ESCOLHIDA aqui dentro.
     Meta não é barrada — planejar depois do fechamento é o uso normal do cenário. */
  const anoMes = anoMesDaData(data);
  const pilares = useStatusPilares(morteFazendaId || undefined, anoMes, !!morteFazendaId && !!anoMes);
  const motivoMesFechado = mesFechadoMotivo(
    !isMeta && pilares.status.p1_mapa_pastos.status === 'oficial', anoMes, morteFazendaNome);
  const [reabrirP1Aberto, setReabrirP1Aberto] = useState(false);
  /* ZOOT-MES-FECHADO-MODAL-01 — mês reaberto em outra tela/aba: ao voltar o foco o P1 é relido e o botão destrava */
  useAoVoltarAoFoco(() => { void pilares.refetch(); }, !!morteFazendaId && !!anoMes);
  const tituloTravado = tituloDaTrava(motivoMesFechado, motivoTravaMaster);
  const opcoesFazenda = useMemo(() => fazendasOC.map(f => ({ value: f.id, label: f.nome })), [fazendasOC]);

  /* ⚠ AUSENCIA E' TRACO. Sem quantidade ou sem peso nao ha peso total — nao ha "peso
     total de zero". Nenhum `?? 0` no caminho.
     ⚠ ARROBA POR PESO VIVO: peso total / 30. A divisao por 15 e' de CARCACA e vale so
     no abate; usa-la aqui dobraria o numero. */
  const mortePesoTotal = morteQtd > 0 && mortePeso > 0 ? morteQtd * mortePeso : null;
  const fmtNum2 = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /** Motivo efetivo: o texto digitado quando a escolha foi "Outro". */
  const motivoEfetivo = motivoMorte === '__custom__'
    ? (motivoMorteCustom || null)
    : (motivoMorte || null);
  const motivoFalta = !motivoEfetivo;
  /* MORTE-OUTRO-FOCO-01 (Santa Rita, 10/11: 'Outro' + 'Não mamou' gravou 'Parto distócico', sem a observação) — escolhido o "Outro
     (digitar)", o Select devolvia o foco ao PROPRIO gatilho; o que se digitava dali ia para a busca por letra do Select (o "P" escolhia
     "Parto distócico") e nada chegava ao campo do motivo nem a' observacao. Agora o foco vai ao "Digite o motivo". */
  const campoOutro = useRef<HTMLInputElement>(null);
  const focarOutro = useRef(false);
  /* MORTE-OUTRO-FOCO-01 com o seletor de busca: o painel fecha e devolve o foco ao gatilho; DEPOIS disso o foco vai ao "Digite o motivo" */
  useEffect(() => {
    if (motivoMorte !== '__custom__' || !focarOutro.current) return;
    /* 30 ms: depois do painel desmontar (pelo Enter na busca, o foco cai no body ao desmontar o campo da busca) */
    const t = setTimeout(() => { focarOutro.current = false; campoOutro.current?.focus(); }, 30);
    return () => clearTimeout(t);
  }, [motivoMorte]);
  /* ⚠ PESO E' OBRIGATORIO NA MORTE, e sempre foi: o funil de registro recusa sem ele
     (`Informe o Peso (kg)`). O campo e' que nao dizia — sem asterisco e sem bloqueio,
     o operador preenchia a tela inteira para levar um toast no fim.
     ⚠ CONTINUA SEM VALOR PADRAO. Os 30,00 kg sao sugestao de bezerro recem-nascido, do
     Nascimento; num animal morto o peso e' o que era, e sugerir numero seria inventar
     dado. Obrigatorio nao quer dizer preenchido de antemao. */
  const pesoFalta = !(mortePeso > 0);
  const qtdFalta = !(morteQtd > 0);

  /* ── BASE DO VALOR (PR-ZOO-MORTE-CAMPOS-3-COLUNAS-01) ────────────────────────
     O campo pedia um numero sem dizer sobre o que ele era. Na cabeca de quem lanca o
     preco costuma ser por quilo ou por cabeca; digitava-se um desses e gravava-se como
     se fosse o total.
     ⚠ O QUE SE GRAVA E' SEMPRE O TOTAL. `lancamentos.valor_total` e' coluna de total e
     nao muda — a base e' so' a lente da digitacao.
     ⚠ A BASE NAO E' GUARDADA em lugar nenhum, e por isso a EDICAO abre sempre em
     'total', mostrando o valor gravado. E' honesto: derivar a base a partir do
     resultado seria adivinhar qual das tres divisoes exatas foi a usada.
     ⚠ ESTADO LOCAL de proposito. O Dialog desmonta o conteudo ao fechar, entao reabrir
     noutro lancamento reinicia base e digitado — sem efeito de sincronizacao para
     manter, que e' onde esse tipo de campo costuma quebrar. */
  /* CONSUMO-VALOR-KG-ARROBA-01 D4 — as 4 formas do valor da movimentação (+ por @), a MESMA regra do Consumo (`lib/rebanho/valorDaMovimentacao`) */
  const [baseValor, setBaseValor] = useState<BaseDoValor>(isEdicao ? 'total' : 'kg');
  const [valorDigitado, setValorDigitado] = useState<number | null>(isEdicao ? valorMorte : null);

  /* ⚠ NULL, E NAO ZERO, quando a conta nao existe (por kg/@ sem peso ou sem quantidade, por cabeca sem quantidade) — a regra mora
     em `totalDoValor`, a mesma do Consumo. */
  const totalCalculado = totalDoValor(baseValor, valorDigitado, morteQtd, mortePeso);

  /* O total resultante e' o que sobe para o payload. Sem digitacao ou sem base
     calculavel, sobe null — e a lista branca de `adicionarLancamento` omite o campo. */
  useEffect(() => { setValorMorte(totalCalculado); }, [totalCalculado, setValorMorte]);

  const ROTULO_BASE = ROTULO_DA_BASE;

  return (
    <LancamentoModalEnvelope
      titulo="Morte"
      cenario={cenario}
      data={data}
      fazendaNome={morteFazendaNome}
      onFechar={fecharModalOCComAutosave}
      aviso={<AvisoMesFechado p1={motivoMesFechado} master={motivoTravaMaster}
        acaoP1={<button type="button" data-testid="reabrir-mes" className="shrink-0 underline underline-offset-2"
          onClick={() => setReabrirP1Aberto(true)}>Reabrir mês…</button>} />}
      resumo={<>
            <div>
              <SecaoResumo titulo="Identificação" />
              <div>
                <LinhaResumo rotulo="Tipo" valor="Morte" />
                <LinhaResumo rotulo="Data" valor={data ? data.split('-').reverse().join('/') : null} />
                <LinhaResumoFazenda valor={morteFazendaNome} falta={morteFazendaFalta} />
                <LinhaResumo rotulo="Categoria" valor={categoriasDisponiveis.find(c => c.value === categoria)?.label ?? null} />
                <LinhaResumo rotulo="Motivo" valor={motivoEfetivo} quebra />
                {/* ⚠ SO EM META — ver o mesmo comentario no NascimentoModalShell. */}
                {isMeta && (
                  <LinhaResumo rotulo="Cenário" valor={META_VISUAL.label} cor={META_VISUAL.texto} />
                )}
              </div>

              <SecaoResumo titulo="Rebanho" />
              <div>
                <LinhaResumo rotulo="Cabeças" valor={morteQtd > 0 ? `${morteQtd} cab` : null} />
                <LinhaResumo rotulo="Peso médio" valor={mortePeso > 0 ? `${fmtNum2(mortePeso)} kg` : null} />
                <LinhaResumo rotulo="Peso total" valor={mortePesoTotal != null ? `${fmtNum2(mortePesoTotal)} kg` : null} />
                <LinhaResumo rotulo="Arrobas" valor={mortePesoTotal != null ? `${fmtNum2(mortePesoTotal / 30)} @` : null} />
              </div>

              <SecaoResumo titulo="Financeiro" />
              <div>
                {/* ⚠ ZERO E' VALOR, AUSENCIA E' TRACO. Uma morte pode valer R$ 0,00 por
                    decisao de quem lanca; a que nao tem valor informado mostra "—".
                    Das 1.678 mortes ativas, 894 tem valor e as outras nao — e essa
                    diferenca e' informacao, nao ruido. */}
                <LinhaResumo rotulo="Valor" valor={valorMorte != null ? brl(valorMorte) : null} />
              </div>
              <div className="px-2.5 pt-1 text-muted-foreground leading-tight">
                Morte não movimenta caixa nem compõe o DRE.
              </div>
            </div>
      </>}
      acao={<>
        {/* O botao diz o que faz: registrar cria, salvar altera. */}
        {/* ⚠ O MÊS FECHADO VEM PRIMEIRO na cadeia de motivos: não adianta pedir o motivo da
            morte se, preenchido tudo, o período recusa. */}
        <Button type="button" onClick={handleRequestRegister} disabled={submitting || morteFazendaFalta || motivoFalta || pesoFalta || qtdFalta || !!tituloTravado}
          className="h-[22px] px-[9px] text-[10px] bg-white text-primary hover:bg-white/90 font-bold disabled:opacity-60"
          title={tituloTravado ? tituloTravado
            : morteFazendaFalta ? 'Selecione a fazenda do lançamento'
            : motivoFalta ? 'Informe o motivo da morte'
            : pesoFalta ? 'Informe o peso médio'
            : qtdFalta ? 'Informe a quantidade'
            : isEdicao ? 'Salvar as alterações da morte' : 'Registrar a morte'}
          aria-label={isEdicao ? 'Salvar alterações' : 'Registrar morte'}>
          {isEdicao
            ? (submitting ? 'Salvando…' : 'Salvar alterações')
            : (submitting ? 'Registrando…' : isMeta ? 'Registrar meta' : 'Registrar morte')}
        </Button>
      </>}
    >
          <div className="rounded-md border bg-card p-2 shadow-sm space-y-2 min-w-0">
            <div className="text-[11px] font-semibold text-foreground">Identificação da morte</div>

            {/* UI-SELETOR-PADRAO-01 (Gabriel 28/11, mock aprovado 09:40) — saiu a FAIXA DE TOPO "Fazenda / Data" a 20px: repetia os campos logo
                abaixo e o Resumo ao lado. A fazenda que falta segue dita no próprio campo (vermelho + a frase). */}
            {/* ⚠ TRES COLUNAS, e nao duas. Com oito campos em duas colunas eram quatro
                linhas, e o corpo do modal estourava a altura do envelope — o formulario
                rolava numa tela que cabe. Tres colunas fecham em tres linhas.
                ⚠ TODOS OS CAMPOS NA MESMA ALTURA (A16): `h-8` em input, select e campo
                monetario. A unica celula que cresce e' a do Motivo, quando "Outro" abre
                o sub-input — e ela cresce para BAIXO, sem empurrar as vizinhas. */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-4 gap-y-3">
              <div className="min-w-0">
                <Label className="text-[10px] text-muted-foreground">Fazenda{!isEdicao && <span className="text-destructive"> *</span>}</Label>
                {/* ⚠ NA EDICAO NAO HA SELETOR: `editarLancamento` nao envia `fazenda_id`.
                    Oferecer a escolha seria controle que mente — a licao de 5b523790. */}
                {isEdicao ? (
                  <Input readOnly value={morteFazendaNome ?? '—'} title="A fazenda do lançamento não muda por aqui"
                    className={`mt-[3px] h-[28px] px-2 text-[11px] ${CAMPO_TRAVADO}`} />
                ) : (
                  <SearchableSelect
                    value={morteFazendaId || '__all__'}
                    onValueChange={v => setMorteFazendaId(v === '__all__' ? '' : v)}
                    options={opcoesFazenda}
                    placeholder="Buscar fazenda…"
                    allLabel="Selecione a fazenda"
                    allValue="__all__"
                    nomeInteiro
                    className={`mt-[3px] [&_button]:h-[28px] [&_button]:px-2 [&_button]:text-[11px] ${morteFazendaFalta ? '[&_button]:border-destructive' : ''}`}
                  />
                )}
                {morteFazendaFalta && (
                  <p className="mt-[3px] text-[10px] text-destructive">Selecione a fazenda do lançamento.</p>
                )}
              </div>
              <div className="min-w-0">
                <Label className="text-[10px] text-muted-foreground">{isMeta ? 'Data prevista' : 'Data da morte'} <span className="text-destructive">*</span></Label>
                {/* A20 — DatePicker do sistema, nunca `<input type="date">`. */}
                <DatePicker value={data} onChange={setData} className="mt-[3px] h-[28px] px-2 text-[11px]" />
              </div>
              {/* ZOOT-MES-FECHADO-MODAL-01 — o aviso de mês fechado SAIU daqui: mora na faixa comum acima dos botões. */}
              <div className="min-w-0">
                {/* ⚠ O AVISO ACOMPANHA O BLOQUEIO. A quantidade sempre foi exigida pelo
                    funil e agora tambem trava o botao, porque a conversao "por cabeca"
                    depende dela. Travar sem dizer o que falta e' o defeito que o peso
                    tinha antes de 45a7352b. */}
                <Label className="text-[10px] text-muted-foreground">Quantidade <span className="text-destructive">*</span></Label>
                <Input inputMode="numeric" value={qtdInput.displayValue} onChange={qtdInput.onChange} onBlur={qtdInput.onBlur} onFocus={qtdInput.onFocus}
                  placeholder="0" className={`mt-[3px] h-[28px] px-2 text-[11px] text-right tabular-nums ${qtdFalta ? 'border-destructive' : ''}`} />
                {qtdFalta && (
                  <p className="mt-[3px] text-[10px] text-destructive">Informe a quantidade.</p>
                )}
              </div>
              <div className="min-w-0">
                <Label className="text-[10px] text-muted-foreground">Categoria <span className="text-destructive">*</span></Label>
                {/* UI-SELETOR-PADRAO-01 — o seletor da casa COM busca (cursor na busca, ↑↓ + Enter, Esc) */}
                <SearchableSelect value={categoria || '__nenhuma__'} onValueChange={v => { if (v !== '__nenhuma__') setCategoria(v as Categoria); }}
                  options={categoriasDisponiveis.map(c => ({ value: c.value, label: c.label }))} placeholder="Buscar categoria…"
                  allLabel="Selecione..." allValue="__nenhuma__" semTodos className="mt-[3px] [&_button]:h-[28px] [&_button]:px-2 [&_button]:text-[11px]" />
              </div>
              <div className="min-w-0">
                {/* ⚠ OBRIGATORIO, MAS SEM PADRAO — ver `pesoFalta`. O asterisco entrou em
                    PR-ZOO-FIX-MORTE-PESO-E-CONFIRMACAO-01: o funil ja recusava sem peso
                    e so' a tela nao dizia. */}
                <Label className="text-[10px] text-muted-foreground">Peso médio <span className="text-destructive">*</span></Label>
                <Input inputMode="decimal" value={pesoInput.displayValue} onChange={pesoInput.onChange} onBlur={pesoInput.onBlur} onFocus={pesoInput.onFocus}
                  placeholder="0,00" className={`mt-[3px] h-[28px] px-2 text-[11px] text-right tabular-nums ${pesoFalta ? 'border-destructive' : ''}`} />
                {pesoFalta && (
                  <p className="mt-[3px] text-[10px] text-destructive">Informe o peso médio.</p>
                )}
              </div>
              <div className="min-w-0">
                <Label className="text-[10px] text-muted-foreground">Motivo da morte <span className="text-destructive">*</span></Label>
                {/* UI-SELETOR-PADRAO-01 — com busca; D3 (Gabriel 09:40): Enter sem resultado = "Outro" já com o texto digitado.
                    MORTE-OUTRO-FOCO-01 segue: escolhido o "Outro", o foco vai ao campo do motivo (nada vai para outra busca). */}
                <SearchableSelect value={motivoMorte || '__nenhum__'} allValue="__nenhum__" allLabel="Selecione o motivo" semTodos placeholder="Buscar motivo…"
                  options={[...motivosDisponiveis.map(m => ({ value: m, label: m })), { value: '__custom__', label: 'Outro (digitar)' }]}
                  onValueChange={(v) => { if (v === '__nenhum__') return; setMotivoMorte(v); if (v === '__custom__') focarOutro.current = true; }}
                  criarComTexto={{
                    frase: (t) => `Outro: "${t}"`,
                    jaExiste: (t) => motivosDisponiveis.some(m => m.localeCompare(t.trim(), 'pt-BR', { sensitivity: 'base' }) === 0),
                    aoCriar: async (t) => { setMotivoMorteCustom(t.trim()); focarOutro.current = true; return '__custom__'; },
                  }}
                  className={`mt-[3px] [&_button]:h-[28px] [&_button]:px-2 [&_button]:text-[11px] ${motivoFalta ? '[&_button]:border-destructive' : ''}`} />
                {motivoMorte === '__custom__' && (
                  <Input ref={campoOutro} value={motivoMorteCustom} onChange={e => setMotivoMorteCustom(e.target.value)} placeholder="Digite o motivo"
                    className="mt-[3px] h-[28px] px-2 text-[11px]" data-testid="morte-motivo-outro" />
                )}
                {motivoFalta && (
                  <p className="mt-[3px] text-[10px] text-destructive">Informe o motivo da morte.</p>
                )}
              </div>
              <div className="min-w-0">
                <Label className="text-[10px] text-muted-foreground">Valor (base)</Label>
                {/* UI-SELETOR-PADRAO-01 D1 — lista fixa de até 3 opções = o Segmentado da casa (um clique, sem abrir) */}
                {/* CONSUMO-VALOR-KG-ARROBA-01 D4 — 4 opções (+ por @); trocar de base converte o número e mantém o total */}
                <div className="mt-[3px]"><Segmentado altura={28} fonte={10} valor={baseValor}
                  onEscolher={v => { setValorDigitado(d => trocarDeBase(baseValor, v, d, morteQtd, mortePeso) ?? (v === 'total' ? totalCalculado : null)); setBaseValor(v); }}
                  opcoes={[{ valor: 'kg', rotulo: 'kg' }, { valor: 'arroba', rotulo: '@' }, { valor: 'cab', rotulo: 'cab.' }, { valor: 'total', rotulo: 'total' }]} /></div>
              </div>
              <div className="min-w-0">
                {/* ⚠ REFERENCIA, NAO CAIXA. O valor grava em `valor_total` e NAO gera
                    lancamento financeiro: nenhum zootecnico tem contraparte em
                    financeiro_lancamentos_v2 (medido: zero em 3.938). Nao movimenta
                    caixa nem compoe DRE.
                    ⚠ NULL QUANDO VAZIO, nunca zero. `CampoMoeda` ja devolve null, e o
                    payload manda `undefined`, que a lista branca de
                    `adicionarLancamento` omite. */}
                <Label className="text-[10px] text-muted-foreground">Valor</Label>
                <CampoMoeda valor={valorDigitado} onChange={setValorDigitado}
                  className="mt-[3px] h-[28px] px-2 text-[11px] text-right tabular-nums" />
                {/* Le-se de relance o que a base fez com o numero digitado. Sem conta
                    possivel, nao aparece nada — o resumo lateral ja mostra o traco. */}
                {baseValor !== 'total' && totalCalculado != null && (
                  <p className="mt-[3px] text-[10px] text-muted-foreground tabular-nums">
                    {ROTULO_BASE[baseValor]} · total {brl(totalCalculado)}
                  </p>
                )}
              </div>
              <div className="min-w-0">
                <Label className="text-[10px] text-muted-foreground">Observações / Lote</Label>
                <Input value={observacao} onChange={e => setObservacao(e.target.value)} placeholder="Opcional"
                  className="mt-[3px] h-[28px] px-2 text-[11px]" />
              </div>
            </div>
          </div>
      {/* Reabrir sem fechar o modal: o refetch destrava o Salvar com o formulário preenchido. */}
      {morteFazendaId && anoMes && (
        <ReabrirP1Dialog open={reabrirP1Aberto} onOpenChange={setReabrirP1Aberto}
          fazendaId={morteFazendaId} anoMes={anoMes} onReaberto={pilares.refetch} />
      )}
    </LancamentoModalEnvelope>
  );
}
