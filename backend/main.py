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
from typing import Annotated, Optional, List
from datetime import datetime

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from document_blocks import (
    format_blocks_for_prompt,
    hydrate_panel_with_blocks,
    segment_document_blocks,
)
from llm_client import call_llm, discover_models, get_llm_config
from panel_design import choose_design, design_prompt
from document_analysis import extract_findings, parse_object, PRESENTATION_PROMPT
from panel_structure import arc_for, structure_sections
from panel_edit import apply_operations, describe_panel, operations_guide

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
    role: str = Field(
        default="achados",
        description="Papel lógico: sintese|contexto|indicadores|achados|cronologia|condicoes|riscos|decisoes|acoes|referencia"
    )
    supplementary: bool = Field(default=False, description="Seção recuperada de blocos não citados pela IA")
    title: Optional[str] = Field(None, description="Título da seção")
    takeaway: Optional[str] = Field(None, description="Conclusão curta da seção, sustentada pelo documento")
    content: Optional[dict] = Field(None, description="Dados inline da seção (estrutura varia por tipo)")
    size: str = Field(default="normal", description="Tamanho do bloco: small|normal|large|full")
    order: int = Field(default=0, description="Ordem de exibição")
    colspan: int = Field(default=1, description="Quantas colunas ocupa (1 ou 2 em grid)")
    position: str = Field(default="auto", pattern="^(auto|bottom-right|bottom-left)$")
    source_blocks: Optional[List[str]] = Field(
        default=None,
        description="IDs dos blocos originais do documento exibidos por esta seção (ex: ['B1', 'B2'])"
    )
    box: Optional[dict] = Field(
        default=None,
        description="Grade livre: {col: 1-12, span: 1-12, minHeight: px} definido pelo usuário na edição direta"
    )


class PanelLandingRequest(BaseModel):
    headline: str = Field(default="", description="Gancho editorial curto, verdadeiro e específico ao assunto")
    teaser: str = Field(default="", description="Convite à exploração, sem entregar todo o resumo")
    eyebrow: str = Field(default="", description="Tema em duas a quatro palavras")
    topics: List[str] = Field(default_factory=list, description="Até três conceitos presentes no documento para a composição visual")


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
    landing: PanelLandingRequest = Field(default_factory=PanelLandingRequest)
    findings: List[dict] = Field(default_factory=list, description="Achados relevantes com trechos e arquivos de origem")
    introduction: Optional[str] = Field(None, description="Abertura curta que orienta a leitura")
    key_takeaway: Optional[str] = Field(None, description="Principal conclusão comprovada pelo documento")
    source_text: Optional[str] = Field(None, description="Conteúdo original integral do documento")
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


class ChatMessage(BaseModel):
    role: str = Field(..., description="user ou assistant")
    content: str = Field(..., description="Conteúdo da mensagem")


class PanelChatRequest(BaseModel):
    message: str = Field(..., min_length=1, description="Solicitação ou dúvida do usuário")
    history: List[ChatMessage] = Field(default_factory=list, description="Histórico recente do chat")
    provider: Optional[str] = Field(default=None, description="Provedor LLM: vllm ou ollama")
    model: Optional[str] = Field(default=None, description="Modelo LLM")


# ─── Document Processing ─────────────────────────────────────────────────────

MARKDOWN_EXTENSIONS = {'.md', '.markdown'}
ALLOWED_DOCUMENT_EXTENSIONS = {'.pdf', '.docx', '.txt', '.csv', '.json', *MARKDOWN_EXTENSIONS}


