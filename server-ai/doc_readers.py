from config import settings

# ---- Docling: the spec's rich reader for PDF + Word. Loaded LAZILY (heavy first run). ----
# Verified against official docs (docling.datamodel.pipeline_options.PdfPipelineOptions):
# do_ocr=False extracts the PDF's embedded text layer directly (fast + accurate for digital
# PDFs). Set DOCLING_OCR=true only for scanned/image PDFs, which need vision OCR.
_docling = None
def _converter():
    global _docling
    if _docling is None:
        from docling.datamodel.base_models import InputFormat
        from docling.datamodel.pipeline_options import PdfPipelineOptions
        from docling.document_converter import DocumentConverter, PdfFormatOption
        opts = PdfPipelineOptions()
        opts.do_ocr = settings.DOCLING_OCR
        _docling = DocumentConverter(
            format_options={InputFormat.PDF: PdfFormatOption(pipeline_options=opts)}
        )
    return _docling

def _read_with_docling(path: str) -> str:
    result = _converter().convert(path)            # Docling takes a file path
    return result.document.export_to_markdown()     # clean text (keeps headings/lists)

# ---- Lightweight readers (also spec-named: pypdf for PDF, docx2txt for Word) ----
def _read_pdf_pypdf(path: str) -> str:
    from pypdf import PdfReader
    reader = PdfReader(path)
    return "\n".join((pg.extract_text() or "") for pg in reader.pages)

def _read_docx(path: str) -> str:
    import docx2txt
    return docx2txt.process(path) or ""

def read_document(path: str, filename: str) -> str:
    """PDF/DOCX file on disk -> plain text.
    Docling first (if enabled) for layout-aware reading; the lightweight reader alongside it.
    We keep whichever yields MORE text, so a mis-parse by either backend never silently wins."""
    ext = (filename or path).lower().rsplit(".", 1)[-1]
    docling_text = ""
    if settings.DOCLING_ENABLED and ext in ("pdf", "docx"):
        try:
            docling_text = _read_with_docling(path)
        except Exception as e:
            print(f"[doc_readers] Docling failed ({e}); using pypdf/docx2txt")
    light_text = ""
    try:
        if ext == "pdf":
            light_text = _read_pdf_pypdf(path)
        elif ext == "docx":
            light_text = _read_docx(path)
    except Exception as e:
        print(f"[doc_readers] lightweight reader failed ({e})")
    best = docling_text if len(docling_text.strip()) >= len(light_text.strip()) else light_text
    return best.strip()
