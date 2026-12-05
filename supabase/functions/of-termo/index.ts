/**
 * OF-TERMO-01 · a borda do TERMO DE AUTORIZAÇÃO do Open Finance (TecnoSpeed). PÚBLICA para o titular (sem login: quem protege é o token de uso
 * único, 7 dias, só o hash no banco); as ações do admin conferem o JWT e o admin aqui dentro.
 *   { acao: 'abrir', token }                 → o termo preenchido + a situação (conta a abertura)
 *   { acao: 'assinar', token, nome, cpf }     → registra o aceite (CPF trava, nome tolerante: a regra é do banco) e gera o PDF com a página de evidências
 *   { acao: 'pdf', id }      (admin, JWT)     → gera o PDF de um termo assinado que ainda não tem (o presencial)
 *   { acao: 'baixar', id }   (admin, JWT)     → link de 5 minutos para baixar o PDF
 * A regra do texto mora em `_shared/of/termo.ts` (provada no vitest). O PDF vai para o armazenamento privado `fin-documentos` e o banco guarda o
 * SHA-256 e o caminho (`_fn_of_termo_registrar_pdf`, uma vez).
 * ⚠ Não loga token, nome, CPF, IP nem texto: só a ação e o resultado.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "https://esm.sh/pdf-lib@1.17.1";
import { blocosDoTermo, caminhoDoPdf, FRASE_RESTOS_DO_MODELO, ipParcial, linhasDasEvidencias, preencherTermo, restosDoModelo, type DadosDoTermo, type Trecho } from "../_shared/of/termo.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const BUCKET = "fin-documentos";
const TOKEN = /^[0-9a-f]{48}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const mascarado = (doc: string) => (doc.length === 11 ? `***.${doc.slice(3, 6)}.${doc.slice(6, 9)}-**`
  : doc.length === 14 ? `${doc.slice(0, 2)}.${doc.slice(2, 5)}.${doc.slice(5, 8)}/${doc.slice(8, 12)}-${doc.slice(12)}` : doc);

/** o que a fonte padrão do PDF (WinAnsi) não desenha vira o equivalente simples */
function paraWinAnsi(s: string): string {
  return s.replace(/☐/g, "[ ]").replace(/[✓✔]/g, "v").replace(/[^\u0000-ÿ—–‘’“”•…€™‹›]/g, "?");
}

