# Nosso Cantinho ❤️

No ar em **https://cantinho-do-casal.pages.dev**.

As tarefas da casa do **Roberto** e da **Tamires** num lugar só, sem precisar ficar trocando mensagem no WhatsApp.
Funciona no celular e no computador. Os dois veem as mesmas tarefas, e o que um muda aparece para o outro em
poucos segundos.

## O que tem

- **Acesso único da casa:** uma senha só, a mesma para os dois. O acesso continua salvo no aparelho (por 90
  dias) até tocar em **Sair**.
- **Nomes só nas tarefas:** ao cadastrar, escolhe-se o responsável e *quem está cadastrando*. Cada aparelho
  lembra a última escolha, que também aparece como “marcada por” quando uma tarefa é concluída nele.
- **Três abas:** *Visão geral* (todas as tarefas), *Roberto* e *Tamires* (só as de cada um).
- **Painel:** total, pendentes, em andamento e concluídas (toque num número para filtrar), um resumo de cada um
  e as **Conquistas do nosso cantinho**: tarefas concluídas na semana (de segunda a domingo) e quantas foram de
  cada um. Não tem placar nem cobrança.
- **Cadastro:** nome, descrição (opcional), responsável, vencimento (opcional) e prioridade (baixa, média ou alta).
- **Status:** *Pendente* ⇄ *Em andamento* direto no cartão, e o círculo **✓** conclui a tarefa (com
  “Desfazer”). Tocar de novo no ✓ reabre a tarefa. Qualquer um dos dois pode alterar qualquer tarefa.
- **Gerenciar:** editar ✏️ e excluir 🗑️ (com confirmação). Cada cartão mostra quem cadastrou a tarefa e, depois
  de concluída, quando foi e quem marcou.
- **Filtros** por status (todas, pendentes, em andamento, concluídas, atrasadas) e por responsável.
- **Tarefas atrasadas** ficam com fundo rosado e o aviso “Atrasada há N dias”. As datas seguem o horário de
  Brasília.

## Como funciona por dentro

| Parte | Tecnologia |
| --- | --- |
| Site | React + TypeScript + Vite |
| Servidor | Cloudflare Pages Functions (`functions/`, `server/`) |
| Banco de dados | Cloudflare D1 (`migrations/`) |
| Sincronização | Com a tela aberta, o app pergunta a cada 3 s se algo mudou (consulta leve, só um número de versão) e busca de novo ao voltar para o app |

A senha fica como **segredo** (`SENHA`) na Cloudflare, nunca no código. A sessão é um cookie `HttpOnly`, e no
banco fica só o hash dele. Depois de 10 senhas erradas em 15 minutos, o acesso fica bloqueado por 15 minutos.

## Publicar uma nova versão

```bash
cd nosso-cantinho
export CLOUDFLARE_ACCOUNT_ID=c7692f549ea764de8cb3822715354691
export CLOUDFLARE_API_TOKEN=...      # token com Cloudflare Pages: Editar e D1: Editar
npm run publicar
```

`npm run publicar` gera o site, embute os arquivos num único `_worker.js` (`worker/index.ts`) e envia esse
arquivo para o projeto `cantinho-do-casal` da Cloudflare Pages. O banco D1 (`nosso-cantinho`) e a senha já
estão ligados ao projeto. Se uma tabela nova for criada em `migrations/`, rode antes `npm run db:migrate`.

**Trocar a senha:** no painel da Cloudflare, abra **Workers e Pages → cantinho-do-casal → Configurações →
Variáveis e segredos**, edite `SENHA` e depois rode `npm run publicar`.

## Publicar do zero (em outra conta)

Precisa de Node.js 20+ e de uma conta gratuita na Cloudflare.

```bash
cd nosso-cantinho
npm install
npx wrangler login                        # abre o navegador para entrar na Cloudflare
npx wrangler d1 create nosso-cantinho     # copie o "database_id" mostrado para o wrangler.toml
npm run db:migrate                        # cria as tabelas no banco
npx wrangler pages project create nosso-cantinho --production-branch main
npx wrangler pages secret put SENHA --project-name nosso-cantinho
npm run deploy                            # publica em https://nosso-cantinho.pages.dev
```

No celular, abra o endereço e use **Adicionar à tela de início** para ter o ícone como um aplicativo.

Para trocar uma senha, rode de novo o `secret put` e depois `npm run deploy`.

## Rodar no computador

```bash
cp .dev.vars.example .dev.vars   # senha de teste: casa123
npm run dev:api                  # site + servidor + banco local em http://127.0.0.1:8789
npm test                         # testes das regras (datas, atrasos, contagens, conquistas, validação)
```
