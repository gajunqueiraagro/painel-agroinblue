/**
 * MARCA-PADRAO-01 — o ÚNICO componente do logo AGROinBLUE nas telas (menu, login, definir senha, abertura, página não encontrada, Header v1).
 * Nenhum ponto recria o nome em texto nem guarda cópia própria do arquivo: tudo passa por aqui (`src/lib/marca/marca.ts`).
 * A altura manda; a largura sai da proporção do arquivo. Abaixo de 28 px o horizontal vira compacto (regra do briefing).
 */
import { arquivoDoCarregando, arquivoDoLogo, NOME_DA_MARCA, ASSINATURA_DA_MARCA, type FundoDoLogo, type VarianteDoLogo } from '@/lib/marca/marca';

export function LogoAgroinblue({ variante = 'compacto', fundo = 'claro', alturaPx, className }: {
  variante?: VarianteDoLogo; fundo?: FundoDoLogo; alturaPx: number; className?: string;
}) {
  return (
    <img src={arquivoDoLogo(variante, fundo, alturaPx)} alt={`${NOME_DA_MARCA} · ${ASSINATURA_DA_MARCA}`} style={{ height: alturaPx, width: 'auto' }}
      className={className} data-testid="logo-agroinblue" data-variante={variante} draggable={false} />
  );
}

/**
 * UI-ATUALIZANDO-01 (Gabriel 27/11, mock aprovado) — A PEÇA ÚNICA da espera: as colunas animadas do kit + a frase (12px semibold, D1).
 * A MESMA nos dois estados: na ABERTURA (abaixo do logo, a tela inteira) e no ATUALIZANDO (no cartão sobre o véu, `VeuAtualizando`).
 */
export function PecaDoCarregando({ frase, fundo = 'claro' }: { frase: string; fundo?: FundoDoLogo }) {
  return (
    <div className="flex flex-col items-center gap-2.5 text-center" data-testid="peca-do-carregando">
      <img src={arquivoDoCarregando(fundo)} alt="" aria-hidden style={{ width: 44, height: 44 }} />
      <p className="m-0 whitespace-nowrap text-[12px] font-semibold leading-4 text-muted-foreground">{frase}</p>
    </div>
  );
}

/** A abertura/carregando: o logo + a peça (a animação respeita `prefers-reduced-motion` dentro do próprio SVG). */
export function CarregandoAgroinblue({ frase, fundo = 'claro' }: { frase: string; fundo?: FundoDoLogo }) {
  return (
    <div className="text-center flex flex-col items-center gap-3" data-testid="carregando-agroinblue">
      <LogoAgroinblue variante="compacto" fundo={fundo} alturaPx={32} />
      <PecaDoCarregando frase={frase} fundo={fundo} />
    </div>
  );
}
