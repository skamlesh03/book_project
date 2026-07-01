"""
Tests for the /loans API endpoints.

What is covered
---------------
POST /loans                   – borrow a book (availability, member status)
PUT  /loans/{id}/return       – return a book (double-return guard)
GET  /loans                   – list loans with ?status= and ?member_id= filters
GET  /members/{id}/loans      – all loans for a specific member

Run:
    pytest tests/test_loans.py -v
"""
from datetime import date, timedelta


# ── POST /loans ───────────────────────────────────────────────────────────────

class TestBorrowBook:
    def test_returns_201_with_loan_data(self, client, book, member):
        res = client.post(
            "/loans",
            json={"book_id": book["id"], "member_id": member["id"]},
        )
        assert res.status_code == 201
        data = res.json()
        assert data["book_id"] == book["id"]
        assert data["member_id"] == member["id"]
        assert data["returned_at"] is None

    def test_due_date_is_14_days_from_today(self, client, book, member):
        res = client.post(
            "/loans",
            json={"book_id": book["id"], "member_id": member["id"]},
        )
        expected = (date.today() + timedelta(days=14)).isoformat()
        assert res.json()["due_date"] == expected

    def test_response_includes_nested_book_and_member(self, client, book, member):
        """The loan response embeds full book and member objects."""
        res = client.post(
            "/loans",
            json={"book_id": book["id"], "member_id": member["id"]},
        )
        data = res.json()
        assert data["book"]["title"] == book["title"]
        assert data["member"]["name"] == member["name"]

    def test_borrow_decrements_available_copies(self, client, book, member):
        before = client.get(f"/books/{book['id']}").json()["available_copies"]
        client.post("/loans", json={"book_id": book["id"], "member_id": member["id"]})
        after = client.get(f"/books/{book['id']}").json()["available_copies"]
        assert after == before - 1

    def test_borrowing_last_copy_leaves_zero_available(self, client, member):
        single = client.post(
            "/books",
            json={"title": "Rare Book", "author": "Author", "total_copies": 1},
        ).json()
        client.post("/loans", json={"book_id": single["id"], "member_id": member["id"]})
        assert client.get(f"/books/{single['id']}").json()["available_copies"] == 0

    def test_borrowing_unavailable_book_returns_409(self, client, member):
        """Once all copies are on loan, the next borrow attempt is rejected."""
        single = client.post(
            "/books",
            json={"title": "Only One", "author": "Author", "total_copies": 1},
        ).json()
        other = client.post(
            "/members",
            json={"name": "Other", "email": "other@x.com"},
        ).json()
        client.post("/loans", json={"book_id": single["id"], "member_id": other["id"]})

        res = client.post("/loans", json={"book_id": single["id"], "member_id": member["id"]})
        assert res.status_code == 409

    def test_nonexistent_book_returns_404(self, client, member):
        res = client.post(
            "/loans",
            json={
                "book_id": "00000000-0000-0000-0000-000000000000",
                "member_id": member["id"],
            },
        )
        assert res.status_code == 404

    def test_nonexistent_member_returns_404(self, client, book):
        res = client.post(
            "/loans",
            json={
                "book_id": book["id"],
                "member_id": "00000000-0000-0000-0000-000000000000",
            },
        )
        assert res.status_code == 404

    def test_inactive_member_cannot_borrow(self, client, book, member):
        """Borrowing is blocked when the member account is deactivated."""
        client.put(f"/members/{member['id']}", json={"is_active": False})
        res = client.post(
            "/loans",
            json={"book_id": book["id"], "member_id": member["id"]},
        )
        assert res.status_code == 400


# ── PUT /loans/{id}/return ────────────────────────────────────────────────────

