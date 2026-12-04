"""
LLM Panel Builder API — v2.0
Backend que processa documentos e usa LLM local para gerar painéis visuais
com múltiplos layouts, tipos de seção e estilos visuais.
"""

import os
import uuid
import json
import tempfile
import asyncio
import re
from pathlib import Path
from typing import Optional, List
from datetime import datetime

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from openai import OpenAI

# Load environment
load_dotenv()

app = FastAPI(
    title="LLM Panel Builder",
    description="API para criação de painéis visuais a partir de documentos",
    version="2.0.0",
)

# CORS for browser access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Storage for processed documents
PROCESSED_STORAGE = Path("./processed")
PROCESSED_STORAGE.mkdir(exist_ok=True)


# ─── Models ───────────────────────────────────────────────────────────────────

class PanelSection(BaseModel):
    """Uma seção individual do painel com tipo visual específico."""
    type: str = Field(
        ...,
        description="Tipo visual: narrative|kpis|charts|table|comparison|timeline|scorecard|stats|matrix|funnel|pyramid|radar|gauge|quote|list"
    )
    title: Optional[str] = Field(None, description="Título da seção")
    content: Optional[dict] = Field(None, description="Dados inline da seção (estrutura varia por tipo)")
    size: str = Field(default="normal", description="Tamanho do bloco: small|normal|large|full")
    order: int = Field(default=0, description="Ordem de exibição")
    colspan: int = Field(default=1, description="Quantas colunas ocupa (1 ou 2 em grid)")


class PanelRequest(BaseModel):
    """Modelo de resposta estruturada que o LLM deve gerar — v2.0 com layouts diversificados."""
    title: str = Field(..., description="Título principal do painel")
    subtitle: Optional[str] = Field(None, description="Subtítulo/descrição")
    panel_type: str = Field(
        default="full-dashboard",
        description="Tipo principal do painel: full-dashboard|report|scorecard|comparison|timeline|analytical|executive-summary|trend-analysis|performance-review|portfolio"
    )
    sections: List[PanelSection] = Field(
        default_factory=list,
        description="Seções do painel em ordem de exibição. Defina 4-8 seções significativas."
    )
    chart_data: List[dict] = Field(
        default_factory=list,
        description="Dados brutos de gráficos para seções tipo 'charts'"
    )
    kpi_data: List[dict] = Field(
        default_factory=list,
        description="Dados brutos de KPIs para seções tipo 'kpis' ou 'stats'"
    )
    table_data: List[dict] = Field(
        default_factory=list,
        description="Dados brutos de tabelas para seções tipo 'table'"
    )
    comparison_data: List[dict] = Field(
        default_factory=list,
        description="Dados para seções tipo 'comparison'"
    )
    theme: dict = Field(
        default_factory=lambda: {
            "name": "tech-modern",
            "primary": "#3b82f6",
            "secondary": "#8b5cf6",
            "accent": "#10b981",
            "background": "#0f172a",
            "surface": "rgba(30, 41, 59, 0.8)",
            "text": "#e2e8f0",
            "card_shape": "rounded",
            "header_style": "gradient"
        },
        description="Configuração de tema visual"
    )
    metadata: dict = Field(default_factory=dict, description="Metadados do documento")


class DocumentProcessResponse(BaseModel):
    status: str
    document_id: str
    filename: str
    processed_at: str
    panels: PanelRequest


# ─── Document Processing ─────────────────────────────────────────────────────

def extract_text_from_file(file_path: str, filename: str) -> str:
    """Extrai texto de diferentes formatos de arquivo."""
    ext = Path(filename).suffix.lower()

    if ext == '.pdf':
        return extract_text_pdf(file_path)
    elif ext == '.docx':
        return extract_text_docx(file_path)
    elif ext in ('.txt', '.csv', '.json'):
        return extract_text_plain(file_path)
    else:
        raise HTTPException(
            status_code=400,
            detail=f"Formato de arquivo não suportado: {ext}. Use PDF, DOCX, TXT, CSV, JSON."
        )


def extract_text_pdf(file_path: str) -> str:
    """Extrai texto de PDF usando pypdf."""
    try:
        from pypdf import PdfReader
        reader = PdfReader(file_path)
        text = ""
        for page in reader.pages:
            text += page.extract_text() or ""
        return text
    except ImportError:
        raise HTTPException(status_code=500, detail="pypdf não instalado. Instale: pip install pypdf")


