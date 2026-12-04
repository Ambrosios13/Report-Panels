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
import httpx
from pathlib import Path
from typing import Optional, List
from datetime import datetime

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from openai import OpenAI, APIConnectionError, APITimeoutError, NotFoundError, AuthenticationError
from panel_design import choose_design, design_prompt
from llm_config import get_llm_config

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
    takeaway: Optional[str] = Field(None, description="Conclusão curta da seção, sustentada pelo documento")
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
    layout: str = Field(default="", description="Composição visual: executive|editorial|analytical|journey|mosaic|gallery|spotlight|ledger; vazio usa panel_type")
    design: dict = Field(default_factory=dict, description="Identidade visual persistida desta geração")
    introduction: Optional[str] = Field(None, description="Abertura curta que orienta a leitura")
    key_takeaway: Optional[str] = Field(None, description="Principal conclusão comprovada pelo documento")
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

SYSTEM_PROMPT = """Você é um analista e diretor editorial de painéis de dados. Transforme o documento em uma experiência visual clara, específica e memorável, em português. Retorne somente um objeto JSON válido.

FIDELIDADE
- Use apenas fatos e números presentes no documento. Não invente tendências, metas, séries históricas, citações, causas ou previsões para preencher espaços.
- Ausência de números é motivo para usar texto, listas e linha do tempo, não para criar números.
- Separe recomendações de fatos observados. Não declare causalidade quando o documento só mostra correlação.
- Nunca preencha com dados de exemplo. Não faça referência a conteúdo que não recebeu.

DIREÇÃO VISUAL E PERCURSO
Escolha layout conforme o documento; NÃO use sempre a mesma estrutura:
- executive: decisão e síntese. Comece com indicadores quando existirem; conecte evidências, implicações e ações.
- editorial: relatórios, estudos e conteúdo qualitativo. Alterne narrativa ampla com citações e listas laterais. Crie uma leitura com argumento e conclusão.
- analytical: comparações e séries numéricas. Dê espaço aos gráficos, agrupe indicadores e feche com limitações e implicações.
- journey: evolução, processos e planos. Organize os capítulos cronologicamente, com contexto, eventos e aprendizados.
- mosaic: mosaico com evidências principais largas e sínteses compactas.
- gallery: descobertas em pares, cada seção com uma ideia clara.
- spotlight: destaque central em largura ampla, seguido de aprofundamentos.
- ledger: leitura em faixas, organizada para comparação e consulta.
A direção de arte enviada na mensagem do usuário define o layout e o tema desta edição.
Defina 4 a 8 seções quando houver conteúdo suficiente; use menos para documentos curtos. Não repita blocos apenas para atingir quantidade. Combine 3 ou mais tipos quando o documento justificar. Evite longas sequências de cartões idênticos.
Títulos específicos devem comunicar assunto ou descoberta, não apenas 'Gráfico' ou 'Dados'.
introduction: 1 ou 2 frases que orientem o leitor. key_takeaway: a conclusão principal, em até 40 palavras, com base no documento.
Cada seção pode ter takeaway: uma frase curta que explique por que os dados importam. Evite repetir o título ou a conclusão geral.
Narrativas: 2 a 4 parágrafos curtos, separados por \n\n. Preserve detalhes relevantes sem repetir informações dos gráficos.
Use size='large' para a evidência principal, size='full' para tabela ampla ou etapa da jornada. No editorial, use colspan=1 para permitir alternância entre narrativa e blocos laterais. order define a ordem lógica de leitura.

CONTRATO JSON
{
  "title": "Título específico e conciso",
  "subtitle": "Recorte ou período",
  "panel_type": "full-dashboard|report|scorecard|comparison|timeline|analytical|executive-summary|trend-analysis|performance-review|portfolio",
  "layout": "executive|editorial|analytical|journey|mosaic|gallery|spotlight|ledger",
  "introduction": "Orientação da leitura",
  "key_takeaway": "Conclusão sustentada pelo documento",
  "sections": [{"type": "narrative", "title": "Título", "takeaway": "Conclusão opcional", "size": "normal", "colspan": 1, "order": 0, "content": {"text": "Texto"}}],
  "chart_data": [], "kpi_data": [], "table_data": [], "comparison_data": [],
  "theme": {"name": "tech-modern"}, "metadata": {"source": "Nome do arquivo"}
}
Preencha os dados DIRETAMENTE em sections[].content para associar cada visualização à sua seção. As coleções globais podem ficar vazias. Não use events, items, categories ou outras chaves alternativas: use data conforme abaixo.

TIPOS DE SEÇÃO E SEU content
- narrative: {"text": "Parágrafos com quebras escapadas"}
- kpis: {"data": [{"label": "Receita", "value": 120000, "unit": "R$", "context": "Significado do indicador"}]}. trend='up|down|stable', trendValue e target são opcionais e só devem existir quando comprovados pelo documento.
- charts: {"chartType": "bar|line|area", "description": "O que observar e unidade dos valores", "data": [{"name": "Jan", "Receita": 120, "Despesa": 80}]}. Uma linha por categoria, campos de séries NUMÉRICOS. line/area para evolução; bar para comparação. Nunca inclua metadados nas linhas.
- pie: {"description": "Participação no total", "data": [{"name": "Categoria", "value": 40}]}. Apenas partes de um mesmo total, preferencialmente até 6 categorias.
- table: {"headers": ["Produto", "Quantidade"], "data": [{"Produto": "A", "Quantidade": 12}]}. Linhas como objetos, chaves iguais aos headers. Use tabelas quando a precisão detalhada importar.
- comparison: {"data": [{"label": "Grupo A", "value": 80, "unit": "%"}]}. Valores numéricos comparáveis na mesma unidade.
- timeline: {"data": [{"date": "2024", "title": "Evento", "description": "Contexto e consequência documentados"}]}
- scorecard: {"data": [{"label": "Qualidade", "value": 85}]}. Use somente scores documentados, normalizados para 0 a 100; explique a escala na description.
- stats: {"data": [{"label": "Projetos", "value": 47}]}
- gauge: {"data": [{"label": "Meta atingida", "value": 75}]}. Percentual documentado na escala 0 a 100.
- funnel: {"data": [{"label": "Etapa", "value": 100}]}. Etapas na ordem do processo, mesma unidade.
- pyramid: {"data": [{"label": "Base", "value": 50}]}. Hierarquia da base ao topo; a largura representa hierarquia, não proporção numérica.
- radar: {"data": [{"name": "Eixo", "Equipe A": 80, "Equipe B": 65}]}. Eixos em escalas comparáveis, valores numéricos.
- quote: {"text": "Citação fiel", "author": "Fonte presente no documento"}
- list: {"data": [{"text": "Ação ou conclusão", "description": "Detalhe útil e objetivo"}]}
- matrix: {"data": [{"label": "Forças", "category": "strength|weakness|opportunity|threat", "description": "Análise sustentada pelo documento"}]}

TEMA
Escolha conforme o tom; varie com propósito, sem associar todos os documentos ao mesmo tema:
corporate-clean ou mono: institucional e editorial sóbrio;
tech-modern ou midnight: análise e tecnologia;
ocean-deep ou arctic-ice: pesquisa e exploração;
forest ou nature-organic: sustentabilidade;
health-wellness: saúde;
dark-premium: síntese executiva;
creative-vibrant ou sunset-warm: conteúdo criativo.
Também disponíveis: aurora-neon, desert-sand, vintage, pastel, neon-dark, retro, galaxy, cyberpunk.
Use somente theme.name; o frontend aplica a identidade visual completa.
Antes de responder, verifique: dados fiéis, formatos corretos, valores numéricos para gráficos, percurso coerente, títulos distintos e nenhuma seção vazia.
"""


