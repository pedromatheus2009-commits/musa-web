# Frontend Musa — transição Vercel + Supabase

O projeto Vercel existente continua na conta de Pedro. A API será um projeto separado na mesma conta, preservando `https://api.musacasa.com.br/api`. Banco e Storage pertencem ao projeto Supabase da Laís `dvgjfxxdpbtddxtfltbj`.

Plano completo: `deployment/MIGRATION.md` no repositório Musa-api. Nenhuma troca de produção foi executada.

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
