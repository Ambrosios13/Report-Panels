# LLM Panel Builder

Transforme documentos em painéis com indicadores, gráficos, tabelas e narrativas, usando uma API de IA compatível com OpenAI. Cada geração recebe uma direção visual própria, com composição, tema, tipografia e organização da leitura.

## Origem do projeto

**A geração inicial do código foi realizada localmente em uma NVIDIA DGX Spark, com GB10 Grace Blackwell, usando o Qwen 3.6 35B A3B.**

Toda a implementação que antecede as intervenções do Codex foi produzida com esse modelo nesse ambiente local, conforme o histórico informado pelo autor do projeto. Isso inclui a base da aplicação, a integração com o modelo e o sistema de painéis e temas que serviu de ponto de partida para as melhorias posteriores.

A evolução posterior, realizada com assistência do **OpenAI Codex**, incluiu o refinamento visual, novas composições, navegação entre seções, compatibilidade entre formatos de dados, identidades visuais persistidas por geração e testes automatizados dessas funcionalidades.

Esse registro descreve **como o software foi desenvolvido**. Para gerar painéis durante o uso, a aplicação chama o servidor configurado em `OPENAI_API_BASE`; ele pode estar na própria máquina ou em outro servidor da rede. A DGX Spark não é um requisito para executar o frontend e o backend.

## Recursos atuais

- Upload de **PDF, DOCX, TXT, CSV e JSON**.
- Análise com **Ollama local** ou um servidor compatível com OpenAI, como vLLM, selecionado por configuração.
- **16 tipos de seção:** narrativa, KPIs, gráficos, pizza/rosca, tabela, comparação, linha do tempo, scorecard, estatísticas, funil, pirâmide, medidor, radar, citação, lista e matriz.
- **8 composições**, com hierarquia e distribuição de conteúdo diferentes.
- Catálogo de **20 temas**, além do tema padrão de fallback.
- Navegação entre seções, indicação da posição de leitura e seletor de composição sem nova chamada à IA.
- Layout responsivo e suporte à preferência por movimento reduzido.
- Resultados JSON salvos em disco, com rotas para consulta e listagem.

### Composições e identidade visual

| Composição | Identificador | Organização |
| --- | --- | --- |
| Visão executiva | `executive` | Síntese, indicadores e evidências para decisão |
| Relatório editorial | `editorial` | Narrativa com blocos amplos e conteúdos laterais |
| Exploração de dados | `analytical` | Ênfase nos gráficos e comparações |
| Jornada | `journey` | Leitura sequencial por etapas |
| Mosaico de descobertas | `mosaic` | Alternância de blocos largos e compactos |
| Galeria de insights | `gallery` | Descobertas apresentadas em pares |
| Em foco | `spotlight` | Evidência inicial em destaque e aprofundamentos |
| Caderno de análise | `ledger` | Seções em faixas para comparação e consulta |

Antes da chamada ao modelo, o backend escolhe uma direção de arte em `backend/panel_design.py`. Ela combina família visual, composição, tema, tipografia, abertura, superfície dos cartões, espaçamento, navegação, decoração e ritmo dos blocos.

O catálogo atual permite **13.824 combinações teóricas**. A seleção evita as três famílias mais recentes, consultando resultados salvos e reservas de gerações no processo atual. Não há promessa de combinações inéditas para sempre.

A direção é enviada ao modelo para orientar a organização do conteúdo e também aplicada pelo backend ao resultado. Assim, a variedade visual não depende apenas da preferência do modelo por um determinado estilo.

- **Gerar novamente** o mesmo arquivo recebe uma nova identidade visual; o conteúdo também pode variar conforme a resposta da IA.
- **Recuperar um resultado salvo** preserva sua identidade em `panels.design`.
- **Trocar a composição na interface** reorganiza o painel em memória, sem chamar o modelo e sem regravar o resultado salvo.

## Como funciona

```mermaid
flowchart TD
    A[Upload no React] --> B[FastAPI recebe e salva o arquivo temporariamente]
    B --> C[Extração de texto e metadados]
    C --> D[Seleção da direção visual]
    D --> E[Prompt com conteúdo e direção de arte]
    E --> F[API de IA compatível com OpenAI]
    F --> G[Extração do JSON e validação com Pydantic]
    G --> H[Persistência do resultado e da identidade visual]
    H --> I[Normalização dos dados no frontend]
    I --> J[Renderização das seções com React e Recharts]
```

O processamento ocorre em uma única requisição HTTP. O arquivo original é removido ao final; o resultado fica salvo em `processed/{document_id}.json`.

O caminho `processed/` é relativo ao diretório de execução do backend. Iniciando pelos comandos abaixo ou por `start.bat`, os resultados ficam em `backend/processed/`.