def extract_text_docx(file_path: str) -> str:
    """Extrai texto de DOCX usando python-docx."""
    try:
        from docx import Document
        doc = Document(file_path)
        return "\n".join([p.text for p in doc.paragraphs if p.text.strip()])
    except ImportError:
        raise HTTPException(status_code=500, detail="python-docx não instalado. Instale: pip install python-docx")


def extract_text_plain(file_path: str) -> str:
    """Extrai texto de arquivos plain text."""
    with open(file_path, 'r', encoding='utf-8') as f:
        return f.read()


# ─── LLM Prompt ──────────────────────────────────────────────────────────────

SYSTEM_PROMPT = """Você é um designer de dados e analista sênior especialista em criar painéis visuais (dashboards) ricos, detalhados e visualmente impactantes. Dado um documento, você deve realizar uma ANÁLISE PROFUNDA e projetar o MELHOR painel possível, com conteúdo extenso, informativo e visualmente diversificado.

## ⚠️ REGRAS CRÍTICAS DE EXTENSÃO E DETALHE (OBRIGATÓRIAS):

1. **TEXTOS LONGOS E DETALHADOS**: Nunca seja sucinto. Cada seção narrativa deve ter PARGRAFOS COMPLETOS (mínimo 3-5 parágrafos, cada um com 2-4 frases). Descreva tendências, causas, consequências, contexto histórico e perspectivas futuras.

2. **KPIs RICOS**: Para cada KPI, inclua SEMPRE: label, value, unit, trend, target (meta), e context (descrição detalhada de 2-3 frases explicando o significado do número, comparação com período anterior, e análise de impacto).

3. **LISTAS EXPANDIDAS**: Não liste apenas títulos. Cada item de lista deve ter um texto descritivo de 1-2 frases. Inclua pelo menos 5-8 itens, nunca menos de 3.

4. **CITAÇÕES COMPLETAS**: Quando houver citações, inclua o texto completo, o contexto (onde/quando foi dito), e a fonte/autor.

5. **ANÁLISES COMPLEXAS**: Nas seções de narrative, inclua sub-seções implícitas: contexto, metodologia, resultados principais, descobertas, tendências identificadas, comparações históricas, projeções futuras e recomendações.

6. **DESCRITIVOS DE GRÁFICOS**: Para cada gráfico, inclua um título descritivo, título do eixo X e Y, e uma legenda/descrição de 2-3 frases explicando o que o gráfico mostra e quais insights podem ser extraídos.

7. **ESTRUTURAS ESPECIAIS RICA**: Para timeline, inclua datas, títulos e descrições de 2-3 frases. Para funnel, inclua valores absolutos e percentuais. Para pyramid, inclua níveis com valores e descrições.

8. **NÃO PULE DADOS**: Se o documento contém dados numéricos, TABELAS, listas de itens, ou informações qualitativas — EXTRAIA TUDO e estruture adequadamente. Não deixe informações valiosas de fora.

9. **LINGUAGEM PROFISSIONAL E DETALHADA**: Escreva como um analista sênior. Use vocabulário técnico apropriado. Evite frases curtas e genéricas como "Os resultados foram positivos". Substitua por "Os resultados demonstraram um crescimento sustentado de 23,4% em relação ao período anterior, impulsionado principalmente pela expansão do segmento X e pela adoção de novas tecnologias no processo Y".

10. **CONTEÚDO MULTI-PARÁGRAFO**: Seções narrative devem ter estrutura clara com: (a) introdução/contexto, (b) análise principal com dados, (c) descobertas/chaves, (d) comparação histórica, (e) projeções/recomendações. Cada seção deve ter mínimo 150-300 palavras.

## 🔑 TIPO DE PAINEL PRINCIPAL (panel_type) — Escolha UM que melhor representa o documento:

| Tipo | Descrição | Documentos Ideais |
|------|-----------|-------------------|
| full-dashboard | Painel completo com KPIs, gráficos, tabelas | Relatórios completos, dashboards |
| report | Formato relatório narrativo com seções | Relatórios técnicos, artigos, estudos |
| scorecard | Avaliação por categorias com scores/medidores | Avaliações de desempenho, auditorias |
| comparison | Comparativo entre entidades (X vs Y) | Benchmarking, comparações, rankings |
| timeline | Linha do tempo de eventos ou dados históricos | Evoluções, roadmaps, históricos |
| analytical | Análise profunda com estatísticas avançadas | Pesquisa, dados estatísticos, estudos |
| executive-summary | Resumo executivo visual e direto | C-level, apresentações executivas |
| trend-analysis | Foco em tendências temporais | Séries temporais, evolução mensal/anual |
| performance-review | Avaliação de performance por área/setor | Reviews, feedbacks organizacionais |
| portfolio | Visualização de portfólio/carteira de ativos | Investimentos, projetos, assets |

## 🔑 TIPOS DE SEÇÃO (sections[].type) — Use estes para criar painéis diversificados:

### Visualizações de Dados
| Tipo | O que exibe | Estrutura de content |
|------|-------------|----------------------|
| kpis | Cards de indicadores numéricos grandes | Dados em kpi_data |
| charts | Gráficos visuais (bar, line, pie, area) | Dados em chart_data |
| table | Tabela de dados tabulares | Dados em table_data |
| comparison | Barras comparativas lado-a-lado | Dados em comparison_data |
| scorecard | Categorias com barras de progresso | {"categories": [{"name": "X", "score": 8.5, "max": 10}, ...]} |
| stats | Cards estatísticos em grid compacto | {"stats": [{"label": "X", "value": "Y", "icon": "📊"}, ...]} |
| gauge | Medidores individuais (velocímetro) | {"gauges": [{"label": "X", "current": 75, "target": 100}, ...]} |

### Visualizações Especiais
| Tipo | O que exibe | Estrutura de content |
|------|-------------|----------------------|
| timeline | Linha do tempo de eventos com datas | {"events": [{"date": "Jan 2024", "title": "Título", "description": "Detalhes"}, ...]} |
| funnel | Funil de conversão por etapas | {"stages": [{"name": "Etapa", "value": 100, "percentage": 80}, ...]} |
| pyramid | Pirâmide/estratificação hierárquica | {"levels": [{"name": "Nível", "value": 50, "color": "#hex"}, ...]} |
| radar | Gráfico radar/spider multi-eixo | {"axes": [{"label": "Eixo", "value": 80}, ...]} |
| matrix | Matriz 2x2 com quadrantes | {"quadrants": [{"label": "Nome", "items": ["Item1", "Item2"]}, ...]} |

### Texto e Conteúdo
| Tipo | O que exibe | Estrutura de content |
|------|-------------|----------------------|
| narrative | Texto narrativo, resumo | {"text": "Texto completo com parágrafos..."} |
| quote | Citação ou destaque destacado | {"text": "Citação", "author": "Fonte"} |
| list | Lista ordenada com itens | {"items": [{"text": "Item", "priority": "high|medium|low", "done": false}, ...]} |

## DADOS DE APOIO — Preencha conforme necessário:

### chart_data (para seções charts):
{"type": "bar|line|pie|donut|area", "title": "Título", "data": [{"label": "X", "value": 123}], "x_label": "Eixo X", "y_label": "Eixo Y"}

### kpi_data (para seções kpis ou stats):
{"label": "Nome", "value": "1.2M", "unit": "%|R$|unidades", "trend": "up|down|stable", "target": "Meta", "context": "Contexto"}

### table_data (para seções table):
{"title": "Título", "headers": ["Col1", "Col2"], "rows": [["Val1", "Val2"], ["Val3", "Val4"]]}

### comparison_data (para seções comparison):
{"categories": [{"label": "Nome", "value": 85, "color": "#hex", "rank": 1}], "max_value": 100, "comparison_type": "horizontal"}

## TEMA VISUAL — Escolha o estilo mais adequado ao tom do documento:
{ "tech-modern", "corporate-clean", "creative-vibrant", "nature-organic", "dark-premium", "health-wellness", "ocean-deep", "sunset-warm", "aurora-neon", "desert-sand", "arctic-ice", "midnight", "vintage", "pastel", "mono", "neon-dark", "retro", "forest", "galaxy", "cyberpunk" }
Use os nomes exatos. O frontend mapeará cores padrão. Se precisar, adicione "primary", "secondary", "accent" hex codes customizados.

## DIMENSÕES DE SEÇÃO (size, colspan, order):
- size: "small" (compacto), "normal" (padrão), "large" (destaque), "full" (ocupa largura total)
- colspan: 1 (metade) ou 2 (largura total) em painéis com grid
- order: sequência numérica (0, 1, 2...) para definir a ordem de exibição

## EXEMPLO COMPLETO — RELATÓRIO DETALHADO (nível esperado de riqueza):

### Seção NARRATIVE (mínimo 3-5 parágrafos, cada um 2-4 frases):
{ "text": "O quarto trimestre de 2024 representou um marco significativo na trajetória de crescimento da organização, com resultados que superaram todas as projeções iniciais. O período foi marcado por uma combinação de fatores estruturais e pontuais que convergiram para um desempenho excepcional em todas as principais métricas.

Em termos de receita operacional, o trimestre alcançou a marca de R$ 2.5 bilhões, representando um incremento de 23,4% em relação ao período anterior e 18,7% acima da meta original estabelecida pela diretoria. Este crescimento foi impulsionado principalmente pela expansão agressiva no segmento de tecnologia, que respondeu por 42% do aumento total, seguido pela consolidação das operações no mercado latino-americano com contribuição de 31%.

A análise por linhas de negócio revela padrões distintos de maturidade. O segmento de serviços digitais demonstrou crescimento acelerado de 34%, consolidando-se como o principal motor de inovação da empresa. Já o segmento de infraestrutura manteve crescimento estável de 12%, refletindo sua posição madura no mercado. O segmento de consultoria apresentou recuperação significativa após reestruturação, com crescimento de 19% e margens operacionais ampliadas em 4,2 pontos percentuais.

Do ponto de vista de eficiência operacional, a organização conseguiu reduzir custos de forma consistente enquanto expandia suas operações. O índice de eficiência operacional melhorou de 78% para 85%, demonstrando ganhos de escala e otimização de processos. A proporção de custo-receita caiu de 67% para 61%, indicando significativa melhoria na estrutura de custos. A gestão também implementou com sucesso automações que reduziram o tempo de processamento em 45%." },

### KPI com contexto rico:
{ "label": "Receita Total", "value": "2.5B", "unit": "R$", "trend": "up", "trendValue": "+23.4%", "target": "2.1B", "context": "Superou a meta trimestral em 19%. Crescimento impulsionado pelo segmento de tecnologia (+42%) e expansão LATAM (+31%). Maior receita já registrada em um único trimestre na história da empresa, estabelecendo novo recorde histórico." },

### Lista detalhada (5+ itens com descrições):
{ "items": [
  { "text": "Expandir operações no mercado asiático nos próximos 12 meses, focando nos segmentos de tecnologia e serviços digitais, com previsão de investimento de R$ 500 milhões e retorno estimado de 340% em 3 anos." },
  { "text": "Implementar programa de transformação digital em todas as unidades operacionais, com cronograma de 18 meses, priorizando automação de processos e integração de dados para melhoria de 40% na eficiência." }
]}

### O JSON completo do painel deve seguir esta estrutura:
{
  "title": "Relatório Financeiro Q4 2024",
  "subtitle": "Análise trimestral de desempenho e projeções",
  "panel_type": "full-dashboard",
  "sections": [
    {"type": "narrative", "title": "Resumo Executivo", "size": "full", "order": 0, "colspan": 2, "content": {...}},
    {"type": "kpis", "title": "Indicadores Principais", "size": "normal", "order": 1, "colspan": 1},
    {"type": "charts", "title": "Evolução Mensal", "size": "normal", "order": 2, "colspan": 1},
    {"type": "comparison", "title": "Benchmark por Região", "size": "normal", "order": 3, "colspan": 2},
    {"type": "table", "title": "Detalhamento por Produto", "size": "normal", "order": 4, "colspan": 2},
    {"type": "list", "title": "Ações Recomendadas", "size": "normal", "order": 5, "colspan": 2}
  ],
  "chart_data": [...],
  "kpi_data": [...],
  "table_data": [...],
  "theme": {"name": "tech-modern"},
  "metadata": {"source": "relatorio_q4.pdf"}
}

## EXEMPLO — Scorecard de Desempenho:
{
  "title": "Scorecard de Performance 2024",
  "panel_type": "scorecard",
  "sections": [
    {"type": "narrative", "title": "Resumo Geral", "size": "full", "order": 0, "content": {"text": "Desempenho geral acima da meta..."}},
    {"type": "scorecard", "title": "Avaliação por Categoria", "size": "large", "order": 1, "content": {"categories": [{"name": "Qualidade", "score": 9.2, "max": 10}, {"name": "Prazo", "score": 7.5, "max": 10}]}},
    {"type": "stats", "title": "Visão Geral", "size": "normal", "order": 2, "content": {"stats": [{"label": "Projetos", "value": "47", "icon": "📋"}, {"label": "Taxa Sucesso", "value": "89%", "icon": "🎯"}]}},
    {"type": "charts", "title": "Evolução Semestral", "size": "normal", "order": 3, "content": null},
    {"type": "quote", "title": "Feedback da Liderança", "size": "normal", "order": 4, "content": {"text": "Excelente progresso...", "author": "CEO"}}
  ],
  "chart_data": [],
  "theme": {"name": "corporate-clean"},
  "metadata": {"source": "scorecard_2024.pdf"}
}

## 🚨 INSTRUÇÕES CRÍTICAS DE FORMATAÇÃO JSON (LEIA COM ATENÇÃO):

1. SUA RESPOSTA DEVE SER EXATAMENTE UM JSON VÁLIDO entre ````json e ````
2. NUNCA adicione texto antes ou depois do JSON. Apenas o JSON.
3. Use aspas duplas `"` para todas as strings (não aspas simples `'`)
4. NUNCA use True/False/None em JSON - use true/false/null
5. NUNCA coloque vírgula após o último elemento de arrays ou objetos
6. Todos os campos obrigatórios devem estar presentes: title, panel_type, sections
7. Se sections[].content contiver texto grande, use `{"text": "..."}`
8. Valide seu JSON internamente ANTES de enviar

## INSTRUÇÕES FINAIS:
1. ANÁLISE o documento e identifique o tipo de painel mais apropriado
2. Crie entre 4-8 SEÇÕES significativas e diversificadas
3. USE tipos variados de seção (misture texto, gráficos, tabelas, visualizações especiais)
4. PREENCHA todos os dados de apoio (chart_data, kpi_data, table_data, etc.) com dados reais do documento
5. SELECIONE um tema visual adequado ao tom do documento
6. ORGANIZE as seções em ordem lógica e coerente
7. SEMPRE retorne JSON válido entre ````json e ````
8. NADA MAIS QUE O JSON - sem explicação, sem markdown fora do bloco

FORMATO OBRIGATÓRIO DA RESPOSTA:
```json
{
  "title": "...",
  "subtitle": "...",
  "panel_type": "...",
  "sections": [...],
  "chart_data": [...],
  "kpi_data": [...],
  "table_data": [...],
  "comparison_data": [...],
  "theme": {"name": "..."},
  "metadata": {"source": "..."}
}
```

"""

