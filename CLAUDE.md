# CLAUDE.md — AGROinBLUE proto

⚠ RELATORIO DE ITEM NUNCA VAI NO CLAUDE.md (CLAUDE-MD-ENXUTO-01, Gabriel 21/10/2026: o CLAUDE.md passou de 1,3 MB e estourou o
contexto de um Code). O relatorio de cada item vai em `docs/historico/AAAA-MM.md` (o mes do item) e em ~/Downloads. Aqui ficam SO'
regras, gates, landmines e o indice; uma regra nova entra como UMA linha na secao certa (LANDMINES), citando o nome da frente, e o texto
longo dela vai para o historico do mes. Meta: CLAUDE.md < 40 KB.

## Identidade e limites
- Repo: gajunqueiraagro/painel-agroinblue. Branch de trabalho: proto.
  git push origin proto — SEMPRE. main e prod são proibidos.
- Supabase proto: binbcdfbisgscrifztia. Producao (duttifnbxqtyyybjmouv):
  NUNCA tocar. Nao existe SUPABASE_DB_URL_PROTO no terminal — este
  ambiente NAO tem acesso de escrita ao banco proto.
- Papel: FASE 2 (executor). Investigacao (FASE 0) e briefing (FASE 1)
  acontecem no Claude Chat. Implementar SOMENTE o que o briefing pede.

## REGRA DE ANCORA (absoluta)
Se qualquer ancora do briefing (linha, string, estrutura, nome de
funcao/prop, localizacao de bloco) NAO corresponder ao estado real do
arquivo no disco: PARAR e reportar a divergencia. NUNCA adaptar,
interpretar ou "encontrar o lugar equivalente". A divergencia e
informacao valiosa — reportar exatamente o que esperava vs o que achou.

## CODIGO MOVIDO = COPIADO VERBATIM
Ao mover codigo entre arquivos, copiar byte a byte do estado atual do
disco. Proibido redigitar de memoria. Qualquer constante, tolerancia,
literal ou comentario alterado durante um "move sem mudanca de
comportamento" e falha grave. Verificacao: o diff do trecho movido
(origem vs destino) deve ser vazio.

## LER DO DISCO ANTES DE EDITAR
Antes de editar qualquer arquivo, ler o estado ATUAL no disco (cat /
Read tool). Nunca assumir conteudo com base em memoria da sessao ou do
briefing. Apos qualquer edicao propria, releitura antes de nova edicao
no mesmo arquivo.

## REVERT vs EDICAO CIRURGICA
- git revert: somente quando o briefing pede explicitamente "revert".
- Remocao de mudancas anteriores dentro de um PR novo: edicao cirurgica
  lendo o estado atual — nunca git revert no meio de trabalho novo.
- Nunca rebase, amend ou force push.

## RELATORIO DE EXECUCAO (formato obrigatorio, todo ciclo)
1. TSC: N erros (baseline 141) — numero explicito, obtido com
   `npx tsc -p tsconfig.app.json --noEmit`
2. Build: OK/FALHOU + tempo
3. git diff --stat completo
4. git status -s (contagem de arquivos — deve bater com o escopo
   declarado no briefing; arquivo fora do escopo = PARAR e reportar)
5. Checks do briefing (se houver secao CHECKS): resultado de cada um
6. ESCOPO — os CAMINHOS COMPLETOS de todo arquivo tocado ou criado, UM
   POR LINHA, prontos para o `git add`. Nao "o teste do classificador",
   nao "o hook do abate": `src/hooks/classificarLotesAbate.test.ts`.
   ⚠ NASCE DE ERRO REPETIDO, nao de burocracia: em 06/09/2026 dois blocos
   git seguidos vieram com o caminho errado de um arquivo NOVO (`src/lib/oc/`
   e `src/components/abate/` no lugar de `src/hooks/`). `git add` com
   pathspec que nao casa FALHA, e o commit sai sem o teste — justamente a
   parte que impede a regressao de voltar. O arquiteto copia esta lista;
   se ela nao existe, ele adivinha.
Commit NUNCA e feito neste passo.

## COMMIT
- Somente apos OK explicito do Gabriel no relatorio.
- git add por arquivo especifico (nunca git add . / -A).
- Commits pequenos e focados — nunca misturar PRs distintos.
- TSC verde + build verde + diff conferido NAO fecham um PR. Todo PR
  fica em estado "aguardando homologacao runtime" ate validacao no
  Claude Chat. Proibido declarar "validado" por conta propria.

