from fastapi.testclient import TestClient

from tests.conftest import signup_and_get_headers


def test_signup_login_and_me(client: TestClient):
    signup_res = client.post(
        "/auth/signup",
        json={"email": "alice@example.com", "password": "secretpassword"},
    )
    assert signup_res.status_code == 201
    data = signup_res.json()
    assert "access_token" in data
    assert data["user"]["email"] == "alice@example.com"

    # Duplicate email rejected
    dup_res = client.post(
        "/auth/signup",
        json={"email": "alice@example.com", "password": "secretpassword"},
    )
    assert dup_res.status_code == 409

    # Login succeeds
    login_res = client.post(
        "/auth/login",
        json={"email": "alice@example.com", "password": "secretpassword"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    # Wrong password rejected
    bad_login = client.post(
        "/auth/login",
        json={"email": "alice@example.com", "password": "wrongpassword"},
    )
    assert bad_login.status_code == 401

    # Protected /auth/me requires valid bearer token
    assert client.get("/auth/me").status_code == 401
    me_res = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "alice@example.com"


def test_create_lists_and_tasks_and_edit_delete(client: TestClient):
    headers = signup_and_get_headers(client, "bob@example.com")

    # Create a custom list
    list_res = client.post("/lists", json={"name": "Errands"}, headers=headers)
    assert list_res.status_code == 201
    errands_id = list_res.json()["id"]

    lists_res = client.get("/lists", headers=headers)
    assert lists_res.status_code == 200
    assert any(item["name"] == "Errands" for item in lists_res.json())

    # Create task with due_date and priority
    task_res = client.post(
        "/tasks",
        json={
            "title": "Buy groceries",
            "list_id": errands_id,
            "due_date": "2026-12-20",
            "priority": "High",
        },
        headers=headers,
    )
    assert task_res.status_code == 201
    task = task_res.json()
    assert task["title"] == "Buy groceries"
    assert task["due_date"] == "2026-12-20"
    assert task["priority"] == "High"
    assert task["is_done"] is False

    # Edit title, due_date, priority, and toggle is_done
    patch_res = client.patch(
        f"/tasks/{task['id']}",
        json={
            "title": "Buy organic groceries",
            "due_date": "2026-12-22",
            "priority": "Low",
            "is_done": True,
        },
        headers=headers,
    )
    assert patch_res.status_code == 200
    updated = patch_res.json()
    assert updated["title"] == "Buy organic groceries"
    assert updated["due_date"] == "2026-12-22"
    assert updated["priority"] == "Low"
    assert updated["is_done"] is True

    # Clear due_date explicitly
    clear_date_res = client.patch(
        f"/tasks/{task['id']}",
        json={"due_date": None},
        headers=headers,
    )
    assert clear_date_res.status_code == 200
    assert clear_date_res.json()["due_date"] is None

    # Delete task
    del_res = client.delete(f"/tasks/{task['id']}", headers=headers)
    assert del_res.status_code == 204

    list_tasks = client.get("/tasks", headers=headers).json()
    assert list_tasks["total"] == 0


def test_cross_user_isolation(client: TestClient):
    headers_a = signup_and_get_headers(client, "usera@example.com")
    headers_b = signup_and_get_headers(client, "userb@example.com")

    list_a = client.post("/lists", json={"name": "A Secret List"}, headers=headers_a).json()
    task_a = client.post(
        "/tasks",
        json={"title": "A Secret Task", "list_id": list_a["id"]},
        headers=headers_a,
    ).json()

    # User B cannot see User A's lists or tasks
    b_lists = client.get("/lists", headers=headers_b).json()
    assert all(l["id"] != list_a["id"] for l in b_lists)

    b_tasks = client.get("/tasks", headers=headers_b).json()
    assert b_tasks["total"] == 0

    # User B cannot query User A's list_id
    assert client.get(f"/tasks?list_id={list_a['id']}", headers=headers_b).status_code == 403

    # User B cannot create a task inside User A's list
    assert (
        client.post(
            "/tasks",
            json={"title": "Hijack", "list_id": list_a["id"]},
            headers=headers_b,
        ).status_code
        == 403
    )

    # User B cannot edit or delete User A's task
    assert (
        client.patch(
            f"/tasks/{task_a['id']}",
            json={"is_done": True},
            headers=headers_b,
        ).status_code
        == 403
    )
    assert client.delete(f"/tasks/{task_a['id']}", headers=headers_b).status_code == 403


def test_filtering_search_sorting_and_pagination(client: TestClient):
    headers = signup_and_get_headers(client, "filter@example.com")
    lists = client.get("/lists", headers=headers).json()
    list_id = lists[0]["id"]

    # Create 5 tasks with varied priorities, due dates, and completion states
    specs = [
        {"title": "Alpha report", "priority": "Low", "due_date": "2026-12-30", "done": False},
        {"title": "Beta deployment", "priority": "High", "due_date": "2026-12-15", "done": True},
        {"title": "Gamma review", "priority": "Medium", "due_date": "2026-12-20", "done": False},
        {"title": "Delta report", "priority": "High", "due_date": None, "done": False},
        {"title": "Epsilon cleanup", "priority": "Low", "due_date": "2026-12-18", "done": True},
    ]
    for spec in specs:
        res = client.post(
            "/tasks",
            json={
                "title": spec["title"],
                "list_id": list_id,
                "priority": spec["priority"],
                "due_date": spec["due_date"],
            },
            headers=headers,
        )
        assert res.status_code == 201
        if spec["done"]:
            client.patch(
                f"/tasks/{res.json()['id']}",
                json={"is_done": True},
                headers=headers,
            )

    # Status filter: active (3) vs completed (2)
    active = client.get("/tasks?status=active", headers=headers).json()
    assert active["total"] == 3
    assert all(not t["is_done"] for t in active["items"])

    completed = client.get("/tasks?status=completed", headers=headers).json()
    assert completed["total"] == 2
    assert all(t["is_done"] for t in completed["items"])

    # Case-insensitive search
    searched = client.get("/tasks?search=REPORT", headers=headers).json()
    assert searched["total"] == 2
    assert {t["title"] for t in searched["items"]} == {"Alpha report", "Delta report"}

    # Sort by priority desc (High first, Low last)
    prio_desc = client.get("/tasks?sort_by=priority&order=desc", headers=headers).json()
    priorities_desc = [t["priority"] for t in prio_desc["items"]]
    assert priorities_desc[:2] == ["High", "High"]
    assert priorities_desc[-2:] == ["Low", "Low"]

    # Sort by due_date asc (earliest first, nulls last)
    due_asc = client.get("/tasks?sort_by=due_date&order=asc", headers=headers).json()
    due_dates = [t["due_date"] for t in due_asc["items"]]
    assert due_dates == ["2026-12-15", "2026-12-18", "2026-12-20", "2026-12-30", None]

    # Pagination: page_size=2 across 5 items -> 3 pages
    page1 = client.get("/tasks?page=1&page_size=2", headers=headers).json()
    page2 = client.get("/tasks?page=2&page_size=2", headers=headers).json()
    page3 = client.get("/tasks?page=3&page_size=2", headers=headers).json()
    assert page1["total"] == 5
    assert page1["total_pages"] == 3
    assert len(page1["items"]) == 2
    assert len(page2["items"]) == 2
    assert len(page3["items"]) == 1
