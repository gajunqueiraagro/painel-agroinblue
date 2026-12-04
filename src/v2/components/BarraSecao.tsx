/**
 * BarraSecao — a faixa azul de 32px no topo das telas de seção. [PR-REC-01]
 *
 * ⚠ NASCEU DE UMA CÓPIA QUE IA VIRAR DUAS. O bloco é da `FinanciamentosListaPage`
 * (PR-PARC-01) e a Recorrências ia recebê-lo igual; a segunda cópia é o momento em que
 * um trecho vira componente, não a terceira — a terceira já é a divergência.
 * ⚠ AGORA ELA É A BARRA DO SHELL — PR-BARRA-UNICA-01a. Deixou de ser a faixa de duas telas
 * e passou a ser montada UMA vez no `V2Index`, com `area`/`secao` saindo do `navGrupos` —
 * a mesma fonte dos rótulos do menu, para o topo nunca discordar da lateral. Os dois usos
 * locais (Parcelamentos e Recorrências) saíram: com o shell montando a barra, eles
 * empilhavam duas.
 * ⚠ O E-MAIL VIROU NOME. Ele vinha do `useAuth` porque era o que existia; `profiles.nome`
 * diz quem está operando, e o e-mail fica de fallback dentro do `useProfileAtual` — a
 * decisão de qual mostrar não é desta barra.
 * ⚠ "SAIR" PASSOU A MORAR AQUI (adendo do 01c) e SAIU DA SIDEBAR no mesmo PR. Continua
 * havendo uma porta só — o que mudou foi qual: a sidebar não existe no mobile, e ali o
 * operador ficava sem saída.
 */
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';
import { KeyRound, LogOut } from 'lucide-react';
import { AlterarSenhaDialog } from '@/components/AlterarSenhaDialog';
import { useAuth } from '@/contexts/AuthContext';
import { useProfileAtual } from '@/v2/hooks/useProfileAtual';

export interface BarraSecaoProps {
  /** O primeiro nível do caminho — "Financeiro", "Rebanho"… */
  area: string;
  /** O segundo nível: onde se está. */
  secao: string;
  /**
   * UM CONTROLE À DIREITA, antes do nome — ATALHOS-PRODUCAO-01.
   *
   * ⚠ A BARRA NÃO CONHECE AS TELAS: quem monta o atalho (e decide em quais seções ele existe e o
   * que o clique faz) é o `V2Index`. Aqui é só o encaixe. Ausente, a barra fica como sempre foi.
   */
  atalho?: ReactNode;
  /** RESUMO-CLIENTES-01 — o ⚑ do consultor (só admin; quem passa reserva a largura). */
  aviso?: ReactNode;
  /**
   * VISAO-GERAL-02 (Gabriel 03/11/2026) — o caminho de VOLTA: "‹ Voltar à Visão Geral" à esquerda do caminho, em toda tela aberta
   * por um atalho da Visão Geral. Mora na barra (que tem altura declarada de 32px), então aparecer não empurra nada da tela.
   * Quem decide quando há volta é o `V2Index` (a regra de origem e volta).
   */
  voltar?: { rotulo: string; onVoltar: () => void };
  /** PEC-ABAS-01 — a tela tem o "‹ Voltar" no lugar dela: sem volta, o lugar fica RESERVADO (invisível), e o caminho não anda quando
   *  a volta aparece */
  reservarVoltar?: boolean;
}

