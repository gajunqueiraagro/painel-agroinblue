/**
 * CPR-REGUA-03 (4) (homologação do Gabriel 02/12 17:55) — A LINHA "Caixa inicial · dd/mm/aaaa" DIZ SE O SALDO ESTÁ CONCILIADO.
 * PURO. A fonte é a MESMA do resto da tela e da Conciliação: a âncora de cada conta (`estimarSaldoEmCaixa` → `ancoraPorConta`, o saldo
 * declarado que FECHA na posição dele, pela `saldoConfere` da Conciliação) e as contas sem nenhum saldo conferido (`semAncora`).
 *  - conciliado: TODA conta tem a âncora na data do caixa inicial ou depois → "✓ conciliado até dd/mm/aaaa";
 *  - pendente: alguma conta parou ANTES da data (ou nunca teve saldo conferido) → "N contas sem conciliar", com o ⓘ conta a conta;
 *  - sem dado: nenhuma conta (a linha fica como hoje).
 * Período futuro: o caixa inicial é o de HOJE estimado — a data que vale é a véspera de hoje.
 */
export interface ContaDoCaixaInicial { id: string; nome: string }
export interface PendenteDoCaixaInicial { nome: string; ate: string | null }
export interface ConciliacaoDoCaixaInicial {
  tipo: 'conciliado' | 'pendente' | 'sem_dado';
  /** a data que se conferiu (aaaa-mm-dd) */
  data: string;
  pendentes: PendenteDoCaixaInicial[];
  frase: string;
  /** o ⓘ: conta a conta, "Nome: conciliado até dd/mm/aaaa" ou "Nome: sem saldo conferido" */
  dica: string;
}

const br = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

export function conciliacaoDoCaixaInicial(
  dataInicial: string, vesperaDeHoje: string, contas: readonly ContaDoCaixaInicial[],
  ancoraPorConta: readonly { contaId: string; data: string }[], semAncora: readonly string[],
): ConciliacaoDoCaixaInicial {
  const data = dataInicial > vesperaDeHoje ? vesperaDeHoje : dataInicial;
  if (contas.length === 0) return { tipo: 'sem_dado', data, pendentes: [], frase: '', dica: '' };
  const ancora = new Map(ancoraPorConta.map((a) => [a.contaId, a.data]));
  const sem = new Set(semAncora);
  const linhas = contas.map((c) => ({ nome: c.nome, ate: ancora.get(c.id) ?? null, semSaldo: sem.has(c.nome) || !ancora.has(c.id) }));
  const pendentes = linhas.filter((l) => l.semSaldo || (l.ate != null && l.ate < data)).map((l) => ({ nome: l.nome, ate: l.semSaldo ? null : l.ate }));
  const dica = linhas.map((l) => `${l.nome}: ${l.semSaldo || l.ate == null ? 'sem saldo conferido' : `conciliado até ${br(l.ate)}`}`).join('\n');
  if (pendentes.length === 0) return { tipo: 'conciliado', data, pendentes, frase: `✓ conciliado até ${br(data)}`, dica };
  const frase = pendentes.length === 1 ? `1 conta sem conciliar até ${br(data)}` : `${pendentes.length} contas sem conciliar até ${br(data)}`;
  return { tipo: 'pendente', data, pendentes, frase, dica };
}