def extract_text_from_file(file_path: str, filename: str) -> str:
    """Extrai texto de diferentes formatos de arquivo."""
    ext = Path(filename).suffix.lower()

    if ext == '.pdf':
        return extract_text_pdf(file_path)
    elif ext == '.docx':
        return extract_text_docx(file_path)
    elif ext in MARKDOWN_EXTENSIONS:
        return extract_text_markdown(file_path)
    elif ext in ('.txt', '.csv', '.json'):
        return extract_text_plain(file_path)
    else:
        raise HTTPException(
            status_code=400,
            detail=f"Formato de arquivo não suportado: {ext}. Use PDF, DOCX, TXT, CSV, JSON ou MD."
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
    """Extrai texto de arquivos plain text com fallback de codificação."""
    raw = Path(file_path).read_bytes()
    for encoding in ('utf-8-sig', 'utf-8', 'cp1252', 'latin-1'):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue
    return raw.decode('utf-8', errors='replace')


def extract_markdown_metadata(text: str) -> dict:
    """Extrai metadados estruturais básicos de um documento Markdown."""
    headings = re.findall(r'^\s{0,3}#{1,6}\s+(.+)$', text, flags=re.MULTILINE)
    metadata = {
        "format": "markdown",
        "heading_count": len(headings),
    }

    frontmatter_match = re.match(r'^---\s*\n(.*?)\n---\s*(?:\n|$)', text, flags=re.DOTALL)
    if frontmatter_match:
        fm_block = frontmatter_match.group(1)
        for line in fm_block.splitlines():
            kv = re.match(r'^([A-Za-z0-9_-]+)\s*:\s*(.+)$', line.strip())
            if kv:
                key, val = kv.group(1).lower(), kv.group(2).strip().strip('"\'')
                if key in ('title', 'author', 'date', 'subtitle') and val:
                    metadata[f"frontmatter_{key}"] = val

    return metadata


def extract_text_markdown(file_path: str) -> str:
    """Lê um arquivo Markdown preservando estrutura e removendo payloads base64."""
    text = extract_text_plain(file_path)
    text = text.replace('\r\n', '\n').replace('\r', '\n')
    # Avoid exhausting the LLM character budget on embedded base64 images.
    text = re.sub(
        r'!\[([^\]]*)\]\(data:image/[^;]+;base64,[^)]+\)',
        r'![\1](imagem embutida)',
        text,
    )
    text = re.sub(r'\n{3,}', '\n\n', text)
    return text.strip()


# ─── LLM Prompt ──────────────────────────────────────────────────────────────

SYSTEM_PROMPT = """Você é um analista sênior que transforma documentos em painéis de briefing profissionais. O leitor é um decisor com pouco tempo: precisa entender o documento inteiro pelo painel, sem ler o original. Retorne somente um objeto JSON válido.

MISSÃO
Sintetize e divida o documento em seções lógicas. Resuma com rigor, mas NUNCA omita informação que precisa ser comunicada. Corte forma, nunca substância.

O QUE É OBRIGATÓRIO PRESERVAR (nenhum item pode faltar no painel)
- Valores, quantidades e percentuais, com unidade, período e base exatos.
- Datas, prazos, vigências e marcos.
- Partes, responsáveis, instituições e papéis de cada um.
- Obrigações, condições, requisitos, critérios, restrições e exceções.
- Decisões, aprovações, recomendações e conclusões explícitas.
- Riscos, pendências, divergências e ressalvas declaradas.
O QUE DEVE SER CORTADO
- Repetições, retórica, saudações, cláusulas genéricas sem efeito prático, explicações de formatação.

PADRÃO DE ESCRITA (categórico e objetivo)
- Afirme. Frases declarativas, voz ativa, sujeito explícito: "A vigência termina em 17/12/2027.", não "Parece que a vigência vai até...".
- Só use incerteza ("estimado", "previsto", "pode") quando o próprio documento a expressar.
- Proibido metalinguagem: "o documento apresenta", "esta seção mostra", "vale destacar", "é importante notar".
- Proibido adjetivo vago ou promocional: "significativo", "robusto", "relevante", "importante" sem o dado que o justifique.
- Uma ideia por item. Itens de lista com até 25 palavras. Texto narrativo com até 90 palavras por seção.
- Prefira listas a parágrafos. Use narrative só quando a explicação depender de frases encadeadas.
- Use os termos, nomes e números do documento, sem arredondar nem converter. Não invente nada: nenhum número, tendência, meta, causa ou recomendação que não esteja no texto.

ESTRUTURA DO PAINEL
- Exatamente UMA seção role="sintese", type="list", com 3 a 5 itens. Ela responde: o que é este documento, qual a conclusão central e o que o leitor precisa saber ou fazer. Não é um índice das seções.
- As demais seções aprofundam a síntese sem repeti-la. Cada fato tem uma única seção principal (estrutura mutuamente exclusiva e coletivamente exaustiva).
- Cada seção tem um único papel (role) e responde uma única pergunta.
- title: curto (até 60 caracteres) e específico ao conteúdo ("Vigência e prorrogação", não "Informações").
- takeaway: a conclusão da seção em UMA frase categórica, com o dado principal.
- Quantidade proporcional ao documento: até 400 palavras, 3 a 5 seções; até 3.000 palavras, 5 a 8; acima disso, 7 a 12. Não crie seções vazias ou redundantes para atingir uma quantidade.

ESCOLHA DO TIPO VISUAL (pela natureza do dado, nunca por decoração)
- list: enumerações, condições, obrigações, requisitos, pontos-chave.
- narrative: explicação que exige encadeamento.
- kpis: 2 a 6 números independentes e importantes. Nunca um KPI sem valor numérico do documento.
- charts/pie/comparison: só com 3 ou mais valores comparáveis, mesma unidade e mesmo período. Nunca grafique um único valor, valores idênticos sem significado ou grandezas diferentes no mesmo eixo.
- timeline: 2 ou mais eventos datados.
- table: registros com 2 ou mais atributos (ficha de dados, partes, itens de contrato). Tabelas e CSVs do documento são reproduzidos integralmente pelo sistema.
- quote: apenas trecho literal decisivo.
- matrix/funnel/pyramid/radar/gauge/scorecard: somente quando o documento trouxer exatamente essa estrutura.

RASTREABILIDADE (source_blocks)
O documento chega segmentado em blocos [B1]..[Bn]. Em cada seção, declare em "source_blocks" os blocos que a fundamentam. Juntas, as seções devem referenciar TODOS os blocos com informação (títulos isolados podem ir junto com seu conteúdo). O sistema anexa o trecho original de cada seção para conferência e recupera blocos não referenciados como material complementar, por isso referenciar tudo é a prova de que nada foi omitido.
Planilhas e CSV devem ser seções table que referenciam os blocos correspondentes; não duplique a mesma base em várias seções.

CONTRATO JSON
{
  "title": "Título específico do assunto (até 80 caracteres)",
  "subtitle": "Tipo de documento, partes ou escopo",
  "panel_type": "full-dashboard|report|scorecard|comparison|timeline|analytical|executive-summary|trend-analysis|performance-review|portfolio",
  "introduction": "1 a 2 frases: o que é o documento e para que serve",
  "key_takeaway": "A conclusão central em 1 a 2 frases categóricas",
  "sections": [
    {
      "role": "sintese",
      "type": "list",
      "title": "Síntese",
      "takeaway": "Conclusão central em uma frase",
      "size": "large",
      "order": 0,
      "source_blocks": ["B1", "B2"],
      "content": {"data": [{"text": "Ponto-chave categórico com o dado"}]}
    }
  ],
  "theme": {"name": "tech-modern"}, "metadata": {"source": "Nome do arquivo"}
}

content POR TIPO
- narrative: {"text": "texto sintetizado; Markdown simples permitido (**negrito**, listas)"}
- list: {"data": [{"text": "item"}]}
- table: {"headers": ["Campo", "Valor"], "data": [{"Campo": "...", "Valor": "..."}]}
- quote: {"text": "trecho literal", "author": "fonte presente no documento"}
- kpis: {"data": [{"label": "Nome", "value": 120000, "unit": "R$", "context": "período e base"}]}
- charts: {"chartType": "bar|line|area", "description": "o que é medido e unidade", "data": [{"name": "Categoria", "Serie": 120}]}
- pie: {"description": "participação e base", "data": [{"name": "Categoria", "value": 40}]}
- comparison: {"data": [{"label": "Item A", "value": 80, "unit": "%"}]}
- timeline: {"data": [{"date": "2024-03", "title": "Marco", "description": "o que ocorreu"}]}
- scorecard | stats | gauge | funnel | pyramid: {"data": [{"label": "Item", "value": 85}]}
- radar: {"data": [{"name": "Eixo", "Grupo A": 80}]}
- matrix: {"data": [{"label": "Fator", "category": "strength|weakness|opportunity|threat", "description": "..."}]}

VERIFICAÇÃO ANTES DE RESPONDER
1. Todo valor, data, parte, obrigação, decisão, exceção e risco do documento aparece em alguma seção?
2. Existe exatamente uma síntese, e ela traz a conclusão, não um índice?
3. Alguma frase é vaga, hesitante ou metalinguística? Reescreva de forma categórica.
4. Algum gráfico ou KPI é decorativo ou foi inventado? Remova.
5. Todos os blocos com informação estão em algum source_blocks?
Retorne apenas o JSON válido.
"""


def build_extraction_prompt(
    document_text: str,
    filename: str,
    metadata: dict,
    blocks: Optional[List[dict]] = None,
) -> str:
    """Constrói o prompt para o LLM enviando todo o conteúdo do arquivo na íntegra."""
    resolved_blocks = blocks if blocks is not None else segment_document_blocks(document_text, filename)
    formatted_content = (
        format_blocks_for_prompt(resolved_blocks)
        if resolved_blocks
        else document_text
    )
    block_ids = [b["id"] for b in resolved_blocks]

    prompt = f"""Produza o painel de briefing do documento abaixo: sintetize, divida em seções por papel e não omita nenhuma informação que precise ser comunicada.
DOCUMENTO: {filename}
METADADOS: {json.dumps(metadata, ensure_ascii=False)}
TOTAL DE BLOCOS: {len(resolved_blocks)} ({', '.join(block_ids) if block_ids else 'texto único'})
CONTEÚDO INTEGRAL DO DOCUMENTO (NA ÍNTEGRA, SEM CORTES):
---
{formatted_content}
---
Referencie em source_blocks todos os blocos com informação ({block_ids[0]} até {block_ids[-1]}). Retorne somente JSON válido.""" if block_ids else f"""Produza o painel de briefing do documento abaixo: sintetize, divida em seções por papel e não omita nenhuma informação que precise ser comunicada.
DOCUMENTO: {filename}
METADADOS: {json.dumps(metadata, ensure_ascii=False)}
CONTEÚDO INTEGRAL DO DOCUMENTO (NA ÍNTEGRA, SEM CORTES):
---
{formatted_content}
---
Retorne somente JSON válido."""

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
            "models": "GET /api/llm/models",
            "health": "GET /health",
            "history": "GET /api/documents/{document_id}/result"
        }
    }