export function BarraSecao({ area, secao, atalho, aviso, voltar, reservarVoltar = false }: BarraSecaoProps) {
  const { nome } = useProfileAtual();
  const { signOut, signOutTodos } = useAuth();
  return (
    /* ⚠ TODOS OS NÚMEROS DAQUI FORAM MEDIDOS, NÃO ESCOLHIDOS — PR-BARRA-FINANCAS-01. Saíram
       de `getComputedStyle` na barra do Finanças em 10/09/2026, e é por isso que são
       exatos até o `letter-spacing` de 0,275px: a barra tem de ser a MESMA nos dois
       produtos, e "parecida" é o que produz duas barras.
       ⚠ ELA JÁ FOI `#1e4b7a`, depois `bg-primary`, agora `--barra`. As duas primeiras eram
       tentativas de acertar de memória; esta é a medida. O token é próprio porque a sidebar
       do Agro NÃO acompanha — quando a barra usava `bg-primary`, mexer numa arrastava a
       outra.
       ⚠ 32px DECLARADOS, não derivados de padding: a barra é o topo de TODAS as telas, e a
       altura dela entra na conta de altura útil de cada lista abaixo. Medida declarada é
       medida que não muda quando o conteúdo muda. */
    /* ⚠ px-2 (8px), ERA px-3 — FIN-LISTA-VISUAL-05. A barra desceu JUNTO com a lista de
       Lançamentos para as duas continuarem na mesma vertical; mover só a lista desfaria o
       alinhamento que o VISUAL-04 acabara de acertar.
       ⚠ E ELA É A BARRA DE TODAS AS SEÇÕES: o título de qualquer tela do /v2 andou 4px para
       a esquerda junto. Não havia lei única de recuo para quebrar — medido, 51 telas usam
       px-3 e 53 usam px-4 —, mas quem for alinhar outra tela alinha com 8, não com 12. */
    <header
      className="sticky top-0 z-40 flex h-8 shrink-0 items-center justify-between gap-2 px-1 shadow-md"
      style={{ background: 'hsl(var(--barra))' }}
    >
      {/* ⚠ 11px NOS TRÊS, e a hierarquia é só de PESO e de opacidade: o grupo se afirma
          (600, branco), a tela acompanha (400, /90) e o separador recua (/40) — ele
          organiza, não informa. Tamanhos diferentes fariam a linha subir e descer. */}
      <div className="flex min-w-0 items-center gap-1.5">
        {voltar && (
          <button type="button" onClick={voltar.onVoltar} data-testid="barra-voltar"
            className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white hover:bg-white/15"
            style={{ letterSpacing: '0.275px' }}>
            ‹ {voltar.rotulo}
          </button>
        )}
        {!voltar && reservarVoltar && (
          <span aria-hidden data-testid="barra-voltar-reservado" className="invisible shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold leading-none"
            style={{ letterSpacing: '0.275px' }}>‹ Voltar</span>
        )}
        {/* UI-CLEAN-01 (2) — o "g" de "pagar" CORTADO: `truncate` (overflow hidden) com `leading-none` (caixa de 10px) corta a perna das
            letras (g, p, q, j, y). A caixa tem a altura da letra INTEIRA (13px); a barra é de 32px, nada anda. */}
        <p className="min-w-0 truncate text-[10px] leading-[13px] text-white" style={{ letterSpacing: '0.275px' }}>
          <span className="font-semibold">{area}</span>
          {/* PEC-ABAS-01 (gate de 05/11, 1000×600): com as abas na barra, a seção repete a aba marcada — abaixo de 1.100px ela sai e a
              área fica (o "Lançar movimentação" cortava 6px); de 1.100px para cima, como aprovado */}
          <span className={cn('mx-1 font-semibold text-white/40', atalho && 'hidden min-[1100px]:inline')}>/</span>
          <span className={cn('font-normal text-white/90', atalho && 'hidden min-[1100px]:inline')} data-testid="barra-secao-nome">{secao}</span>
        </p>
      </div>
      {/* ⚠ `ml-auto` NO ATALHO: com o `justify-between` da barra e tres filhos, a margem
          automatica e' o que o gruda a' direita, colado no nome — em vez de flutuar no meio. */}
      {atalho && <span className="ml-auto flex shrink-0 items-center">{atalho}</span>}
      <span className="flex shrink-0 items-center" style={{ gap: '8px' }}>
        {aviso}
        <span className="max-w-[260px] truncate text-[10px] font-normal text-white/65" title={nome}>{nome}</span>
        {/* ⚠ "SAIR" PASSA A VIVER AQUI — adendo do 01c. Ele estava no rodapé da sidebar, que
            no mobile nem existe: quem operava pelo celular não tinha por onde sair. Um
            lugar só, e é este; o ícone da sidebar saiu no mesmo PR. */}
        {/* ACESSO-CONVITE-01 (D5): o "Trocar senha" mora AQUI, ao lado do Sair — a barra existe no computador E no celular; a 🔑
            da sidebar (só computador) saiu no mesmo PR. */}
        <AlterarSenhaDialog trigger={
          <button type="button" title="Trocar senha" aria-label="Trocar senha" data-testid="barra-trocar-senha"
            className="shrink-0 text-white/80 transition-colors hover:text-white">
            <KeyRound style={{ width: 15, height: 15 }} />
          </button>
        } />
        {/* SEGURANCA-02 S2 (D4, C do mock): o Sair abre o menu — "Sair" (esta aba/aparelho) e "Sair de todos os dispositivos"
            (`scope: 'global'`, derruba a sessão em todos os aparelhos). */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" title="Sair" aria-label="Sair" data-testid="barra-sair"
              className="shrink-0 text-white/80 transition-colors hover:text-white">
              <LogOut style={{ width: 16, height: 16 }} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem data-testid="barra-sair-todos" onSelect={() => { void signOutTodos(); }}>Sair de todos os dispositivos</DropdownMenuItem>
            <DropdownMenuItem data-testid="barra-sair-aqui" onSelect={() => { void signOut(); }}>Sair</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </span>
    </header>
  );
}
