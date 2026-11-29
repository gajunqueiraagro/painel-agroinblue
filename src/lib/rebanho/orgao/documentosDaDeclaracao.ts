/**
 * REBANHO-ORGAO-01 F3 (Gabriel 28/11): ONDE VER os PDFs soltos na Declaração. Os arquivos já moram no bucket dos documentos da pecuária
 * (`pec-documentos`, `<cliente>/orgao/<etapa>/<fazenda>/…`) e a declaração da fazenda aponta para eles (saldo_arquivo, extrato_arquivo,
 * comprovante_arquivo e, o da declaração anterior, em `editados.ultima_declaracao.arquivo`). Aqui só se LISTA — nada paralelo.
 * "Desfazer" tira o arquivo da declaração (com trilha, pela RPC de sempre); o arquivo não se apaga.
 */
import type { DeclaracaoGravada } from './declaracaoApi';
import { editadosComUltima, ultimaInformadaDe } from './ultimaDeclaracao';
import { editadosComLaudos, laudosDe } from './fluxoDaDeclaracao';

export type QualDocumento = 'saldo' | 'extrato' | 'declaracao_anterior' | 'comprovante' | 'laudo';
export interface DocumentoDaDeclaracao {
  qual: QualDocumento;
  tipo: string;
  caminho: string;
  nome: string;
  /** 'AAAA-MM-DD' ou null (sem data guardada = "—") */
  quando: string | null;
  lido: boolean;
  /** por que não dá para desfazer (null = dá) */
  semDesfazer: string | null;
}

const ehObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const dia = (x: unknown): string | null => (typeof x === 'string' && /^\d{4}-\d{2}-\d{2}/.test(x) ? x.slice(0, 10) : null);
const nomeDe = (caminho: string): string => caminho.split('/').pop() ?? caminho;

/** Os documentos da fazenda na etapa, na ordem dos passos. `lidos` = o que o leitor reconheceu (comprovante/extrato). */
export function documentosDaDeclaracao(d: DeclaracaoGravada | null, lidos: { comprovante: boolean; extrato: boolean }): DocumentoDaDeclaracao[] {
  if (!d) return [];
  const declarada = d.status === 'declarada';
  const travada = declarada ? 'declarada: desfaça o declarado antes' : null;
  const out: DocumentoDaDeclaracao[] = [];
  if (d.saldoArquivo) out.push({ qual: 'saldo', tipo: 'Comprovante de Saldo', caminho: d.saldoArquivo, nome: nomeDe(d.saldoArquivo),
    quando: ehObj(d.saldo) ? dia(d.saldo.lido_em) : null, lido: lidos.comprovante, semDesfazer: travada });
  if (d.extratoArquivo) out.push({ qual: 'extrato', tipo: 'Extrato do Produtor', caminho: d.extratoArquivo, nome: nomeDe(d.extratoArquivo),
    quando: ehObj(d.extrato) ? dia(d.extrato.lido_em) : null, lido: lidos.extrato, semDesfazer: travada });
  const u = ultimaInformadaDe(d.editados);
  if (u?.arquivo) out.push({ qual: 'declaracao_anterior', tipo: 'Comprovante da Declaração anterior', caminho: u.arquivo, nome: nomeDe(u.arquivo),
    quando: dia(u.lidoEm), lido: true, semDesfazer: travada });
  for (const l of laudosDe(d.editados)) {
    out.push({ qual: 'laudo', tipo: 'Laudo do veterinário', caminho: l.arquivo, nome: l.nome, quando: dia(l.em), lido: true, semDesfazer: travada });
  }
  if (d.comprovanteArquivo) out.push({ qual: 'comprovante', tipo: 'Comprovante desta declaração', caminho: d.comprovanteArquivo,
    nome: nomeDe(d.comprovanteArquivo), quando: dia(d.declaradaEm), lido: true, semDesfazer: 'é o comprovante do declarado: desfaça o declarado' });
  return out;
}

/** Os campos que a RPC grava para tirar um documento da declaração (o arquivo fica no bucket). */
export function camposParaDesfazer(qual: Exclude<QualDocumento, 'comprovante'>, editados: unknown, caminho?: string): Record<string, unknown> {
  if (qual === 'laudo') return { editados: editadosComLaudos(editados, laudosDe(editados).filter((l) => l.arquivo !== caminho)) };
  if (qual === 'saldo') return { saldo: null, saldo_arquivo: null };
  if (qual === 'extrato') return { extrato: null, extrato_arquivo: null };
  /* o comprovante da declaração anterior trouxe a DATA: desfazer tira o arquivo e a data juntos (a tela volta a pedir a data) */
  return { editados: editadosComUltima(editados, null) };
}