@app.get("/api/llm/models")
async def list_available_models():
    """Lista dinamicamente os modelos disponíveis no vLLM e no Ollama local."""
    return await asyncio.to_thread(discover_models)


@app.get("/health")
async def health_check():
    """Health check e status dos provedores LLM (vLLM e Ollama)."""
    discovery = await asyncio.to_thread(discover_models)
    active_provider = discovery["active_provider"]
    provider_info = discovery["providers"].get(active_provider, {})

    if provider_info.get("available"):
        model_names = [m["id"] for m in provider_info.get("models", [])]
        llm_status = f"connected ({active_provider}) | models: {model_names}"
    else:
        llm_status = f"error ({active_provider}): {provider_info.get('error', 'unavailable')}"

    return {
        "status": "healthy",
        "provider": active_provider,
        "llm": llm_status,
        "model": discovery["active_model"],
        "base_url": provider_info.get("base_url"),
        "providers": discovery["providers"],
        "storage_documents": len(list(PROCESSED_STORAGE.glob("*.json"))),
    }


@app.post("/api/documents/process", response_model=DocumentProcessResponse)
async def process_document(
    file: UploadFile = File(...),
    provider: Annotated[Optional[str], Form()] = None,
    model: Annotated[Optional[str], Form()] = None,
):
    """
    Endpoint principal: recebe um documento, extrai texto,
    envia para o LLM e retorna a estrutura de painéis.
    """
    file_ext = Path(file.filename).suffix.lower()

    if file_ext not in ALLOWED_DOCUMENT_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Formato não suportado. Aceitos: {', '.join(sorted(ALLOWED_DOCUMENT_EXTENSIONS))}"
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

        # Try to get page count for PDFs or structure metadata for Markdown
        if file_ext == '.pdf':
            try:
                from pypdf import PdfReader
                file_metadata["page_count"] = len(PdfReader(saved_path).pages)
            except:
                file_metadata["page_count"] = 0
        elif file_ext in MARKDOWN_EXTENSIONS:
            file_metadata.update(extract_markdown_metadata(document_text))

        # Segment document into verbatim blocks and process with LLM
        blocks = segment_document_blocks(document_text, file.filename)
        file_metadata["block_count"] = len(blocks)
        design = choose_design(PROCESSED_STORAGE)
        prompt = build_extraction_prompt(document_text, file.filename, file_metadata, blocks=blocks)
        prompt += "\n\n" + design_prompt(design)

        if provider or model:
            panels_data = await asyncio.to_thread(
                _call_llm, prompt, provider=provider, model=model
            )
        else:
            panels_data = await asyncio.to_thread(
                _call_llm, prompt
            )

        # Validate, parse and hydrate verbatim document blocks
        panels = _parse_llm_response(
            panels_data,
            blocks=blocks,
            document_text=document_text,
            arc=arc_for(design),
        )

        # Models occasionally return prose, truncated JSON, or markdown around
        # the first answer. Retry once with a compact JSON-only instruction so
        # a transient formatting error does not prevent panel generation.
        if panels is None:
            retry_prompt = prompt + """

REFAÇA A RESPOSTA: a resposta anterior não pôde ser lida. Retorne SOMENTE um único
objeto JSON válido, sem markdown, comentários, preâmbulo ou texto depois do JSON.
Inclua title, key_takeaway e sections. Em cada seção, mantenha role e os source_blocks correspondentes.
Não use aspas ou quebras de linha sem escape dentro de strings JSON."""
            retry_data = await asyncio.to_thread(
                _call_llm, retry_prompt, provider=provider, model=model
            )
            panels = _parse_llm_response(
                retry_data,
                blocks=blocks,
                document_text=document_text,
                arc=arc_for(design),
            )

        if not panels:
            raise HTTPException(
                status_code=502,
                detail="O LLM retornou uma resposta inválida duas vezes. Tente novamente ou selecione outro modelo.",
            )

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

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao processar documento: {str(e)}")

    finally:
        # Cleanup temp file
        if saved_path and saved_path.exists():
            saved_path.unlink(missing_ok=True)