## Instalação e execução

### Requisitos

- Python 3.10 ou superior.
- Node.js 18 ou superior, com npm.
- Acesso a um servidor de inferência com API compatível com OpenAI e um modelo disponível.

O projeto não instala nem inicia o servidor de inferência. Use o provedor `openai` para a integração existente ou `ollama` para modelos locais. O frontend e o fluxo de geração são os mesmos nos dois casos.

### Windows: instalação com os scripts

Na raiz do projeto, usando PowerShell:

```powershell
.\setup.bat
```

O script prepara o ambiente virtual, instala dependências e copia `backend/.env.example` para `backend/.env` se o arquivo ainda não existir. Ajuste o `.env` para o seu servidor antes de iniciar:

```powershell
.\start.bat
```

O script abre os terminais do backend e do frontend. Os endereços padrão são:

| Serviço | Endereço |
| --- | --- |
| Interface | http://localhost:3000 |
| Backend | http://localhost:8000 |
| Documentação da API | http://localhost:8000/docs |

### Windows: instalação manual

Backend, em um terminal PowerShell:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
# Edite .env antes de iniciar.
.\venv\Scripts\python.exe -X utf8 main.py
```

Frontend, em outro terminal, a partir da raiz do projeto:

```powershell
cd frontend
npm ci
npm start
```

Em Linux/macOS, use `python3 -m venv venv`, `venv/bin/python -m pip install -r requirements.txt` e `venv/bin/python -X utf8 main.py` no diretório `backend`. Copie `.env.example` para `.env` na primeira configuração. Os comandos npm são os mesmos.

## Configuração

As configurações de inferência e do servidor ficam em `backend/.env`. O arquivo `.env.example` contém estes valores de referência:

```env
LLM_PROVIDER=openai
OPENAI_API_BASE=http://ia.phcnet.usp.br:8000/v1
OPENAI_API_KEY=fake-key-vllm-local
LLM_MODEL=nvidia/Qwen3.6-35B-A3B-NVFP4
HOST=0.0.0.0
PORT=8000
```

O endereço acima é o endpoint configurado no projeto; use um servidor acessível no seu ambiente. `OPENAI_API_KEY` deve corresponder à autenticação exigida por ele. O valor de exemplo é um placeholder.

O identificador `nvidia/Qwen3.6-35B-A3B-NVFP4` é o modelo configurado para inferência na aplicação. O crédito da geração inicial do código está registrado separadamente em **Origem do projeto**.

### Usar Ollama local

1. Instale o [Ollama](https://ollama.com/download) na máquina que executa o backend e mantenha o servidor em execução. Se ele não estiver iniciado pelo aplicativo, execute `ollama serve` em outro terminal.
2. Execute `ollama list` para identificar seus modelos instalados. Se necessário, baixe um modelo com `ollama pull NOME_DO_MODELO`, substituindo o nome pelo modelo desejado.
3. Em `backend/.env`, configure:

```env
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=seu-modelo:tag
LLM_MAX_TOKENS=16384
LLM_TIMEOUT_SECONDS=240
```

Substitua `seu-modelo:tag` pelo nome apresentado em `ollama list`. `OLLAMA_MODEL` é obrigatório nesse modo. Ele é independente de `LLM_MODEL`, evitando que o nome do modelo do servidor remoto seja usado por engano no Ollama.

O backend utiliza a [API compatível com OpenAI do Ollama](https://docs.ollama.com/api/openai-compatibility), em `/v1/chat/completions`. `OLLAMA_BASE_URL` aceita a raiz ou o sufixo `/v1`. Não use `/api`. A integração local não exige uma chave real e não usa `OPENAI_API_KEY` nesse modo.

4. Reinicie o backend e consulte `http://localhost:8000/health`. Confira `provider`, `model`, `models` e `model_available`. O status será `degraded` se o servidor estiver inacessível ou o modelo configurado não estiver disponível.
5. Envie o documento pela interface normalmente.

`localhost` se refere à máquina do backend, não à máquina do navegador. Para inferência local, selecione um modelo baixado para execução local, não um modelo cloud.

**Contexto e tempo de geração:** `LLM_MAX_TOKENS` limita a saída; ele não aumenta a janela de contexto do modelo. Para ampliar o contexto no Ollama, configure `num_ctx` em um Modelfile e crie um modelo derivado, conforme a documentação de compatibilidade acima. Dimensione contexto e saída conforme a capacidade do modelo e da máquina. Respostas interrompidas pelo limite de tokens são reportadas como truncadas.