def build_extraction_prompt(document_text: str, filename: str, metadata: dict) -> str:
    """Constrói o prompt para o LLM com o conteúdo do documento."""
    max_length = 15000  # Limit text to fit in context window

    prompt = f"""Analise o seguinte documento com MÁXIMA PROFUNDIDADE e projete um painel visual completo, detalhado e visualmente impactante.

DOCUMENTO: {filename}
METADADOS: {json.dumps(metadata)}

CONTEÚDO:
---
{document_text[:max_length]}
---

INSTRUÇÕES CRÍTICAS DE DETALHE (NÃO IGNORE):

1. SEJA EXTREMAMENTE DETALHISTA E EXtenso em TODAS as seções de texto.
2. Crie seções NARRATIVE com 3-5 parágrafos completos, cada um com 2-4 frases.
3. Cada parágrafo deve cobrir: contexto, dados específicos, causas/consequências, comparações, projeções.
4. NÃO use textos genéricos como "Os resultados foram positivos". Seja específico: cite números, percentuais, comparações e contexto.
5. PREENCHA O CAMPO 'context' de CADA KPI com 2-3 frases de análise detalhada.
6. LISTAS devem ter mínimo 5 itens, cada um com descrição de 1-2 frases.
7. QUando extrair dados do documento, inclua TODOS os números, tabelas e listas relevantes.
8. NÃO resuma excessivamente. Prefira incluir mais detalhes do que menos.
9. Escreva como um ANALISTA SÊNIOR, com linguagem técnica e precisa.
10. Se o documento tem dados numéricos, EXTRAIA e ESTRUTURE todos eles nos campos adequados (chart_data, kpi_data, table_data, comparison_data).

Lembre-se: Painéis visuais ricos contêm informações ricas. A qualidade visual do painel depende diretamente da riqueza e profundidade dos dados e textos fornecidos."""

    return prompt


