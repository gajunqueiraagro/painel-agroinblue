/**
 * V2Sidebar — Etapa 5 do plano incremental
 *
 * Sidebar enxuta com 5 itens top-level:
 *   Visão Geral · Rebanho · Financeiro · Planejamento · Configurações
 *
 * Rebanho / Financeiro / Planejamento chamam onDrawerToggle(id) — toggle:
 *   - mesmo grupo → fecha (null)
 *   - outro grupo → troca conteúdo do drawer
 *
 * V2Section e NAV_GRUPOS são sourced de navGrupos.ts.
 * V2Section é re-exportado para manter compatibilidade com V2Index.
 */
import { ReactNode } from 'react';
import {
  LayoutDashboard, Beef, DollarSign, Target,
  Settings, ChevronRight,
  Briefcase, ShieldCheck, Folder, ChevronsLeft, ChevronsRight, Building2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { LogoAgroinblue } from '@/components/marca/LogoAgroinblue';
import { useCliente } from '@/contexts/ClienteContext';
import { useBpoAtivo } from '@/hooks/useBpoAtivo';
import { SECTION_TO_GROUP } from '@/v2/lib/navGrupos';
import { gruposVisiveis, nivelDaTela } from '@/v2/lib/acessoTelas';

// Re-export V2Section para compatibilidade com V2Index e V2MobileNav
export type { V2Section } from '@/v2/lib/navGrupos';
import type { V2Section } from '@/v2/lib/navGrupos';

// ─── Props ────────────────────────────────────────────────────────────────────

export interface V2SidebarProps {
  activeSection: V2Section;
  onNavigate: (s: V2Section) => void;
  drawerAtivo?: string | null;
  onDrawerToggle?: (id: string | null) => void;
  clienteSelector?: ReactNode;
  fazendaSelector?: ReactNode;
  className?: string;
  /** RESUMO-CLIENTES-01 — no "Resumo dos clientes" o menu do cliente some e entram as abas do painel. */
  menuDoPainel?: ReactNode;
  /** UI-ESPACO-01 — a barra só com os ícones (44px); o botão no topo, ao lado do logo, alterna (a escolha é do usuário, no banco) */
  recolhida?: boolean;
  onAlternarRecolhida?: () => void;
}

// Ícones dos grupos (ordem idêntica ao NAV_GRUPOS)
const GRUPO_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  rebanho:      Beef,
  financeiro:   DollarSign,
  planejamento: Target,
  validar:      ShieldCheck,
  executivo:    Briefcase,
  auditoria:    ShieldCheck,
  cadastros:    Folder,
};

/* UI-SIDEBAR-ESTREITA-01 — A LARGURA DA BARRA LATERAL E' UMA SO', AQUI (Gabriel 21/10/2026; era 176, e antes 208). Medida no Chromium
   com a Inter (12px/500): o maior item do menu e' "Planejamento" com o icone e a seta — 16 + 8 + 77,8 + 8 + 12 = 121,8px de conteudo —
   + 8 + 8 do botao + 6 + 6 da navegacao = 149,8; a linha do logo pede 10 + 44,3 + 8 + 75,1 ("Agroinblue", 14px/700) + 10 = 147,4.
   152px deixa 2,2px de folga no menu. Nome de cliente ou de fazenda maior que o seletor corta com "…" (nome inteiro no `title`).
   Quem precisa da largura da barra (a bancada do `check:ui-cortes`) le' esta constante; nenhuma tela calibra largura por ela. */
/* UI-VARREDURA-01 L5 v2 (Gabriel 03/11/2026 12:32: a lateral DIMINUI — nunca mais que os 152 de antes; alvo 140–148). Item 12px · 28px ·
   ícone 16 · 8px entre ícone e texto. Medido no Chromium com a Inter (12px/500): "Planejamento" = 77,8px; com o ícone, os dois espaços de
   8, a seta de 12 e o padding do botão (6 + 6): 133,8; + o da navegação (4 + 4) = 141,8. 144px deixa 2,2px de folga. A tela à direita
   ganha 8px (152 → 144). */
export const LARGURA_DA_LATERAL = 144;
/* UI-ESPACO-01 (mock aprovado 28/11 09:37; botão no TOPO, correção 09:43) — RECOLHIDA: só os ícones. Item 28px · ícone 16 centrado +
   o padding da navegação (4 + 4) = 44px; a tela à direita ganha 100px. O nome de cada item fica no `title`; o grupo abre o submenu (o
   painel de sempre) ao passar o mouse. Os seletores de cliente e fazenda não cabem: viram UM ícone que reabre a barra. */
export const LARGURA_RECOLHIDA = 44;

/* UI-VARREDURA-01 L5 — o item da lateral, UM lugar só (eram três cópias). Ativo: fundo 16% + barra branca de 3px à esquerda + negrito;
   hover discreto (7%). O `before:` é a barra; ela não ocupa largura (absoluta), então ativar não empurra o texto. */
