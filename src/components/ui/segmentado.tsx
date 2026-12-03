/**
 * O CONTROLE SEGMENTADO DA CASA — abas e escolhas de duas a quatro opções.
 *
 * ⚠ REGRA PERMANENTE (CLAUDE.md, seção UI): selecionado = preenchimento navy (`bg-primary`, o
 * mesmo do item ativo do menu lateral) + texto branco; não selecionado = fundo transparente +
 * `text-muted-foreground`. Sublinhado, pílula clara, negrito sozinho — nenhum deles marca
 * seleção nesta casa.
 * ⚠ ELE NASCEU DE TRÊS CÓPIAS que já discordavam: o seletor de atividade do cabeçalho do DRE
 * (navy), as abas Resultado|Produção|Histórico (sublinhado) e as abas do `RateioDetalheModal`
 * (a pílula do Radix). Três marcações para a mesma pergunta — "qual está aberta?" — obrigavam o
 * operador a reaprender a resposta em cada tela. Sobreviveu o do cabeçalho do DRE.
 * ⚠ ELE NÃO É UM `Tabs`: não controla conteúdo, só devolve a escolha. Onde o Radix já governa as
 * abas, ele entra no lugar da `TabsList` e o `TabsContent` continua lendo o valor do contexto.
 */
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface OpcaoSegmentada<T extends string> {
  valor: T;
  rotulo: ReactNode;
  /** Desligada e visível — diz para onde a tela vai sem fingir que já chegou. */
  desabilitada?: boolean;
  title?: string;
}

export function Segmentado<T extends string>({
  valor, onEscolher, opcoes, altura = 26, fonte, className, sugestao, sobreNavy,
}: {
  valor: T;
  /* ⚠ `NoInfer` AQUI TAMBÉM, e pelo mesmo motivo: um `setState` chega como
     `Dispatch<SetStateAction<T>>`, cujo parâmetro é `T | ((p: T) => T)` — inferir a partir dele
     arrastava a função para dentro de `T`. Quem define `T` é o `valor`, e só ele. */
  onEscolher: (v: NoInfer<T>) => void;
  /**
   * ⚠ `NoInfer` NÃO É DECORAÇÃO: sem ele o TS junta os candidatos de `valor` (a união literal) e
   * de `opcoes` (onde `valor: string` alarga na literal de objeto) e resolve `T` como `string` —
   * aí `onEscolher` passa a pedir `(v: string) => void` e um `setState` tipado não encaixa. Com
   * `NoInfer`, quem decide `T` é só o `valor`, e as opções são CONFERIDAS contra ele. De quebra,
   * uma opção com chave errada vira erro de compilação em vez de um botão que não seleciona.
   */
  opcoes: ReadonlyArray<OpcaoSegmentada<NoInfer<T>>>;
  /** 26 é o padrão (abas e linhas de controle); 22 para as réguas de cabeçalho; 20 dentro de um
      card da faixa, onde ele ocupa o lugar do número (DRE-CASCATA-03b-fix4); 28 quando ele mora numa
      linha de campos de formulário (a régua dos modais em blocos, `REGUA_CAMPO`). */
  /* FIN-CONTRATO-CRONOGRAMA-01 — 24 na linha de campos de 24px da aba Condições do cadastro de contrato */
  /* MOBILE-01 — 44 no celular (o app de bolso): a RÉGUA DO TOQUE pede alvo de pelo menos 44 px */
  altura?: 20 | 22 | 24 | 26 | 28 | 44;
  /** ⚠ 9px SÓ DENTRO DO CARD, e é a exceção declarada do DRE: fora dela o piso da casa é 9,5. */
  fonte?: number;
  className?: string;
  /** FIN-CONTRATO-NC-SALVAR-01 — o valor marcado é SUGESTÃO (inferido), ainda não escolhido: tom âmbar tracejado no lugar do navy. Clicar
      nele (o mesmo valor) chama `onEscolher` e passa a ser escolha. Sem a prop, o componente é o de sempre. */
  sugestao?: boolean;
  /** PERIODO-POPUP-VISUAL-01 — sobre a FAIXA NAVY (as abas do popup do Período): o escolhido em branco com o texto navy, os outros em branco
   *  translúcido (o navy sobre navy sumiria). Só a pintura muda; o gesto e as medidas são os mesmos. */
  sobreNavy?: boolean;
}) {
  return (
    /* ⚠ `overflow-hidden` + `rounded-md` NO PAI: é ele que recorta o preenchimento do botão
       selecionado nos cantos. Arredondar o botão faria o navy descolar da borda. */
    <div className={cn('inline-flex shrink-0 overflow-hidden rounded-md border', sobreNavy && 'border-white/35', className)}
      style={{ height: altura }}>
      {opcoes.map(o => {
        const ativa = o.valor === valor;
        return (
          <button key={o.valor} type="button" disabled={o.desabilitada} title={o.title} data-sugestao={ativa && sugestao ? 'sim' : undefined}
            onClick={() => { if (!o.desabilitada) onEscolher(o.valor); }}
            style={fonte ? { fontSize: fonte, paddingLeft: 5, paddingRight: 5 } : undefined}
            className={cn('whitespace-nowrap px-2 text-[10px] font-medium transition-colors',
              ativa && sugestao
                ? 'bg-amber-50 text-amber-800 outline outline-1 -outline-offset-2 outline-dashed outline-amber-500'
                : ativa
                ? (sobreNavy ? 'bg-white font-semibold text-navy' : 'bg-primary text-primary-foreground')
                : (sobreNavy ? 'bg-transparent text-white/80 hover:bg-white/15' : 'bg-transparent text-muted-foreground hover:bg-muted'),
              o.desabilitada && 'cursor-default opacity-50 hover:bg-transparent')}>
            {o.rotulo}
          </button>
        );
      })}
    </div>
  );
}
