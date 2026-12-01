# Frontend Musa — transição Vercel + Supabase

O projeto Vercel existente continua na conta de Pedro. A API já foi publicada no projeto separado `musa-api` na mesma conta, conectada ao Supabase da Laís `dvgjfxxdpbtddxtfltbj`. O endereço próprio da API permanece protegido pela autenticação Vercel. O domínio público `api.musacasa.com.br` ainda não foi migrado.

Plano completo: `deployment/MIGRATION.md` e `deployment/FRESH_START.md` no repositório Musa-api. A publicação inicial da API foi autorizada; o domínio principal do site continua sem troca.

## Prévia conectada

A branch `codex/musa-platform` usa `VITE_API_URL=/api`. A função `api/preview.js` encaminha apenas as rotas permitidas para a origem fixa da API, mantendo a autenticação JWT da aplicação. A credencial de acesso da Vercel fica exclusivamente no servidor, em `MUSA_API_BYPASS_SECRET` (criptografada, ambiente preview, restrita à branch). Nunca usar prefixo `VITE_` para esse segredo.

O gateway exige `VERCEL_ENV=preview` e `MUSA_PREVIEW_GATEWAY=true`; retorna 503 fora dessa configuração. A prévia também deve continuar protegida pela autenticação da Vercel. Não encaminha cookies, redirecionamentos, jobs internos ou webhooks. Aceita JSON e ações sem corpo; devolve JSON e exportações CSV sem cache. Uploads permanecem indisponíveis nessa etapa, com `VITE_DIRECT_UPLOADS=false`. O limite de corpo é 1 MB. O limitador da API vê a saída compartilhada do gateway; esta solução é temporária para validação, não substitui o desenho definitivo de produção.

Verificado no navegador em 30/11/2026: login administrativo, visão Hoje na Musa, orientações da assistente, financeiro e estados das conexões. O banco começa sem eventos/lançamentos históricos. IA, WhatsApp, áudio, pagamentos e notificações ainda dependem das credenciais e testes reais; a assistente continua pausada. Senhas não são versionadas.

Verificação local do gateway: `node --test frontend/tests/previewGateway.test.js`. Build: `npm run build` na pasta `frontend`.

## Minha conta

A aba Minha conta permite alterar a senha usando a senha atual. Ao salvar, o painel encerra a sessão e abre o login com a confirmação; a API também invalida sessões de outros aparelhos. A implantação da API com sessões vinculadas à senha exige um novo login para sessões antigas, sem modificar a senha cadastrada. Recuperação por e-mail permanece indisponível até configurar o remetente e o serviço de envio. Publicar a API com `/auth/change-password` antes deste frontend; detalhes e testes em `deployment/ACCOUNT_ACCESS.md` no repositório da API.

## Configuração de publicação

- Preservar `VITE_API_URL=https://api.musacasa.com.br/api` após validar domínio/API nova.
- `VITE_DIRECT_UPLOADS=true` somente quando a API nova tiver `DIRECT_UPLOADS_ENABLED=true`, bucket público revisado e bucket privado configurado.
- Nenhuma chave de banco/serviço/IA no frontend. Não é necessário instalar Supabase no navegador: a API emite autorização temporária por arquivo, e o navegador faz upload diretamente.
- Avatar, imagens de posts/eventos/baú/feed, vídeos e áudios de orientação usam o novo serviço compartilhado.
- Se a flag não estiver ativa, o comportamento antigo permanece para compatibilidade com Railway. Esse caminho antigo não pode ser usado em produção Vercel para arquivos acima do limite de requisição.
- O Supabase gratuito limita arquivo individual a 50 MB; os vídeos aceitos no código chegam a 100 MB. Resolver plano/capacidade antes de publicar; não reduzir silenciosamente.
- Vercel Hobby está na conta atual e sua regra publicada restringe uso comercial. Resolver antes da publicação comercial, sem contratação automática.

## Verificação antes do corte

Build, login/cadastros existentes, navegação em celular, edição e histórico, financeiro/CSV, checkout e confirmação, reservas concorrentes, upload foto/vídeo/áudio, falha/reenvio e notificações. Preview deve usar dados de ensaio e pagamentos de teste.

Rollback após novos registros no Supabase deve preservar o banco atualizado: voltar ao banco antigo sem reconciliar dados perderia alterações.