_SAFE_DOC_ID_RE = re.compile(r'^[A-Za-z0-9_-]+$')


async def analyze_sources(sources, provider=None, model=None):
    def invoke(system, prompt):
        return call_llm(system, prompt, provider=provider, model=model)

    findings = []
    selected = []
    for source in sources:
        extracted = await asyncio.to_thread(extract_findings, source['text'], source['name'], invoke)
        findings.extend(extracted)
        # Each document has representation in the synthesis, independent of its length.
        selected.extend(extracted[:6])
    design = choose_design(PROCESSED_STORAGE)
    raw = await asyncio.to_thread(invoke, PRESENTATION_PROMPT,
        'EVIDÊNCIAS POR FONTE:\n' + json.dumps(selected, ensure_ascii=False) + '\n' + design_prompt(design))
    panels = PanelRequest(**structure_sections(parse_object(raw), arc_for(design)))
    if not panels.sections:
        raise ValueError('O modelo não gerou seções analíticas. Tente novamente.')
    panels.findings = findings
    panels.source_text = '\n\n'.join(f"DOCUMENTO: {source['name']}\n{source['text']}" for source in sources)
    panels.metadata['sources'] = [{'name': source['name'], 'characters': len(source['text'])} for source in sources]
    panels.metadata['analysis_method'] = 'evidence-first-v1'
    panels.design, panels.layout, panels.theme = design, design['layout'], {'name': design['theme']}
    result = DocumentProcessResponse(status='success', document_id=str(uuid.uuid4())[:8],
        filename=sources[0]['name'] if len(sources) == 1 else f"Consolidado · {len(sources)} documentos",
        processed_at=datetime.now().isoformat(), panels=panels)
    (PROCESSED_STORAGE / f'{result.document_id}.json').write_text(json.dumps(result.model_dump(), ensure_ascii=False, indent=2), encoding='utf-8')
    return result


