/**
 * OF-OAUTH-01 · "Testar conexão" (Gabriel 19:27): o resultado da sonda de conectividade (openfinance-saida-sonda, modo "conectividade") em UMA
 * linha — Conectado (IP liberado) verde · Bloqueado (IP não liberado) vermelho · Sem resposta cinza — + a data/hora. Nunca o corpo nem o token:
 * só o `resultado` e a `frase` que a borda já devolve prontos.
 */
export type EstadoDaConexao = 'conectado' | 'bloqueado' | 'sem_resposta';
export interface ResultadoDoTeste { estado: EstadoDaConexao; rotulo: string; classe: string; frase: string }

export const ROTULO_DO_TESTE: Record<EstadoDaConexao, { rotulo: string; classe: string }> = {
  conectado: { rotulo: 'Conectado (IP liberado)', classe: 'text-[#1e7a4e]' },
  bloqueado: { rotulo: 'Bloqueado (IP não liberado)', classe: 'text-[#b42318]' },
  sem_resposta: { rotulo: 'Sem resposta', classe: 'text-muted-foreground' },
};

/** a resposta da borda (`{ ok, resultado, frase }`) → o estado da linha; qualquer coisa torta = "Sem resposta" */
export function resultadoDoTeste(corpo: unknown): ResultadoDoTeste {
  const g = (k: string) => (corpo && typeof corpo === 'object' ? Reflect.get(corpo, k) : undefined);
  const resultado = typeof g('resultado') === 'string' ? String(g('resultado')) : '';
  const frase = typeof g('frase') === 'string' ? String(g('frase')) : 'A sonda não respondeu.';
  const estado: EstadoDaConexao = g('ok') === true && /^provedor_(400|401)$/.test(resultado) ? 'conectado'
    : resultado === 'provedor_403' ? 'bloqueado' : 'sem_resposta';
  return { estado, ...ROTULO_DO_TESTE[estado], frase };
}

export const quandoDoTeste = (d: Date) =>
  `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
