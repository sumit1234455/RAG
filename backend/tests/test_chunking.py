from rag.loaders import chunk_pages


def test_chunk_pages_preserves_page_number():
    chunks = chunk_pages([("alpha " * 400, 7)], chunk_size=120, overlap=20)
    assert len(chunks) > 1
    assert all(page == 7 for _, page in chunks)
    assert all(text.strip() for text, _ in chunks)
