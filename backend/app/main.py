from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import books, members, loans

app = FastAPI(
    title="Neighborhood Library Service",
    description="REST API for managing books, members, and lending operations.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(books.router)
app.include_router(members.router)
app.include_router(loans.router)


@app.get("/health", tags=["health"])
def health():
    return {"status": "ok"}
