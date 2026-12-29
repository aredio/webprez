# WebPrez — Manual do professor

Escreva a aula como texto. Use sinais simples para indicar títulos, listas e destaques. O WebPrez transforma esse texto, chamado Markdown, em slides de formato 16:9.

## Sumário

1. [Primeira aula](#primeira-aula)
2. [Estrutura da aula](#estrutura)
3. [Texto e formatação](#texto)
4. [Configurações de cada slide](#slide)
5. [Imagens e GIFs](#imagens)
6. [Vídeos](#videos)
7. [Atalhos, apresentação, publicação e exportação](#apresentar)
8. [Problemas comuns](#problemas)
9. [Modelo de aula para copiar](#modelo)
10. [Consulta rápida](#consulta)

[Instalação e publicação do site](#instalacao)

<a id="primeira-aula"></a>
## 1. Primeira aula

1. Entre na biblioteca. Abra uma matéria e crie uma aula. Para testar sem criar uma aula, escolha **Rascunho local**.
2. Copie o conteúdo do bloco abaixo. Cole na área **Markdown**, substituindo o texto de exemplo.

```markdown
# Para onde vai a água?

Pense numa poça depois da chuva.
---
## Observe

O que muda quando o sol aparece?
```

3. Confira as duas miniaturas. Clique na primeira para começar por ela. Em telas estreitas, alterne entre **Editar** e **Visualizar**.
4. Clique em **Apresentar** ou pressione **Ctrl + Enter** com o cursor no texto. Use a seta para a direita. Clique em **Editar** para voltar.

**Resultado esperado:** o primeiro slide apresenta a pergunta. O segundo convida a turma a observar. A linha com três traços desaparece.

<a id="estrutura"></a>
## 2. Estrutura da aula

### Escolha a aparência geral

O bloco inicial é opcional. Para usá-lo, escreva os primeiros três traços na primeira linha do documento. Feche o bloco com outros três traços. Dentro dele, use dois-pontos depois do nome de cada opção.

```markdown
---
tema: Quadro
fonte: Caladea
transicao: fade
---
# Água na atmosfera
---
## Como se forma uma nuvem?
```

**Resultado esperado:** dois slides com fundo verde-lousa, títulos em Caladea e passagem suave entre slides. Os traços que cercam as configurações não criam slides.

| Opção da aula | O que escrever | Se você omitir |
| --- | --- | --- |
| `tema` | `Claro`, `Escuro` ou `Quadro` | `Claro` |
| `fonte` | `Montserrat` ou `Caladea` para os títulos principais. O corpo usa Liberation Sans. | `Montserrat` |
| `transicao` | `none`, `fade`, `slide`, `zoom`, `convex` ou `concave` | `none` |

Em **Personalizar**, as opções de transição são **Nenhuma** (`none`), **Esmaecer** (`fade`), **Deslizar** (`slide`) e **Zoom** (`zoom`). Para usar `convex` ou `concave`, escreva o nome no Markdown. Os dois efeitos dão a impressão de girar os slides em sentidos de curvatura diferentes.

### Separe slides e parágrafos

```markdown
# Experiência

Material necessário

Um copo e água fria.
---
# Observação

Espere dois minutos.
```

**Resultado esperado:** dois slides. Uma linha vazia separa parágrafos no mesmo slide. Uma linha só com `---` começa outro slide. Não precisa colocar traços no fim da aula.

<a id="texto"></a>
## 3. Texto e formatação

### Títulos e listas

```markdown
# Mudanças de estado

## Materiais

- Um copo
- Gelo

---

### Procedimento

1. Coloque gelo no copo.
2. Observe a superfície externa.
```

**Resultado esperado:** um título principal e um subtítulo com lista de materiais. No segundo slide, um título menor e duas instruções numeradas. Deixe um espaço depois de `#`, `-` ou `1.`.

### Negrito, itálico e marca-texto

```markdown
**Evaporação** é uma mudança de estado.

Observe a parte *externa* do copo.

==Anote o horário.==

==**Importante:**== não mova o copo.
```

**Resultado esperado:** “Evaporação” em negrito, “externa” em itálico e dois trechos marcados. O último combina negrito e marca-texto. Abra e feche a marcação na mesma linha.

### Cor de um trecho

```markdown
[Ideia principal]{cor=destaque}

[Água]{cor=azul} e [folhas]{cor=verde}

[Grupo A]{cor=rosa} e [Grupo B]{cor=violeta}
```

**Resultado esperado:** a ideia principal recebe a cor de destaque. Os outros trechos usam as quatro cores nomeadas. O tom varia com o tema. Encoste as chaves no colchete final. Você também pode selecionar o texto e escolher a cor em **Personalizar**.

### Links e citações

```markdown
> De onde vieram as gotas?

[Consultar o material de apoio](https://example.org/material)
```

**Resultado esperado:** a pergunta aparece como citação e a frase seguinte vira um link. Troque o endereço ilustrativo pelo endereço do material.

### Código e sinais literais

```markdown
Escreva `**palavra**` para usar negrito.

~~~
# Isto é um exemplo
---
==Estes sinais ficam visíveis==
~~~
```

**Resultado esperado:** os asteriscos ficam visíveis e o bloco preserva as três linhas. Os traços dentro do bloco não dividem o slide. Também é possível cercar o bloco com três acentos graves.

### Para comparar dados

Aulas não renderizam tabelas Markdown nesta versão. Use uma lista, por exemplo.

```markdown
- **Sólido** — gelo
- **Líquido** — água no copo
- **Gasoso** — vapor de água
```

**Resultado esperado:** três linhas com os estados físicos em negrito.

<a id="slide"></a>
## 4. Configurações de cada slide

A primeira linha com conteúdo de um slide pode trazer uma instrução especial, chamada diretiva. Comece com `<!-- slide:` e termine com `-->`. Escreva tudo em uma linha. Use `=` sem espaços. Separe as opções por um espaço.

```markdown
<!-- slide: fundo=#0f3d2e cor=#fff alinhamento=centro transicao=zoom -->
# Qual é a sua hipótese?
---
# Registre sua resposta
```

**Resultado esperado:** o primeiro slide tem fundo verde, texto branco, alinhamento central e transição zoom. O segundo volta à aparência geral. A diretiva não aparece na projeção.

| Opção do slide | Valores aceitos | Padrão |
| --- | --- | --- |
| `fundo` | Cor, `gradiente(cor,cor)` ou `imagem(endereço)` | Fundo do tema |
| `cor` | Cor do texto em `#RGB` ou `#RRGGBB` | Cor do tema, com ajuste de contraste em fundos personalizados |
| `alinhamento` | `esquerda`, `centro` ou `direita` | `esquerda` |
| `transicao` | Os mesmos seis nomes da aula | Transição da aula |
| `fonte-tamanho` | Inteiro de `50%` a `200%`. Exemplo de tamanho fixo em um slide: `<!-- slide: fonte-tamanho=80% -->` | Automático. Começa em 100% e reduz até 60% se necessário. |
| `escurecimento` | Inteiro de `0` a `100`, sem sinal de porcentagem | `0` |
| `credito` | Texto do crédito de uma imagem de fundo. Use `%20` para cada espaço. | Sem crédito explícito. Alguns endereços KLIPY são identificados automaticamente. |

Para definir uma cor, use `#` seguido de três ou seis algarismos ou letras de A a F. Por exemplo, `#fff` é branco. Tema e fonte ficam no bloco inicial da aula.

### Fundo em duas cores

```markdown
<!-- slide: fundo=gradiente(#102040,#207060) escurecimento=25 cor=#ffffff alinhamento=direita transicao=none -->
## Pausa para discussão
```

**Resultado esperado:** o fundo muda de azul para verde na diagonal. Uma camada preta de 25% escurece o fundo. O texto branco fica à direita. O slide usa a opção sem transição.

### Foto de fundo com crédito

Nos exemplos de mídia, substitua todo o endereço que contém `midia.example` por um endereço direto do arquivo. Esses exemplos mostram a escrita e não baixam arquivos reais.

```markdown
<!-- slide: fundo=imagem(https://midia.example/SUA-FOTO.jpg) escurecimento=50 credito=Acervo%20da%20escola -->
# Conheça nossa região
```

**Resultado esperado com a foto:** ela cobre o slide, fica escurecida pela metade e recebe o crédito “Acervo da escola”. As bordas podem ser cortadas para preencher a tela. Use um endereço HTTPS sem espaços ou um caminho do próprio site iniciado por uma barra. Para evitar digitar o endereço, use **+ Mídia → Usar como → Fundo do slide**.

<a id="imagens"></a>
## 5. Imagens e GIFs

### Inserir pelo editor

1. Selecione o slide e clique em **+ Mídia**.
2. Escolha **Imagens** para buscar no Pixabay ou **GIFs** para buscar no KLIPY.
3. Em **Usar como**, escolha **Imagem no slide** ou **Fundo do slide**. Clique no resultado.
4. Para usar uma foto sua, abra **Imagens → Imagem própria**. Escolha um JPG, PNG ou WebP de até 20 MB. O editor reduz o arquivo antes do envio. O arquivo final deve caber em 10 MiB.

A imagem comum entra no fim do slide. O fundo substitui o anterior. O editor guarda as fotos próprias e do Pixabay no armazenamento privado. Os GIFs usam o endereço original do KLIPY. Preserve os créditos inseridos pelo editor.

```markdown
![Gotas em uma folha](https://midia.example/SUA-FOTO.jpg)
---
![Chuva em movimento](https://midia.example/SEU-GIF.gif "KLIPY · AUTOR")
```

**Resultado esperado com os arquivos:** uma foto no primeiro slide e um GIF com crédito no segundo. Entre colchetes, descreva a imagem. O título entre aspas pode registrar créditos iniciados por `Pixabay · ` ou `KLIPY · `. Troque `AUTOR` pelo crédito fornecido. Uma foto própria pode ficar sem título.

### Ajustar tamanho e corte

```markdown
![Mapa](https://midia.example/SEU-MAPA.png){escala=150 alinhamento=centro}
---
![Detalhe](https://midia.example/SEU-MAPA.png){escala=100 alinhamento=direita}
```

**Resultado esperado:** o primeiro mapa usa uma vez e meia a largura e a altura naturais. O segundo mantém as dimensões do arquivo salvo e preserva a borda direita. Cada ocorrência tem seu próprio ajuste.

- Sem chaves, vale **Ajustar**. Uma imagem grande encolhe para caber nos limites da imagem. Uma pequena mantém seu tamanho.
- `escala` aceita inteiros de 10 a 200. Escreva `150` para 150%. A referência de 100% é o arquivo salvo, em um slide de 1280 × 720.
- Com escala explícita, o padrão é `centro`. A sobra é cortada igualmente dos lados. `esquerda` preserva a borda esquerda e `direita` preserva a direita.
- Clique na foto da prévia ou use **Tab** e **Enter**. Arraste o controle, digite uma porcentagem ou escolha **50%**, **100%** ou **200%**. O painel mostra as dimensões e avisa sobre corte e possível perda de nitidez.
- **Ajustar** remove os atributos. Um arrasto inteiro equivale a um passo em **Desfazer**. Para uma imagem de fundo, use os controles de fundo.

<a id="videos"></a>
## 6. Vídeos

Cole um dos formatos abaixo. Substitua `ID_VIDEO_01` pelos 11 caracteres do identificador do YouTube. Para Vimeo, substitua `123456789` pelo identificador numérico. Os identificadores aqui são ilustrativos. Cada exemplo fica em um slide para facilitar o teste.

```markdown
@video(https://www.youtube.com/watch?v=ID_VIDEO_01)
---
@video(https://youtu.be/ID_VIDEO_01)
---
@video(https://youtube.com/embed/ID_VIDEO_01)
---
@video(https://youtube.com/shorts/ID_VIDEO_01)
---
@video(https://vimeo.com/123456789)
---
@video(https://player.vimeo.com/video/123456789)
```

**Resultado esperado:** seis espaços de vídeo. O player carrega ao exibir o slide na apresentação. Dê play para assistir. Ao sair do slide, o WebPrez envia um comando de pausa.

Use HTTPS. Os formatos de `youtube.com` também aceitam `m.youtube.com`. No Vimeo, os dois domínios acima aceitam o número sozinho ou precedido de `video/`. O WebPrez usa apenas o identificador. Não conte com parâmetros de início, listas de reprodução ou códigos privados. A reprodução depende da internet e da permissão de incorporação do vídeo.

<a id="apresentar"></a>
## 7. Atalhos, apresentação, publicação e exportação

### Experimente com dois slides

```markdown
# Pergunta

Qual é o estado físico do gelo?
---
# Resposta

**Sólido.**
```

**Resultado esperado:** você pode projetar a pergunta, aguardar a turma e avançar para revelar a resposta. Com o cursor no texto, use estes atalhos. No Mac, substitua Ctrl por Command nos atalhos do editor.

| No editor | Ação |
| --- | --- |
| Ctrl + B ou Ctrl + I | Aplicar negrito ou itálico à seleção |
| Ctrl + Z | Desfazer |
| Ctrl + Enter | Apresentar a partir do slide atual |

Use a barra do editor para marcar texto, criar, duplicar, mover ou excluir slides. A miniatura selecionada acompanha o cursor.

| Na apresentação | Ação |
| --- | --- |
| →, ↓, Page Down ou espaço | Avançar |
| ←, ↑ ou Page Up | Voltar |
| Home ou End | Ir ao primeiro ou ao último slide |
| O | Abrir ou fechar a visão geral |
| B ou ponto | Alternar a tela preta |
| Esc | Sair da visão geral ou da tela preta |
| F | Alternar tela cheia |

No celular, deslize o dedo ou use as setas na tela. Passadores que enviam Page Up e Page Down também funcionam. Se um botão estiver em foco, espaço aciona esse botão.

### Compartilhar com alunos

1. Abra a aula da biblioteca e aguarde **Salvo no Supabase**. O rascunho local avulso não tem publicação.
2. Clique em **Publicar** e confirme. Escolha **Copiar link** ou **Ampliar QR code**.
3. Teste em uma janela anônima. O aluno vê uma cópia somente para leitura, sem login. O endereço acompanha o slide e permite recarregar no mesmo ponto.
4. Altere a resposta do exemplo. A turma continua vendo a versão anterior até você usar **Publicação → Atualizar publicação**. O link continua igual.
5. **Despublicar** revoga o link. Uma publicação nova gera outro link.

Qualquer pessoa com o link pode redistribuir a cópia, inclusive o Markdown. Não inclua notas privadas. Revogar o acesso não apaga o que já foi baixado.

### Guardar uma cópia

- **Exportar .md** no editor ou na biblioteca baixa o texto, as configurações e as referências às mídias. Os arquivos de imagem não vão dentro do documento.
- **Importar aula (.md)** na matéria cria uma aula. Imagens privadas continuam dependendo da conta e do armazenamento de origem.
- Para PDF, abra a apresentação, aguarde as imagens e use **Imprimir → Salvar como PDF** no navegador. Confira o formato 16:9, margens, fundos e uma página por slide. GIFs ficam estáticos. Vídeos não são reproduzidos no PDF.

<a id="problemas"></a>
## 8. Problemas comuns

Compare estes exemplos de escrita incorreta com a tabela.

```markdown
<!-- slide: fundo=verde alinhamento=meio transicao=rapido -->
#Sem espaço

==Faltou fechar

[Palavra]{cor=laranja}

@video(https://midia.example/SEU-VIDEO.mp4)
```

**Resultado esperado:** a aula abre. O fundo e a transição seguem a aula, e o alinhamento fica à esquerda. Os sinais do título, do destaque e da cor aparecem como texto. O endereço não vira player.

| O que aconteceu | Como corrigir |
| --- | --- |
| As opções do topo aparecem no slide ou surgiu um slide vazio | Coloque o bloco na primeira linha. Use apenas `tema:`, `fonte:` e `transicao:`. Uma opção desconhecida pode impedir o reconhecimento do bloco inteiro. |
| Tema, fonte ou transição da aula não mudou | Um valor desconhecido usa o padrão. Confira a lista da seção 2. |
| Dois slides viraram um só | Ponha `---` sozinho na linha. Feche blocos de código abertos. |
| Apareceu um slide em branco | Remova um separador repetido ou o separador final. |
| A instrução de slide não fez efeito | Ponha uma única diretiva antes do texto. Feche com `-->`. Uma primeira linha iniciada com `<!-- slide:` sem fechamento é descartada. |
| O gradiente ou a cor desapareceu | Use códigos de três ou seis dígitos. Tire espaços dentro do valor. `escurecimento=120` é ignorado. |
| Os sinais de formatação aparecem | Deixe espaço depois do sinal de título. Feche os pares de asteriscos ou sinais de igual. Use nomes de cor da seção 3. |
| A escala mudou para 10 ou 200 | Valores inteiros fora da faixa são limitados. Decimais e números com `%` são ignorados. |
| A foto não aparece | Troque o marcador pelo endereço direto. Evite caminhos do seu computador. Se a foto for privada, reinsira-a e atualize a publicação. |
| O vídeo aparece como texto | Confira HTTPS, domínio, identificador e parênteses. Um arquivo MP4 direto não vira player. |
| O conteúdo ultrapassa o slide | Reduza a escala da imagem, escolha **Ajustar** ou divida o texto em dois slides. |
| A turma vê a versão antiga | Aguarde o salvamento, atualize a publicação e peça para recarregar a página. |

<a id="modelo"></a>
## 9. Modelo de aula para copiar

Cole o bloco inteiro em uma aula vazia. Ele funciona sem trocar endereços nem buscar imagens.

```markdown
---
tema: Claro
fonte: Montserrat
transicao: fade
---
<!-- slide: alinhamento=centro -->
# O mistério do copo gelado

De onde vêm as gotas do lado de fora?
---
## Faça uma previsão

- A água atravessa o vidro?
- O gelo produz as gotas?
- A água já estava no ar?

Escolha uma hipótese e explique.
---
## Compare dois copos

1. Seque dois copos iguais.
2. Coloque água em temperatura ambiente em um deles.
3. Coloque água com gelo no outro.
4. Após cinco minutos, compare a parte externa.
---
<!-- slide: fundo=#14364a cor=#fff alinhamento=centro -->
## O que observamos?

Em qual dos copos apareceram mais gotas?

==Ouça duas explicações da turma.==
---
## Condensação

O vapor de água do ar esfria perto do vidro gelado.

Ele passa do estado **gasoso** para o [líquido]{cor=azul}.

Essa mudança se chama *condensação*.
---
<!-- slide: alinhamento=centro transicao=none -->
## Para concluir

Por que o espelho do banheiro embaça durante um banho quente?
```

**Resultado esperado:** seis slides com pergunta, hipóteses, experiência, observação, explicação e uma questão final. O quarto tem fundo escuro. O quinto recupera o tema Claro.

<a id="consulta"></a>
## 10. Consulta rápida

| Quero… | Escrevo… |
| --- | --- |
| Começar outro slide | `---` em linha própria |
| Título e subtítulo | `# Título` e `## Subtítulo` |
| Lista simples ou numerada | `- Item` ou `1. Item` |
| Negrito e itálico | `**texto**` e `*texto*` |
| Marca-texto | `==texto==` |
| Cor de destaque | `[texto]{cor=destaque}` |
| Link | `[Material](https://example.org/material)` |
| Citação | `> Frase` |
| Código curto | `` `texto` `` |
| Centralizar o slide | `<!-- slide: alinhamento=centro -->` |
| Fundo verde | `<!-- slide: fundo=#0f3d2e -->` |
| Imagem ou GIF | `![Descrição](URL_DA_IMAGEM)` |
| Escala do arquivo salvo | `![Mapa](URL_DA_IMAGEM){escala=100 alinhamento=direita}` |
| Vídeo | `@video(https://youtu.be/ID_VIDEO_01)` |

<a id="instalacao"></a>
## Instalação e publicação do site

Para instalar e rodar localmente, consulte [Configurar o WebPrez](docs/CONFIGURAR.md). Para publicar o site, siga o [passo a passo de implantação](docs/PASSO_A_PASSO.md). Há também guias de [mídia](docs/MIDIA.md) e [publicação de aulas](docs/PUBLICACAO.md).
