# Plataforma Casa Musa

O painel administrativo reúne Hoje na Musa, Minha assistente, Conversas, Financeiro, Reservas, Organização e conteúdo, Estoque e Instagram & eventos. O site público e os recursos anteriores continuam no mesmo projeto React/Vite.

## Uso

- Entrar com uma conta administradora e abrir o painel. Usuárias comuns continuam com o painel pessoal.
- Minha assistente: preencher as regras, salvar rascunho, testar e publicar. A ativação só é permitida quando IA e WhatsApp estão configurados. Áudios de orientação são transcritos para revisão antes de salvar.
- Conversas: assumir atendimento cancela respostas automáticas ainda na fila. Mensagens já em envio podem terminar. Reenvio de resultado incerto exige conferir o canal.
- Financeiro: registrar o bruto, taxas, valor efetivamente liquidado e data. Exportação CSV completa para planilha. Venda aprovada no provedor não equivale a dinheiro disponível no banco.
- Instagram: guardar publicação, revisar dados e criar rascunho; editar/publicar depois em Oficinas & Eventos. Nenhuma publicação é enviada automaticamente a redes sociais nesta versão.
- Conexões: credenciais presentes são indicadas como configuradas, sem presumir teste remoto. Avisos no celular precisam da permissão local; no iPhone, usar instalação na Tela de Início e versão compatível.

## Publicação e testes

Publicar somente com a API correspondente e as migrations aplicadas. Configurar `VITE_API_URL` com a API disponível; credenciais privadas ficam no servidor. `npm ci && npm run build` valida o pacote de produção.

Verificados no navegador: acesso de administradora, layout desktop e 390 px, salvar orientações sem alterar a versão publicada, lançamento financeiro e publicação de referência convertida em rascunho de evento. Os dados de demonstração existem somente no banco local de teste.

Consulte `PLATFORM.md` no repositório Musa-api para variáveis, implantação e funcionalidades que ainda precisam ser desenvolvidas/ativadas, incluindo chamadas, comandos privados da gestora, publicação automática em redes e conciliação bancária.
