"""
Shared pytest fixtures for the Neighborhood Library API tests.

Quick start
-----------
1. Start Postgres (easiest via Docker):
       docker compose up -d postgres

2. Create a dedicated test database (one-time setup):
       docker exec -it <postgres-container> psql -U postgres -c "CREATE DATABASE library_test;"

   Or connect locally:
       psql -U postgres -c "CREATE DATABASE library_test;"

3. Install test dependencies:
       pip install -r requirements-dev.txt

4. Run all tests from the backend/ directory:
       pytest -v

Override the database connection with an environment variable:
       TEST_DATABASE_URL=postgresql://user:pass@host/db pytest -v
"""
import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app

# ---------------------------------------------------------------------------
# Test database – isolated from the production database
# ---------------------------------------------------------------------------

TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgresql://library_user:library_pass@localhost:5432/library_test",
)

engine = create_engine(TEST_DATABASE_URL)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="session", autouse=True)
def create_tables():
    """Create all ORM tables once for the whole test session, then drop them."""
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(autouse=True)
def clean_tables(create_tables):
    """
    Wipe every row before each test so tests are fully independent.
    CASCADE handles foreign-key ordering automatically.
    """
    with engine.connect() as conn:
        conn.execute(text("TRUNCATE loans, books, members CASCADE"))
        conn.commit()


# ---------------------------------------------------------------------------
# HTTP client wired to the test database
# ---------------------------------------------------------------------------

@pytest.fixture()
def client():
    """
    Returns a FastAPI TestClient that uses the test database.

    Each individual HTTP request inside a test gets its own SQLAlchemy session,
    matching the production behaviour of get_db().
    """
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# Convenience fixtures – pre-created rows you can use directly in tests
# ---------------------------------------------------------------------------

@pytest.fixture()
def book(client):
    """A persisted book with 3 copies available."""
    res = client.post(
        "/books",
        json={
            "title": "The Great Gatsby",
            "author": "F. Scott Fitzgerald",
            "total_copies": 3,
        },
    )
    assert res.status_code == 201, res.text
    return res.json()


@pytest.fixture()
def member(client):
    """A persisted active member."""
    res = client.post(
        "/members",
        json={"name": "Alice Smith", "email": "alice@example.com"},
    )
    assert res.status_code == 201, res.text
    return res.json()