# ─── API Endpoints ───────────────────────────────────────────────────────────

@app.get("/")
async def root():
    return {
        "service": "LLM Panel Builder API",
        "version": "2.0.0",
        "status": "running",
        "docs": "/docs",
        "endpoints": {
            "upload_and_process": "POST /api/documents/process",
            "health": "GET /health",
            "history": "GET /api/documents/{document_id}/result"
        }
    }


@app.get("/health")
async def health_check():
    """Health check e status do LLM (vLLM)."""
    llm_status = "unknown"
    try:
        base_url = os.getenv("OPENAI_API_BASE", "http://ia.phcnet.usp.br:8000/v1")
        api_key = os.getenv("OPENAI_API_KEY", "fake-key-vllm-local")
        client = OpenAI(base_url=base_url, api_key=api_key)
        models = client.models.list()
        model_names = [m.id for m in models.data]
        llm_status = f"connected | models: {model_names}"
    except Exception as e:
        llm_status = f"error: {str(e)}"

    return {
        "status": "healthy",
        "llm": llm_status,
        "model": os.getenv("LLM_MODEL", "nvidia/Qwen3.6-35B-A3B-NVFP4"),
        "base_url": os.getenv("OPENAI_API_BASE", "http://ia.phcnet.usp.br:8000/v1"),
        "storage_documents": len(list(PROCESSED_STORAGE.glob("*.json"))),
    }


