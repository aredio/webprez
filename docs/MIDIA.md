# Mídia no editor

## Configurar

1. Conclua [a configuração do professor](SUPABASE.md). No SQL Editor, execute uma vez [a migração de mídia](../supabase/migrations/202612270002_midia.sql). Ela cria o bucket privado `aulas`, as políticas de Storage e as tabelas de cache e chave. Não torne o bucket público.
2. Obtenha uma chave de [Pixabay](https://pixabay.com/api/docs/). Configure `PIXABAY_API_KEY` em .env.local e nas variáveis de ambiente da Vercel, sem o prefixo VITE_. A função usa também a URL e a chave publicável já configuradas para o projeto. Reinicie o Vite ou publique um novo build.
3. Crie uma aplicação no [Partner Panel do KLIPY](https://partner.klipy.com/). Mantenha os anúncios desativados. Esta integração não exibe publicidade. Se houver anúncio na resposta, a página inteira é recusada. Configure os bloqueios complementares de conteúdo no painel. [Teste e produção](https://docs.klipy.com/getting-started) têm limites diferentes. Solicite produção após testar.
4. Em **Table Editor → klipy_keys**, insira uma linha com `owner_id` igual ao UUID do professor e `app_key` igual à chave KLIPY. Para rotacionar, edite essa linha. Não inclua a chave em arquivo, consulta SQL compartilhada, Markdown ou variável VITE_. A aplicação só pode ler a própria linha após autenticação. O professor pode inspecionar a chave nas requisições do próprio navegador.

## Usar e verificar

- Execute `npm run dev`. Abra uma aula e clique em **+ Mídia**. Selecione imagem ou fundo antes de clicar no resultado ou escolher um arquivo. Uma imagem nova entra no fim do slide atual. Um fundo substitui o anterior.
- **Imagens** pesquisa com safesearch=true, espera 450 ms e pagina de 12 em 12. O [Pixabay](https://pixabay.com/api/docs/) limita a 100 consultas por minuto por padrão e exige cache por 24 horas. A busca usa URLs temporárias. A seleção copia a foto para o Storage. Se o cache expirar, refaça a busca. Confira o crédito em cada resultado e no slide.
- **Imagem própria** aceita JPG, PNG e WebP de até 20 MB. O navegador preserva as proporções e limita o lado maior a 1920 px. O arquivo enviado pode ter até 10 MB. A [URL autenticada](https://supabase.com/docs/guides/storage/serving/downloads) fica no Markdown. Para ler uma imagem privada fora do WebPrez é necessária autorização.
- **GIFs** usa [Search KLIPY](https://docs.klipy.com/attribution), [content_filter=high](https://docs.klipy.com/gifs-api/gifs-search-api) e uma grade exclusiva. A [ordem e as URLs originais](https://docs.klipy.com/integration-requirements) são preservadas. Não há cópia do GIF. A documentação não garante validade permanente. O slide mostra a fonte e a [autoria fornecida](https://klipy.com/support/api-terms), inclusive em fundos. Revise a mídia antes de apresentar.
- Para vídeo, escreva `@video(URL)` em uma linha, com link HTTPS do YouTube ou Vimeo. O player é ativado ao apresentar o slide. Mudar de slide, entrar na visão geral ou escurecer a tela envia o comando de pausa.
- Sem sessão, `GET /api/pixabay?q=lua&page=1` deve responder 401. No navegador do professor, confira que a consulta ao Pixabay não contém a chave e que o GIF aponta para o domínio original. Teste a falha de um provedor e feche o modal para continuar editando.

## Tamanho e corte

Na prévia, clique na imagem ou selecione-a com Tab e pressione Enter. O painel mostra o tamanho no slide de 1280 × 720. O controle deslizante pré-visualiza o tamanho durante o arrasto e grava uma única alteração ao soltar. Confirme o campo numérico com Enter ou saindo do campo.

- `![Mapa](mapa.png){escala=150 alinhamento=centro}` usa 1,5 vez a largura e a altura naturais da imagem salva. A escala aceita inteiros de 10 a 200. Acima de 100% pode haver perda de nitidez.
- `esquerda` e `direita` preservam a borda correspondente. `centro` distribui o corte entre os lados. Uma imagem sozinha fica centralizada verticalmente quando dimensionada. Com texto, a imagem ocupa espaço no fluxo do conteúdo.
- **Ajustar** remove os atributos e recupera o encaixe original. Cada ocorrência é independente.
- Para salvar em PDF, abra a apresentação, aguarde as imagens e use a impressão do navegador. Escolha formato 16:9 (1280 × 720 px), sem margens ou cabeçalhos e com gráficos de fundo. Confira a prévia de impressão. GIFs ficam estáticos no PDF.
