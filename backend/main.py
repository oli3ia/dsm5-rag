from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from rag import build_chain


chain = None
retriever = None


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    global chain, retriever
    chain, retriever = build_chain()
    yield


app = FastAPI(title="DSM-5 RAG API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    question: str


class Source(BaseModel):
    page: int | str
    snippet: str


class ChatResponse(BaseModel):
    answer: str
    sources: list[Source]


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    docs = retriever.invoke(req.question)
    answer = chain.invoke(req.question)

    sources = [
        Source(
            page=doc.metadata.get("page", "?"),
            snippet=doc.page_content[:300],
        )
        for doc in docs
    ]

    return ChatResponse(answer=answer, sources=sources)


@app.post("/chat/stream")
async def chat_stream(req: ChatRequest):
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    async def token_generator():
        async for chunk in chain.astream(req.question):
            yield chunk

    return StreamingResponse(token_generator(), media_type="text/plain")
