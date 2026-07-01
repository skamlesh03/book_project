"""
Tests for the /members API endpoints.

What is covered
---------------
POST  /members       – create a member (email uniqueness, validation)
GET   /members       – list all members (sorted by name)
GET   /members/{id}  – fetch a single member
PUT   /members/{id}  – update name, email, phone, address, is_active

Run:
    pytest tests/test_members.py -v
"""


# ── POST /members ─────────────────────────────────────────────────────────────

class TestCreateMember:
    def test_returns_201_with_all_fields(self, client):
        res = client.post(
            "/members",
            json={"name": "Bob Jones", "email": "bob@example.com"},
        )
        assert res.status_code == 201
        data = res.json()
        assert data["name"] == "Bob Jones"
        assert data["email"] == "bob@example.com"
        assert "id" in data

    def test_new_member_is_active_by_default(self, client):
        res = client.post(
            "/members",
            json={"name": "Carol", "email": "carol@example.com"},
        )
        assert res.json()["is_active"] is True

    def test_optional_phone_and_address_are_stored(self, client):
        res = client.post(
            "/members",
            json={
                "name": "Dave",
                "email": "dave@example.com",
                "phone": "555-0100",
                "address": "42 Wallaby Way",
            },
        )
        assert res.status_code == 201
        data = res.json()
        assert data["phone"] == "555-0100"
        assert data["address"] == "42 Wallaby Way"

    def test_duplicate_email_returns_409(self, client):
        client.post("/members", json={"name": "First", "email": "dupe@example.com"})
        res = client.post("/members", json={"name": "Second", "email": "dupe@example.com"})
        assert res.status_code == 409

    def test_invalid_email_format_returns_422(self, client):
        res = client.post("/members", json={"name": "Eve", "email": "not-an-email"})
        assert res.status_code == 422

    def test_missing_name_returns_422(self, client):
        res = client.post("/members", json={"email": "valid@example.com"})
        assert res.status_code == 422

    def test_missing_email_returns_422(self, client):
        res = client.post("/members", json={"name": "Frank"})
        assert res.status_code == 422


# ── GET /members ──────────────────────────────────────────────────────────────

class TestListMembers:
    def test_empty_database_returns_empty_list(self, client):
        assert client.get("/members").json() == []

    def test_returns_all_members(self, client):
        client.post("/members", json={"name": "Alice", "email": "a@x.com"})
        client.post("/members", json={"name": "Bob", "email": "b@x.com"})
        assert len(client.get("/members").json()) == 2

    def test_results_are_sorted_alphabetically_by_name(self, client):
        client.post("/members", json={"name": "Zelda", "email": "z@x.com"})
        client.post("/members", json={"name": "Aaron", "email": "a@x.com"})
        names = [m["name"] for m in client.get("/members").json()]
        assert names == sorted(names)


# ── GET /members/{id} ─────────────────────────────────────────────────────────

class TestGetMember:
    def test_returns_correct_member(self, client, member):
        res = client.get(f"/members/{member['id']}")
        assert res.status_code == 200
        assert res.json()["id"] == member["id"]
        assert res.json()["email"] == member["email"]

    def test_nonexistent_id_returns_404(self, client):
        res = client.get("/members/00000000-0000-0000-0000-000000000000")
        assert res.status_code == 404


# ── PUT /members/{id} ─────────────────────────────────────────────────────────

class TestUpdateMember:
    def test_update_name(self, client, member):
        res = client.put(f"/members/{member['id']}", json={"name": "Alice Updated"})
        assert res.status_code == 200
        assert res.json()["name"] == "Alice Updated"

    def test_deactivate_member(self, client, member):
        res = client.put(f"/members/{member['id']}", json={"is_active": False})
        assert res.status_code == 200
        assert res.json()["is_active"] is False

    def test_reactivate_member(self, client, member):
        client.put(f"/members/{member['id']}", json={"is_active": False})
        res = client.put(f"/members/{member['id']}", json={"is_active": True})
        assert res.json()["is_active"] is True

    def test_setting_same_email_is_allowed(self, client, member):
        """Updating your own email to the same value must not raise a conflict."""
        res = client.put(f"/members/{member['id']}", json={"email": member["email"]})
        assert res.status_code == 200

    def test_taking_another_members_email_returns_409(self, client, member):
        other = client.post(
            "/members",
            json={"name": "Other", "email": "other@example.com"},
        ).json()
        res = client.put(f"/members/{member['id']}", json={"email": other["email"]})
        assert res.status_code == 409

    def test_nonexistent_id_returns_404(self, client):
        res = client.put(
            "/members/00000000-0000-0000-0000-000000000000",
            json={"name": "Ghost"},
        )
        assert res.status_code == 404
