# Neighborhood Library Service

A full-stack library management app built with **FastAPI** (Python), **PostgreSQL**, and **Next.js**.

## Quick Start (Docker)

**Prerequisites:** Docker and Docker Compose installed.

```bash
# From the project root
docker compose up --build
```

| Service  | URL |
|----------|-----|
| Frontend | http://localhost:3000 |
| API docs | http://localhost:8000/docs |
| PostgreSQL | localhost:5432 |

The database schema is applied automatically on first run via `backend/migrations/init.sql`.

---

## Project Structure

```
book_project/
├── backend/
│   ├── app/
│   │   ├── main.py        # FastAPI app entry point
│   │   ├── database.py    # SQLAlchemy session
│   │   ├── models.py      # ORM models
│   │   ├── schemas.py     # Pydantic schemas
│   │   └── routers/
│   │       ├── books.py
│   │       ├── members.py
│   │       └── loans.py
│   ├── migrations/
│   │   └── init.sql
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/              # Next.js 14 app
│   ├── app/
│   │   ├── page.tsx       # Dashboard
│   │   ├── books/
│   │   ├── members/
│   │   └── loans/
│   ├── components/
│   ├── lib/api.ts         # Typed API client
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## Manual Setup (without Docker)

### Database

```bash
psql -U postgres -c "CREATE DATABASE library;"
psql -U postgres -d library -f backend/migrations/init.sql
```

### Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt

export DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/library"
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev
```

---

## API Endpoints

### Books
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/books` | List all books (`?search=` to filter) |
| `POST` | `/books` | Create a book |
| `GET` | `/books/{id}` | Get a book by ID |
| `PUT` | `/books/{id}` | Update a book |
| `DELETE` | `/books/{id}` | Delete a book (fails if active loans exist) |

### Members
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/members` | List all members |
| `POST` | `/members` | Create a member |
| `GET` | `/members/{id}` | Get a member by ID |
| `PUT` | `/members/{id}` | Update a member |

### Loans
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/loans` | Borrow a book |
| `PUT` | `/loans/{id}/return` | Return a book |
| `GET` | `/loans` | List loans (`?status=active\|returned`, `?member_id=`) |
| `GET` | `/members/{id}/loans` | All loans for a member |

---

## Sample PowerShell Commands

```powershell
$BASE = "http://localhost:8000"

# Create a book
Invoke-RestMethod -Method POST -Uri "$BASE/books" `
  -ContentType "application/json" `
  -Body '{"title":"The Hobbit","author":"J.R.R. Tolkien","total_copies":3}'

# Create a member
Invoke-RestMethod -Method POST -Uri "$BASE/members" `
  -ContentType "application/json" `
  -Body '{"name":"Alice Smith","email":"alice@example.com","phone":"555-0100"}'

# Borrow a book (replace UUIDs)
Invoke-RestMethod -Method POST -Uri "$BASE/loans" `
  -ContentType "application/json" `
  -Body '{"book_id":"<BOOK_UUID>","member_id":"<MEMBER_UUID>"}'

# Return a book (replace UUID)
Invoke-RestMethod -Method PUT -Uri "$BASE/loans/<LOAN_UUID>/return"

# List active loans
Invoke-RestMethod -Uri "$BASE/loans?status=active"

# List all books a member has borrowed
Invoke-RestMethod -Uri "$BASE/members/<MEMBER_UUID>/loans"
```

---

## Testing

### Backend (pytest)

```powershell
# 1. Install test dependencies (from backend/)
pip install -r requirements-dev.txt

# 2. Start Postgres
docker compose up -d postgres

# 3. Create the test database (one-time setup)
#    Find your container ID with: docker ps
docker exec <postgres-container-id> psql -U library_user -d library -c "CREATE DATABASE library_test;"

# 4. Run tests
cd backend
pytest -v
```

> The default `TEST_DATABASE_URL` is already set to `postgresql://library_user:library_pass@localhost:5432/library_test`
> in `tests/conftest.py`. Override it with the environment variable if your setup differs:
> ```powershell
> $env:TEST_DATABASE_URL = "postgresql://library_user:library_pass@localhost:5432/library_test"
> ```

### Frontend (Jest + React Testing Library)

```powershell
# From frontend/
npm install
npm test                  # run all tests once
npm run test:watch        # re-run on file change
npm run test:coverage     # generate coverage report
```

---

## Error Handling

| Scenario | HTTP Status |
|----------|-------------|
| No copies available to borrow | 409 Conflict |
| Book already returned | 400 Bad Request |
| Entity not found | 404 Not Found |
| Duplicate email | 409 Conflict |
| Validation failure | 422 Unprocessable Entity |
| Delete book with active loans | 409 Conflict |