class TestReturnBook:
    def _borrow(self, client, book, member):
        return client.post(
            "/loans",
            json={"book_id": book["id"], "member_id": member["id"]},
        ).json()

    def test_return_sets_returned_at_timestamp(self, client, book, member):
        loan = self._borrow(client, book, member)
        res = client.put(f"/loans/{loan['id']}/return")
        assert res.status_code == 200
        assert res.json()["returned_at"] is not None

    def test_return_increments_available_copies(self, client, book, member):
        loan = self._borrow(client, book, member)
        before = client.get(f"/books/{book['id']}").json()["available_copies"]
        client.put(f"/loans/{loan['id']}/return")
        after = client.get(f"/books/{book['id']}").json()["available_copies"]
        assert after == before + 1

    def test_returning_already_returned_book_returns_400(self, client, book, member):
        loan = self._borrow(client, book, member)
        client.put(f"/loans/{loan['id']}/return")          # first return – OK
        res = client.put(f"/loans/{loan['id']}/return")    # second return – error
        assert res.status_code == 400

    def test_nonexistent_loan_returns_404(self, client):
        res = client.put("/loans/00000000-0000-0000-0000-000000000000/return")
        assert res.status_code == 404


# ── GET /loans ────────────────────────────────────────────────────────────────

class TestListLoans:
    def _borrow(self, client, book_id, member_id):
        return client.post(
            "/loans",
            json={"book_id": book_id, "member_id": member_id},
        ).json()

    def test_empty_returns_empty_list(self, client):
        assert client.get("/loans").json() == []

    def test_returns_all_loans(self, client, book, member):
        self._borrow(client, book["id"], member["id"])
        assert len(client.get("/loans").json()) == 1

    def test_filter_active_returns_only_unreturned_loans(self, client, book, member):
        active_loan = self._borrow(client, book["id"], member["id"])

        # Create a second book and member so we can have a returned loan
        book2 = client.post(
            "/books",
            json={"title": "B2", "author": "A2", "total_copies": 1},
        ).json()
        member2 = client.post(
            "/members",
            json={"name": "Bob", "email": "bob@x.com"},
        ).json()
        returned_loan = self._borrow(client, book2["id"], member2["id"])
        client.put(f"/loans/{returned_loan['id']}/return")

        active = client.get("/loans?status=active").json()
        assert len(active) == 1
        assert active[0]["id"] == active_loan["id"]

    def test_filter_returned_returns_only_returned_loans(self, client, book, member):
        loan = self._borrow(client, book["id"], member["id"])
        client.put(f"/loans/{loan['id']}/return")

        returned = client.get("/loans?status=returned").json()
        assert len(returned) == 1
        assert returned[0]["returned_at"] is not None

    def test_filter_by_member_id(self, client, book, member):
        other_member = client.post(
            "/members",
            json={"name": "Other", "email": "other@x.com"},
        ).json()
        book2 = client.post(
            "/books",
            json={"title": "B2", "author": "A2", "total_copies": 1},
        ).json()
        self._borrow(client, book["id"], member["id"])
        self._borrow(client, book2["id"], other_member["id"])

        result = client.get(f"/loans?member_id={member['id']}").json()
        assert len(result) == 1
        assert result[0]["member_id"] == member["id"]


# ── GET /members/{id}/loans ───────────────────────────────────────────────────

class TestMemberLoans:
    def test_returns_all_loans_for_member(self, client, book, member):
        client.post("/loans", json={"book_id": book["id"], "member_id": member["id"]})
        res = client.get(f"/members/{member['id']}/loans")
        assert res.status_code == 200
        loans = res.json()
        assert len(loans) == 1
        assert loans[0]["member_id"] == member["id"]

    def test_does_not_include_other_members_loans(self, client, book, member):
        other = client.post(
            "/members",
            json={"name": "Other", "email": "other@x.com"},
        ).json()
        book2 = client.post(
            "/books",
            json={"title": "B2", "author": "A2", "total_copies": 1},
        ).json()
        # Both members borrow one book each
        client.post("/loans", json={"book_id": book["id"], "member_id": member["id"]})
        client.post("/loans", json={"book_id": book2["id"], "member_id": other["id"]})

        result = client.get(f"/members/{member['id']}/loans").json()
        assert len(result) == 1
        assert result[0]["member_id"] == member["id"]

    def test_nonexistent_member_returns_404(self, client):
        res = client.get("/members/00000000-0000-0000-0000-000000000000/loans")
        assert res.status_code == 404
