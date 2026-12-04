"""
LLM Panel Builder API
Backend que processa documentos e usa LLM local para extrair informações
estruturadas que serão exibidas em painéis visuais.
"""

import os
import uuid
import json
import tempfile
import asyncio
from pathlib import Path
from typing import Optional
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
    version="1.0.0",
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

class PanelRequest(BaseModel):
    """Modelo de resposta estruturada que o LLM deve gerar."""
    title: str = Field(..., description="Título principal do painel")
    subtitle: Optional[str] = Field(None, description="Subtítulo/descrição")
    summary: str = Field(..., description="Resumo executivo do documento")
    kpis: list = Field(default_factory=list, description="Indicadores chave de desempenho")
    charts: list = Field(default_factory=list, description="Dados para gráficos")
    tables: list = Field(default_factory=list, description="Dados para tabelas")
    insights: list = Field(default_factory=list, description="Insights e conclusões")
    theme: dict = Field(
        default_factory=lambda: {
            "name": "modern",
            "primary": "#3b82f6",
            "secondary": "#8b5cf6",
            "accent": "#10b981",
            "background": "#0f172a",
            "surface": "rgba(30, 41, 59, 0.8)",
            "text": "#e2e8f0",
            "card_shape": "rounded",
            "header_style": "gradient",
            "layout": "compact"
        },
        description="Configuração de tema visual baseada no conteúdo do documento"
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

SYSTEM_PROMPT = """Você é um analista de dados especializado em criar painéis visuais (dashboards).
Dado um documento, você deve analisar o conteúdo e extrair informações estruturadas que serão usadas
para gerar painéis visuais interativos.

Formato de saída esperada (JSON):
{
  "title": "Título do Painel",
  "subtitle": "Descrição opcional",
  "summary": "Resumo executivo conciso (2-3 frases)",
  "kpis": [
    {"label": "Nome do Indicador", "value": "Valor", "unit": "%|R$|unidades|número", "trend": "up|down|stable", "color": "verde|azul|vermelho|amarelo"}
  ],
  "charts": [
    {
      "type": "bar|line|pie|area|donut",
      "title": "Título do Gráfico",
      "data": [
        {"label": "Categoria", "value": 123},
        {"label": "Categoria", "value": 456}
      ],
      "x_label": "Eixo X",
      "y_label": "Eixo Y"
    }
  ],
  "tables": [
    {
      "title": "Título da Tabela",
      "headers": ["Col1", "Col2", "Col3"],
      "rows": [
        ["Val1", "Val2", "Val3"],
        ["Val1", "Val2", "Val3"]
      ]
    }
  ],
  "insights": ["Insight 1", "Insight 2", "Insight 3"],
  "theme": {
    "name": "tech-modern",
    "primary": "#3b82f6",
    "secondary": "#8b5cf6",
    "accent": "#10b981",
    "background": "#0f172a",
    "surface": "rgba(30, 41, 59, 0.8)",
    "text": "#e2e8f0",
    "card_shape": "rounded",
    "header_style": "gradient",
    "layout": "compact"
  },
  "metadata": {
    "source": "Nome do documento",
    "date_detected": "2024-01-01",
    "page_count": 5,
    "word_count": 1234
  }
}

Instruções:
1. ANALISE o documento e identifique os dados mais relevantes
2. Crie KPIs significativos baseados no conteúdo
3. Gere dados de gráficos que façam sentido com o contexto
4. Se o documento tiver dados numéricos, use para criar gráficos (barras, linhas, pizza)
5. Se tiver dados tabulares, extraia para tables
6. Liste insights acionáveis baseados na análise
7. DEFINA O TEMA visual mais adequado ao conteúdo do documento
8. SEMPRE retorne JSON válido, nada mais

Tema — escolha o estilo visual que mais combina com o documento:
{
  "tech-modern": {"primary":"#3b82f6","secondary":"#8b5cf6","background":"#0f172a","card_shape":"rounded","header_style":"gradient"}
  "corporate-clean": {"primary":"#1e40af","secondary":"#64748b","background":"#f8fafc","card_shape":"square","header_style":"solid"}
  "creative-vibrant": {"primary":"#ec4899","secondary":"#f59e0b","background":"#1a1a2e","card_shape":"pill","header_style":"neon"}
  "nature-organic": {"primary":"#10b981","secondary":"#84cc16","background":"#0f1410","card_shape":"rounded","header_style":"gradient"}
  "dark-premium": {"primary":"#d4af37","secondary":"#1f2937","background":"#000000","card_shape":"sharp","header_style":"gold"}
  "health-wellness": {"primary":"#06b6d4","secondary":"#3b82f6","background":"#f0f9ff","card_shape":"rounded","header_style":"soft"}
}
Use os valores "name" e ajuste as cores hex para combinar."""


def build_extraction_prompt(document_text: str, filename: str, metadata: dict) -> str:
    """Constrói o prompt para o LLM com o conteúdo do documento."""
    max_length = 12000  # Limit text to fit in context window

    prompt = f"""Analise o seguinte documento e extraia dados para criação de um painel visual.

DOCUMENTO: {filename}
METADADOS: {json.dumps(metadata)}

CONTEÚDO:
---
{document_text[:max_length]}
---

Retorne APENAS um JSON válido seguindo o formato especificado.
Garanta que todos os campos estejam preenchidos com dados relevantes do documento.
Se uma seção não tiver dados relevantes, use arrays vazios ou valores 'N/A'."""

    return prompt


# ─── API Endpoints ───────────────────────────────────────────────────────────

@app.get("/")
async def root():
    return {
        "service": "LLM Panel Builder API",
        "version": "1.0.0",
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
    # Validate file type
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
        panels = _parse_ollama_response(panels_data)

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


# ─── Ollama Integration ──────────────────────────────────────────────────────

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
        max_tokens=4096,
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
            max_tokens=4096,
            top_p=0.9,
        )
        content = response.choices[0].message.content
    
    if content is None:
        raise ValueError("LLM returned empty response after retry. Check model availability.")
    
    print(f"[LLM] Response length: {len(content)} chars")
    return content


def _parse_ollama_response(raw_text: str) -> Optional[PanelRequest]:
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

    # Fourth try: regex to find JSON object
    import re
    print("[PARSE] Trying regex to find JSON object...")
    match = re.search(r'\{[\s\S]*"title"[\s\S]*\}', raw_text)
    if not match:
        match = re.search(r'\{[\s\S]*\}', raw_text)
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
    print(f"🚀 Starting LLM Panel Builder API on http://{host}:{port}")
    print(f"🤖 Using model: {model}")
    print(f"🔗 API Base URL: {base_url}")
    print(f"📁 Storage: {PROCESSED_STORAGE.absolute()}")
    uvicorn.run(app, host=host, port=port)