@app.post('/api/documents/batch')
async def process_batch(files: List[UploadFile] = File(...), mode: str = Form('combined'),
                        provider: Optional[str] = Form(None), model: Optional[str] = Form(None)):
    if mode not in ('combined', 'separate') or not 1 <= len(files) <= 20:
        raise HTTPException(status_code=400, detail='Selecione de 1 a 20 documentos e um modo válido.')
    sources, errors, results = [], [], []
    for file in files:
        name = Path((file.filename or 'documento').replace('\\', '/')).name
        suffix = Path(name).suffix.lower()
        try:
            if suffix not in ALLOWED_DOCUMENT_EXTENSIONS:
                raise ValueError('Formato não suportado.')
            with tempfile.TemporaryDirectory() as folder:
                path = Path(folder) / f'input{suffix}'
                path.write_bytes(await file.read())
                text = await asyncio.to_thread(extract_text_from_file, str(path), name)
            if not text.strip():
                raise ValueError('Nenhum texto extraível.')
            sources.append({'name': name, 'text': text})
        except Exception as exc:
            errors.append({'filename': name, 'error': str(exc)})
    if mode == 'combined' and errors:
        return {'results': [], 'errors': errors}
    groups = [sources] if mode == 'combined' and sources else [[source] for source in sources]
    for group in groups:
        try:
            result = await analyze_sources(group, provider, model)
            results.append(result.model_dump())
        except Exception as exc:
            errors.append({'filename': ', '.join(source['name'] for source in group), 'error': str(exc)})
    return {'results': results, 'errors': errors}


def _validate_document_id(document_id: str) -> str:
    if not _SAFE_DOC_ID_RE.fullmatch(document_id or ""):
        raise HTTPException(status_code=400, detail="Identificador de documento inválido.")
    return document_id


@app.get("/api/documents/{document_id}/result")
async def get_document_result(document_id: str):
    """Recupera resultado de processamento anterior."""
    safe_id = _validate_document_id(document_id)
    result_path = PROCESSED_STORAGE / f"{safe_id}.json"
    if not result_path.exists():
        raise HTTPException(status_code=404, detail="Documento não encontrado.")
    with open(result_path, "r", encoding="utf-8") as f:
        return json.load(f)


@app.delete("/api/documents/{document_id}")
async def delete_document_result(document_id: str):
    """Remove um painel salvo do histórico."""
    safe_id = _validate_document_id(document_id)
    result_path = PROCESSED_STORAGE / f"{safe_id}.json"
    if not result_path.exists():
        raise HTTPException(status_code=404, detail="Documento não encontrado.")
    result_path.unlink()
    return {"status": "deleted", "document_id": safe_id}


@app.get("/api/documents")
async def list_documents():
    """Lista documentos processados ordenados do mais recente ao mais antigo."""
    docs = []
    for json_file in PROCESSED_STORAGE.glob("*.json"):
        if json_file.name == "parse_debug.json":
            continue
        try:
            with open(json_file, "r", encoding="utf-8") as f:
                data = json.load(f)
            if "document_id" not in data or "panels" not in data:
                continue
            panels = data.get("panels") or {}
            theme = panels.get("theme") or {}
            design = panels.get("design") or {}
            docs.append({
                "document_id": data["document_id"],
                "filename": data.get("filename", "Documento"),
                "processed_at": data.get("processed_at", ""),
                "status": data.get("status", "success"),
                "title": panels.get("title") or data.get("filename", "Painel sem título"),
                "subtitle": panels.get("subtitle"),
                "layout": panels.get("layout") or design.get("layout") or panels.get("panel_type") or "executive",
                "theme": theme.get("name") or design.get("theme") or "tech-modern",
                "sections_count": len(panels.get("sections") or []),
            })
        except Exception:
            pass

    docs.sort(key=lambda item: item.get("processed_at") or "", reverse=True)
    return {"documents": docs, "total": len(docs)}


