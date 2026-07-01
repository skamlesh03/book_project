"""
Tests for the /books API endpoints.

What is covered
---------------
POST   /books            – create a book
GET    /books            – list books, with optional ?search= filter
GET    /books/{id}       – fetch a single book
PUT    /books/{id}       – update a book (including copy adjustments)
DELETE /books/{id}       – delete a book (blocked if active loans exist)

Run these tests from the backend/ directory:
    pytest tests/test_books.py -v
"""


# ── POST /books ───────────────────────────────────────────────────────────────

class TestCreateBook:
    def test_returns_201_with_all_fields(self, client):
        res = client.post(
            "/books",
            json={"title": "Dune", "author": "Frank Herbert", "total_copies": 4},
        )
        assert res.status_code == 201
        data = res.json()
        assert data["title"] == "Dune"
        assert data["author"] == "Frank Herbert"
        assert data["total_copies"] == 4
        assert "id" in data
        assert "created_at" in data

    def test_available_copies_equals_total_on_creation(self, client):
        """When a book is first added, every copy is available."""
        res = client.post("/books", json={"title": "X", "author": "Y", "total_copies": 5})
        data = res.json()
        assert data["available_copies"] == data["total_copies"]

    def test_total_copies_defaults_to_one(self, client):
        res = client.post("/books", json={"title": "Solo", "author": "Author"})
        assert res.status_code == 201
        assert res.json()["total_copies"] == 1

    def test_optional_isbn_and_year_are_stored(self, client):
        res = client.post(
            "/books",
            json={
                "title": "1984",
                "author": "George Orwell",
                "isbn": "978-0451524935",
                "published_year": 1949,
            },
        )
        assert res.status_code == 201
        data = res.json()
        assert data["isbn"] == "978-0451524935"
        assert data["published_year"] == 1949

    def test_missing_title_returns_422(self, client):
        res = client.post("/books", json={"author": "No Title"})
        assert res.status_code == 422

    def test_missing_author_returns_422(self, client):
        res = client.post("/books", json={"title": "No Author"})
        assert res.status_code == 422

    def test_zero_copies_returns_422(self, client):
        res = client.post("/books", json={"title": "X", "author": "Y", "total_copies": 0})
        assert res.status_code == 422

    def test_negative_copies_returns_422(self, client):
        res = client.post("/books", json={"title": "X", "author": "Y", "total_copies": -1})
        assert res.status_code == 422


# ── GET /books ────────────────────────────────────────────────────────────────

class TestListBooks:
    def test_empty_database_returns_empty_list(self, client):
        assert client.get("/books").json() == []

    def test_returns_all_books(self, client):
        client.post("/books", json={"title": "A", "author": "Auth1"})
        client.post("/books", json={"title": "B", "author": "Auth2"})
        assert len(client.get("/books").json()) == 2

    def test_results_are_sorted_alphabetically_by_title(self, client):
        client.post("/books", json={"title": "Zebra", "author": "Z"})
        client.post("/books", json={"title": "Apple", "author": "A"})
        titles = [b["title"] for b in client.get("/books").json()]
        assert titles == sorted(titles)

    def test_search_matches_title_substring(self, client):
        client.post("/books", json={"title": "The Hobbit", "author": "Tolkien"})
        client.post("/books", json={"title": "Dune", "author": "Herbert"})
        results = client.get("/books?search=hobbit").json()
        assert len(results) == 1
        assert results[0]["title"] == "The Hobbit"

    def test_search_matches_author_substring(self, client):
        client.post("/books", json={"title": "The Hobbit", "author": "J.R.R. Tolkien"})
        client.post("/books", json={"title": "Dune", "author": "Frank Herbert"})
        results = client.get("/books?search=tolkien").json()
        assert len(results) == 1
        assert results[0]["author"] == "J.R.R. Tolkien"

    def test_search_is_case_insensitive(self, client):
        client.post("/books", json={"title": "The Hobbit", "author": "Tolkien"})
        assert len(client.get("/books?search=HOBBIT").json()) == 1
        assert len(client.get("/books?search=hobbit").json()) == 1

    def test_search_with_no_match_returns_empty_list(self, client):
        client.post("/books", json={"title": "Dune", "author": "Herbert"})
        assert client.get("/books?search=zzznomatch").json() == []


# ── GET /books/{id} ───────────────────────────────────────────────────────────

class TestGetBook:
    def test_returns_correct_book(self, client, book):
        res = client.get(f"/books/{book['id']}")
        assert res.status_code == 200
        assert res.json()["id"] == book["id"]
        assert res.json()["title"] == book["title"]

    def test_nonexistent_id_returns_404(self, client):
        res = client.get("/books/00000000-0000-0000-0000-000000000000")
        assert res.status_code == 404


# ── PUT /books/{id} ───────────────────────────────────────────────────────────

class TestUpdateBook:
    def test_update_title(self, client, book):
        res = client.put(f"/books/{book['id']}", json={"title": "New Title"})
        assert res.status_code == 200
        assert res.json()["title"] == "New Title"

    def test_increase_total_copies_raises_available_by_same_delta(self, client, book):
        """book has total=3, available=3.  Raise to 5 → available becomes 5."""
        res = client.put(f"/books/{book['id']}", json={"total_copies": 5})
        assert res.status_code == 200
        assert res.json()["total_copies"] == 5
        assert res.json()["available_copies"] == 5

    def test_reduce_copies_below_loaned_count_returns_400(self, client, book):
        """Cannot reduce total_copies below the number of copies currently on loan."""
        # Borrow all 3 copies using 3 different members
        for i in range(3):
            m = client.post(
                "/members",
                json={"name": f"Borrower {i}", "email": f"b{i}@example.com"},
            ).json()
            client.post("/loans", json={"book_id": book["id"], "member_id": m["id"]})

        # 3 copies on loan, 0 available — reducing total to 2 is impossible
        res = client.put(f"/books/{book['id']}", json={"total_copies": 2})
        assert res.status_code == 400

    def test_nonexistent_id_returns_404(self, client):
        res = client.put(
            "/books/00000000-0000-0000-0000-000000000000",
            json={"title": "Ghost"},
        )
        assert res.status_code == 404


# ── DELETE /books/{id} ────────────────────────────────────────────────────────

class TestDeleteBook:
    def test_delete_returns_204_no_body(self, client, book):
        res = client.delete(f"/books/{book['id']}")
        assert res.status_code == 204

    def test_book_is_gone_after_deletion(self, client, book):
        client.delete(f"/books/{book['id']}")
        assert client.get(f"/books/{book['id']}").status_code == 404

    def test_nonexistent_id_returns_404(self, client):
        res = client.delete("/books/00000000-0000-0000-0000-000000000000")
        assert res.status_code == 404

    def test_book_with_active_loan_cannot_be_deleted(self, client, book, member):
        """A book that has copies currently on loan must not be deleted."""
        client.post("/loans", json={"book_id": book["id"], "member_id": member["id"]})
        res = client.delete(f"/books/{book['id']}")
        assert res.status_code == 409

    def test_book_with_only_returned_loans_can_be_deleted(self, client, book, member):
        """Once all loans are returned, the book can be deleted."""
        loan = client.post(
            "/loans", json={"book_id": book["id"], "member_id": member["id"]}
        ).json()
        client.put(f"/loans/{loan['id']}/return")
        res = client.delete(f"/books/{book['id']}")
        assert res.status_code == 204