def build_extraction_prompt(document_text: str, filename: str, metadata: dict) -> str:
    """Constrói o prompt para o LLM com o conteúdo do documento."""
    max_length = 15000  # Limit text to fit in context window

    truncated = len(document_text) > max_length
    prompt = f"""Projete um painel com hierarquia visual e leitura orientada, seguindo o contrato do sistema.
DOCUMENTO: {filename}
METADADOS: {json.dumps(metadata, ensure_ascii=False)}
RECORTE: {'Somente o início do documento foi disponibilizado. Limite as conclusões a esse trecho.' if truncated else 'Texto extraído completo.'}
CONTEÚDO:
---
{document_text[:max_length]}
---
Escolha a composição pelo conteúdo. Use dados inline em cada seção e apenas informações sustentadas pelo trecho recebido. Retorne somente JSON válido."""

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


def _create_llm_client(config, timeout=None, transport=None):
    request_timeout = config.timeout if timeout is None else timeout
    # Explicit transport avoids the obsolete `proxies` argument used by the
    # pinned OpenAI SDK's default wrapper with recent HTTPX versions.
    return OpenAI(base_url=config.base_url, api_key=config.api_key,
                  timeout=request_timeout, max_retries=0,
                  http_client=httpx.Client(timeout=request_timeout, transport=transport))


