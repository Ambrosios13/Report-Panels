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

SYSTEM_PROMPT = """Você é um designer de dados especialista em criar painéis visuais (dashboards). Dado um documento, você deve analisar o conteúdo e projetar o MELHOR layout visual possível, com seções diversificadas e variadas.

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

## EXEMPLO COMPLETO — Relatório Financeiro Q4:
{
  "title": "Relatório Financeiro Q4 2024",
  "subtitle": "Análise trimestral de desempenho e projeções",
  "panel_type": "full-dashboard",
  "sections": [
    {"type": "narrative", "title": "Resumo Executivo", "size": "full", "order": 0, "colspan": 2, "content": {"text": "O Q4 apresentou crescimento de 23%..."}},
    {"type": "kpis", "title": "Indicadores Principais", "size": "normal", "order": 1, "colspan": 1},
    {"type": "charts", "title": "Evolução Mensal", "size": "normal", "order": 2, "colspan": 1},
    {"type": "comparison", "title": "Benchmark por Região", "size": "normal", "order": 3, "colspan": 2},
    {"type": "table", "title": "Detalhamento por Produto", "size": "normal", "order": 4, "colspan": 2},
    {"type": "list", "title": "Ações Recomendadas", "size": "normal", "order": 5, "colspan": 2}
  ],
  "chart_data": [{"type": "line", "title": "Receita Mensal", "data": [...]}],
  "kpi_data": [{"label": "Receita", "value": "2.5M", "unit": "R$", "trend": "up"}],
  "table_data": [{"title": "Produtos", "headers": [...], "rows": [...]}],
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

## INSTRUÇÕES FINAIS:
1. ANÁLISE o documento e identifique o tipo de painel mais apropriado
2. Crie entre 4-8 SEÇÕES significativas e diversificadas
3. USE tipos variados de seção (misture texto, gráficos, tabelas, visualizações especiais)
4. PREENCHA todos os dados de apoio (chart_data, kpi_data, table_data, etc.) com dados reais do documento
5. SELECIONE um tema visual adequado ao tom do documento
6. ORGANIZE as seções em ordem lógica e coerente
7. SEMPRE retorne JSON válido, nada mais

"""

def build_extraction_prompt(document_text: str, filename: str, metadata: dict) -> str:
    """Constrói o prompt para o LLM com o conteúdo do documento."""
    max_length = 12000  # Limit text to fit in context window

    prompt = f"""Analise o seguinte documento e projete um painel visual completo e diversificado.

DOCUMENTO: {filename}
METADADOS: {json.dumps(metadata)}

CONTEÚDO:
---
{document_text[:max_length]}
---

Instruções:
1. Identifique o tipo de painel mais adequado (panel_type)
2. Defina 4-8 seções com tipos variados e significativos
3. Extraia e estruture TODOS os dados numéricos, textuais e tabulares
4. Preencha os dados de apoio conforme o tipo de seção
5. Escolha um tema visual coerente
6. Retorne APENAS um JSON válido seguindo o formato especificado.
Se uma seção não tiver dados relevantes, não a inclua.

GARANTA que os dados retornados reflitam fielmente o conteúdo do documento."""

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
        temperature=0.3,
        max_tokens=8192,
        top_p=0.9,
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
            max_tokens=8192,
            top_p=0.9,
        )
        content = response.choices[0].message.content

    if content is None:
        raise ValueError("LLM returned empty response after retry. Check model availability.")

    print(f"[LLM] Response length: {len(content)} chars")
    return content


def _parse_llm_response(raw_text: str) -> Optional[PanelRequest]:
    """Extrai JSON da resposta do LLM (pode ter markdown code blocks)."""
    if not raw_text or not isinstance(raw_text, str):
        print(f"[ERROR] Invalid raw_text: {type(raw_text)} = {repr(raw_text)}")
        return None

    original_text = raw_text
    raw_text = raw_text.strip()
    print(f"[PARSE] Raw response length: {len(raw_text)} chars")

    # First try: full JSON parse
    try:
        data = json.loads(raw_text)
        print("[PARSE] ✅ Full JSON parse succeeded")
        try:
            return PanelRequest(**data)
        except Exception as e:
            print(f"[PARSE] ❌ Model validation failed: {e}")
            return None
    except json.JSONDecodeError as e:
        print(f"[PARSE] ❌ Full JSON failed: {e}")

    # Second try: extract from markdown code block
    if "```json" in raw_text:
        print("[PARSE] Extracting from ```json block...")
        raw_text = raw_text.split("```json")[1].split("```")[0].strip()
    elif "```" in raw_text:
        print("[PARSE] Extracting from ``` block...")
        raw_text = raw_text.split("```")[1].split("```")[0].strip()
    else:
        print("[PARSE] No markdown blocks found, trying to find JSON...")

    # Third try: parse extracted text
    try:
        data = json.loads(raw_text)
        print("[PARSE] ✅ Extracted JSON parse succeeded")
        try:
            return PanelRequest(**data)
        except Exception as e:
            print(f"[PARSE] ❌ Model validation failed: {e}")
            return None
    except json.JSONDecodeError as e:
        print(f"[PARSE] ❌ Extracted JSON failed: {e}")

    # Fourth try: regex to find JSON object with key fields
    print("[PARSE] Trying regex to find JSON object...")
    match = re.search(r'\{[\s\S]*"title"[\s\S]*"panel_type"[\s\S]*\}', raw_text)
    if not match:
        match = re.search(r'\{[\s\S]*"title"[\s\S]*"sections"[\s\S]*\}', raw_text)
    if not match:
        match = re.search(r'\{[\s\S]*"title"[\s\S]*\}', raw_text)
    if match:
        print(f"[PARSE] Found JSON candidate at pos {match.start()}-{match.end()}")
        json_candidate = match.group()
        try:
            data = json.loads(json_candidate)
            print("[PARSE] ✅ Regex JSON parse succeeded")
            try:
                return PanelRequest(**data)
            except Exception as e:
                print(f"[PARSE] ❌ Model validation failed: {e}")
                return None
        except json.JSONDecodeError as e:
            print(f"[PARSE] ❌ Regex JSON failed: {e}")
            print(f"[PARSE] Candidate was: {json_candidate[:300]}...")

    # Debug: show what we got
    print("[PARSE] ═" * 40)
    print(f"[PARSE] ORIGINAL RESPONSE (first 800 chars):")
    print(f"[PARSE] {repr(original_text[:800])}")
    print("[PARSE] ═" * 40)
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