`LLM_TIMEOUT_SECONDS` controla o timeout das chamadas de geração nos dois provedores (padrão: 240 segundos). O SDK não faz retries automáticos; uma resposta vazia recebe uma segunda tentativa explícita. O frontend continua com timeout de cinco minutos para a requisição inteira, portanto aumentá-lo pode ser necessário se ampliar o timeout do backend.

Para voltar ao servidor anterior, altere apenas `LLM_PROVIDER=openai` e reinicie o backend. Sem `LLM_PROVIDER`, a configuração existente continua sendo usada. A aplicação não troca automaticamente para outro provedor em caso de falha.

### Endereço do backend no frontend

Para mudar o endereço usado pelo navegador, crie `frontend/.env`:

```env
REACT_APP_API_URL=http://localhost:8000
```

Reinicie o frontend após mudar essa variável. Se alterar `PORT` no backend, atualize também o endereço do frontend. As requisições usam `REACT_APP_API_URL` diretamente; o campo `proxy` de `package.json` não substitui essa configuração.

O frontend aguarda até **5 minutos** pela resposta. O limite está em `handleFileUpload()`, em `frontend/src/App.js`.

## Estrutura e pontos de extensão

```text
backend/
  main.py                       API, extração, modelos, prompts e integração com IA
  panel_design.py               Famílias visuais, variação e direção de arte
  llm_config.py                 Seleção e configuração do provedor de IA
  requirements.txt              Dependências Python
  .env.example                  Exemplo de configuração
  processed/                    Resultados gerados, fora do versionamento
  test_panel_generation.py      Contrato, processamento e persistência
  test_panel_design.py          Variação, histórico e concorrência
  test_llm_providers.py          Integração HTTP, configuração e erros dos provedores
  test_parser.py                Testes legados de uma cópia do parser
  test_multiline.py              Experimento legado de depuração
  debug_multiline.py             Diagnóstico legado de JSON
frontend/
  public/index.html             HTML base
  src/
    index.js                    Entrada do React
    App.js                      Upload, estado e seleção do tema
    panelModel.js               Normalização, composições e identidade visual
    themes.js                   Catálogo de temas
    index.css                   Estilos globais
    components/
      PanelDashboard.js         Navegação e renderizadores de seções
      PanelDashboard.css        Composições e estilos-base do painel
      PanelIdentity.css         Variações da identidade de cada geração
  tests/
    panel-generation.test.cjs    Compatibilidade, renderização e interação
setup.bat                       Preparação do ambiente no Windows
start.bat                       Inicialização dos serviços no Windows
```

Para ampliar o sistema:

- **Conteúdo e contrato da IA:** `SYSTEM_PROMPT`, `build_extraction_prompt()` e modelos Pydantic em `backend/main.py`.
- **Variação entre gerações:** `PROFILES`, `choose_design()` e `design_prompt()` em `backend/panel_design.py`.
- **Composições e compatibilidade:** `LAYOUTS`, `normalizeSections()`, `resolveDesign()` e `sectionSpan()` em `frontend/src/panelModel.js`.
- **Novos tipos de seção:** `SectionRenderer()` e os componentes correspondentes em `PanelDashboard.js`; mantenha o prompt e o contrato alinhados.
- **Aparência:** `themes.js`, `PanelDashboard.css` e `PanelIdentity.css`.

## API e formato dos dados

| Método | Rota | Função |
| --- | --- | --- |
| GET | `/` | Informações do serviço |
| GET | `/health` | Consulta de conectividade com a IA e contagem de arquivos JSON |
| POST | `/api/documents/process` | Upload e processamento completo |
| GET | `/api/documents/{document_id}/result` | Recuperação de resultado salvo |
| GET | `/api/documents` | Listagem de resultados |
| GET | `/docs` | Documentação interativa gerada pelo FastAPI |

Exemplo de upload no Windows:

```powershell
curl.exe -X POST http://localhost:8000/api/documents/process -F "file=@relatorio.pdf" -o resultado.json
```

Exemplo reduzido de resposta, com dados fictícios:

```json
{
  "status": "success",
  "document_id": "a3f8b2c1",
  "filename": "relatorio.txt",
  "processed_at": "2026-12-04T10:30:00",
  "panels": {
    "title": "Evolução da receita",
    "panel_type": "analytical",
    "layout": "analytical",
    "introduction": "Compare os valores apresentados no relatório.",
    "key_takeaway": "A receita passou de 120 para 150 no período.",
    "theme": {"name": "midnight"},
    "design": {
      "version": 1,
      "edition": "a1b2c3d4e5f67890",
      "family": "atlas",
      "layout": "analytical",
      "theme": "midnight",
      "typography": "sans",
      "hero": "split",
      "surface": "outline",
      "density": "comfortable",
      "navigation": "rail",
      "decoration": "grid",
      "rhythm": "balanced",
      "direction": "Compare as evidências e destaque relações entre os dados."
    },
    "sections": [
      {
        "type": "charts",
        "title": "Receita por mês",
        "size": "large",
        "colspan": 1,
        "order": 0,
        "content": {
          "chartType": "bar",
          "description": "Valores em reais, conforme o documento.",
          "data": [
            {"name": "Janeiro", "Receita": 120},
            {"name": "Fevereiro", "Receita": 150}
          ]
        }
      }
    ],
    "chart_data": [],
    "kpi_data": [],
    "table_data": [],
    "comparison_data": [],
    "metadata": {"source": "relatorio.txt"}
  }
}
```

