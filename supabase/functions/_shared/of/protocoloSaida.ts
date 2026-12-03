/**
 * OF-IP-FIXO-01 · o PROTOCOLO entre a borda do Open Finance (Supabase) e a Lambda `agro-of-saida` (AWS sa-east-1, numa VPC com NAT +
 * Elastic IP: o IP FIXO que o provedor cadastra). Decisão do Gabriel 26/11: AWS, 1 NAT / 1 IP, o padrão HMAC da `agro-dfe-mtls`.
 * Usado pelos DOIS lados (a Lambda o empacota pelo esbuild); só WebCrypto. A assinatura é a MESMA da Lambda da Receita (`protocoloLambda`):
 *  · pedido: corpo JSON { v:1, metodo, caminho, corpo? } — o HOST nunca vem no pedido (é fixo na Lambda, `DESTINO_BASE`), e o caminho só
 *    passa se começar por um dos prefixos permitidos (`CAMINHOS_PERMITIDOS`); o TOKEN do provedor nunca sai da AWS (a Lambda o põe);
 *  · cabeçalhos x-agro-tempo / x-agro-nonce / x-agro-assinatura = HMAC-SHA-256(segredo, "POST\n/\n<tempo>\n<nonce>\n<sha256 do corpo>");
 *  · resposta assinada: HMAC(segredo, "RESP\n<nonce do pedido>\n<tempo>\n<sha256 do corpo>").
 * OF-OAUTH-01 (TecnoSpeed, ticket #927875: o token fixo é LEGADO até 03/2027 — vale o OAuth MANAGEMENT + OPERATIONAL por pagador):
 *  · `pagador` (opcional) = a CHAVE INTERNA do cliente (nunca o segredo): a Lambda usa a OPERATIONAL dele; `/api/v1/payer` usa a MANAGEMENT;
 *  · PUT só em `/api/v1/payer` (ativar o extrato do pagador) e em `/api/v1/account/<hash>/openfinance/revoke` (desligar);
 *  · nova falha `pagador` (a chave interna não tem par no cofre) e `credencial` (o provedor recusou o par no /oauth/token).
 */
export { CAB, deB64, hmacHex, iguaisHex, JANELA_S, NONCE_OK, paraB64, TEMPO_OK, textoDaResposta, textoDoPedido } from '../dfe/protocoloLambda.ts';

export const VERSAO_SAIDA = 1;
export type MetodoSaida = 'GET' | 'POST' | 'PUT';
export interface PedidoSaida { v: number; metodo: MetodoSaida; caminho: string; corpo?: string; pagador?: string }
export type FalhaSaida = 'nao_autorizado' | 'pedido' | 'caminho' | 'configuracao' | 'conexao' | 'tempo' | 'tls' | 'interno' | 'pagador' | 'credencial';
export type RespostaSaida = { ok: true; http: number; corpo: string } | { ok: false; falha: FalhaSaida };

/** o caminho: absoluto, sem "..", sem "//", sem esquema nem host, só os caracteres de uma URL comum, até 512 */
export const CAMINHO_OK = /^\/(?!.*\.\.)(?!.*\/\/)[A-Za-z0-9/_\-.~?=&%:,+]{0,511}$/;

/** os prefixos permitidos (a variável `CAMINHOS_PERMITIDOS`, separados por vírgula); vazio = NENHUM caminho passa */
export function prefixosPermitidos(v: string | undefined): string[] {
  return (v ?? '').split(',').map((s) => s.trim()).filter((s) => /^\/[A-Za-z0-9/_\-.]*$/.test(s));
}

/** o caminho só passa se for válido E começar por um prefixo permitido */
export function caminhoPermitido(caminho: unknown, prefixos: readonly string[]): caminho is string {
  return typeof caminho === 'string' && CAMINHO_OK.test(caminho) && prefixos.some((p) => caminho.startsWith(p));
}

/** OF-OAUTH-01 (Chat 18:47) — a SONDA DE CONECTIVIDADE: o caminho especial (nunca um caminho do provedor) em que a Lambda, depois da assinatura,
 *  do relógio e do nonce, faz UM POST <base>/oauth/token SEM credencial e devolve SÓ o status (o corpo do provedor é descartado). */
export const CAMINHO_DA_CONECTIVIDADE = '/agro-conectividade';
/** OF-TECNOSPEED-F5 (D2/D3, Gabriel 03/12) — dois caminhos ESPECIAIS (nunca do provedor): a chave PÚBLICA de envio (GET) e GRAVAR a chave
 *  OPERATIONAL de um pagador no cofre (POST; corpo = o par CIFRADO no navegador; `pagador` = a chave interna). A Lambda testa o par no
 *  /oauth/token antes de gravar e só devolve ok/falha — nunca o par, nunca o token. */
export const CAMINHO_DA_CHAVE_PUBLICA = '/agro-chave-publica';
export const CAMINHO_GRAVAR_OPERATIONAL = '/agro-gravar-operational';
/** OF-OAUTH-01 — a chave interna do pagador (nunca o segredo) */
export const PAGADOR_OK = /^[A-Za-z0-9_-]{1,64}$/;
/** OF-OAUTH-01 — o PUT só nos dois caminhos que a documentação pede (ativar o pagador; revogar a conta) */
export function putPermitido(caminho: string): boolean {
  return caminho === '/api/v1/payer' || /^\/api\/v1\/account\/[A-Za-z0-9_-]{1,128}\/openfinance\/revoke$/.test(caminho);
}
/** OF-OAUTH-01 — o cadastro do pagador é da MANAGEMENT (a Software House); todo o resto, da OPERATIONAL do pagador */
export const usaManagement = (caminho: string): boolean => caminho === '/api/v1/payer' || caminho.startsWith('/api/v1/payer?') || caminho.startsWith('/api/v1/payer/');

/** a base fixa do destino: só https, só o host (sem caminho, sem porta estranha, sem usuário) */
export function baseValida(v: string | undefined): string | null {
  if (!v) return null;
  try {
    const u = new URL(v);
    if (u.protocol !== 'https:' || u.username || u.password || (u.pathname !== '/' && u.pathname !== '') || u.search || u.hash) return null;
    return `https://${u.host}`;
  } catch { return null; }
}
