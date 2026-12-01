/**
 * NF-FORMATO-01 (Chat 01/12 08:10, pedido do Gabriel) — UM formatador só nas telas de nota: o nº da NF pelo `formatarNF` ("000.182.657") e o
 * valor pelo `formatMoeda` ("R$ 7.147,40"), os dois de `lib/calculos/formatters`. Este teste lê a FONTE das telas e falha se uma delas volta a
 * ter o seu formatador local (o `nfFalada` da Caixa, o `reais` de texto próprio do quadro Nota × lançamento, o `brl` da Receita) ou a mostrar
 * o nº pelas outras regras (`numeroDaNota`/`numeroFalado`, que seguem só no que GRAVA e no leitor da Caixa — mexer neles muda a assinatura
 * do leitor, `leituraGravada.test.ts`).
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { formatarNF, formatMoeda } from '@/lib/calculos/formatters';
import { numeroDaNota } from '@/lib/financeiro/nfe/formatos';

const RAIZ = path.resolve(__dirname, '../../..');
const TELAS = [
  'src/components/fiscal/NotasDaReceitaDialog.tsx',
  'src/components/financeiro-v2/CaixaDeBoletosDialog.tsx',
  'src/components/financeiro-v2/LigarEntregaDaCaixaDialog.tsx',
  'src/components/financeiro-v2/NovoDeXmlDialog.tsx',
  'src/components/financeiro-v2/NotaFiscalDialog.tsx',
  'src/components/financeiro-v2/NotaXLancamentoQuadro.tsx',
  'src/components/financeiro-v2/ItensDaNota.tsx',
  'src/components/financeiro-v2/DanfeDasNotasGuardadasDialog.tsx',
  'src/components/financeiro-v2/ItensDasNotasGuardadasDialog.tsx',
  /* Chat 01/12 08:15 (c): a compra parcelada — o Resumo do Editar e a coluna NF da lista */
  'src/components/financiamentos/ObrigacaoDialog.tsx',
  'src/pages/FinanciamentosListaPage.tsx',
] as const;
const fonte = (f: string) => fs.readFileSync(path.join(RAIZ, f), 'utf8');

describe('NF-FORMATO-01 — a regra (os exemplos do Chat)', () => {
  it('nº da NF: 182657 → 000.182.657 · 31726 → 000.031.726; valor: 7.147,40 → "R$ 7.147,40"', () => {
    expect([formatarNF('182657'), formatarNF('31726')]).toEqual(['000.182.657', '000.031.726']);
    expect(formatMoeda(7147.4)).toBe('R$\u00a07.147,40');
  });
  it('o `numeroDaNota` (que segue no gravador e no leitor) dá o MESMO texto de 1 a 9 dígitos — é a mesma regra, não um 2º formato', () => {
    const casos = ['7', '42', '937', '31726', '182657', '7086649', '12345678', '123456789', '000182657'];
    expect(casos.map(numeroDaNota)).toEqual(casos.map((c) => formatarNF(c)));
  });
});

describe('NF-FORMATO-01 — as telas de nota usam o formatador da casa', () => {
  it.each(TELAS)('%s: importa o formatador da casa e não mostra o nº por outra regra', (f) => {
    const s = fonte(f);
    expect(s).toMatch(/import \{[^}]*\bformatarNF\b[^}]*\} from '@\/lib\/calculos\/formatters'/);
    expect(s).not.toMatch(/\bnfFalada\b|\bnumeroDaNota\(|\bnumeroFalado\(/);
  });
  it('nenhuma tela de nota põe "R$ " na frente de um formatador que já traz o "R$" (o "R$ R$ 7.147,40" do Resumo da compra)', () => {
    const dobrado = TELAS.filter((f) => /R\$ \$\{(?:brl|formatMoeda)\(/.test(fonte(f)));
    expect(dobrado).toEqual([]);
  });
  it('nenhuma tela de nota tem valor em texto próprio (toLocaleString com 2 casas)', () => {
    const comLocal = TELAS.filter((f) => /toLocaleString\('pt-BR', \{ minimumFractionDigits: 2/.test(fonte(f)));
    expect(comLocal).toEqual([]);
  });
});
