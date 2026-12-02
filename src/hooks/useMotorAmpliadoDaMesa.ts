/**
 * CONC-SUGESTOES-V2 B — o motor AMPLIADO de cada movimento sem par da mesa (a Conferência): 4 por vez, a tela pinta aos poucos
 * ("procurando…" na linha até a resposta). Só LEITURA; nada casa daqui.
 * ⚠ Até `ATE` linhas roda sozinho ao abrir (o custo é uma chamada por linha); acima disso só com `buscar()` (gesto) — a mesma regra
 *   do passo Casar do painel (`SUGESTOES_AO_ABRIR_ATE`).
 * CONC-EXATA-CASAR-NAO-APAGA (Gabriel 02/12 10:48, BB nov/2026: casou UMA exata e TODAS sumiram): a lista de sem par MUDAR não é mesa nova.
 *   Mesma mesa = algum id da lista nova já foi buscado: o que saiu (casou) só deixa de aparecer, o que voltou (desfez) busca SÓ ele, e o
 *   resto do resultado fica. Mesa nova (nenhum id em comum: outra conta/mês) zera. Lista vazia no meio da releitura não apaga nada.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motorAmpliadoDoMes, type RespostaDoAmpliado } from '@/lib/conciliacao/motorAmpliado';

export const MOTOR_DA_MESA_AO_ABRIR_ATE = 60;

/** A decisão quando a lista de sem par muda (pura, para o teste): o que fazer com o que já foi buscado. */
export function mudancaDaMesa(idsNovos: readonly string[], jaBuscados: ReadonlySet<string>, buscou: boolean):
  { tipo: 'nada' } | { tipo: 'mesma'; buscarSo: string[] } | { tipo: 'nova' } {
  if (!idsNovos.length) return { tipo: 'nada' };
  if (buscou && idsNovos.some((id) => jaBuscados.has(id))) return { tipo: 'mesma', buscarSo: idsNovos.filter((id) => !jaBuscados.has(id)) };
  return { tipo: 'nova' };
}

export function useMotorAmpliadoDaMesa(clienteId: string | null, extratoIds: readonly string[], ligado = true) {
  /* tudo o que o motor respondeu NESTA mesa (inclusive de linha que já casou); o devolvido é só o das linhas sem par de agora */
  const [respostas, setRespostas] = useState<ReadonlyMap<string, RespostaDoAmpliado>>(new Map());
  const [emVoo, setEmVoo] = useState(0);
  /* CONC-EXATA-NAO-SUGERE (01/12): o motor já rodou para ESTA mesa? Acima do teto ele só roda pelo gesto — sem isto, "0" no lugar de "não buscado" */
  const [buscou, setBuscou] = useState(false);
  const buscouRef = useRef(false);
  const jaBuscados = useRef<Set<string>>(new Set());
  const chave = useMemo(() => [...extratoIds].sort().join(','), [extratoIds]);
  const ids = useMemo(() => (chave ? chave.split(',') : []), [chave]);
  const total = ids.length;
  /* a mesa da vez: resposta de mesa velha não pinta na nova */
  const mesa = useRef(0);

  const consultar = useCallback(async (lista: readonly string[]) => {
    if (!clienteId || !lista.length) return;
    const minha = mesa.current;
    for (const id of lista) jaBuscados.current.add(id);
    buscouRef.current = true;
    setBuscou(true);
    setEmVoo((n) => n + 1);
    try {
      await motorAmpliadoDoMes(clienteId, [...lista], (id, r) => {
        if (mesa.current !== minha) return;
        setRespostas((m) => { const n = new Map(m); n.set(id, r); return n; });
      });
    } finally {
      setEmVoo((n) => Math.max(0, n - 1));
    }
  }, [clienteId]);

  const zerar = useCallback(() => {
    mesa.current += 1;
    jaBuscados.current = new Set();
    buscouRef.current = false;
    setRespostas(new Map());
    setBuscou(false);
    setEmVoo(0);
  }, []);

  /* o gesto "buscar": refaz a mesa inteira de agora */
  const buscar = useCallback(async () => {
    zerar();
    await consultar(ids);
  }, [zerar, consultar, ids]);

  useEffect(() => {
    if (!ligado) return;
    const d = mudancaDaMesa(ids, jaBuscados.current, buscouRef.current);
    if (d.tipo === 'nada') return;
    if (d.tipo === 'mesma') {
      /* a que saiu (casou) é esquecida: se voltar (desfez), o motor responde de novo — o casar/desfazer mudou o que está livre */
      const agora = new Set(ids);
      for (const id of [...jaBuscados.current]) if (!agora.has(id)) jaBuscados.current.delete(id);
      if (d.buscarSo.length) void consultar(d.buscarSo);
      return;
    }
    zerar();
    if (ids.length <= MOTOR_DA_MESA_AO_ABRIR_ATE) void consultar(ids);
  }, [ids, ligado, consultar, zerar]);

  /* trocou de cliente ou saiu da tela: nada mais pinta */
  useEffect(() => () => { mesa.current += 1; }, [clienteId]);

  const porLinha = useMemo(() => {
    const m = new Map<string, RespostaDoAmpliado>();
    if (!ligado) return m;
    for (const id of ids) { const r = respostas.get(id); if (r) m.set(id, r); }
    return m;
  }, [respostas, ids, ligado]);

  return { porLinha, buscando: emVoo > 0, buscar, buscou: ligado && buscou, total, acimaDoTeto: total > MOTOR_DA_MESA_AO_ABRIR_ATE };
}
