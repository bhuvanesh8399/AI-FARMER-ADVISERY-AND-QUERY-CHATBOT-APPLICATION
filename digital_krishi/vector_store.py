#!/usr/bin/env python3
"""
vector_store.py

Builds a FAISS vector store from files in the `data/` folder (pdf, txt, csv, json).
Saves the index into `vector_store/` as index.faiss and index.pkl (pickle of the vectorstore object).

Usage:
  python vector_store.py                # uses defaults: data/ -> vector_store/
  python vector_store.py --data data/ --index-dir vector_store/ --manifest
"""

import os
import json
import pickle
import logging
from pathlib import Path
from typing import List, Dict

# LangChain imports
try:
    from langchain.schema import Document
    from langchain.document_loaders import PyPDFLoader, TextLoader
    from langchain.text_splitter import RecursiveCharacterTextSplitter
    from langchain.embeddings import SentenceTransformerEmbeddings
    from langchain.vectorstores import FAISS
except Exception as e:
    raise RuntimeError(
        "Missing python packages or incompatible langchain version. "
        "Make sure you installed requirements.txt and have langchain, sentence-transformers, faiss-cpu installed.\n"
        f"Inner error: {e}"
    )

# Other helpful imports
import argparse
import pandas as pd

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("vector_store")

DEFAULT_CHUNK_SIZE = 1000
DEFAULT_CHUNK_OVERLAP = 200
DEFAULT_EMBEDDING_MODEL = "all-MiniLM-L6-v2"


def load_data_from_dir(data_dir: Path) -> List[Document]:
    """
    Walks data_dir and loads documents from supported file types into a list of langchain Documents.
    Supported: .pdf, .txt, .csv, .json
    For CSV: each row becomes a Document (columns are concatenated).
    For JSON: expect either a list of objects or a single object; for FAQ json, we create a doc per entry.
    """
    docs: List[Document] = []
    logger.info("Loading files from %s", data_dir)

    for p in sorted(data_dir.rglob("*")):
        if p.is_dir():
            continue
        ext = p.suffix.lower()
        try:
            if ext == ".pdf":
                logger.info("Loading PDF: %s", p)
                loader = PyPDFLoader(str(p))
                pages = loader.load()
                for pg in pages:
                    meta = dict(pg.metadata or {})
                    meta.setdefault("source", str(p.name))
                    docs.append(Document(page_content=pg.page_content, metadata=meta))
            elif ext == ".txt":
                logger.info("Loading TXT: %s", p)
                loader = TextLoader(str(p), encoding="utf-8")
                txt_docs = loader.load()
                for d in txt_docs:
                    meta = dict(d.metadata or {})
                    meta.setdefault("source", str(p.name))
                    docs.append(Document(page_content=d.page_content, metadata=meta))
            elif ext == ".csv":
                logger.info("Loading CSV: %s", p)
                df = pd.read_csv(p, dtype=str).fillna("")
                for i, row in df.iterrows():
                    content = "\n".join([f"{col}: {row[col]}" for col in df.columns])
                    meta = {"source": str(p.name), "row": int(i)}
                    docs.append(Document(page_content=content, metadata=meta))
            elif ext == ".json":
                logger.info("Loading JSON: %s", p)
                with open(p, "r", encoding="utf-8") as f:
                    data = json.load(f)
                if isinstance(data, list):
                    for item in data:
                        q = item.get("question") or item.get("q") or ""
                        a = item.get("answer") or item.get("a") or ""
                        mal_q = item.get("malayalam_question") or ""
                        mal_a = item.get("malayalam_answer") or ""
                        content_parts = []
                        if q:
                            content_parts.append("Question: " + q)
                        if a:
                            content_parts.append("Answer: " + a)
                        if mal_q:
                            content_parts.append("Malayalam question: " + mal_q)
                        if mal_a:
                            content_parts.append("Malayalam answer: " + mal_a)
                        content = "\n".join(content_parts).strip()
                        meta = {"source": str(p.name)}
                        for k in ("id", "category", "crop", "season", "priority", "source"):
                            if k in item:
                                meta[k] = item[k]
                        docs.append(Document(page_content=content, metadata=meta))
                elif isinstance(data, dict):
                    content = "\n".join([f"{k}: {v}" for k, v in data.items()])
                    meta = {"source": str(p.name)}
                    docs.append(Document(page_content=content, metadata=meta))
                else:
                    logger.warning("Unknown JSON structure in %s — skipping", p)
            else:
                logger.debug("Unsupported file type %s — skipping", p)
        except Exception as e:
            logger.exception("Failed to load %s: %s", p, e)
    logger.info("Loaded %d raw documents", len(docs))
    return docs


