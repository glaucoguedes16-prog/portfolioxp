# Configuração Completa do Supabase — Mural de Recados (`portfolioxp`)

Este guia descreve todas as etapas necessárias para conectar o **Mural de Recados** do Glauco OS ao seu projeto **Supabase** com autenticação administrativa exclusiva, **Row Level Security (RLS)** e **Edge Functions** protegidas.

---

## 1. Criar o Projeto no Supabase

1. Crie um novo projeto no Supabase (plano gratuito compatível com GitHub Pages).
2. No painel do projeto, acesse **Project Settings → API** e anote apenas as duas chaves públicas do frontend:
   - `Project URL` → **`VITE_SUPABASE_URL`**
   - `anon public key` → **`VITE_SUPABASE_ANON_KEY`**

> **Regra de Segurança:** Nunca coloque a chave `service_role` no frontend nem em arquivos enviados ao GitHub.

---

## 2. Executar o Schema SQL e Políticas RLS

1. No painel do Supabase, abra **SQL Editor → New Query**.
2. Copie todo o conteúdo do arquivo `supabase/schema.sql` deste repositório e execute (**Run**).
3. Esse script cria:
   - A tabela `public.guestbook_messages` com status padrão `'pending'`.
   - Os índices de consulta e prevenção de duplicidade.
   - A view segura `public.guestbook_public_messages` (retorna apenas registros `'approved'`).
   - A tabela `public.portfolio_admins` e a função `public.is_portfolio_admin()`.
   - As políticas **Row Level Security (RLS)** e restrições de colunas (`GRANT`/`REVOKE`) que impedem visitantes anônimos de ler mensagens pendentes ou alterar/excluir registros diretamente pela API.

---

## 3. Criar Sua Conta Administrativa Exclusiva

1. No Supabase, acesse **Authentication → Providers → Email** e desative **"Allow new users to sign up"** (impede que visitantes criem contas).
2. Acesse **Authentication → Users → Add user → Create new user**.
3. Crie sua conta com seu e-mail administrativo e uma senha forte.
4. Copie o **User UID (UUID)** gerado e execute no **SQL Editor**:

```sql
insert into public.portfolio_admins (user_id, email)
values ('COLE-AQUI-O-SEU-USER-UID', 'seu-email-admin@exemplo.com');
```

---

## 4. Configurar Secrets e Implantar as Edge Functions

Com a CLI do Supabase instalada (`npm install -g supabase`), execute na raiz do projeto:

```bash
supabase login
supabase link --project-ref SEU-PROJECT-REF

# Configurar secrets exclusivos do servidor (nunca vão para o GitHub)
supabase secrets set IP_HASH_SALT="defina-uma-chave-secreta-longa-e-aleatoria"
supabase secrets set ALLOWED_ORIGINS="https://glaucoguedes16-prog.github.io"

# Implantar as duas Edge Functions protegidas
supabase functions deploy guestbook-submit --no-verify-jwt
supabase functions deploy guestbook-moderate --no-verify-jwt
```

---

## 5. Configurar as Variáveis no GitHub Actions (GitHub Pages)

1. No GitHub, acesse **Settings → Secrets and variables → Actions → New repository secret** no repositório `portfolioxp`.
2. Adicione os dois secrets:
   - `VITE_SUPABASE_URL` = sua URL do projeto Supabase
   - `VITE_SUPABASE_ANON_KEY` = sua chave pública `anon`
3. Execute novamente o workflow **Deploy Glauco OS Portfolio to GitHub Pages** (ou faça um `git push`) para compilar o frontend já conectado ao seu banco Supabase.