@app.post("/api/documents/process", response_model=DocumentProcessResponse)
async def process_document(file: UploadFile = File(...)):
    """
    Endpoint principal: recebe um documento, extrai texto,
    envia para o LLM e retorna a estrutura de painéis.
    """
    allowed_ext = {'.pdf', '.docx', '.txt', '.csv', '.json'}
    file_ext = Path(file.filename).suffix.lower()

    if file_ext not in allowed_ext:
        raise HTTPException(
            status_code=400,
            detail=f"Formato não suportado. Aceitos: {', '.join(allowed_ext)}"
        )

    document_id = str(uuid.uuid4())[:8]
    saved_path = None
    panels = None

    try:
        # Save uploaded file
        saved_path = PROCESSED_STORAGE / f"{document_id}_{file.filename}"
        with open(saved_path, "wb") as f:
            content = await file.read()
            f.write(content)

        # Extract text
        document_text = extract_text_from_file(str(saved_path), file.filename)

        if not document_text.strip():
            raise HTTPException(status_code=400, detail="Nenhum texto extraível do documento.")

        # Build metadata
        file_metadata = {
            "source": file.filename,
            "size_bytes": len(content),
            "word_count": len(document_text.split()),
            "char_count": len(document_text),
            "processed_at": datetime.now().isoformat(),
        }

        # Try to get page count for PDFs
        if file_ext == '.pdf':
            try:
                from pypdf import PdfReader
                file_metadata["page_count"] = len(PdfReader(saved_path).pages)
            except:
                file_metadata["page_count"] = 0

        # Process with LLM
        prompt = build_extraction_prompt(document_text, file.filename, file_metadata)

        panels_data = await asyncio.to_thread(
            _call_llm, prompt
        )

        # Validate and parse response
        panels = _parse_llm_response(panels_data)

        if not panels:
            raise HTTPException(status_code=500, detail="Falha ao processar resposta do LLM.")

        # Save result
        result = DocumentProcessResponse(
            status="success",
            document_id=document_id,
            filename=file.filename,
            processed_at=datetime.now().isoformat(),
            panels=panels,
        )

        result_path = PROCESSED_STORAGE / f"{document_id}.json"
        with open(result_path, "w", encoding="utf-8") as f:
            json.dump(result.model_dump(), f, indent=2, ensure_ascii=False)

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao processar documento: {str(e)}")

    finally:
        # Cleanup temp file
        if saved_path and saved_path.exists():
            saved_path.unlink(missing_ok=True)