def chunk_documents(raw_docs: List[Document], chunk_size: int, chunk_overlap: int) -> List[Document]:
    """
    Use RecursiveCharacterTextSplitter to split long docs into chunks.
    """
    if not raw_docs:
        return []
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=chunk_size, chunk_overlap=chunk_overlap)
    logger.info("Splitting documents into chunks (chunk_size=%d, overlap=%d)...", chunk_size, chunk_overlap)
    split_docs = text_splitter.split_documents(raw_docs)
    logger.info("Created %d chunks", len(split_docs))
    return split_docs


def create_vector_store(
    docs: List[Document],
    embedding_model_name: str = DEFAULT_EMBEDDING_MODEL,
) -> FAISS:
    """
    Create a FAISS vector store from LangChain Documents using the chosen sentence-transformers model.
    """
    logger.info("Creating embeddings with model: %s", embedding_model_name)
    embeddings = SentenceTransformerEmbeddings(model_name=embedding_model_name)
    logger.info("Building FAISS index (this may take a while)...")
    vector_store = FAISS.from_documents(docs, embeddings)
    logger.info("FAISS index built with %d vectors", vector_store.index.ntotal if hasattr(vector_store, "index") else -1)
    return vector_store


def save_vector_store(vector_store: FAISS, index_dir: Path) -> None:
    """
    Save FAISS index and a pickled store object to index_dir.
    We'll use LangChain's save_local plus an explicit pickle to create index.pkl (compatibility).
    """
    index_dir.mkdir(parents=True, exist_ok=True)
    logger.info("Saving vector store to %s", index_dir)
    try:
        vector_store.save_local(str(index_dir))
        pkl_path = index_dir / "index.pkl"
        with open(pkl_path, "wb") as f:
            pickle.dump(vector_store, f)
        logger.info("Saved index.faiss and index.pkl in %s", index_dir)
    except Exception as e:
        logger.exception("Failed to save vector store: %s", e)
        raise


def write_manifest(file_list: List[Dict], index_dir: Path) -> None:
    """
    Write a small JSON manifest describing the built vector store.
    The manifest is optional and only created if the CLI --manifest flag is passed.
    """
    manifest = {
        "generated_at": __import__("datetime").datetime.utcnow().isoformat() + "Z",
        "file_count": len(file_list),
        "files": file_list
    }
    path = index_dir / "vector_manifest.json"
    with open(path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    logger.info("Wrote manifest to %s", path)


def build_from_data(
    data_dir: str = "data",
    index_dir: str = "vector_store",
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    chunk_overlap: int = DEFAULT_CHUNK_OVERLAP,
    embedding_model_name: str = DEFAULT_EMBEDDING_MODEL,
    create_manifest: bool = False,
):
    data_path = Path(data_dir)
    index_path = Path(index_dir)

    if not data_path.exists():
        raise FileNotFoundError(f"Data directory not found: {data_path}. Put your PDFs/CSVs/JSON in there.")

    raw_docs = load_data_from_dir(data_path)
    if not raw_docs:
        raise RuntimeError("No documents were loaded from the data directory. Check files/formats.")

    split_docs = chunk_documents(raw_docs, chunk_size, chunk_overlap)

    # Minimal file stats for manifest
    file_stats = []
    for filepath in sorted(set([d.metadata.get("source", "") for d in raw_docs])):
        if filepath:
            count = sum(1 for d in raw_docs if d.metadata.get("source") == filepath)
            file_stats.append({"filename": filepath, "raw_chunks": count})

    vs = create_vector_store(split_docs, embedding_model_name=embedding_model_name)

    save_vector_store(vs, index_path)

    if create_manifest:
        write_manifest(file_stats, index_path)

    logger.info("Vector store creation complete. Index directory: %s", index_path.resolve())
    logger.info("Total chunks indexed: %d", len(split_docs))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Create FAISS vector store from a data folder.")
    parser.add_argument("--data", dest="data_dir", default="data", help="Path to data directory (default: data/)")
    parser.add_argument("--index-dir", dest="index_dir", default="vector_store", help="Where to save the vector store")
    parser.add_argument("--chunk-size", dest="chunk_size", default=DEFAULT_CHUNK_SIZE, type=int, help="Chunk size in characters")
    parser.add_argument("--chunk-overlap", dest="chunk_overlap", default=DEFAULT_CHUNK_OVERLAP, type=int, help="Chunk overlap in characters")
    parser.add_argument("--embedding-model", dest="embedding_model", default=DEFAULT_EMBEDDING_MODEL, help="SentenceTransformers model name")
    parser.add_argument("--manifest", dest="manifest", action="store_true", help="Create a small manifest JSON describing the input files (optional)")
    args = parser.parse_args()

    logger.info("Starting vector store build with args: %s", args)
    try:
        build_from_data(
            data_dir=args.data_dir,
            index_dir=args.index_dir,
            chunk_size=args.chunk_size,
            chunk_overlap=args.chunk_overlap,
            embedding_model_name=args.embedding_model,
            create_manifest=args.manifest,
        )
    except Exception as exc:
        logger.exception("Failed to create vector store: %s", exc)
        raise
