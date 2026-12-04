# 🧠 LLM Panel Builder

**Painéis visuais automáticos criados a partir de documentos usando IA local.**

Transforme qualquer documento (PDF, DOCX, TXT, CSV, JSON) em dashboards visuais com KPIs, gráficos e insights — tudo processado localmente com Ollama.

---

## 📸 Screenshots

```
┌─────────────────────────────────────────────┐
│  🧠 LLM Panel Builder                       │
│  ┌─────────────────────────────────────┐    │
│  │   📄 Arraste seu documento aqui      │    │
│  │   PDF, DOCX, TXT, CSV, JSON         │    │
│  └─────────────────────────────────────┘    │
│                                              │
│  🔍 Análise com IA    📊 Painéis Visuais    │
│  💡 Insights            Dados Acionáveis    │
└─────────────────────────────────────────────┘

Após upload → Dashboard com:
├── 📋 Resumo Executivo
├── 📈 KPIs com indicadores
├── 📊 Gráficos (barras, linhas, pizza, área)
├── 📋 Tabelas detalhadas
└── ⚡ Insights & Conclusões
```

---

## 🚀 Instalação Rápida

### Requisitos

- **[Ollama](https://ollama.com)** instalado e rodando
- **[Python 3.10+](https://python.org)**
- **[Node.js 18+](https://nodejs.org)**

### Passo 1 — Instalar Ollama e modelo

```bash
# Baixar Ollama (se não tiver)
# https://ollama.com

# Baixar o modelo (recomendado: llama3.1 para bom equilíbrio velocidade/qualidade)
ollama pull llama3.1

# Verificar se está rodando
curl http://localhost:11434
```

### Passo 2 — Backend

```bash
cd backend

# Criar ambiente virtual
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Linux/Mac

# Instalar dependências
pip install -r requirements.txt

# Configurar (opcional)
copy .env.example .env       # Windows
# cp .env.example .env       # Linux/Mac
# Editar .env se necessário

# Iniciar servidor
python main.py
# API rodando em http://localhost:8000
# Docs interativos em http://localhost:8000/docs
```

### Passo 3 — Frontend

```bash
cd frontend

# Instalar dependências
npm install

# Iniciar development server
npm start
# Browser abre em http://localhost:3000
```

---

## 📁 Estrutura do Projeto

```
LLM Panels/
├── backend/
│   ├── main.py              # API FastAPI + processamento LLM
│   ├── requirements.txt     # Dependências Python
│   ├── .env.example         # Configurações
│   └── processed/           # Documentos e resultados (gerado auto)
└── frontend/
    ├── package.json
    ├── public/
    │   └── index.html
    └── src/
        ├── index.js
        ├── index.css
        ├── App.js                    # Upload + navegação
        └── components/
            └── PanelDashboard.js     # Painéis visuais
```

---

## 🔄 Como Funciona

```
1. Upload do Documento
   ↓
2. Extração de Texto (PDF/DOCX/TXT/CSV/JSON)
   ↓
3. Prompt para LLM Local (Ollama)
   ↓
4. Análise e Extração Estruturada
   ↓
5. Resposta JSON (KPIs, Gráficos, Tabelas, Insights)
   ↓
6. Renderização dos Painéis Visuais
```

### Pipeline Detalhado

| Etapa | Descrição |
|-------|-----------|
| **Upload** | Arraste ou selecione o arquivo na interface web |
| **Extração** | Texto extraído automaticamente (PDF, DOCX, TXT, CSV) |
| **Prompt Engineering** | Conteúdo é estruturado em prompt otimizado |
| **LLM Inference** | Modelo local (Ollama) processa e extrai dados |
| **Parse JSON** | Resposta é parseada em estrutura de painel |
| **Renderização** | Recharts renderiza gráficos e componentes visuais |

---

## 🎯 O que o LLM Extrai

| Tipo | Exemplo |
|------|---------|
| **KPIs** | Vendas: R$ 150K, Crescimento: +12%, Clientes: 1.2K |
| **Gráficos de Barra** | Vendas por mês, Produtos por categoria |
| **Gráficos de Linha** | Evolução temporal, Tendências |
| **Gráficos de Pizza** | Participação de mercado, Distribuição |
| **Gráficos de Área** | Acumulado ao longo do tempo |
| **Tabelas** | Dados detalhados, Listagens |
| **Insights** | Conclusões e recomendações automáticas |
| **Metadados** | Contagem de páginas, palavras, tempo de processamento |

---

## ⚙️ Personalização

### Configuração do Modelo

O modelo configurado por padrão:

| Configuração | Valor |
|--------------|-------|
| **Modelo** | `nvidia/Qwen3.6-35B-A3B-NVFP4` |
| **API URL** | `http://ia.phcnet.usp.br:8000/v1` |
| **Interface** | OpenAI-compatible |

Para mudar, edite `backend/.env`:

### Alterar porta do backend

```env
PORT=9000
```

### Customizar o prompt do sistema

Edite `SYSTEM_PROMPT` em `backend/main.py` para ajustar o que o LLM extrai.

---

### Mudar API/Modelo

Edite `backend/.env`:

```env
OPENAI_API_BASE=http://seu-servidor:8000/v1
LLM_MODEL=outro-modelo
```

---

## 🐛 Troubleshooting

| Problema | Solução |
|----------|---------|  
| API não conectada | Verifique se `http://ia.phcnet.usp.br:8000/v1` está acessível |
| Erro de token/autorização | Verifique `OPENAI_API_KEY` no `.env` |
| Tempo limite no upload | Aumente `timeout` no `axios` do frontend |
| Gráficos não aparecem | Verifique se os dados têm formato correto |
| Erro de CORS | Backend já possui CORS habilitado para `*` |

---

## 📡 API Endpoints

| Rota | Método | Descrição |
|------|--------|-----------|  
| `/` | GET | Info do serviço |
| `/health` | GET | Status + conectividade vLLM |
| `/api/documents/process` | POST | Upload e processamento |
| `/api/documents/{id}/result` | GET | Recupera resultado salvo |
| `/api/documents` | GET | Lista documentos processados |
| `/docs` | GET | Docs interativos (Swagger) |

### Exemplo de chamada cURL

```bash
curl -X POST http://localhost:8000/api/documents/process \
  -F "file=@relatorio.pdf" \
  -o resultado.json
```

### Estrutura da Resposta JSON

```json
{
  "status": "success",
  "document_id": "a3f8b2c1",
  "filename": "relatorio.pdf",
  "processed_at": "2025-01-15T10:30:00",
  "panels": {
    "title": "Relatório Financeiro Q4",
    "subtitle": "Análise trimestral de desempenho",
    "summary": "O relatório mostra...",
    "kpis": [
      {"label": "Receita Total", "value": "2.5M", "unit": "R$", "trend": "up"}
    ],
    "charts": [
      {
        "type": "bar",
        "title": "Receita Mensal",
        "data": [
          {"label": "Jan", "value": 200},
          {"label": "Fev", "value": 250}
        ]
      }
    ],
    "tables": [...],
    "insights": [...],
    "metadata": {...}
  }
}
```

---

## 🔒 Segurança

- Processamento via API vLLM — configurações de rede conforme seu ambiente
- API OpenAI-compatible — fácil integração com outras ferramentas
- CORS configurado para desenvolvimento (ajuste em produção)

---

## 📝 Licença

MIT — Use livremente.

---

## 🤝 Contribuindo

1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/nova-feature`)
3. Commit (`git commit -m 'Add feature'`)
4. Push (`git push origin feature/nova-feature`)
5. Abra um Pull Request

---

**Feito com ❤️ usando FastAPI, React, Recharts e vLLM (OpenAI-compatible)**