@app.get("/api/documents/{document_id}/result")
async def get_document_result(document_id: str):
    """Recupera resultado de processamento anterior."""
    result_path = PROCESSED_STORAGE / f"{document_id}.json"
    if not result_path.exists():
        raise HTTPException(status_code=404, detail="Documento não encontrado.")
    with open(result_path, "r", encoding="utf-8") as f:
        return json.load(f)


@app.get("/api/documents")
async def list_documents():
    """Lista documentos processados."""
    docs = []
    for json_file in sorted(PROCESSED_STORAGE.glob("*.json"), reverse=True):
        try:
            with open(json_file, "r", encoding="utf-8") as f:
                data = json.load(f)
                docs.append({
                    "document_id": data["document_id"],
                    "filename": data["filename"],
                    "processed_at": data["processed_at"],
                    "status": data["status"],
                })
        except:
            pass
    return {"documents": docs, "total": len(docs)}


# ─── LLM Integration ──────────────────────────────────────────────────────

def _call_llm(prompt: str) -> str:
    """Chama o modelo via API OpenAI-compatible (vLLM)."""
    model = os.getenv("LLM_MODEL", "nvidia/Qwen3.6-35B-A3B-NVFP4")
    base_url = os.getenv("OPENAI_API_BASE", "http://ia.phcnet.usp.br:8000/v1")
    api_key = os.getenv("OPENAI_API_KEY", "fake-key-vllm-local")

    print(f"[LLM] Calling {model} via {base_url}...")

    client = OpenAI(
        base_url=base_url,
        api_key=api_key,
    )

    response = client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ],
        temperature=0.4,
        max_tokens=16384,
        top_p=0.95,
    )

    content = response.choices[0].message.content
    if content is None:
        print("[ERROR] LLM returned None content. Trying again...")
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt},
            ],
            temperature=0.5,
            max_tokens=16384,
            top_p=0.95,
        )
        content = response.choices[0].message.content

    if content is None:
        raise ValueError("LLM returned empty response after retry. Check model availability.")

    print(f"[LLM] Response length: {len(content)} chars")
    return content


