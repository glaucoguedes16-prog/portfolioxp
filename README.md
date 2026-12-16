# Glauco Guedes // Workstation OS (`portfolioxp`)

Portfólio profissional interativo inspirado na estética **Windows XP / Y2K Workstation**, desenvolvido em **React 19 + TypeScript + Vite**, preparado para publicação direta via **GitHub Actions** no **GitHub Pages** (`https://glaucoguedes16-prog.github.io/portfolioxp/`).

---

## Funcionalidades Implementadas

- **Ambiente Desktop Interativo (Glauco OS):** Tela de inicialização BIOS, janelas arrastáveis e redimensionáveis, barra de tarefas, menu Iniciar, relógio/calendário em tempo real, troca de papéis de parede e suporte bilíngue (**PT-BR / EN**).
- **Currículo e Trajetória Profissional:** Perfil completo, visualização e download do currículo em PDF (`public/assets/Glauco_Guedes_Resume.pdf`), histórico profissional detalhado, 29 certificações filtráveis por domínio, formação acadêmica, 23 cursos IFRS e link oficial do LinkedIn (`https://www.linkedin.com/in/glauco-guedes-professionaltech/`).
- **Tech Lab (Bancada NetOps & SysAdmin):** Calculadora IPv4/CIDR, simulador de topologia de infraestrutura, guia de comandos de rede, terminal interativo e painel de métricas.
- **Workstation Media Player (Y2K / Windows XP):**
  - **Estação Musical (12 Faixas Curadas — 3 por artista):**
    - *Arctic Monkeys:* Do I Wanna Know?, 505, R U Mine?
    - *The Strokes:* Reptilia, Last Nite, The Adults Are Talking
    - *Slipknot:* Duality, Psychosocial, Before I Forget
    - *Queen:* Bohemian Rhapsody, Don't Stop Me Now, Another One Bites the Dust
    - Inclui prévias oficiais (~30s) via Apple iTunes Search API, capas oficiais dos álbuns, controles de reprodução (Play, Pause, Anterior, Próxima), barra de progresso interativa, controle de volume, filtro por artista, indicador visual da faixa em reprodução, tratamento de erro caso a prévia esteja indisponível e links diretos para **Spotify** e **Apple Music**.
  - **Sintetizador Y2K (100% Offline):** Motor polifônico separado via Web Audio API com 4 composições, 3 timbres (*Warm Y2K Pad*, *Cyber Arp Saw*, *Crystal Bell*), filtro passa-baixa ressonante e analisador FFT em tempo real.
- **Mural de Recados com Supabase e Segurança em Camadas:**
  - Envio público sem necessidade de login pela Edge Function `guestbook-submit`, com sanitização anti-XSS, bloqueio de URLs/HTML, filtro anti-spam, rate limiting por hash de IP e status inicial `pending`.
  - Exibição pública restrita apenas a mensagens com status `approved` através da view `guestbook_public_messages`.
  - Painel administrativo exclusivo protegido por **Supabase Auth**, **PostgreSQL RLS** e pela Edge Function **`guestbook-moderate`** para aprovar, rejeitar, excluir, filtrar e inspecionar estatísticas e metadados de envio.

---

## 1. Como Publicar no GitHub Pages (`portfolioxp`)

1. Extraia o conteúdo de `PORTFOLIO_XP_GLAUCO_OS_FINAL.zip` diretamente na **raiz** do repositório `https://github.com/glaucoguedes16-prog/portfolioxp` (garantindo que `package.json`, `vite.config.ts`, `index.html` e `.github/workflows/deploy.yml` fiquem na raiz do repositório).
2. Envie os arquivos para a branch `main`:
   ```bash
   git add .
   git commit -m "Deploy Glauco OS portfolioxp"
   git push origin main
   ```
3. No GitHub, acesse **Settings → Pages → Build and deployment → Source** e selecione **GitHub Actions**.
4. O workflow `.github/workflows/deploy.yml` utiliza **Node.js 20**, executa `npm install` e `npm run build` com `VITE_BASE_PATH=/portfolioxp/`, prepara `dist/404.html` e `dist/.nojekyll` e publica automaticamente em `https://glaucoguedes16-prog.github.io/portfolioxp/`.

---

## 2. Como Configurar o Supabase (Mural de Recados)

Consulte também o guia detalhado em [supabase/SETUP_SUPABASE.md](supabase/SETUP_SUPABASE.md).

### Passo A — Criar o Projeto e Obter as Chaves Públicas
1. Crie um projeto gratuito no Supabase e acesse **Project Settings → API**.
2. Copie apenas as duas chaves públicas destinadas ao frontend:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public key` → `VITE_SUPABASE_ANON_KEY`
   - *(Nunca utilize a chave `service_role` no frontend ou em arquivos enviados ao GitHub.)*

### Passo B — Executar o Schema SQL e as Políticas RLS
1. No painel do Supabase, acesse **SQL Editor → New Query**.
2. Cole o conteúdo integral de `supabase/schema.sql` e clique em **Run**.

### Passo C — Criar Sua Conta Administrativa Exclusiva
1. Em **Authentication → Providers → Email**, desative **Allow new users to sign up** para impedir cadastros externos.
2. Em **Authentication → Users → Add user → Create new user**, crie sua conta administrativa com seu e-mail e uma senha forte.
3. Copie o **User UID** gerado e execute no **SQL Editor**:
   ```sql
   insert into public.portfolio_admins (user_id, email)
   values ('COLE-AQUI-O-SEU-USER-UID', 'seu-email-admin@exemplo.com');
   ```

### Passo D — Configurar Secrets no Servidor e Implantar as Edge Functions
Com a CLI do Supabase autenticada e vinculada ao seu projeto:
```bash
supabase secrets set IP_HASH_SALT="defina-uma-chave-secreta-longa-e-unica"
supabase secrets set ALLOWED_ORIGINS="https://glaucoguedes16-prog.github.io"

supabase functions deploy guestbook-submit --no-verify-jwt
supabase functions deploy guestbook-moderate --no-verify-jwt
```

### Passo E — Configurar Secrets no GitHub Actions
1. No repositório `portfolioxp` no GitHub, acesse **Settings → Secrets and variables → Actions → New repository secret**.
2. Cadastre:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Execute novamente o workflow **Deploy Glauco OS Portfolio to GitHub Pages** na aba **Actions** para gerar a versão conectada ao banco de dados.

---

## 3. Como Testar o Mural de Recados

1. **Envio Público:** Abra a janela **Mural de Recados**, preencha nome e mensagem (sem links) e clique em **Enviar Recado**. O sistema deve confirmar o recebimento com status pendente, sem exibi-lo imediatamente no mural público.
2. **Bloqueio de Segurança:** Tente enviar uma URL (`https://...`) ou tag HTML (`<script>`). A requisição deve ser rejeitada tanto no formulário quanto na Edge Function `guestbook-submit`.
3. **Moderação Administrativa:** Clique em **Área Administrativa**, faça login com sua conta cadastrada em `portfolio_admins`, visualize o recado pendente, clique em **Aprovar** e confirme que ele passa a aparecer na lista pública.