Nas novas gerações, os dados ficam diretamente em `sections[].content`. Narrativas e citações usam `content.text`; as coleções usam `content.data`. Os campos globais `*_data` permanecem disponíveis para compatibilidade. A normalização do frontend também trata formatos anteriores, como `events`, `items` e `categories`.

## Testes e build

Na raiz do projeto, para testar o frontend:

```powershell
node --test frontend/tests/panel-generation.test.cjs
```

Para testar geração e direção visual do backend:

```powershell
cd backend
.\venv\Scripts\python.exe -X utf8 -m unittest test_panel_generation test_panel_design test_llm_providers -v
```

Os testes cobrem compatibilidade, renderização das oito composições, troca de layout, preservação dos dados, variação entre gerações, histórico e persistência. Os testes de provedores exercitam o SDK real com transporte HTTP em memória, incluindo upload com Ollama, health check, erros e configuração. As chamadas ao modelo são simuladas; esses testes não verificam a qualidade de uma resposta real da IA nem substituem a inspeção visual no navegador.

Os arquivos legados `test_parser.py`, `test_multiline.py` e `debug_multiline.py` não compõem a suíte acima. `test_parser.py` exercita uma cópia do parser, e `test_multiline.py` ainda contém uma referência a `char` não definida.

Build de produção do frontend, a partir da raiz:

```powershell
npm --prefix frontend run build
```

A saída fica em `frontend/build/`. O build do frontend não inicia nem publica o backend.

## Limitações atuais

- Apenas os **primeiros 15.000 caracteres** extraídos são enviados ao modelo; o prompt informa quando há truncamento.
- PDFs digitalizados não passam por OCR. A extração de DOCX usa os parágrafos e não processa explicitamente suas tabelas.
- TXT, CSV e JSON são lidos como texto UTF-8; não há análise tabular dedicada antes da IA.
- O processamento não possui fila, streaming nem progresso por etapa. A barra do painel representa a posição de leitura, não o processamento.
- O histórico está disponível pela API; ainda não há uma tela de histórico. Recarregar a página limpa o resultado mantido na memória do frontend.
- A escolha visual não verifica a veracidade do conteúdo gerado. As instruções exigem fidelidade ao documento, mas a validação Pydantic verifica a estrutura geral, não os fatos.
- A API não implementa autenticação de usuários, usa CORS aberto e não define limite explícito de tamanho de upload. Essas configurações precisam ser consideradas antes de expor o serviço fora do ambiente de desenvolvimento.
- O texto extraído é enviado ao servidor de inferência configurado. O processamento só permanece na mesma máquina quando esse servidor também é local.

## Resolução de problemas

| Sintoma | Onde verificar |
| --- | --- |
| Falha de conexão com a IA | `LLM_PROVIDER` e o endereço correspondente: `OPENAI_API_BASE` ou `OLLAMA_BASE_URL`; no Ollama, verifique se o servidor está iniciado |
| Modelo não encontrado ou autorização recusada | No modo `openai`, confira `LLM_MODEL` e `OPENAI_API_KEY`; no modo `ollama`, confira `OLLAMA_MODEL` em `ollama list` |
| Frontend não alcança o backend | `REACT_APP_API_URL`, porta do backend e reinicialização do frontend após editar `.env` |
| Documento sem texto | PDF digitalizado, conteúdo vazio ou formato de extração não suportado |
| Resposta inválida do modelo | Logs do backend e `backend/processed/parse_debug.json`, quando gerado |
| Seção vazia ou gráfico ausente | Estrutura em `sections[].content` e valores numéricos nas séries |
| Timeout após cinco minutos | Tempo de inferência e timeout em `App.js`; o timeout do navegador não cancela necessariamente o trabalho no servidor |
| Erro de codificação no terminal Windows | Inicie o Python com `-X utf8`, como nos comandos manuais acima |

Em `/health`, `status=healthy` indica conexão e presença do modelo na listagem; `degraded` indica falha de configuração, conexão ou modelo ausente. Essa consulta não executa uma geração nem mede a qualidade do modelo.

## Licença

MIT, conforme a declaração original do projeto.