async function sha256(bytes: Uint8Array): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** o PDF: o termo (blocos) + a página de evidências; rodapé com protocolo e página */
async function montarPdf(texto: string, evid: Array<[string, string]>, protocolo: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrito = await pdf.embedFont(StandardFonts.HelveticaBold);
  const italico = await pdf.embedFont(StandardFonts.HelveticaOblique);
  const L = 595, A = 842, M = 50, LARG = L - 2 * M;
  let pag: PDFPage = pdf.addPage([L, A]);
  let y = A - M;
  const nova = () => { pag = pdf.addPage([L, A]); y = A - M; };
  const precisa = (h: number) => { if (y - h < M + 20) nova(); };
  /* uma linha com trechos de fontes diferentes, quebrando por palavra */
  const escrever = (trechos: Trecho[], tam: number, fonteBase: PDFFont, recuo = 0, alt = tam * 1.4) => {
    const palavras: Array<{ t: string; f: PDFFont }> = [];
    for (const tr of trechos) for (const w of paraWinAnsi(tr.texto).split(/(\s+)/)) if (w) palavras.push({ t: w, f: tr.negrito ? negrito : fonteBase });
    let linha: Array<{ t: string; f: PDFFont }> = []; let largura = 0;
    const despeja = () => {
      precisa(alt);
      let x = M + recuo;
      for (const p of linha) { pag.drawText(p.t, { x, y: y - tam, size: tam, font: p.f, color: rgb(0.06, 0.09, 0.16) }); x += p.f.widthOfTextAtSize(p.t, tam); }
      y -= alt; linha = []; largura = 0;
    };
    for (const p of palavras) {
      const w = p.f.widthOfTextAtSize(p.t, tam);
      if (largura + w > LARG - recuo && linha.length) { despeja(); if (/^\s+$/.test(p.t)) continue; }
      linha.push(p); largura += w;
    }
    if (linha.length) despeja();
  };
  for (const b of blocosDoTermo(texto)) {
    if (b.tipo === "titulo") { y -= b.nivel === 1 ? 0 : 6; escrever(b.trechos.map((t) => ({ ...t, negrito: true })), b.nivel === 1 ? 14 : 11, negrito); y -= 4; }
    else if (b.tipo === "item") escrever([{ texto: "•  ", negrito: false }, ...b.trechos], 9.5, normal, 10);
    else if (b.tipo === "paragrafo") { escrever(b.trechos, 9.5, b.italico ? italico : normal); y -= 4; }
    else {
      for (const linha of b.linhas) {
        escrever(b.cabecalho.map((c, i) => ({ texto: `${c}: ${linha[i] ?? "—"}${i < b.cabecalho.length - 1 ? "  ·  " : ""}`, negrito: false })), 9, normal);
      }
      if (!b.linhas.length) escrever([{ texto: "(nenhuma conta)", negrito: false }], 9, normal);
      y -= 4;
    }
  }
  nova();
  escrever([{ texto: "Página de evidências do aceite eletrônico", negrito: true }], 13, negrito); y -= 6;
  for (const [r, v] of evid) { escrever([{ texto: `${r}: `, negrito: true }, { texto: v, negrito: false }], 9.5, normal); y -= 2; }
  y -= 8;
  escrever([{ texto: "A impressão digital (SHA-256) deste arquivo fica registrada no sistema AGROinBLUE no momento em que ele é gerado; qualquer alteração no arquivo muda essa impressão digital.", negrito: false }], 8.5, italico);
  const n = pdf.getPageCount();
  pdf.getPages().forEach((p, i) => p.drawText(paraWinAnsi(`Termo de Autorização — Open Finance · protocolo ${protocolo} · página ${i + 1}/${n}`), { x: M, y: 28, size: 7.5, font: normal, color: rgb(0.4, 0.45, 0.52) }));
  return await pdf.save();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (status: number, corpo: unknown) =>
    new Response(JSON.stringify(corpo), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json(405, { ok: false });
  const url = Deno.env.get("SUPABASE_URL");
  const servico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !servico) return json(503, { ok: false, frase: "O sistema não está configurado." });
  const admin = createClient(url, servico, { auth: { persistSession: false } });
  let corpo: Record<string, unknown> = {};
  try { const c = await req.json(); if (c && typeof c === "object") corpo = c; } catch { corpo = {}; }
  const acao = typeof corpo.acao === "string" ? corpo.acao : "";
  const fim = (status: number, c: Record<string, unknown>) => { console.log(JSON.stringify({ acao: acao.slice(0, 12), status, ok: c.ok === true })); return json(status, c); };
  /* a frase do banco (as nossas exceções são frases prontas; erro estranho nunca vai cru) */
  const frase = (e: { code?: string; message?: string } | null) => (e?.code === "22023" && e.message ? e.message : "Não consegui concluir agora. Tente de novo em instantes.");

  /* OF-TERMO-V3 — o item 6 mostra "código · nome do banco"; a assinatura da PJ leva o CPF MASCARADO do representante (do cadastro do produtor) */
  const lerBancos = async () => (await admin.from("bancos_referencia").select("codigo_banco, nome_banco, nome_curto").eq("ativo", true)).data ?? [];
  const repCpfDoToken = async (token: string): Promise<string | null> => {
    const hash = await sha256(new TextEncoder().encode(token));
    const { data: a } = await admin.from("openfinance_termo_assinaturas").select("titular_id").eq("token_hash", hash).maybeSingle();
    if (!a?.titular_id) return null;
    const { data: t } = await admin.from("fiscal_titulares").select("rep_cpf").eq("id", a.titular_id).maybeSingle();
    return t?.rep_cpf ? mascarado(t.rep_cpf) : null;
  };
  const dadosDoToken = async (token: string, data: Record<string, any>): Promise<DadosDoTermo> => ({ titular_nome: data.titular_nome,
    titular_documento_mascarado: data.titular_documento_mascarado, titular_endereco: data.titular_endereco, representado: data.representado,
    assinante_nome: data.assinante_nome, contas: Array.isArray(data.contas) ? data.contas : [], bancos: await lerBancos(),
    representante_cpf_mascarado: data.representado ? await repCpfDoToken(token) : null });

  /* o PDF de um termo assinado (uma vez); falhar aqui não desfaz o aceite */
  const gerarPdf = async (id: string): Promise<{ ok: boolean; frase?: string }> => {
    const { data: a } = await admin.from("openfinance_termo_assinaturas").select("*").eq("id", id).maybeSingle();
    if (!a || !a.assinado_em) return { ok: false, frase: "Termo não assinado." };
    if (a.pdf_sha256) return { ok: true };
    const { data: v } = await admin.from("openfinance_termo_tecnospeed_versoes").select("versao, texto, texto_md5").eq("versao", a.versao).maybeSingle();
    const { data: t } = await admin.from("fiscal_titulares").select("nome, documento, endereco, numero, bairro, municipio, uf, rep_nome, rep_cpf").eq("id", a.titular_id).maybeSingle();
    const bancos = await lerBancos();
    if (!v || !t) return { ok: false, frase: "Não achei o texto ou o cadastro do termo." };
    const dados: DadosDoTermo = {
      titular_nome: t.nome, titular_documento_mascarado: mascarado(t.documento),
      titular_endereco: [t.endereco, t.numero, t.bairro].filter(Boolean).join(", ") + (t.municipio ? ` · ${t.municipio}/${t.uf ?? ""}` : ""),
      representado: a.representado, assinante_nome: a.representado ? (t.rep_nome ?? "—") : t.nome, contas: Array.isArray(a.contas) ? a.contas : [],
      representante_cpf_mascarado: t.rep_cpf ? mascarado(t.rep_cpf) : null, bancos,
    };
    const evid = linhasDasEvidencias({ protocolo: a.id, versao: v.versao, texto_md5: v.texto_md5, canal: a.canal, email_destino: a.email_destino, criado_em: a.criado_em,
      enviado_em: a.enviado_em, aberto_em: a.aberto_em, aberturas: a.aberturas, assinado_em: a.assinado_em, nome_digitado: a.nome_digitado, nome_confere: a.nome_confere,
      cpf_final4: a.cpf_final4, ip_parcial: a.ip_parcial, user_agent: a.user_agent, assinante_nome: dados.assinante_nome });
    const bytes = await montarPdf(preencherTermo(v.texto, dados), evid, a.id);
    const caminho = caminhoDoPdf(a.cliente_id, a.id);
    const up = await admin.storage.from(BUCKET).upload(caminho, bytes, { contentType: "application/pdf", upsert: false });
    if (up.error) return { ok: false, frase: "O aceite foi gravado, mas o PDF não subiu: gere de novo pela tela." };
    const r = await admin.rpc("_fn_of_termo_registrar_pdf", { p_id: a.id, p_sha256: await sha256(bytes), p_path: caminho });
    return r.error ? { ok: false, frase: "O PDF subiu, mas não consegui registrar a impressão digital: gere de novo pela tela." } : { ok: true };
  };

  if (acao === "abrir" || acao === "assinar") {
    const token = typeof corpo.token === "string" && TOKEN.test(corpo.token) ? corpo.token : null;
    if (!token) return fim(404, { ok: false, frase: "Link inválido." });
    if (acao === "abrir") {
      const { data, error } = await admin.rpc("_fn_of_termo_por_token", { p_token: token, p_abrir: true });
      if (error || !data) return fim(error?.code === "22023" ? 404 : 500, { ok: false, frase: frase(error) });
      const dados = await dadosDoToken(token, data);
      const texto = preencherTermo(data.texto, dados);
      /* OF-TERMO-V3 — a TRAVA: o termo com resto de modelo ("[…]", "☐", "não se aplica") não sai para o titular */
      if (data.situacao === "aberto" && restosDoModelo(texto).length) return fim(409, { ok: false, frase: FRASE_RESTOS_DO_MODELO, restos: true });
      return fim(200, { ok: true, situacao: data.situacao, texto, assinante_nome: data.assinante_nome,
        pj: !!data.representado, empresa: data.representado?.nome ?? null, expira_em: data.expira_em, contas: dados.contas.length });
    }
    /* OF-TERMO-V3 — a mesma TRAVA antes de gravar o aceite (o texto que o titular assinaria é conferido de novo) */
    {
      const { data: t } = await admin.rpc("_fn_of_termo_por_token", { p_token: token, p_abrir: false });
      if (t && t.situacao === "aberto") {
        const texto = preencherTermo(t.texto, await dadosDoToken(token, t));
        if (restosDoModelo(texto).length) return fim(409, { ok: false, frase: FRASE_RESTOS_DO_MODELO, restos: true });
      }
    }
    const nome = typeof corpo.nome === "string" ? corpo.nome.slice(0, 160) : "";
    const cpf = typeof corpo.cpf === "string" ? corpo.cpf.slice(0, 20) : "";
    const { data, error } = await admin.rpc("_fn_of_termo_assinar_por_token", { p_token: token, p_nome: nome, p_cpf: cpf,
      p_ip: ipParcial(req.headers.get("x-forwarded-for")), p_ua: (req.headers.get("user-agent") ?? "").slice(0, 400) });
    if (error || !data) return fim(error?.code === "22023" ? 422 : 500, { ok: false, frase: frase(error) });
    const pdf = await gerarPdf(data.id);
    return fim(200, { ok: true, frase: data.frase, nome_confere: data.nome_confere, pdf: pdf.ok });
  }

  if (acao === "pdf" || acao === "baixar") {
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
    const autor = jwt ? (await admin.auth.getUser(jwt)).data.user?.id ?? null : null;
    if (!autor) return fim(401, { ok: false, frase: "Entre no sistema." });
    if ((await admin.rpc("is_admin_agroinblue", { _user_id: autor })).data !== true) return fim(403, { ok: false, frase: "Só a equipe AGROinBLUE." });
    const id = typeof corpo.id === "string" && UUID.test(corpo.id) ? corpo.id : null;
    if (!id) return fim(400, { ok: false, frase: "Termo inválido." });
    if (acao === "pdf") { const r = await gerarPdf(id); return fim(r.ok ? 200 : 409, { ok: r.ok, frase: r.ok ? "PDF pronto." : r.frase }); }
    const { data: a } = await admin.from("openfinance_termo_assinaturas").select("pdf_path").eq("id", id).maybeSingle();
    if (!a?.pdf_path) return fim(404, { ok: false, frase: "Este termo ainda não tem PDF." });
    const s = await admin.storage.from(BUCKET).createSignedUrl(a.pdf_path, 300, { download: true });
    return s.error ? fim(500, { ok: false, frase: "Não consegui gerar o link do PDF." }) : fim(200, { ok: true, url: s.data.signedUrl });
  }
  return fim(400, { ok: false, frase: "Ação desconhecida." });
});
