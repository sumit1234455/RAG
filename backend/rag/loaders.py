from pathlib import Path

from docx import Document as DocxDocument
from pypdf import PdfReader


def extract_text(path: Path, content_type: str) -> list[tuple[str, int | None]]:
    suffix = path.suffix.lower()
    if suffix == ".pdf" or "pdf" in content_type:
        reader = PdfReader(str(path))
        return [(page.extract_text() or "", idx + 1) for idx, page in enumerate(reader.pages)]
    if suffix == ".docx" or "word" in content_type:
        doc = DocxDocument(str(path))
        return [("\n".join(p.text for p in doc.paragraphs if p.text.strip()), None)]
    if suffix == ".txt" or "text" in content_type:
        return [(path.read_text(encoding="utf-8", errors="ignore"), None)]
    raise ValueError("Unsupported file type. Upload PDF, DOCX, or TXT.")


def chunk_pages(pages: list[tuple[str, int | None]], chunk_size: int = 1100, overlap: int = 180) -> list[tuple[str, int | None]]:
    chunks: list[tuple[str, int | None]] = []
    for text, page in pages:
        clean = " ".join(text.split())
        start = 0
        while start < len(clean):
            end = start + chunk_size
            chunk = clean[start:end].strip()
            if chunk:
                chunks.append((chunk, page))
            start = max(end - overlap, end) if overlap <= 0 else end - overlap
            if start >= len(clean):
                break
    return chunks