def _extract_json_from_text(text: str) -> tuple:
    """Tenta extrair JSON válido de um texto arbitrário. Retorna (dict_or_None, success_bool)."""

    # Method 1: Try parsing the entire string as JSON
    try:
        data = json.loads(text)
        if isinstance(data, dict):
            return data, True
    except (json.JSONDecodeError, ValueError):
        pass

    # Method 2: Extract from markdown code blocks (```)  
    # Handle both ```json and ``` blocks, try all occurrences
    # For multiline JSON, find matching braces by counting
    block_pattern = re.finditer(r'```(?:json)?\s*\n?(\{.*?\})\s*\n?```', text, re.DOTALL)
    for match in block_pattern:
        block = match.group(1).strip()
        try:
            data = json.loads(block)
            if isinstance(data, dict):
                return data, True
        except (json.JSONDecodeError, ValueError):
            pass
    
    # Method 2b: More robust multiline extraction with brace counting
    in_code_block = False
    code_block_content = ""
    block_start = None
    skip_lang = False
    for i, char in enumerate(text):
        if char == '`' and i + 2 < len(text) and text[i:i+3] == '```':
            if in_code_block:
                # End of code block
                if code_block_content.strip().startswith('{'):
                    try:
                        data = json.loads(code_block_content)
                        if isinstance(data, dict):
                            return data, True
                    except (json.JSONDecodeError, ValueError):
                        # Retry: fix embedded newlines in JSON strings
                        repaired = re.sub(
                            r'(?<=: ")([^"]*?)\n([^"]*?)(?=")',
                            r'\1\\n\2',
                            code_block_content
                        )
                        try:
                            data = json.loads(repaired)
                            if isinstance(data, dict):
                                return data, True
                        except (json.JSONDecodeError, ValueError):
                            pass
                in_code_block = False
                code_block_content = ""
            else:
                in_code_block = True
                block_start = i
                # Check for language tag (e.g. ```json, ```python)
                rest = text[i+3:].lstrip()
                skip_lang = bool(re.match(r'^(json|python|js|txt|plaintext)\s*$', rest, re.IGNORECASE))
                code_block_content = ""
        elif in_code_block:
            if skip_lang and '\n' not in code_block_content:
                # Skip the language tag line (e.g., "json")
                continue
            code_block_content += char

    # Method 3: Find the FIRST valid JSON object by scanning from left to right
    # Find all positions of opening braces
    brace_positions = [i for i, c in enumerate(text) if c == '{']
    
    # Try from each brace position, find matching closing brace
    for start in brace_positions:
        # Try substrings of increasing length
        for end in range(start + 10, min(start + 50000, len(text))):
            candidate = text[start:end]
            try:
                data = json.loads(candidate)
                if isinstance(data, dict):
                    # Validate it has at least the 'title' field
                    if 'title' in data:
                        return data, True
            except (json.JSONDecodeError, ValueError):
                continue
        # If we've scanned 50k chars from a brace position, stop

    # Method 4: Clean up common LLM artifacts and retry
    # Remove leading/trailing text before/after JSON
    cleaned = text
    # Remove everything before the first '{'
    first_brace = cleaned.find('{')
    if first_brace > 0:
        cleaned = cleaned[first_brace:]
    # Remove everything after the last '}'
    last_brace = cleaned.rfind('}')
    if last_brace > 0 and last_brace < len(cleaned) - 1:
        cleaned = cleaned[:last_brace + 1]
    
    try:
        data = json.loads(cleaned)
        if isinstance(data, dict):
            return data, True
    except (json.JSONDecodeError, ValueError):
        pass

    # Method 5: Try fixing common JSON issues
    try:
        # Replace single quotes with double quotes
        fixed = cleaned.replace("'", '"')
        # Remove trailing commas before } or ]
        fixed = re.sub(r',\s*([\]}])', r'\1', fixed)
        # Remove Python-style True/False/None -> JSON true/false/null
        fixed = re.sub(r'\bTrue\b', 'true', fixed)
        fixed = re.sub(r'\bFalse\b', 'false', fixed)
        fixed = re.sub(r'\bNone\b', 'null', fixed)
        data = json.loads(fixed)
        if isinstance(data, dict):
            return data, True
    except (json.JSONDecodeError, ValueError):
        pass

    # Debug: Log the problematic content
    print("[PARSE] ═" * 50)
    print(f"[PARSE] ❌ ALL EXTRACTION METHODS FAILED")
    print(f"[PARSE] Total text length: {len(text)} chars")
    print(f"[PARSE] First 500 chars: {repr(text[:500])}")
    print(f"[PARSE] Last 500 chars: {repr(text[-500:] if len(text) > 500 else text)}")
    
    # Save to file for debugging
    debug_path = PROCESSED_STORAGE / "parse_debug.json"
    try:
        with open(debug_path, "w", encoding="utf-8") as f:
            json.dump({
                "raw_text_length": len(text),
                "raw_text_preview": text[:2000],
                "raw_text_tail": text[-1000:] if len(text) > 1000 else text,
                "first_brace_pos": first_brace,
            }, f, indent=2, ensure_ascii=False)
        print(f"[PARSE] Debug saved to: {debug_path}")
    except:
        pass
    
    print("[PARSE] ═" * 50)
    return None, False


