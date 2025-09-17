from modules.authentication.types import AccessTokenErrorCode
from modules.comment.types import CommentErrorCode
from tests.modules.comment.base_test_comment import BaseTestComment


class TestCommentApi(BaseTestComment):

    def test_create_comment_success(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        data = {"content": self.DEFAULT_COMMENT_CONTENT}

        response = self.make_authenticated_request("POST", account.id, task.id, token, data=data)

        assert response.status_code == 201
        assert response.json is not None
        self.assert_comment_response(
            response.json,
            content=self.DEFAULT_COMMENT_CONTENT,
            account_id=account.id,
            task_id=task.id,
        )

    def test_create_comment_missing_content(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        data = {}

        response = self.make_authenticated_request("POST", account.id, task.id, token, data=data)

        assert response.status_code == 400
        assert "Content is required" in response.json.get("message")

    def test_create_comment_no_auth(self) -> None:
        account, _ = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)

        response = self.make_unauthenticated_request("POST", account.id, task.id, data={"content": "hello"})

        assert response.status_code == 401
        assert response.json.get("code") == AccessTokenErrorCode.AUTHORIZATION_HEADER_NOT_FOUND

    def test_get_all_comments_empty(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)

        response = self.make_authenticated_request("GET", account.id, task.id, token)

        assert response.status_code == 200
        assert response.json.get("total_count") == 0
        assert len(response.json.get("items", [])) == 0

    def test_get_all_comments_with_comments(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        self.create_test_comment(account_id=account.id, task_id=task.id, content="c1")
        self.create_test_comment(account_id=account.id, task_id=task.id, content="c2")
        self.create_test_comment(account_id=account.id, task_id=task.id, content="c3")

        response = self.make_authenticated_request("GET", account.id, task.id, token)

        assert response.status_code == 200
        assert response.json.get("total_count") == 3
        assert len(response.json.get("items", [])) == 3
        assert response.json["items"][0]["content"] == "c3"
        assert response.json["items"][1]["content"] == "c2"
        assert response.json["items"][2]["content"] == "c1"

    def test_get_specific_comment_success(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        created = self.create_test_comment(account_id=account.id, task_id=task.id)

        response = self.make_authenticated_request("GET", account.id, task.id, token, comment_id=created.id)

        assert response.status_code == 200
        self.assert_comment_response(response.json, expected_comment=created)

    def test_get_specific_comment_not_found(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        non_existent_comment_id = "507f1f77bcf86cd799439011"

        response = self.make_authenticated_request(
            "GET", account.id, task.id, token, comment_id=non_existent_comment_id
        )

        assert response.status_code == 404
        assert response.json.get("code") == CommentErrorCode.NOT_FOUND

    def test_update_comment_success(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        created = self.create_test_comment(account_id=account.id, task_id=task.id)

        response = self.make_authenticated_request(
            "PATCH", account.id, task.id, token, comment_id=created.id, data={"content": "Updated"}
        )

        assert response.status_code == 200
        self.assert_comment_response(response.json, id=created.id, content="Updated", account_id=account.id)

    def test_update_comment_missing_content(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        created = self.create_test_comment(account_id=account.id, task_id=task.id)

        response = self.make_authenticated_request("PATCH", account.id, task.id, token, comment_id=created.id, data={})

        assert response.status_code == 400

    def test_delete_comment_success(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        created = self.create_test_comment(account_id=account.id, task_id=task.id)

        delete_response = self.make_authenticated_request("DELETE", account.id, task.id, token, comment_id=created.id)

        assert delete_response.status_code == 204
        assert delete_response.data == b""

        get_response = self.make_authenticated_request("GET", account.id, task.id, token, comment_id=created.id)
        assert get_response.status_code == 404

    def test_comment_isolation_between_accounts(self) -> None:
        account1, token1 = self.create_account_and_get_token("user1@example.com", "password1")
        account2, token2 = self.create_account_and_get_token("user2@example.com", "password2")

        task1 = self.create_test_task(account_id=account1.id, title="A1", description="D1")
        create_response = self.make_authenticated_request(
            "POST", account1.id, task1.id, token1, data={"content": "c1"}
        )
        comment_id = create_response.json.get("id")

        get_response = self.make_authenticated_request("GET", account1.id, task1.id, token2, comment_id=comment_id)
        patch_response = self.make_authenticated_request(
            "PATCH", account1.id, task1.id, token2, comment_id=comment_id, data={"content": "hack"}
        )
        delete_response = self.make_authenticated_request("DELETE", account1.id, task1.id, token2, comment_id=comment_id)

        assert get_response.status_code == 401
        assert patch_response.status_code == 401
        assert delete_response.status_code == 401


