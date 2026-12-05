/**
 * OF-TERMO-01 — a PÁGINA DO TITULAR (sem login): abre pelo link "/termo/<token>" que a AGROinBLUE manda (WhatsApp hoje; e-mail quando o envio
 * estiver configurado). Mostra o TEXTO DO DOC preenchido pelo cadastro (nunca um resumo), pede nome completo e CPF e grava o aceite ("Li e
 * concordo"). Quem confere é o banco: CPF trava (igual ao do cadastro; na empresa, o do representante), nome tolerante (diferente = grava e avisa).
 * Celular primeiro (14–17px, botão de 52px); no computador, a mesma página numa coluna de 720px. Nada de chave, senha ou banco aqui.
 */
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { TextoDoTermo } from '@/components/openfinance/TextoDoTermo';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { bordaDoTermo } from '@/lib/openfinance/bordaDoTermo';
import { chaveDoDocumento, mascararAoDigitar, validarDocumento } from '@/lib/fornecedores/documentoFiscal';
import { cn } from '@/lib/utils';

type Estado =
  | { fase: 'lendo' }
  | { fase: 'erro'; frase: string }
  | { fase: 'fechado'; frase: string }
  | { fase: 'aberto'; texto: string; assinante: string; pj: boolean; empresa: string | null; contas: number }
  | { fase: 'assinado'; frase: string; nomeConfere: boolean };

const FRASE_FECHADO: Readonly<Record<string, string>> = {
  assinado: 'Este termo já foi assinado. Obrigado!',
  substituido: 'Este link foi substituído por um mais novo. Use o último que você recebeu.',
  vencido: 'Este link venceu (vale 7 dias). Peça um novo à AGROinBLUE.',
};

/** a frase do CPF digitado (nula = pode seguir) */
export function fraseDoCpf(cpf: string): string | null {
  const d = chaveDoDocumento(cpf);
  if (!d) return 'Digite o seu CPF.';
  if (d.length !== 11) return 'O CPF tem 11 números.';
  return validarDocumento(d).valido ? null : 'Este CPF não é válido: confira os números.';
}

export function TermoOpenFinancePage({ token }: { token: string }) {
  const [estado, setEstado] = useState<Estado>({ fase: 'lendo' });
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [tocouCpf, setTocouCpf] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [recusa, setRecusa] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    void bordaDoTermo({ acao: 'abrir', token }).then((r) => {
      if (!vivo) return;
      if (!r.ok) { setEstado({ fase: 'erro', frase: r.frase || 'Link inválido.' }); return; }
      const sit = typeof r.corpo.situacao === 'string' ? r.corpo.situacao : '';
      if (sit !== 'aberto') { setEstado({ fase: 'fechado', frase: FRASE_FECHADO[sit] ?? 'Este link não está mais aberto.' }); return; }
      setEstado({ fase: 'aberto', texto: typeof r.corpo.texto === 'string' ? r.corpo.texto : '', assinante: typeof r.corpo.assinante_nome === 'string' ? r.corpo.assinante_nome : '',
        pj: r.corpo.pj === true, empresa: typeof r.corpo.empresa === 'string' ? r.corpo.empresa : null, contas: typeof r.corpo.contas === 'number' ? r.corpo.contas : 0 });
    });
    return () => { vivo = false; };
  }, [token]);

  const erroCpf = fraseDoCpf(cpf);
  const pode = estado.fase === 'aberto' && nome.trim().length >= 3 && !erroCpf && !enviando;
  const assinar = async () => {
    if (!pode) return;
    setEnviando(true); setRecusa(null);
    const r = await bordaDoTermo({ acao: 'assinar', token, nome: nome.trim(), cpf });
    setEnviando(false);
    if (!r.ok) { setRecusa(r.frase || 'Não consegui gravar agora. Tente de novo.'); return; }
    setEstado({ fase: 'assinado', frase: r.frase, nomeConfere: r.corpo.nome_confere !== false });
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900" lang="pt-BR" data-testid="termo-pagina">
      <header className="flex h-[52px] flex-none items-center bg-primary px-4 text-[16px] font-semibold text-primary-foreground">AGROinBLUE · Autorização</header>
      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-3 px-4 py-3">
        {estado.fase === 'lendo' && <p className="flex items-center gap-2 text-[15px] text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Abrindo o termo…</p>}
        {(estado.fase === 'erro' || estado.fase === 'fechado') && (
          <p className="rounded-lg border bg-white p-4 text-[15px] leading-[22px]" data-testid="termo-fechado">{estado.frase}</p>
        )}
        {estado.fase === 'assinado' && (
          <div className="rounded-lg border border-emerald-300 bg-white p-4 text-[15px] leading-[22px]" data-testid="termo-assinado">
            <p className="font-semibold text-emerald-700">Termo assinado. Obrigado!</p>
            <p className="mt-2">Agora a AGROinBLUE envia o link do banco de cada conta: você confirma no aplicativo do seu banco. Nenhuma senha é pedida aqui.</p>
            {!estado.nomeConfere && <p className="mt-2 text-amber-700" data-testid="termo-nome-diferente">{estado.frase}</p>}
          </div>
        )}
        {estado.fase === 'aberto' && (<>
          <p className="text-[13px] leading-[18px] text-muted-foreground">Passo 1 de 2 · leia o termo e confirme com o seu nome e CPF; depois você autoriza no app do seu banco.</p>
          <TextoDoTermo texto={estado.texto} tamanho="celular" className="h-[300px] sm:h-[340px]" />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <label className="flex flex-1 flex-col gap-1">
              <span className="text-[13px] text-muted-foreground">{estado.pj ? `Nome completo (quem assina por ${estado.empresa ?? 'a empresa'})` : 'Seu nome completo'}</span>
              <Input className="h-[44px] rounded-lg px-3 text-[16px]"
                value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" data-testid="termo-nome" />
            </label>
            <label className="flex flex-col gap-1 sm:w-[200px]">
              <span className="text-[13px] text-muted-foreground">{estado.pj ? 'CPF de quem assina' : 'Seu CPF'}</span>
              <Input className={cn('h-[44px] rounded-lg px-3 text-[16px] tabular-nums', tocouCpf && erroCpf && 'border-destructive')} inputMode="numeric" placeholder="000.000.000-00"
                value={cpf} onChange={(e) => setCpf(mascararAoDigitar(e.target.value))} onBlur={() => setTocouCpf(true)} data-testid="termo-cpf" />
              <span className="h-[16px] text-[12px] leading-[16px] text-rose-700" data-testid="termo-frase-cpf">{tocouCpf && cpf ? erroCpf ?? '' : ''}</span>
            </label>
          </div>
          <Button type="button" className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl text-[16px] font-semibold"
            disabled={!pode} onClick={() => void assinar()} data-testid="termo-concordo">{enviando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Li e concordo</Button>
          <p className="min-h-[18px] text-[13px] leading-[18px] text-rose-700" data-testid="termo-recusa">{recusa ?? ''}</p>
          <p className="text-[13px] leading-[18px] text-muted-foreground">Ao concordar, guardamos a data, a hora, o aparelho e uma cópia deste termo (PDF). Este link vale uma vez e por 7 dias.</p>
        </>)}
      </main>
    </div>
  );
}