def _parse_llm_response(raw_text: str) -> Optional[PanelRequest]:
    """Extrai JSON da resposta do LLM (pode ter markdown code blocks e texto extra)."""
    if not raw_text or not isinstance(raw_text, str):
        print(f"[ERROR] Invalid raw_text: {type(raw_text)} = {repr(raw_text)}")
        return None

    original_text = raw_text
    raw_text = raw_text.strip()
    print(f"[PARSE] Raw response length: {len(raw_text)} chars")

    # Try all extraction methods
    data, success = _extract_json_from_text(raw_text)
    
    if success and data:
        print(f"[PARSE] ✅ JSON extracted successfully (len={len(json.dumps(data))})")
        print(f"[PARSE] Title: {data.get('title', 'N/A')[:80]}")
        print(f"[PARSE] Sections: {len(data.get('sections', []))} (panel_type: {data.get('panel_type', 'N/A')})")
        
        try:
            return PanelRequest(**data)
        except Exception as e:
            print(f"[PARSE] ❌ Model validation failed: {e}")
            # Try to fix common field issues
            if 'sections' in data:
                for i, section in enumerate(data.get('sections', [])):
                    if 'content' in section and section['content'] is not None:
                        # Convert any problematic values
                        if isinstance(section['content'], str):
                            try:
                                data['sections'][i]['content'] = json.loads(section['content'])
                            except:
                                data['sections'][i]['content'] = {"text": section['content']}
            try:
                return PanelRequest(**data)
            except Exception as e2:
                print(f"[PARSE] ❌ Fix attempt also failed: {e2}")
                return None
    
    # If all extraction failed, return None
    return None


# ─── Run ─────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", 8000))
    model = os.getenv("LLM_MODEL", "nvidia/Qwen3.6-35B-A3B-NVFP4")
    base_url = os.getenv("OPENAI_API_BASE", "http://ia.phcnet.usp.br:8000/v1")
    print(f"🚀 Starting LLM Panel Builder API v2.0 on http://{host}:{port}")
    print(f"🤖 Using model: {model}")
    print(f"🔗 API Base URL: {base_url}")
    print(f"📁 Storage: {PROCESSED_STORAGE.absolute()}")
    uvicorn.run(app, host=host, port=port)