CHAT_SYSTEM_PROMPT = """Você é o editor do Report Panels. O usuário vê um painel gerado a partir de um documento e conversa com você no modo edição. Seu trabalho é TRANSFORMAR cada pedido em alterações concretas no painel.

COMO RESPONDER
Retorne SOMENTE um objeto JSON:
{"reply": "o que foi alterado, em 1 a 2 frases", "operations": [ ... ]}

REGRAS
- Todo pedido de ajuste gera pelo menos uma operação. Nunca responda só "feito", "vou ajustar" ou peça confirmação: aplique.
- Pedidos vagos ("melhore", "deixe mais profissional", "mais bonito", "mais curto") também geram operações: escolha a interpretação mais razoável e aplique (ex.: rewrite_texts para tom e concisão; set_design/set_theme para estética; update_section para destaque).
- Só deixe "operations" vazio quando a mensagem for exclusivamente uma pergunta sobre o conteúdo. Nesse caso responda em "reply" e sugira uma alteração possível.
- Combine operações quando necessário (ex.: mudar tipo e conteúdo, mover e destacar).
- Use APENAS informações do documento original ou do painel. Nunca invente dados. Para incluir algo omitido, busque no documento original e use add_section ou update_section.
- Escreva de forma categórica e objetiva: frases declarativas, sem metalinguagem nem adjetivos vagos, preservando valores, datas, partes, obrigações, decisões, exceções e riscos.
- Mantenha uma única seção com role "sintese".
- Destaque = size "large"/"full" e/ou mover para o início e/ou design.rhythm "featured".

""" + operations_guide()


QUESTION_START = re.compile(
    r"^(o que|o quê|qual|quais|quem|quando|onde|como|por que|porque|quanto|quantos|quantas|existe|há |tem |what|why|how|which|who|when)\b",
    re.IGNORECASE,
)


def _is_panel_mutation_request(message: str) -> bool:
    """Detect requests that must produce a visible and persisted panel change."""
    normalized = re.sub(r"\s+", " ", (message or "").casefold()).strip()
    mutation_terms = (
        "tradu", "translate", "mude", "mudar", "altere", "alterar", "edite", "corrija", "reescreva",
        "resuma", "adicione", "acrescente", "remova", "retire", "tire ", "exclua", "apague", "mova",
        "organize", "destaque", "troque", "transforme", "converta", "inclua", "coloque", "ponha",
        "faça", "faca", "quero", "deixe", "aumente", "diminua", "renomeie", "use ", "aplique",
        "melhore", "simplifique", "encurte",
    )
    return any(term in normalized for term in mutation_terms)


def _is_question_only(message: str) -> bool:
    text = (message or "").strip()
    return (text.endswith("?") or bool(QUESTION_START.match(text))) and not _is_panel_mutation_request(text)


def _is_translation_request(message: str) -> bool:
    """Detect translation requests targeting text already visible in the panel."""
    normalized = re.sub(r"\s+", " ", (message or "").casefold()).strip()
    return any(term in normalized for term in (
        "traduz", "tradução", "traducao", "translate", "verta para", "verter para",
    ))


def _extract_chat_json(text: str) -> tuple:
    """Find the {reply, operations|updated_panels} wrapper, never a nested object alone."""
    decoder = json.JSONDecoder()
    raw = (text or "").strip()
    for match in re.finditer(r"\{", raw):
        try:
            obj, _ = decoder.raw_decode(raw, match.start())
        except ValueError:
            continue
        if isinstance(obj, dict) and ({"reply", "operations", "updated_panels"} & obj.keys()):
            return obj, True
    return _extract_json_from_text(raw)


def _save_panels(saved_doc: dict, result_path: Path, panels: dict) -> dict:
    validated = PanelRequest(**panels)
    saved_doc["panels"] = validated.model_dump()
    with open(result_path, "w", encoding="utf-8") as f:
        json.dump(saved_doc, f, indent=2, ensure_ascii=False)
    return saved_doc["panels"]


def _keep_ledger(updated: dict, current: dict) -> dict:
    """Edits must never discard the original text, design or evidence ledger."""
    if current.get("source_text") and not updated.get("source_text"):
        updated["source_text"] = current["source_text"]
    if current.get("design") and not updated.get("design"):
        updated["design"] = current["design"]
    updated["findings"] = current.get("findings", [])
    if current.get("metadata", {}).get("sources"):
        updated.setdefault("metadata", {})["sources"] = current["metadata"]["sources"]
    return updated


