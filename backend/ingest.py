"""
Run this script once to ingest the DSM-5 PDF into ChromaDB.
Usage: python ingest.py [path/to/dsm5.pdf]
"""

import sys
import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_ollama import OllamaEmbeddings
from langchain_community.vectorstores import Chroma

CHROMA_PERSIST_DIR = os.getenv("CHROMA_PERSIST_DIR", "./chroma_db")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_EMBED_MODEL = os.getenv("OLLAMA_EMBED_MODEL", "nomic-embed-text")
COLLECTION_NAME = "dsm5"


def ingest(pdf_path: str) -> None:
    path = Path(pdf_path)
    if not path.exists():
        print(f"Error: file not found at {pdf_path}")
        sys.exit(1)

    print(f"Loading PDF: {path.name}")
    loader = PyPDFLoader(str(path))
    pages = loader.load()
    print(f"  Loaded {len(pages)} pages")

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=150,
        separators=["\n\n", "\n", ". ", " "],
    )
    chunks = splitter.split_documents(pages)
    print(f"  Split into {len(chunks)} chunks")

    print(f"Embedding with {OLLAMA_EMBED_MODEL} (this may take a while)...")
    embeddings = OllamaEmbeddings(
        model=OLLAMA_EMBED_MODEL,
        base_url=OLLAMA_BASE_URL,
    )

    vectorstore = Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        collection_name=COLLECTION_NAME,
        persist_directory=CHROMA_PERSIST_DIR,
    )

    count = vectorstore._collection.count()
    print(f"Done. {count} chunks stored in ChromaDB at '{CHROMA_PERSIST_DIR}'")


if __name__ == "__main__":
    pdf_arg = sys.argv[1] if len(sys.argv) > 1 else os.getenv("PDF_PATH", "./dsm5.pdf")
    ingest(pdf_arg)