## GUARDAS DO CLAUDE CODE (hooks de `.claude/settings.json`)
Duas guardas rodam antes de todo comando de shell do Code: `guard-push.sh` (envio so' na `proto`, nunca citando as branches
proibidas) e `guard-commit-tsc.sh` (commit so' com o TSC dentro da baseline lida deste arquivo).
- ⚠ A CHAMADA COMECA COM `cd "$CLAUDE_PROJECT_DIR" &&` (FORN-SELETOR-PADRAO-01 fatia 2c, commit 0, Gabriel 09/10/2026). De 04/07/2026
  (f990761c) ate' 09/10 o caminho era RELATIVO (`bash .claude/hooks/…`): com o shell do Code parado numa subpasta o arquivo nao era
  achado ("No such file or directory"), a falha NAO BLOQUEIA e a guarda simplesmente nao rodava. Reproduzido em 09/10 de dentro de
  `src/lib`: um comando cujo texto citava o envio para a branch principal passou; com a chamada nova, o mesmo texto, da mesma
  subpasta, foi barrado.
- ⚠ O `cd` NAO E' SO' PARA ACHAR O ARQUIVO: a guarda do TSC roda `npx tsc -p tsconfig.app.json`, que de uma subpasta nao acha o
  tsconfig, conta 1 "erro" e APROVA qualquer commit. Trocar por caminho absoluto do script sem o `cd` deixaria esse furo.
- ⚠ A GUARDA LE^ O TEXTO DO COMANDO: comando que so' CITA o envio proibido (num `echo`, num texto a gravar) tambem e' barrado.
  Texto de documentacao nao escreve a frase literal.
- Hook que falha por nao achar o arquivo NAO bloqueia: guarda nova se prova rodando de uma subpasta.

## SECAO CHECKS
Quando o briefing incluir uma secao CHECKS (greps verificaveis), rodar
todos e reportar. Qualquer check falho = PARAR e reportar, mesmo que o
fail pareca cosmetico. Nao corrigir por iniciativa propria.

## RLS POR TENANT — NO AR (ACESSOS-01, 2026-09-16)
Toda tabela com `cliente_id` passou a filtrar por `tenant_ok(cliente)` = admin AgroinBlue OU
membro ativo daquele cliente. Versionado em
`supabase/migrations/20261027120600_acessos_01_rls_tenant.sql` (aplicado pelo arquiteto; a
migration e' REGISTRO HISTORICO, nao se reaplica).
- Restam 4 policies `true`, e as quatro sao de REFERENCIA GLOBAL, nao brecha: leitura livre,
  escrita so' admin.
- `financeiro_plano_contas` e `meta_parametros_nutricao` com `cliente_id` NULO continuam
  legiveis por todos — sao o catalogo global. Linha com cliente preenchido ja' filtra.
- `chuvas` tem 24 linhas SEM cliente: elas passam a ser visiveis so' para admin. Nao e' perda de
  dado; e' dado que nunca teve dono.
- ⚠ O QUE ISSO MUDA PARA QUEM ESCREVE TELA: consulta que lia a tabela sem `.eq('cliente_id', ...)`
  passa a devolver MENOS linhas, e sem erro — a lista so' encolhe. Nenhum gate pega isso.
  Antes de culpar a RPC por um numero que baixou, conferir se a tela le direto e sem tenant.

## TRABALHO PARKED (nao tocar)
Working tree pode conter trabalho estacionado de outros PRs (ex: P3.4
desconsiderar OFX). Arquivos modificados/untracked que nao pertencem ao
briefing atual: nao editar, nao stagear, nao limpar, nao stash.

## GOVERNANCA ARQUITETURAL
- Antes de criar componente, tela, hook ou nova fonte de dado:
  consultar docs/constituicao/CONSTITUICAO.md e declarar o encaixe.
- Briefings de implementacao devem conter a secao ENCAIXE
  ARQUITETURAL (seis perguntas do Titulo IV). Briefing sem ela:
  PARAR e solicitar.
- Hierarquia documental: Constituicao > ADRs > specs/modules/
  runbooks > codigo. CLAUDE.md rege a execucao; a Constituicao rege
  a arquitetura.
- Convivencia dos checklists constitucionais:
  (a) ENCAIXE ARQUITETURAL (Constituicao n. 1, Titulo IV) aplica-se
  a QUALQUER alteracao de fonte, contrato, componente, calculo,
  integracao, regra ou arquitetura;
  (b) o checklist do Art. 19 da Constituicao n. 2
  (docs/constituicao/CONSTITUICAO-2-INTELIGENCIA-GERENCIAL.md)
  aplica-se as superficies apresentadas como analise: dashboard,
  painel, card analitico, resumo executivo, relatorio
  interpretativo, projecao, cenario, alerta ou recomendacao
  condicional;
  (c) quando ambos se aplicarem, responder de forma complementar,
  podendo compartilhar a mesma evidencia por referencia cruzada,
  sem repeticao literal desnecessaria. Briefing analitico sem o
  checklist do Art. 19 e sem os artigos atendidos (Art. 22):
  PARAR e solicitar.
- Sentinelas de dado (exibicao e relatorios):
  "—" significa dado ausente, desconhecido ou indisponivel;
  "confere", "mantem" ou equivalente significa que existem dados
  validos e coincidentes; zero e valor real e nunca substitui dado
  ausente; dado conciliado nunca deve aparentar ausencia.

## GATES (comandos oficiais; a historia das baselines em docs/historico/gates-baselines.md e nos meses)
- TSC: `npx tsc --noEmit -p tsconfig.app.json` — TSC baseline: 139 erros (so' pode cair; numero novo = PR quebrou). ⚠ A guarda de commit
  (`.claude/hooks/guard-commit-tsc.sh`) le^ exatamente "TSC baseline: N" deste arquivo: a frase nao pode sumir.
- Build: `npm run build:proto` verde antes de todo commit.
- `npm run check:tdz` (funcao chamada antes de declarada no render) · `npm run check:hooks` (hook condicional; baseline 0) ·
  `npm run check:ui-nativo` (controle nativo e seletor sem busca: zero novo; regua dos modais so' pode cair).
- `npm run check:ordem-colunas` (UI-ORDEM-COLUNAS-01, Gabriel 29/11): toda tabela de LANÇAMENTOS na ordem Comp. · Venc. · Pgto. · Descrição ·
  Fornecedor · Conta/Fazenda/Plano · NF · Valor · Status; baseline por arquivo que só cai (a regra da tela no check-ui-cortes vem no completo).
- `npm run check:regua-compacta` (UI-FONTE-REGUA-GATE-01 F1, Gabriel 30/11): a RÉGUA COMPACTA em TODO src/ — texto > 10, título > 12, campo/botão > 22,
  linha de tabela > 24, contados por arquivo; baseline (`scripts/regua-compacta.baseline.json`) que SÓ CAI: arquivo tocado que sobe reprova; consertou = `--baixar`.
- Ciclos: `npx madge --circular --extensions ts,tsx --ts-config tsconfig.app.json src/` — baseline 23.
- Suite: `npx vitest run` — so' as 3 falhas conhecidas (transferencia.test.ts "preserva campos textuais"; validacaoZootecnica Casos A e E).
- Tela: `npm run check:ui-cortes` (regra de corte, data dd/mm/aaaa, cabecalho preso, altura, campo de valor, sobreposicao; baseline ZERO
  excecoes; o detector se prova num fixture) e `npm run check:ui-desloca` (nada se desloca ao trocar estado). Bancada em
  `scripts/ui-cortes/` com dado SINTETICO; tela nova entra em `CENARIOS`.
- QUANDO RODAR (Gabriel 20/10): durante o trabalho, gate de tela (`--so <prefixo>`) e vitest so' do que foi tocado; COMPLETO e a suite
  inteira uma vez, antes do push. Gate de tela completo SO' quando nenhum outro Code esta' rodando o dele (o Gabriel coordena); em
  primeiro plano, por grupos de prefixo, cada chamada < 9 min. NUNCA "until/while ... sleep" em segundo plano para esperar gate.
- Zero-cast: proibido `as` / `as any` em codigo novo (unica excecao: `(supabase as any)`).
- PROVA DE IDENTIDADE REPORTA O TAMANHO DO CONJUNTO COMPARADO; conjunto vazio e' prova INVALIDA. Antes de afirmar "nenhum", a busca
  prova que sabe achar (auto-teste). Mudanca de filtro se prova com varredura antes x depois num conjunto real.
- Teste SQL roda como `postgres`, termina em RAISE 'OK…' (nada fica no banco), fixture sintetico no cliente Teste (43f32d07).
- MUTACAO: todo teste novo se prova derrubado por uma mutacao do codigo que ele guarda (e o codigo volta conferido por md5).

## LANDMINES (uma linha cada; o texto integral de cada regra: `grep -n "NOME-DA-FRENTE" docs/historico/*.md`)
### Banco, migration e metodo
- Proto `binbcdfbisgscrifztia`; producao `duttifnbxqtyyybjmouv` NUNCA. Conferir `supabase/.temp/project-ref` antes de todo comando de
  banco. O `.env` do checkout principal aponta para PRODUCAO: em copia/worktree nova nunca copiar o `.env`.
- Canal de escrita `supabase-proto-write` (Gabriel 20/10): so' no proto, com conferencia do ref e ENSAIO antes; sem restricao de horario
  para migration, DDL ou backfill (regra corrigida 17/10, reafirmada 20/10). Dado de cliente: nada de UPDATE/DELETE/backfill sem OK.
- GO ANTES DE APLICAR (FIN-LISTA-SEM-CAIXA-FILTROS-01, Gabriel 04/11): NENHUMA migration nem escrita no banco sem o GO escrito do Gabriel,
  MESMO conserto de desempenho de funcao so' de leitura com saida provada identica (a 114110 foi aplicada sem GO: desvio). Ensaio em RAISE pode antes.
- APROVACAO-EM-LOTE (Gabriel 14/11, SO' PROTO; producao segue com ele no terminal): o GO pode ser a linha "APROVADO PELO GABRIEL · lote N"
  na FILA; aplica-se sozinho so' com md5(statements) = o aprovado + ensaio de novo verde, previa igual; diferenca = nao grava, avisa e espera.
- LEDGER = ARQUIVO, VERSAO INCLUSIVE: o `apply_migration` grava a versao com o timestamp do dia; NO MESMO PASSO, UPDATE de
  `supabase_migrations.schema_migrations.version` para o numero do arquivo (guardado por nome + md5 dos statements + "a versao nova nao
  existe") e conferencia md5(arquivo sem o `\n` final) = md5(statements), antes do commit.
- Migrations do proto tem historico divergente: `supabase db push` aborta; nunca push sem repair.
- Ensaio e medicao no proto: o banco e' o dos clientes. DDL / `CREATE TRIGGER` em tabela de uso corrente e' curto e leva
  `lock_timeout` de 2 s; nunca ligar/desligar gatilho com `ALTER TABLE` na tabela real; nunca renomear/alterar em massa
  `financeiro_plano_contas`. Prova no canal MCP leva `SET LOCAL statement_timeout` abaixo do tempo do canal.
- O canal MCP NAO passa pela RLS: numero do banco x navegador que discorda em ordem de grandeza → suspeitar disso.
- FUNCAO NOVA NASCE FECHADA (SEG-TENANT-VARREDURA-01C): REVOKE de PUBLIC/anon; SECURITY DEFINER exposta a `authenticated` que recebe
  id de linha resolve o cliente e chama `tenant_ok` (42501, nunca vazio). Interna sem usuario nao leva a guarda no corpo.
- RLS por tenant no ar (ACESSOS-01): consulta sem `.eq('cliente_id', …)` passa a ver so' o do cliente; 4 policies `true` sao
  referencia global.
- GATILHO que chama funcao interna e' SECURITY DEFINER; INDICE DE EXPRESSAO avalia a funcao com os privilegios de QUEM GRAVA — a funcao
  do indice precisa de EXECUTE para `authenticated` (FORN-FILIAL-01-FIX: a trava de 21/10 quebrou toda gravacao de fornecedor). Teste
  de gatilho/indice novo roda como `authenticated` (`set local role authenticated` + claims de um usuario real), nunca so' como postgres.
- RPC chamada pela tela roda sob pg_safeupdate (todo UPDATE/DELETE com WHERE, inclusive em tabela temporaria). Funcao chamada a cada
  carga com parametro de conta leva `SET plan_cache_mode = force_custom_plan`. REPLACE de VIEW leva `security_invoker = true`.
- SALVAR-TRAVA (PATR-01c, 01/11): RPC chamada pela tela NUNCA recusa com 40001/40P01 — o PostgREST repete a transacao sem fim (sem
  resposta, CPU presa); versao velha = P0001 com a frase. As 44 que ainda o usam (01/11): FIX-40001-SISTEMICO (DIVIDAS-ABERTAS).
- Migration de corpo grande: patch guardado por md5. Ancora que casa 1x pode ser a errada. Deslocar chave de indice unico em lote exige
  ordem segura.
- REGRA DO NASCIMENTO (OC-CC-PADRAO-NOVAS-01a): frente que converte dado existente para um padrao novo mede o que nasce errado HOJE e
  conserta o gerador antes.
- NADA SE APAGA DE VERDADE na conciliacao, extrato, documentos, fornecedores e plano (AUDIT-DELETE-01a). A trilha de auditoria e'
  imutavel e o autor e' quem esta' logado (AUDIT-SEG-01). P116: sem usuario a `via` diz a rotina (`sistema:<app.via>`, sem ela
  `sistema:manutenção`; tambem na `conciliacao_audit_log`); a aba do lancamento mostra o autor SEMPRE e esconde o Salvar sem mudanca
  (que o `editarLancamento` nem grava: `edicaoSemMudanca`).
- Trilha de eventos mostra o que, nao por que: conserto se brifa depois de reproduzir na tela e ler o chamador.
- Estado de dado so' depois que a gravacao passa (`aplicarComRollback`). Valor sugerido e' valor aceito. "Hoje" e' `hojeLocal()`.
- CAIXA DO TEXTO (P118): descricao de lancamento e de item da nota TODA em caixa alta grava em primeira maiuscula pelo gatilho
  `trg_00_descricao_caixa` (`_fn_descricao_caixa` -> `_fn_nome_caixa`, a MESMA regra e a MESMA lista de siglas do fornecedor). Sigla nova
  entra em `_fn_nome_caixa_siglas()`, nunca no front. Quem grava o texto ja' decidido liga `app.descricao_caixa_escritor`. Conversao em
  lote so' com backup (`texto_conversao_backup`) e desfazer (`fn_texto_conversao_desfazer`), cliente a cliente.

### Dado e regra de negocio
- META x REALIZADO: separacao rigida; Meta nao gera lancamento realizado; tela de aprovacao de Meta sem fallback ("Sem base validada").
- A classificacao do lancamento E' a chave `plano_conta_id` (macro/grupo/centro sao derivados); a direcao e' a do tipo da conta do
  plano. "Sem classificacao" = `plano_conta_id` nulo. O plano se le^ por cliente, por um carregador; arquivo novo nao consulta
  `financeiro_plano_contas` direto (trava). Unicidade do plano e' por cliente.
- TODO LANCAMENTO NASCE COM VENCIMENTO (CRIAR-DO-EXTRATO-01; ha' trava). Competencia de parcela acompanha o vencimento; amortizacao de
  financiamento e' evento de caixa (competencia = vencimento).
- Status: so' realizado (e conciliado) tem data de pagamento. Lancamento casado com extrato nao sai do estado que o banco pos.
- MAPA-EDITAR-POLIGONO-01: polígono da fazenda só se edita pela `fn_geometria_gravar` (prévia = simular; versão; trilha `fazenda_geometria_edicoes`;
  desfazer `fn_geometria_desfazer`); o "Atualizar mapa" nunca apaga editado/desenhado/apagado; a geometria (área, dividir, unir) é a lib `edicaoDoPoligono`.
- MAPA-EDITAR-POLIGONO-02: divisa junto (vértice comum ≤ 0,5 m) e recorte dos vizinhos gravam NUM gesto da `fn_geometria_gravar` (até 50; vizinho só muda
  de forma; o contorno 'area_total'/'area_fazenda' nunca é vizinho nem alvo de encaixe); sobreposição ≥ 0,1 ha; ao sair do zoom 22 da edição NUNCA `redraw()` (zoom fracionado).
- Pasto no mes = vigencia + ativo (`fn_pasto_vigente_no_mes`). Saldo inicial se cadastra uma vez. O cache do rebanho se reconstroi na
  gravacao. Fechamento P1: a autoridade e' `get_status_pilares_fechamento`.
- FECH-PASTO-UNIDADE-01: piquete é SUBÁREA do pasto (`_fn_pai_do_piquete`); o card é do pasto e a linha tem `piquete_id` (opcional). Quem lê o card lê TODAS as
  linhas (nunca uma por categoria: perde cabeças). Modal: a MESMA grade; por piquetes = abas + Total só leitura; voltar a pasto inteiro SÓ pela `fn_fechamento_pasto_inteiro` (prévia).
- FECH-P2-TRAVA-01: o Valor do Rebanho reabre SO' pela `fn_valor_rebanho_reabrir` (abre o fechamento E invalida o validado + cadeia, trilha);
  os pastos travam com QUALQUER das duas marcas (`_fn_fechamento_p2_travado`); a tela avisa pela `lerEstadoDoP2`, nunca reabre P2 sozinha.
- MAPA-CARD-LOTE-01: o lote do pasto no mes e' o `fechamento_pastos.lote_mes` (o "Lote:" do card do Fechamento); `fechamento_pasto_itens.lote` nao e' fonte (o Fechamento nao o mostra nem grava).
- Rateio administrativo e' por mes (`fn_rateio_admin_mes`); modal de linha do DRE soma as mesmas chaves da grade (`somaComposta`);
  `lucro_liquido` da RPC NAO e' a linha "Lucro liquido" da grade.
- "Pec.3M-" no nome do fornecedor = pagamento por rateio (nota em nome do Higino): nunca juntar os dois lados.
- Pecuaria: lancamentos iguais sao normais; vincular nao julga repeticao. "Global nao e' fazenda". O cenario vem do caminho.
- Financeiro V2 mostra so' dinheiro por padrao (sem caixa em secao propria). Boitel: ao financeiro e ao DRE vai so' o liquido do acerto.
- Vinculo com OC = parte viva (`zoo_operacao_partes.cancelada = false`), nunca `origem_lancamento`. OC fechada: so' o cadastral se edita.
- OC-VINCULO-VALOR (Gabriel 30/10): VINCULAR SÓ LIGA — `oc_vincular_lancamento` nunca muda valor/descrição/classificação/competência/datas/status
  de lançamento (guarda no banco); parcela ocupada por lançamento que a OC não gerou = recusa + "Criar compromisso novo"; fornecedor diferente = pergunta; título programado da OC só muda com `p_aceitar_titulo_oc` (o clique na prévia).
  A previa e' a propria RPC com `p_simular`. Um gesto de desfazer = um motivo + um `estorno_id`. As recusas da OC vem prontas do banco.
- Conciliacao: tolerancia de MEIO centavo (R$ 0,01 e' diferenca); a suspeita de duplicata da importacao tambem e' centavo IGUAL (CENTAVO-IGUAL-01, `valorIgual`); a data do banco manda na conferencia; o resumo da conta tem dono no
  banco; todo vinculo com extrato da' baixa e o parcial vira divisao explicita; F5 nunca e' necessario; transferencia de OFX = 1
  lancamento + 2 vinculos; arquivo de extrato se le^ pelo charset declarado.
- P153: "Procurar no histórico" = UMA busca (`fn_conciliacao_historico_buscar`: texto do banco casado · descrição · fornecedor, só realizado, sem
  acento) e UM componente (`ProcurarNoHistorico`: Sugestões para casar e estação); "Criar igual" só PREENCHE o Criar de hoje (`modelo` no prefill;
  valor/data/conta do movimento); banco sem nome = campo vazio (`nomeDoHistorico`, D1); buscar é gesto.
  P153b (Gabriel 29/10): a busca acha TODOS os status (até = fim do mês seguinte ao extrato); em aberto = "Casar" (de outra conta, "Casar e trocar a
  conta" = `fn_espelho_casar` com `trocar_conta`, na mesma transação); pago = "Criar igual" (+ selo "outra conta"); sugestão "mesmo fornecedor · valor
  difere" só em aberto a ±5 dias (`JANELA_MESMO_FORNECEDOR_DIAS`; a E3 segue); modal até 1400px e altura toda, 9px/17/8,5 (exceção declarada).
- CONC-SUGESTOES-FONTE-01: o fornecedor que o HISTÓRICO conhece (o `resumo` da busca do P153, pela `fn_conciliacao_fornecedores_do_historico`, nunca regra
  na tela) vem primeiro nas sugestões e a pista de nome de OUTRO fornecedor vai ao fim com "só texto parecido"; o Sugestões para casar usa a fonte da lista do Financeiro (sem variante grande).
- CONC-ORDENAR-01: na Conciliação TODA tabela ordena pelo `ThOrdenavel` (Palco; Saldos por conta DENTRO do grupo, Total e faixas parados); o Resumo do mês é exceção declarada (`data-ordenar-excecao`, linhas fixas da conta).
- UI-FONTE-GATE-01 (1): nas tabelas de casar o nome em LINHA ÚNICA ("…" + `title`; CONC-CRIAR-COM-NOTA-02 D-g, Gabriel 18/11, trocou a `quebra`) com Δ valor/Δ dias contra o banco; Faz./NF nas Sugestões só com dado, no histórico SEMPRE reservadas (chegam por gesto: o cabeçalho não anda); seta da ordem antes do rótulo à direita.
- P145: a conta PERMUTA conta o razão DELA na Conciliação (os sem caixa da própria conta entram em `fn_caixa_sistema_pontas`); conta comum, VG e CPR
  seguem sem os sem caixa.
- P124: o LOTE do mês (PalcoDoMes) usa a régua do MOTOR (`fn_candidatos_conciliacao`; a tela só agrupa: exata = pré-marcada sem empate) e grava
  PAR A PAR pelo gravador de hoje (`vincularSelecao`); buscar é GESTO; a caixa "Vincular os exatos" saiu do palco (o ConciliarMesDialog ficou: dívida).
- P115: venda em pé "Por total" = o valor digitado é o TOTAL (R$/cab = total ÷ cabeças); tela → motor por UMA regra (`tipoPrecoDoMotor`).
- FIN-GUARDA-CHUVA G1/G2: a LINHA DE CRÉDITO (cédula-mãe) se grava SÓ pelas `fn_linha_credito_salvar`/`_cancelar` (prévia = `p_simular`) e se lê
  pela `fn_linha_credito_tela` (limite × filhos; liquidação de irmão da mesma linha não soma); a tela lê as linhas pelo leitor único `useLinhasDeCredito`.
- Financiamento: o saldo devedor tem uma fonte (`fn_financiamento_saldo`); captacao segue o creditado em conta; o valor do lancamento
  vinculado a' parcela manda na parcela; consorcio e' natureza propria (gerador no banco); parcela adiada e' divida mas nao vencida.
- Recorrencia gera a vigencia inteira e nunca omite em silencio; o valor do mes tem marca e o propagar pula as marcadas.
- P154: recorrência ENCURTADA ou CANCELADA limpa SÓ os PREVISTOS fora da vigência pela `fn_recorrencia_fora_da_vigencia` (simular = a prévia; cancelar
  = competência ≥ mês do cancelamento; nunca apaga, o cancelado ocupa a competência); programado/agendado/realizado/conciliado/mês fechado: listados, só à mão.
- P160: o Propagar AVISA a competência recalculada que cai fora da vigência (`fora_da_vigencia` na projeção, só aviso); o salvar roda por último a
  prévia do P154 também nesse caso (nada fora = fecha).
- Fornecedor: um leitor so' (`useFornecedoresDoCliente`), um seletor so' (`FavorecidoSelect`), uma busca so' (tela + `fn_fornecedor_buscar`,
  presas pelo `buscaDeFornecedor.casos.json`), uma regra de criacao (`decidirCadastro`); mesclar e' RPC com desfazer e o absorvido e'
  inativo sempre; nome gravado em caixa padronizada por funcao do banco; FILIAIS tem a mesma razao social (CNPJ e cidade distinguem) e
  o CNPJ de outro ATIVO nao grava (trava adiada no banco); "Sem cadastro" so' com o real (SEM-CADASTRO-02: fornecedor escrito = coluna
  de fornecedor da planilha ou descricao de EXTRATO `extrato`/`ofx`; nunca descricao de TXT/Excel/manual); "Ultimo uso"/"Lanc." so' realizado ate' hoje.
- NOTA-FORNECEDOR-DUPLICA-01: o emitente sem CNPJ no cadastro se acha pela busca do cadastro entre os SEM documento (MEI: sem o CNPJ no
  nome); a previa rele^ a lista de agora; o CNPJ e' conferido no banco ANTES de criar (conflito = "Usar este", nunca o erro generico).
- Nota fiscal (FIN-NOTA-PDF-01): XML e PDF entram por UMA porta (`lerNota`) e saem na MESMA `NotaLida`; o DANFE se le^ pela posicao
  e a chave de 44 digitos confere o lido (divergiu = nada criado); criar/atualizar pela nota usa o gravador do parcelado e a cadeia de documentos.
  FIN-NOTA-PDF-01b: NADA ESCOLHIDO NA PREVIA SE PERDE — todo caminho que abre outro modal leva tudo (`prefillDoModal`); o pago nunca muda de valor.
- FORN-TROCAR-LOTE-01: troca de fornecedor em lote SO' pela `fn_lancamentos_trocar_favorecido` (simular/aplicar com trilha/desfazer; so'
  `favorecido_id`); "Marcar todos os N do filtro" pela MESMA RPC da grade (`so_linhas`); nunca UPDATE solto de favorecido.
- NOTA-JA-LANCADA-01: antes de oferecer criar pela nota, `fn_nota_ja_lancada` (qualquer status, cadastro parecido, numero, chave); achou =
  anexar (nunca muda valor/data/status/conciliacao); trocar fornecedor so' marcando (`fn_lancamentos_trocar_favorecido`, com trilha).
- FORN-ACHAR-CNPJ-01 (19/11): com CNPJ no XML o documento MANDA (exato → RAIZ = outra filial, não propõe; outro documento NUNCA proposto); pelo nome SÓ a
  razão social inteira igual (`razaoParaComparar`; nunca fantasia/cidade/"contém"); o comparar só oferece CNPJ/IE/razão quando `eOMesmoFornecedor`.
- FORN-CRIAR-DA-NOTA-ERRO: erro ao criar/salvar fornecedor diz o CAMPO e o VALOR (`fraseDoErroDoFornecedor`, toda escrita em `financeiro_fornecedores`; trava
  `fornecedorErroUnico.test.ts`); fazenda vazia grava nula; o nome do emitente sai sem o código do emissor ("1 - ", `semCodigoDoEmissor`).
- NOTA-FORNECEDOR-COMPARAR-01: cadastro atualizado pela nota/Receita so' pelo `CompararCadastroDialog` (hoje x proposto; diferente vem
  desmarcado) e pela `fn_fornecedor_atualizar_campos` (trilha por campo, desfazer); nunca UPDATE direto do que a nota traz.
- DOC-ANEXO-E-IMPORT-01 F1: SÓ A NF SE LÊ COMO NOTA — recibo/boleto/comprovante/outro nunca passam pelo `lerNota` nem pelo `extrairDanfe` e a
  chave de acesso só aparece na NF; ler nunca troca o tipo escolhido; na porta da nota o PDF sem chave diz `FRASE_NAO_PARECE_NOTA` (+ ⓘ).
- DOC-ANEXO-E-IMPORT-01 F2: o clipe da lista ABRE (`ClipeDaLinha`: 1 = o arquivo; 2+ = popover lido no clique, `lerLinhasDoClipe`); o número = as
  linhas da aba (`quantasLinhasDoClipe`); o tipo de documento em selo é UM componente (`SeloDoTipo`) e UMA regra (`tipoDoSelo`).
- DOC-NOTA-XML-PDF-01: a mesma nota em PDF e XML = UMA linha (`linhasDosDocumentos`, a mesma regra do `fin_documento_confronto`, que nao
  a da' como repetida); abrir = o PDF, sem PDF os itens da nota — o XML nunca abre cru (e' dado de importacao).
- NOTA-AVULSA-890-01: nota avulsa (serie 890–899) tem na chave o CNPJ do orgao emissor — nao se compara com o emitente; remessa de
  entrega futura e' aviso, nunca bloqueio. NOTA-FORNECEDOR-CNPJ-ACHADO-01: quem grava cadastro avisa COM o id (`notificarFornecedoresMudaram`).
- NOTA-FAZENDA-PELA-IE-01: fazenda pela IE do destinatario (`fazenda_cadastros.ie`), sem ela pelo nome no endereco ("confira"); a IE da
  fazenda so' por `fn_fazenda_gravar_ie` (so' vazia, nunca sobrescreve, trilha).
- FIN-CLASSIF-DIVIDIDA-01b/01c: dividir/voltar/desfazer SO' pelas RPCs (motivo, simula antes); depois, o modal rele^ a classificacao gravada
  (a trava recusa reclassificar direto). Linha da visao por parte ("id#2") abre SEMPRE o lancamento (`lerLancamentoDaLinha`, `idDoLancamento`).
- NOTA-CONTAS-NA-CRIACAO-01: divisão pelos itens no NOVO só pendente na tela; o parcelado grava cadastro+divisão numa transação
  (`fn_parcelamento_cadastrar_dividido`), o à vista divide depois de anexar a nota e CANCELA o recém-criado se recusar. `fn_nota_ja_lancada`
  devolve `cancelado` (nunca conta como já lançada). SELETOR-CONTA-POR-ATIVIDADE-01: conta fora da Geral se escolhe pelo `EscolherConta`.
- P72: parcela dividida volta/desfaz SÓ pelo cadastro (`fn_financiamento_voltar_uma_conta` / `_divisao_desfazer`, as N numa transação, a
  recusa diz a parcela). P31: dado da Receita nunca por cima — o vazio preenche, o diferente é OFERECIDO ("Usar", `ofertasDaReceita`).
- ITENS-NOTA-01: os itens sao do DOCUMENTO (cliente + chave, `nota_fiscal`), nunca da parcela; escrita so' pela `fn_nota_fiscal_gravar`
  (confere o liquido de cada item; o XML sempre manda sobre o PDF); a conta do item nao existe — a do lancamento e' a de DRE e caixa.
- P85/P86 (leitura do abate): a conta do PDF que não fecha preenche com o impresso e DIZ a diferença (≤ R$ 0,05 nota; acima âmbar), nunca
  "nada preenchido"; o rótulo é o frigorífico lido (nunca o nome do layout); espécie trocada troca e relê; a recusa do banco fica na faixa.
- P62: transferência é "3-Transferências" (plural); vivo no singular o banco recusa (`chk_transferencia_no_plural`); as 587 canceladas
  no singular são histórico. P58: o efeito do saldo inicial na Conciliação é UMA ida por conta (`fn_conta_bancaria_efeito_conciliacao`),
  nunca o status do ano por ano. P59: o aviso do saldo inicial é a `FRASE_AVISO_SALDO` (o mês seguinte começa daqui).
- P74 (NOTA-CARTAO-PARCELADO-01): "Como foi pago?" na prévia da nota vira a PROPOSTA (`comPagamento`; nada de gravador novo); 1ª fatura =
  dia mais frequente do cartão em 12 meses (`fn_cartao_dias_de_vencimento`); "Parcelar este lançamento" pela RPC (divisão às N) + docs às N.
- P74b: voltar para à vista SÓ por `fn_parcelamento_voltar_a_vista` (sem parcela paga; a 1/N volta pelo `avista_original`, N−1 canceladas
  "voltou para à vista"); `fn_parcelamento_excluir` cancela a compra inteira, inclusive a 1/N — não é a volta.
- PARCELAR-PAGO-02 (119690): PAGO PARCELA e NUNCA perde o pagamento — a 1/N paga segue paga (status, data, conta, valor; a 1ª no valor pago,
  o resto nas demais); `status_da_tela` não rebaixa mais; `avista_original` guarda o pagamento e o Voltar o devolve (outra parcela paga recusa).
- CARTAO-VENC-FATURA-01: o vencimento no cartão é a FATURA em TODA porta (Novo, + Da nota, prévia da nota, Parcelar este, Excel sem vencimento) por
  UMA lib (`pagamentoNoCartao.ts`: `faturaDaCompra`/`vencimentoPelaFatura`) e UMA leitura (`useDiasDaFatura`); só a data DIGITADA fica; compra no dia do fechamento = fatura seguinte; parcela k na fatura k.
- CARTAO-FATURA-IMPORT-01: a fatura se lê no PAINEL do cartão (PDF solto → "Ler a fatura", `usePreviaDaFatura`, Ourocard BB) — prévia que SÓ LÊ (`linhasDaFatura` de
  12/11 + `gruposDaFatura`); sugestão = 1ª palavra do estabelecimento + maioria estrita em 12 m (`sugestaoPeloHistorico`); parcela com elo = `financiamento_id` + k/N.
- P101: abaixo de 1000px a prévia da nota tem ABAS (Arquivo | Nota e fornecedor | Parcelas e lançamento; `useLarguraDaJanela`) e o "Novo a
  partir da nota" perde a coluna CNPJ — nunca exceção "de 1000px para cima" no gate. P102: o Editar obrigação tem cenário (`obrigacao-*`).
- P104: rótulo e frase NUNCA em `uma-linha-que-rola` fora de campo (corta seco; o gate só o pega em tabela ou com `semRolarNoLugar`) — fonte
  menor ou linhas reservadas; lançamento com "k/N" no fim é PARCELA SOLTA (`parcelaSolta`): nunca oferecer "Parcelar".
- P96a: as N soltas se JUNTAM só por `fn_parcelamento_juntar_lancamentos` (os N ficam; só o elo; competência é OPÇÃO; `juncao_original`) e
  voltam só por `fn_parcelamento_desfazer_juncao` (volta à vista e cancelar a compra recusam a junção); NF digitada nunca se troca sozinha.
- P120: META NUNCA VAI AO FINANCEIRO — o banco recusa `cenario = 'meta'` em `financeiro_lancamentos_v2` (`trg_00_sem_meta`) e os geradores do
  rebanho (abate, compra, venda) param na entrada (`metaNaoVaiAoFinanceiro.ts`); a meta do financeiro é calculada (P109/P110), nunca lançada.
- P138: A SAFRA DA COMPETÊNCIA é uma regra só, a do banco (`_fn_safra_da_competencia`, datas da safra) — o banco a grava na CRIAÇÃO de
  todo lançamento sem safra (`trg_safra_da_competencia`); a tela só a MOSTRA (`useSafraDaCompetencia`): nunca preenche o campo; na edição é
  "sugestão · Usar". A regra antiga da tela (`safraSugerida`, temporada pelo código) não volta (trava `safraDaCompetenciaUnica.test.ts`).
- P146: CONSULTA QUE DECIDE (criar ou não; cadastro novo ou existente) devolve `Consulta<T>` (`nfeConsultas.ts`: `{ ok, valor } | { ok: false,
  motivo }`) — "falhou" NUNCA vira lista vazia/nulo; a prévia/lista diz "Não consegui verificar…", trava o Criar e oferece "Tentar de novo".
- P128a: a NOTA JÁ NO SISTEMA acha TODOS os irmãos (`fn_nota_ja_lancada`: nº no documento, "pela soma", o irmão do parcelamento) e mostra a
  TABELA SISTEMA × NOTA (`linhasSistemaNota`/`fraseDoAchado`; diferença em vermelho, nunca corrigida) com 3 caminhos; a chave num lançamento não
  barra (só a de OC); as duas portas (+ Da nota e o Documentos do Editar, `notaParaAPrevia`) abrem a MESMA prévia.
- FIN-REGRA-VARIAVEL-FAZENDA-01: a regra fazenda × conta tem UM dono, o banco (`_fn_regra_fazenda_da_conta`; gatilho só no novo ou quando fazenda/conta mudam); a tela
  só PERGUNTA (`fn_regra_fazenda_da_conta` → frase ao lado do Salvar, campo vermelho) e corrige o legado pelo selo + modal (`fn_lancamentos_trocar_fazenda`: prévia, motivo, desfazer; irmãs do contrato juntas).
- FIN-REGRA-MODAL-02: a SUGESTÃO do modal da regra é do banco (`fn_lancamentos_regra_fazenda_pendentes`: descrição → fornecedor → ITR única/maior → histórico;
  citar = `_fn_fazenda_citada`, interna fechada) e a conta ADM é a equivalente de custo fixo do mesmo centro e tipo; a linha abre o lançamento por cima (`useCamadas`).
- COMPRAS-PARC-LAYOUT-02: os 3 modais de obrigação (Cadastro/Financiamento, ObrigacaoDialog = só compra parcelada, Consorcio) têm a MESMA moldura
  `h-[min(720px,calc(100vh-16px))] w-[min(1150px,calc(100vw-16px))]`; o botão do topo da lista segue a aba (`ROTULO_DO_NOVO`, tipo travado por `tipoDaAba`);
  as regras dos filtros da aba Compras moram em `lib/financiamentos/filtrosDasCompras.ts` (Atividade das atividades LIGADAS + Administrativo por último).
- P155: trava que ESCREVE um campo (o `FazendaSelect` forçando Administrativo) só age com a classificação do lançamento ABERTO
  (`classificacaoDe`): o render de transição da abertura tem o estado do reset ("última atividade") e gravava a fazenda errada no Salvar.
- P53: a mesma pergunta ao mesmo tempo = um pedido (`criarUmPedidoPorVez`, só o voo, nada guardado); o `checkLockNow` segue direto.
- VISUALIZADOR-PDF-02b: o PDF abre no LEITOR DO NAVEGADOR (`iframe` + URL `blob:` local, revogada ao fechar, `#zoom=100&navpanes=0`; cópia com o
  título = nome do arquivo, `pdfComTitulo`); sem leitor, o pdf.js em 100% com a roda do Chrome MEDIDA (`zoomPelaRoda`: ×e^(−Δ/100), ×0,75–×1,25).
- BOLETO-FATOR-VENC-01: o FATOR do boleto vira data por UMA regra (tela `vencimentoDoFator`, banco `_fn_boleto_vencimento_do_fator`, casos em
  `fatorDeVencimento.casos.json`): o ciclo (base 07/10/1997 ou 22/02/2025) cuja data cai em [data da LEITURA − 3000, + 5500]; nenhuma = vazio.
- P95 (DANFE-CHAVE-EM-GRUPOS-01): DANFE com a chave/rótulos picados em itens se lê pela linha (`chaveEmGrupos` SÓ com DV certo; `aoLado`);
  sem chave legível, DIGITAR A CHAVE (`chaveDigitada.ts`: DV, modelo 55; avulsa 890 não usa o CNPJ; o resto em branco, âmbar na prévia);
  nota no cartão em parcelas soltas acha as IRMÃS da fração k/N (`fn_nota_ja_lancada` 'fracao') e mostra soma × nota, nunca faz bater.
- CARTAO-FATURA-GRAVAR: a fatura do cartão se lê por UMA porta (`lerFaturaDoCartao`: Ourocard e Sicredi → a mesma `FaturaLida`) e grava SÓ pela
  `fn_fatura_cartao_gravar` (prévia `p_simular`, recusa POR LINHA, tudo ou nada, `lido_em` = o `updated_at` lido) / `_desfazer` (motivo); a compra
  que sobra casa em 2ª passada com o que já está NESTA fatura (cartão + vencimento + valor): a recorrência prevista não duplica.
- OC-ABRIR-LENTO-01: erro do banco nunca vai cru ao toast (frase pronta, o texto no console); leitura de tela que termina depois de
  a tela sair nao escreve nem avisa; leituras independentes da abertura saem juntas (`Promise.all`), nunca em serie.
- Documentos da OC (OC-DOC-VENDA-01): abate E venda usam o MESMO componente (`AbaDocumentosOC`/`DocumentoFormAbate`, pelo tipo); na
  venda a NF do produtor SOMA e contrato/NF entrada/comprovante nao; a mesma chave viva no cliente e' barrada no banco (23505, com link).

- NOTA-PARCELAR-01: a nota SEM duplicata cuja achada vale nota ÷ N segue o caminho do Caso 3 fora do cartão (`noCartao.cartao=false`): posição pela
  ordem sem pergunta quando a descrição não tem número; as que faltam nascem mês a mês (resto na última); o "None" da planilha sai em `semVazioEscrito`.
- RATEIO-HIGINO-01: "Conferir rateio" (⋯ da transferência para a conta comum) só CONFERE os itens que já existem (D2: recorrências intocadas) e grava
  pela porta do `completarComANota` + `criarLancamentoComId` + `gravarDocumentosDoParcelamento`; nenhum gravador novo.

### Tela (detalhes em docs/PADROES-UI.md)
- UI-GATE-RAPIDO-01: durante o trabalho, `npm run check:ui-rapido` (cortes + deslocamento so' das telas que o diff contra o origin/proto
  alcanca); sai com 3 e "rode o completo" quando o diff toca `src/components/ui/*`, `index.css`, a barra lateral, a bancada/os gates ou
  arquivo que metade das telas alcanca — ai' o completo e' obrigatorio antes de publicar. Um gate de tela completo por vez na maquina.
- UI-FONTES-REGUA-01 (Gabriel 25/11): régua de FONTE no `check:ui-cortes`, SÓ nas telas novas/alteradas do diff (`telasDaReguaDeFonte`; gate,
  ui/* e index.css não contam): linha de tabela e campo/botão/aba ≤ 11px, rótulo/cabeçalho/data ≤ 10, título de modal ≤ 13, altura de campo/botão ≤ 28,
  valor em destaque (KPI) ≤ 16. As antigas só no relatório (`--so-fonte --relatorio-fontes` + `scripts/ui-fontes-relatorio.mjs`).
- REGRA DE CORTE (21/10 07h25): nome/texto em tabela = uma linha com "…" e o texto inteiro no `title`; numero, valor, data, CPF/CNPJ e
  contador nunca cortam; corte SECO reprova; fora de tabela, nada de "…" (o texto rola no lugar dele ou quebra). Data sempre dd/mm/aaaa.
- ALINHAMENTO SOBERANO (Gabriel 29/10, P159c): nunca valor, data e texto na mesma linha corrida; cada informação na sua coluna; numa comparação
  (extrato × sugestões, nota × parcelas), a linha de referência usa AS MESMAS colunas das de baixo (valor sob valor, data sob data).
- NADA SE DESLOCA (UI-SEM-DESLOCAR-01): texto que muda com a selecao tem largura reservada (`TextoReservado`, algarismos tabulares);
  botao/card pontual tem lugar reservado; LAYOUT FIXO em todo o sistema.
- REGUA DE TABELA UNICA (`src/components/ui/regua-tabela.tsx`, a de Recorrencias): cabecalho navy 22px 9,5/500, linha 19px 10px, padding
  0 4px, barra do rodape navy 23px dentro do quadro. Cabecalho e totais presos, so' o corpo rola, UM scrollport por tela, fundo opaco.
  O `th` alinha como o `td`; tabela de regua fixa (`table-layout: fixed`, `colgroup` em px medido) nao estica com a janela.
- Piso de 9,5px (excecoes declaradas: grade do DRE, o secundario da Evolucao do rebanho a 8,5px — so' kg/cab, Meta e Δ (PROD-EVOLUCAO-01b-fix1), selos da Conferencia, Mesa compacta, Lancamentos Financeiros, a tabela dos Itens da nota — ITENS-NOTA-FONTE-01; Data e Codigo da lista do Patrimonio a 9px — LIMPEZA-TELAS-01 C3;
  P141: os selos OFX/PDF (7px) de "Saldos por conta"; FORN-CAMPO-01: a linha "CNPJ · Cidade/UF" (8,5px) sob o Fornecedor da barra de Lançamentos e
  sob o nome em cada opção da lista do `FavorecidoSelect`; o popup do pasto (POPUP-MINI-01, 8–8,5px); a tabela do Mapa do rebanho abaixo de 1060px (MAPA-REBANHO-02, 8,5px)). Tamanhos do A18.
- P141/P166 (CONC-TELA-02): Conciliação = FAIXA do status (1 linha, altura fixa, `FaixaDoMes`: vermelho/verde/âmbar = conciliado com sem
  subcentro/cinza) + Saldos | Resumo do mês (1fr 260px, até o fim da janela), na régua da casa e sem CAIXA ALTA; Saldos com Data · OFX/PDF em
  lugar FIXO de 20px · ✎ + ↗; o ↗ e a aba Sistema do Casar são UM componente (`AbaSistemaReal`, modo `grande`) e uma regra do dia (`linhasDoDia`: maior
  |valor| primeiro; saldo SÓ no fim do dia, LIDO do banco na ordem dele — nunca somado na tela).
- CONC-LAYOUT-FIXO-01 (UI-LARGURA-FIXA-01, 22/11; substitui o "1fr 260px" e a `FaixaDoMes` acima): Saldos 60% · Resumo 40% (`minmax(0,3fr) minmax(0,2fr)`,
  nunca medido pelo dado); título do Resumo = conta · mês, com ▸ (também na linha, lugar reservado); status = selo no cabeçalho + frase em 2 linhas
  reservadas; o nome da conta corta com "…" + `title` até 1130px, inteiro de 1300px para cima (gates `conciliacao-divisao-*`, `-nomes-inteiros`).
- CONC-PAINEL-02 (mock 23/11 08:11): o ✎ da conta = PAINEL DA CONTA NO MÊS, 980px fixo (430 passos | 550 trabalho; 56·72·corpo·44); os ARQUIVOS DO
  MÊS são UMA lista (`arquivosDoMes`: comprovantes de saldo do ano lidos 1× pela tela — o chip "PDF" e o painel leem dela — + `importacoesDoMes`);
  Ver dentro do painel (`VisualizadorDeDocumento embutido`; importação = os movimentos), Desfazer = cancelar com motivo / `DesfazerArquivoModal`; passos
  POR TIPO (`passosDoPainel`); "Explicar a diferença" acha 1º o lançamento de valor EXATO (`candidatosDaDiferenca`) e abre o modal do lançamento.
  Ajuste 17:09: a faixa NUNCA rola de lado — até 2 arquivos os cartões, 3+ UM resumo de largura fixa (`MAX_CARTOES_NA_FAIXA`); a LISTA (colunas
  fixas, `ordenarArquivos`; período = movimentos vivos) é o passo Extrato/Fatura; aviso de dias em dois arquivos (`sobreposicoesDePeriodo`).
  17:11: toda saída do painel VOLTA a ele (`useSaidasDoPainel` sobre o `useCamadas`: Conferência, Importar banco, ✎ saldo; nenhuma fecha o painel);
  o passo Casar LISTA as sem par com a sugestão do motor (`linhasParaCasar`; ao abrir só até `SUGESTOES_AO_ABRIR_ATE`, depois gesto) → a estação.
- P159a (CONC-TELAS-01): Conferência e Extrato (banco) — a regra do dia é UMA (`porDia`: maior |valor| primeiro, saldo SÓ no fim do dia,
  LIDO — Extrato: o acumulado de sempre; Conferência: `montarEvolucao`); a lista do mês por dia é UM componente (`ListaDoMesPorDia`); histórico
  do banco limpo só na exibição (`historicoDoBanco`, o inteiro no `title`); a `ordenar` da mesa NÃO mudou (o Enriquecer lê dela). EXCEÇÃO
  DECLARADA (D7, Gabriel 28/10): a coluna Data dessa lista é dd/mm (o gate aceita só em tabela `data-dia-mes`; o auto-teste a prova).
  P159b: a aba Sistema e o ↗ "Extrato do sistema" são a mesma lista (○ âmbar = não conciliado, o status no `title`); a Evolução: Dif. do dia =
  Mov. banco − Mov. sistema (`montarEvolucao`), some só o dia SEM NENHUMA linha, "ver o dia na Conferência" = o Espelho abre a Conferência no dia (`onAbaChange`).
- CONC-CRIAR-COM-NOTA-02 D-f/D-h: em aberto com VALOR EXATO e vencimento −60/+90 dias do movimento é candidato elegível (`fn_candidatos_conciliacao`, lote 22; pagamento antecipado/atrasado); o Casar com o banco mostra EXTRATO × SISTEMA numa tabela (valor sob valor) e a faixa "Pago N dias ANTES/DEPOIS do vencimento" (`fraseDoPagamento`).
- P159f: "Sugestões" (o botão do sem par e o "Ver sugestões (N)" do ⋯) abre SEMPRE; com 0, "Nenhuma sugestão automática" e o cursor no campo do "Procurar no histórico"; o contorno azul só sinaliza que há candidatos.
- P159e: as 3 abas do Casar lançamentos no mock `mock-casar-abas-v1.html` (linha 18px a 10; dia/fechamento/saldos 22px negrito; data dd/mm/aaaa); Extrato e Sistema em Entradas · Saídas · Saldo, o saldo inicial/do dia/final
  NA coluna Saldo (rodapé = tabela com o mesmo `colgroup`; gate `alinhamento`); Conferência: o EXTRATO é a coluna flexível, inteiro ≥1366 (gate `inteiroDe`).
- DRE-LEVE-01: grade do DRE = UMA letra (9px; subitem 8,5/13), resultado em negrito com régua escura de 1,5px, linhas-chave em azul-claro; o % é COLUNA por período (`CelulaPct`: VBP/RL, da base para baixo, vazia nos subitens e no Δ), sem faixa e sem ▲/▼; Pecuária em 2 faixas de 22px (Comparar | Mais ▾).
- Selecao se marca com navy (`Segmentado`, o unico); controle nativo nunca; seletor de entidade tem busca; todo menu aberto pelo
  `menuPadrao`; todo campo de valor e' o `CampoMoeda` ("R$" e "0,00"); todo campo de arquivo aceita arrastar.
- FIN-VALOR-CALC-01b: todo `CampoMoeda` faz conta (a lib `contaNoCampo`, nenhuma outra); o hospedeiro so' recebe o RESULTADO; o Esc/Enter
  da conta aberta sao pegos na JANELA (captura), antes do Radix; campo de valor novo = `CampoMoeda` (nunca `Input type="number"`).
- P140: GÊMEA na importação = a COINCIDÊNCIA cuja linha viva nada do arquivo novo reivindicou (hash, FORTE, PROVÁVEL, chave natural) no período
  do arquivo (`gemeasDaImportacao`): selo "repetida?", NÃO entra por padrão (D1), a caixa decide; a antiga nunca é tocada (D2). Passadas: FORTE → PROVÁVEL → resto.
- P139: transferência pela linha do extrato SÓ pela `fn_transferencia_do_extrato` (simular; lote `fn_transferencias_do_extrato_lote`, tudo ou nada);
  espelho ±3 = `_fn_espelhos_transferencia` (o mesmo do "Transferências entre contas"); gêmea = aviso com confirmação; já lançada = casar.
- P134: TODA busca ignora acento, cedilha e maiúscula nos dois lados — tela `casaNaBusca`/`normalizarParaBusca` (`src/lib/texto/busca.ts`),
  banco `_fn_normalizar_texto`/`fn_texto_casa` (STABLE e aberta: IMMUTABLE fica 10× mais lenta) e os campos `busca_*`; casos em `busca.casos.json`.
- P91: campo de NUMERO (kg, @, %, cab, dias) = `CampoNumeroComConta`; o gesto da conta e' UM hook (`useContaNoCampo`), o mesmo do `CampoMoeda`.
- P88: formulario antigo com estado em TEXTO DE MAQUINA ('1234.56') troca o `type="number"` pelo campo do sistema sem mudar o estado (`numeroDoTextoDeMaquina`/`textoDeMaquina`).
- P92: resumo do Negociar lote = 400px, colunas fixas (`colgroup` medido para o teto); acima do teto a fonte desce ate' 2px (piso 9,5), nunca quebra; o gate tem `numero-vaza` (numero fora da caixa de conteudo da celula; tabela maior que a caixa).
- CONC-CRIAR-PERDE-DADOS-01: FORMULARIO ABERTO NUNCA PERDE DADOS — modal que hidrata/reinicia por efeito ve^ as props por CONTEUDO (`useConteudoEstavel`: `LancamentoV2Dialog` lancamento/prefill/travas, `CasarComBancoModal` extrato/iniciais/modelo), nunca pela identidade; o dono pode se repintar (react-query relê ao voltar o foco) sem apagar o digitado nem os levados.
- UX-OBRIGATORIOS-01: Salvar com pendencia nao fecha nem grava; o campo pendente fica vermelho com a mensagem; UX-TOAST-01: validacao
  e erro de preenchimento nunca em toast. Dialogo/menu fechando nao aceita clique. Modal em blocos pela primitiva da casa; o
  `DialogContent` renderiza a 95%.
- P158: o aviso é top-center com ✕ e 2 s; erro e atenção ficam até o ✕ pelo embrulho do `sonner.tsx` (161 arquivos importam de 'sonner');
  duração própria só com motivo registrado.
- A pagina e' pt-BR e nao se traduz. Barra lateral 152px num token. Graficos de saida: laranja/violeta/vermelho/cinza; azul so' entrada.
- TABELA-ALTURA-FIXA-01: o quadro da tabela tem ALTURA (nunca `maxHeight`) ate' o fim da tela, qualquer que seja o numero de linhas; o
  vazio fica dentro do quadro; em pagina que rola, `useAlturaAteOFim` (topo do quadro → fim da janela). O gate: filtrar para 6/1/0 linhas.
- P121: o Resumo do lançamento é o `ResumoDoLancamento` (do Financeiro; `ui/linha-resumo` fica com os outros modais): blocos de ALTURA FIXA que
  somam ~452px (cabe em 1126×579), nada rola; linha nova num bloco = refazer a conta e medir; datas dos pares nunca cortam (larguras medidas).
- P121b: a linha "Nota" do Resumo = o NÚMERO inteiro logo após o rótulo (`documentoDoResumo`, o rótulo da coluna Doc.; nunca corta) e a origem num selo
  depois ("da compra" · "ligado"; é ele que cede, com o title); "Nota Fiscal ·" não entra.
- FIN-V2-FORNECEDOR-SEM-SUFIXO-01: em TABELA o fornecedor e' so' o nome ("…" + `title` com CNPJ/"sem CNPJ", cidade/UF, inativo); o final
  de filial ("…0007-69", "sem CNPJ") so' no seletor/busca e no Mesclar.
- FIN-V2-FILTRO-FORNECEDOR-01: filtro de fornecedor = ativos (+ inativo com lançamento no recorte ou escolhido, P94); mesclado nunca (o nome antigo acha
  o destino pelos apelidos); "N lanç." vem do servidor (`fornecedores` da `fn_fin_v2_lista_pagina`, recorte sem o filtro de fornecedor).
- P94 (FIN-V2-FILTRO-FANTASMA-01): a tela nunca filtra o que não mostra — memória da lista POR CLIENTE (`chaveDoCliente`); troca de cliente
  volta ao padrão; o restaurado se confere com as opções CARREGADAS (`useConferenciaDosFiltros`); fora das opções = "valor inexistente (limpar)";
  o fornecedor MESCLADO restaurado vira o destino EM SILÊNCIO nesta lista (FORN-CAMPO-01: sem a frase "foi mesclado em").
- FIN-V2-DESEMPENHO-01c: trocar SO' a pagina pede `so_linhas` (sem recontar) e reaproveita totais/uso; gravar ou total diferente relê
  completa; vinculos e nomes so' da pagina (a pilula "Conciliado" sai da marca `conciliado` da RPC).
- P73: salvou UM lançamento → o canal leva o id (`notificarLancamentosMudaram(cliente, menosEste, ids)`) e a lista relê SÓ a linha
  (`so_ids`); totais só se o que mudou soma (`precisaDosTotaisV2`) ou dividido com filtro de conta (`so_ids_totais`); dúvida = página completa.
- FIN-V2-LISTA-RELE-APOS-CADASTRO-01: quem grava fornecedor avisa com os ids (`notificarFornecedoresMudaram(cliente, ids)`); a lista de
  Lancamentos relê so' esses (`in(id)`), nunca o cadastro inteiro.
- FIN-V2-LISTA-VIRTUAL-01: a lista de Lancamentos so desenha as linhas a vista; a linha tem 19px fixos e conteudo mais alto que 16px
  quebra a conta da janela.
- FIN-V2-DESEMPENHO-01b: Lancamentos Financeiros pede SO' A PAGINA (`fn_fin_v2_lista_pagina`, `useListaPaginaV2`); filtro, ordem,
  contagem e totais sao do banco; a tela nao le mais a lista inteira; faixa que quebra linha nunca tem altura fixa (`botoesDentro` olha a altura).
- OC-CC-BOTAO-BUSCAR-DESLOCA-01: faixa com abas + texto + botoes = tres lugares — abas `flex-none`, texto no meio `min-w-0 flex-1
  truncate` com `title` (sempre presente), botoes `flex-none` a' direita; o `check:ui-cortes` tem `botoesDentro` (botao inteiro na faixa).
- OC-BUSCAR-RECEBIMENTO-01: o que o "+ Buscar recebimento" mostra e a ordem = `listaParaVincular` (janela 30/60 da OC, sem os de outra OC);
  a competência do "Programar recebimento" = `competenciaDoModoOC` (1ª saída, a mesma do banco), nunca `hojeLocal()` direto.
- Acesso a tela por perfil tem um dono (`NIVEL_POR_TELA`); visibilidade nao e' permissao (quem permite e' o banco).
- P172: Plano de Contas = régua da casa; "Mostrar inativos" lê pelo carregador (`incluirInativos`, SÓ esta tela; o padrão dos seletores segue só as
  ativas); subcentro do cliente SÓ pelas `fn_subcentro_cliente_*` (P171, simular antes, só o admin); `MOLDES_SUBCENTRO_CLIENTE` espelha `_fn_subcentro_cliente_molde`.
- Guardas do Claude Code: o comando comeca com `cd "$CLAUDE_PROJECT_DIR" &&`; a guarda le^ o texto do comando.

## INDICE
- Historico e relatorios por mes: `docs/historico/AAAA-MM.md` (o CLAUDE.md integral ate' 21/10/2026 esta' la', por mes, verbatim).
  Frentes fechadas ate' 29/09: `docs/historico/frentes-ate-2026-09-29.md`. Baselines: `docs/historico/gates-baselines.md`.
- Dividas abertas: `docs/DIVIDAS-ABERTAS.md`. Padroes de tela: `docs/PADROES-UI.md`. ADRs e specs: `docs/` e `specs/`.
- Achar a regra inteira de uma frente: `grep -n "NOME-DA-FRENTE" docs/historico/*.md docs/DIVIDAS-ABERTAS.md`.