@app.post("/api/documents/{document_id}/chat")
async def chat_with_panel(document_id: str, payload: PanelChatRequest):
    """Interpreta o pedido do usuário como operações de edição e as aplica ao painel salvo."""
    safe_id = _validate_document_id(document_id)
    result_path = PROCESSED_STORAGE / f"{safe_id}.json"
    if not result_path.exists():
        raise HTTPException(status_code=404, detail="Documento não encontrado.")

    with open(result_path, "r", encoding="utf-8") as f:
        saved_doc = json.load(f)

    current_panels = dict(saved_doc.get("panels") or {})
    source_text = current_panels.get("source_text") or ""

    def invoke(system, prompt):
        return call_llm(system, prompt, provider=payload.provider, model=payload.model)

    # A plain translation needs no planning step: rewrite every visible text directly.
    if _is_translation_request(payload.message) and len(payload.message) < 160:
        operations = [{"op": "rewrite_texts", "instruction": payload.message}]
        updated, applied, errors = await asyncio.to_thread(apply_operations, current_panels, operations, invoke)
        if not applied:
            return {"reply": "", "updated": False, "panels": None,
                    "error": f"A tradução não foi aplicada ({'; '.join(errors)}). Informe o idioma de destino, por exemplo: traduza o painel para inglês."}
        panels = _save_panels(saved_doc, result_path, _keep_ledger(updated, current_panels))
        return {"reply": "Painel traduzido. O documento original continua disponível para conferência.",
                "updated": True, "panels": panels, "changes": applied}

    history_lines = "\n".join(
        f"{'Usuário' if m.role == 'user' else 'Assistente'}: {m.content}"
        for m in payload.history[-8:]
    )
    user_prompt = f"""DOCUMENTO ORIGINAL ({saved_doc.get('filename', 'documento')}):
---
{source_text}
---

PAINEL ATUAL (seções numeradas como o usuário as vê):
{json.dumps(describe_panel(current_panels), ensure_ascii=False)}

HISTÓRICO RECENTE:
{history_lines or '(início da conversa)'}

PEDIDO DO USUÁRIO:
{payload.message}

Responda somente com o JSON {{"reply": ..., "operations": [...]}}."""

    question_only = _is_question_only(payload.message)
    parsed, ok = _extract_chat_json(await asyncio.to_thread(invoke, CHAT_SYSTEM_PROMPT, user_prompt))
    attempts = 1
    while attempts < 3:
        operations = parsed.get("operations") if ok and isinstance(parsed, dict) else None
        has_full_panel = ok and isinstance(parsed, dict) and isinstance(parsed.get("updated_panels"), dict)
        if has_full_panel or (isinstance(operations, list) and operations) or (ok and question_only):
            break
        retry = user_prompt + """

ATENÇÃO: a resposta anterior não trouxe operações aplicáveis. Este pedido exige uma alteração
visível no painel. Retorne agora o JSON com "operations" contendo pelo menos uma operação válida
da lista. Se o pedido for vago, escolha a interpretação mais razoável e aplique."""
        parsed, ok = _extract_chat_json(await asyncio.to_thread(invoke, CHAT_SYSTEM_PROMPT, retry))
        attempts += 1

    if not ok or not isinstance(parsed, dict):
        return {"reply": "", "updated": False, "panels": None,
                "error": "O modelo não retornou uma resposta legível. Tente novamente ou selecione outro modelo."}

    reply_text = str(parsed.get("reply") or "").strip()

    # Legacy contract: a complete panel instead of operations.
    if isinstance(parsed.get("updated_panels"), dict) and parsed["updated_panels"].get("title"):
        try:
            panels = _save_panels(saved_doc, result_path, _keep_ledger(parsed["updated_panels"], current_panels))
        except Exception as exc:
            print(f"[CHAT] Falha ao validar updated_panels: {exc}")
            raise HTTPException(status_code=422, detail="O ajuste retornado não pôde ser salvo. Reformule o pedido e tente novamente.") from exc
        return {"reply": reply_text or "Painel atualizado.", "updated": True, "panels": panels}

    operations = parsed.get("operations") if isinstance(parsed.get("operations"), list) else []
    if not operations:
        if question_only:
            return {"reply": reply_text or "Não encontrei essa informação no documento.", "updated": False, "panels": None}
        return {"reply": "", "updated": False, "panels": None,
                "error": "O assistente não conseguiu transformar o pedido em uma alteração. Indique o bloco (pelo número ou título) e o que deve mudar."}

    updated, applied, errors = await asyncio.to_thread(apply_operations, current_panels, operations, invoke)
    if not applied:
        return {"reply": "", "updated": False, "panels": None,
                "error": "Nenhuma alteração pôde ser aplicada: " + "; ".join(errors)}
    try:
        panels = _save_panels(saved_doc, result_path, _keep_ledger(updated, current_panels))
    except Exception as exc:
        print(f"[CHAT] Falha ao validar operações: {exc}")
        raise HTTPException(status_code=422, detail="O ajuste gerou um painel inválido e não foi salvo. Reformule o pedido.") from exc

    summary = reply_text or "Painel atualizado."
    if errors:
        summary += " Não aplicado: " + "; ".join(errors) + "."
    return {"reply": summary, "updated": True, "panels": panels, "changes": applied, "skipped": errors}