const ITEM_LATERAL = 'relative w-full h-7 flex items-center gap-2 px-1.5 rounded-md text-xs font-medium transition-colors text-left';
const ITEM_ATIVO = "bg-primary-foreground/[0.16] text-primary-foreground font-semibold before:content-[''] before:absolute before:left-0 before:top-[6px] before:bottom-[6px] before:w-[3px] before:rounded-sm before:bg-primary-foreground";
const ITEM_INATIVO = 'text-primary-foreground/80 hover:bg-primary-foreground/[0.07] hover:text-primary-foreground';
const ICONE_LATERAL = 'h-4 w-4 shrink-0';

// ─── Componente ───────────────────────────────────────────────────────────────

export function V2Sidebar({
  activeSection,
  onNavigate,
  drawerAtivo,
  onDrawerToggle,
  clienteSelector,
  fazendaSelector,
  className,
  menuDoPainel,
  recolhida = false,
  onAlternarRecolhida,
}: V2SidebarProps) {
  const { isAdmin, clienteAtual } = useCliente();
  /* ACESSOS-02a — o que se OFERECE vem de UM dono (`nivelDaTela`): grupo sem item visivel some, e os dois botoes soltos
     (Visão Geral, Configurações) somem para quem nao tem a tela. Para o admin nada muda. */
  const perfil = clienteAtual?.perfil ?? null;
  const bpoAtivo = useBpoAtivo(clienteAtual?.id);
  const veHome = nivelDaTela(perfil, isAdmin, 'home') !== 'nao';
  const veConfiguracoes = nivelDaTela(perfil, isAdmin, 'configuracoes') !== 'nao';
  const activeGroup = SECTION_TO_GROUP[activeSection] ?? null;

  function handleGroup(groupId: string) {
    if (!onDrawerToggle) return;
    onDrawerToggle(drawerAtivo === groupId ? null : groupId);
  }

  return (
    /* UI-SIDEBAR-ESTREITA-01: a largura e' `LARGURA_DA_LATERAL` (era 176, `w-44`). Texto que não cabe corta em UMA linha, com o nome
       inteiro no `title`. */
    <aside className={cn(
      'flex flex-col shrink-0 h-screen bg-primary text-primary-foreground overflow-hidden',
      className,
    )} style={{ width: recolhida ? LARGURA_RECOLHIDA : LARGURA_DA_LATERAL }} data-testid="barra-lateral" data-recolhida={recolhida ? 'sim' : 'nao'}>

      {/* Logo — MARCA-PADRAO-01: o compacto de fundo escuro (o nome em curvas, sem texto ao lado). A linha guarda a altura de antes
          (27px de conteúdo + 10 + 10), para o menu não subir. 144 − 8 − 8 = 128px de largura; o compacto a 20px de altura mede 120px. */}
      {/* UI-ESPACO-01: o botão de recolher fica NO TOPO, ao lado do logo (Gabriel 09:43); recolhida, o logo (120px) não cabe e o botão
          fica sozinho, centrado, no mesmo lugar */}
      <div className={cn('flex items-center border-b border-primary-foreground/10 shrink-0', recolhida ? 'justify-center px-0' : 'gap-1 px-2')}
        style={{ minHeight: 47 }}>
        {/* 144 − 8 − 8 = 128px: o botão (28) + 4 de espaço deixam 96 para o logo — o compacto mede 120px a 20px de altura, então 16px */}
        {!recolhida && <LogoAgroinblue variante="compacto" fundo="escuro" alturaPx={16} className="shrink-0" />}
        {onAlternarRecolhida && (
          <button type="button" onClick={onAlternarRecolhida} data-testid="recolher-barra"
            title={recolhida ? 'Abrir a barra' : 'Recolher a barra (fica só com os ícones; a escolha fica guardada para você)'}
            aria-label={recolhida ? 'Abrir a barra' : 'Recolher a barra'}
            className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-primary-foreground/80 hover:bg-primary-foreground/[0.07] hover:text-primary-foreground">
            {recolhida ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Seletores */}
      {recolhida && (clienteSelector || fazendaSelector) && (
        <div className="flex justify-center py-1.5 border-b border-primary-foreground/10 shrink-0">
          <button type="button" onClick={onAlternarRecolhida} title="Cliente e fazenda — abrir a barra para trocar" aria-label="Cliente e fazenda"
            data-testid="seletores-recolhidos" className={cn(ITEM_LATERAL, 'w-7 justify-center px-0', ITEM_INATIVO)}>
            <Building2 className={ICONE_LATERAL} />
          </button>
        </div>
      )}
      {!recolhida && (clienteSelector || fazendaSelector) && (
        <div className="px-1 py-1.5 border-b border-primary-foreground/10 space-y-1 shrink-0">
          {/* `[&_button>span]:flex-1`: o nome fica colado ao icone; sem ele um nome curto ia para o meio do campo */}
          {clienteSelector && (
            <div className="[&_button>span]:flex-1 [&_button]:w-full [&_button]:min-w-0 [&_button]:text-[11px] [&_button]:h-[30px] [&_button]:px-1.5 [&_button]:bg-primary-foreground/10 [&_button]:text-primary-foreground [&_button]:border-0">
              {clienteSelector}
            </div>
          )}
          {/* UI-SIDEBAR-ESTREITA-01 — LUGAR RESERVADO: cliente com uma fazenda so' (e o Resumo dos clientes) nao tem seletor de fazenda;
              sem o lugar, trocar de cliente subia o menu inteiro 34px. A linha de 30px (L5) existe sempre que ha' o seletor de cliente. */}
          {fazendaSelector ? (
            <div className="[&_button]:w-full [&_button]:min-w-0 [&_button]:text-[11px] [&_button]:h-[30px] [&_button]:px-1.5 [&_button]:bg-primary-foreground/10 [&_button]:text-primary-foreground [&_button]:border-0">
              {fazendaSelector}
            </div>
          ) : clienteSelector ? <div className="h-[30px]" aria-hidden data-testid="lugar-do-seletor-de-fazenda" /> : null}
        </div>
      )}

      {/* Navegação — 5 itens top-level */}
      <nav className="flex-1 overflow-y-auto py-1.5 px-1">
        {menuDoPainel ?? (<>

        {/* Visão Geral */}
        {veHome && (
        <button
          onClick={() => { onNavigate('home'); onDrawerToggle?.(null); }}
          title={recolhida ? 'Visão geral' : undefined}
          className={cn(ITEM_LATERAL, recolhida && 'justify-center px-0', activeSection === 'home' ? ITEM_ATIVO : ITEM_INATIVO)}
        >
          <LayoutDashboard className={ICONE_LATERAL} />
          {!recolhida && <span className="min-w-0 truncate" title="Visão geral">Visão geral</span>}
        </button>
        )}

        {/* Grupos com drawer — Rebanho, Financeiro, Planejamento */}
        {/* ⚠ O GRUPO "Validar" SO' APARECE PARA O ADMIN — PR-VALIDAR-01. `isAdmin` ja'
            existe no `ClienteContext` (RPC `is_admin_agroinblue`, com cache por usuario),
            entao nao ha hook novo: o front ja sabia, faltava perguntar. */}
        {gruposVisiveis(perfil, isAdmin, { bpoAtivo }).map((grupo) => {
          const Icon = GRUPO_ICONS[grupo.id] ?? Target;
          const isDrawerOpen  = drawerAtivo === grupo.id;
          const isGroupActive = activeGroup  === grupo.id;
          const isHighlighted = isDrawerOpen || isGroupActive;

          return (
            <button
              key={grupo.id}
              onClick={() => handleGroup(grupo.id)}
              /* UI-ESPACO-01: recolhida, o submenu (o painel do grupo) abre ao passar o mouse */
              onMouseEnter={recolhida && !isDrawerOpen ? () => onDrawerToggle?.(grupo.id) : undefined}
              title={recolhida ? grupo.label : undefined}
              data-testid={`grupo-lateral-${grupo.id}`}
              className={cn(ITEM_LATERAL, recolhida ? 'justify-center px-0' : 'justify-between', isHighlighted ? ITEM_ATIVO : ITEM_INATIVO)}
            >
              <span className="flex min-w-0 items-center gap-2">
                <Icon className={ICONE_LATERAL} />
                {!recolhida && <span className="min-w-0 truncate" title={grupo.label}>{grupo.label}</span>}
              </span>
              {!recolhida && <ChevronRight className={cn(
                'h-3 w-3 shrink-0 transition-transform duration-200',
                isDrawerOpen && 'rotate-90',
              )} />}
            </button>
          );
        })}

        {/* Configurações */}
        {veConfiguracoes && (
        <button
          onClick={() => { onNavigate('configuracoes'); onDrawerToggle?.(null); }}
          title={recolhida ? 'Configurações' : undefined}
          className={cn(ITEM_LATERAL, recolhida && 'justify-center px-0', activeSection === 'configuracoes' ? ITEM_ATIVO : ITEM_INATIVO)}
        >
          <Settings className={ICONE_LATERAL} />
          {!recolhida && <span className="min-w-0 truncate" title="Configurações">Configurações</span>}
        </button>
        )}
        </>)}

      </nav>

      {/* ⚠ O RODAPÉ SAIU — ACESSO-CONVITE-01 (D5). Ele guardava só a 🔑 do "Alterar senha" (o "Sair" já tinha ido para a
          `BarraSecao` no PR-BARRA-UNICA-01c). O "Trocar senha" foi para o mesmo lugar do Sair: a barra do topo existe no
          computador E no celular, e a sidebar só no computador. */}

    </aside>
  );
}