def _check_llm_health(config):
    # Keep the synchronous SDK off FastAPI's event loop.
    with _create_llm_client(config, timeout=10) as client:
        return [model.id for model in client.models.list().data]


@app.get("/health")
async def health_check():
    """Status of the selected provider and availability of its configured model."""
    result = {"status": "degraded", "llm": "unknown", "provider": None,
              "model": None, "base_url": None, "models": [], "model_available": False,
              "storage_documents": len(list(PROCESSED_STORAGE.glob("*.json")))}
    try:
        config = get_llm_config()
        result.update(provider=config.provider, model=config.model, base_url=config.base_url)
        models = await asyncio.to_thread(_check_llm_health, config)
        # Ollama treats a bare name as its :latest tag.
        available = config.model in models or (config.provider == "ollama" and ":" not in config.model and config.model + ":latest" in models)
        result.update(models=models, model_available=available,
                      status="healthy" if available else "degraded",
                      llm="connected" if available else "connected | configured model not found")
    except Exception as exc:
        result["llm"] = f"error: {exc}"
    return result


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
        design = choose_design(PROCESSED_STORAGE)
        prompt = build_extraction_prompt(document_text, file.filename, file_metadata)
        prompt += "\n\n" + design_prompt(design)

        panels_data = await asyncio.to_thread(
            _call_llm, prompt
        )

        # Validate and parse response
        panels = _parse_llm_response(panels_data)

        if not panels:
            raise HTTPException(status_code=500, detail="Falha ao processar resposta do LLM.")

        # Persist the assigned identity even if the model repeats a preferred style.
        panels.design = design
        panels.layout = design["layout"]
        panels.theme = {"name": design["theme"]}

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
    """Use the same JSON pipeline with vLLM/OpenAI-compatible servers or Ollama."""
    config = get_llm_config()
    print(f"[LLM] Calling {config.model} via {config.provider} ({config.base_url})...")
    try:
        with _create_llm_client(config) as client:
            for temperature in (0.4, 0.5):
                response = client.chat.completions.create(
                    model=config.model,
                    messages=[{"role": "system", "content": SYSTEM_PROMPT},
                              {"role": "user", "content": prompt}],
                    temperature=temperature, max_tokens=config.max_tokens, top_p=0.95,
                )
                if not response.choices:
                    continue
                choice = response.choices[0]
                if choice.finish_reason == "length":
                    raise ValueError("Resposta do modelo truncada. Ajuste LLM_MAX_TOKENS e a janela de contexto do modelo.")
                content = choice.message.content
                if isinstance(content, str) and content.strip():
                    print(f"[LLM] Response length: {len(content)} chars")
                    return content
    except APITimeoutError as exc:
        raise ValueError("Tempo limite da IA excedido. Verifique a capacidade do modelo e LLM_TIMEOUT_SECONDS.") from exc
    except APIConnectionError as exc:
        hint = "Inicie o Ollama (ollama serve) e confira OLLAMA_BASE_URL." if config.provider == "ollama" else "Confira OPENAI_API_BASE e a conexão com o servidor."
        raise ValueError(f"Não foi possível conectar à IA. {hint}") from exc
    except NotFoundError as exc:
        hint = "Confira OLLAMA_MODEL em ollama list e baixe o modelo com ollama pull se necessário." if config.provider == "ollama" else "Confira LLM_MODEL e OPENAI_API_BASE."
        raise ValueError(f"Modelo ou endpoint não encontrado. {hint}") from exc
    except AuthenticationError as exc:
        raise ValueError("A API recusou a autenticação. Confira a chave e o endereço do provedor configurado.") from exc
    raise ValueError("O modelo retornou uma resposta vazia após duas tentativas.")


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
    config = get_llm_config()
    print(f"🚀 Starting LLM Panel Builder API v2.0 on http://{host}:{port}")
    print(f"🤖 Using model: {config.model} ({config.provider})")
    print(f"🔗 API Base URL: {config.base_url}")
    print(f"📁 Storage: {PROCESSED_STORAGE.absolute()}")
    uvicorn.run(app, host=host, port=port)