# ─── LLM Integration ──────────────────────────────────────────────────────

def _call_llm(
    prompt: str,
    provider: Optional[str] = None,
    model: Optional[str] = None,
) -> str:
    """Chama o modelo via provedor configurado (vLLM ou Ollama local)."""
    return call_llm(
        system_prompt=SYSTEM_PROMPT,
        user_prompt=prompt,
        provider=provider,
        model=model,
    )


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
    decoder = json.JSONDecoder()
    brace_positions = [i for i, c in enumerate(text) if c == '{']
    for start in brace_positions:
        try:
            data, _ = decoder.raw_decode(text, start)
            if isinstance(data, dict) and 'title' in data:
                return data, True
        except (json.JSONDecodeError, ValueError):
            continue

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


def _parse_llm_response(
    raw_text: str,
    blocks: Optional[List[dict]] = None,
    document_text: Optional[str] = None,
    arc: Optional[str] = None,
) -> Optional[PanelRequest]:
    """Extrai JSON da resposta do LLM e hidrata os blocos originais na íntegra."""
    if not raw_text or not isinstance(raw_text, str):
        print(f"[ERROR] Invalid raw_text: {type(raw_text)} = {repr(raw_text)}")
        return None

    raw_text = raw_text.strip()
    print(f"[PARSE] Raw response length: {len(raw_text)} chars")

    # Try all extraction methods
    data, success = _extract_json_from_text(raw_text)

    if success and data:
        if blocks is not None and document_text is not None:
            data = hydrate_panel_with_blocks(data, blocks, document_text)
        if arc:
            data = structure_sections(data, arc)

        # Keep backend logs safe on Windows consoles that use cp1252.
        print(f"[PARSE] JSON extracted successfully (len={len(json.dumps(data))})")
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


# ─── Layout Endpoint ─────────────────────────────────────────────────────────

class SectionLayoutUpdate(BaseModel):
    id: str = Field(..., description="ID da seção: 'section-N' onde N é o índice original")
    order: Optional[int] = Field(default=None, description="Nova ordem de exibição")
    box: Optional[dict] = Field(default=None, description="{col, span, minHeight} ou null para limpar")
    clear_box: bool = Field(default=False, description="Se true, remove o box da seção")


class LayoutRequest(BaseModel):
    sections: List[SectionLayoutUpdate]


@app.post("/api/documents/{document_id}/layout")
async def save_layout(document_id: str, payload: LayoutRequest):
    """Salva a grade livre: ordem, posição de coluna e tamanho de cada seção."""
    safe_id = _validate_document_id(document_id)
    result_path = PROCESSED_STORAGE / f"{safe_id}.json"
    if not result_path.exists():
        raise HTTPException(status_code=404, detail="Documento não encontrado.")

    with open(result_path, "r", encoding="utf-8") as f:
        saved_doc = json.load(f)

    sections = (saved_doc.get("panels") or {}).get("sections") or []
    for update in payload.sections:
        try:
            idx = int(update.id.split("-")[-1])
        except (ValueError, AttributeError, IndexError):
            continue
        if not (0 <= idx < len(sections)):
            continue
        if update.order is not None:
            sections[idx]["order"] = int(update.order)
        if update.clear_box:
            sections[idx].pop("box", None)
        elif update.box is not None:
            col = max(1, min(12, int(update.box.get("col", 1))))
            span = max(1, min(13 - col, int(update.box.get("span", 1))))
            box: dict = {"col": col, "span": span}
            if update.box.get("minHeight"):
                box["minHeight"] = max(50, int(update.box["minHeight"]))
            sections[idx]["box"] = box

    with open(result_path, "w", encoding="utf-8") as f:
        json.dump(saved_doc, f, indent=2, ensure_ascii=False)

    return {"updated": True, "panels": saved_doc["panels"]}


# ─── Run ─────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", 8000))
    cfg = get_llm_config()
    print(f"🚀 Starting LLM Panel Builder API v2.0 on http://{host}:{port}")
    print(f"🔌 LLM Provider: {cfg['provider']}")
    print(f"🤖 vLLM: {cfg['vllm_model']} @ {cfg['vllm_base_url']}")
    print(f"🦙 Ollama: {cfg['ollama_model'] or '(auto-detect)'} @ {cfg['ollama_host']}")
    print(f"📁 Storage: {PROCESSED_STORAGE.absolute()}")
    uvicorn.run(app, host=host, port=port)
