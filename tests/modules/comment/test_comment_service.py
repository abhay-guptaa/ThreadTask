from datetime import datetime

from modules.application.common.types import PaginationParams
from modules.comment.comment_service import CommentService
from modules.comment.errors import CommentNotFoundError
from modules.comment.types import (
    CommentErrorCode,
    CreateCommentParams,
    DeleteCommentParams,
    GetCommentParams,
    GetPaginatedCommentsParams,
    UpdateCommentParams,
)
from tests.modules.comment.base_test_comment import BaseTestComment


class TestCommentService(BaseTestComment):
    def setUp(self) -> None:
        self.account = self.create_test_account()
        self.task = self.create_test_task(account_id=self.account.id)

    def test_create_comment(self) -> None:
        params = CreateCommentParams(account_id=self.account.id, task_id=self.task.id, content="hello")
        comment = CommentService.create_comment(params=params)
        assert comment.account_id == self.account.id
        assert comment.task_id == self.task.id
        assert comment.content == "hello"

    def test_get_comment(self) -> None:
        created = self.create_test_comment(account_id=self.account.id, task_id=self.task.id, content="hello")
        get_params = GetCommentParams(
            account_id=self.account.id, task_id=self.task.id, comment_id=created.id
        )
        comment = CommentService.get_comment(params=get_params)
        assert comment.id == created.id
        assert comment.account_id == self.account.id
        assert comment.task_id == self.task.id
        assert comment.content == "hello"

    def test_get_comment_not_found(self) -> None:
        get_params = GetCommentParams(
            account_id=self.account.id, task_id=self.task.id, comment_id="507f1f77bcf86cd799439011"
        )
        try:
            CommentService.get_comment(params=get_params)
            assert False, "Expected CommentNotFoundError"
        except CommentNotFoundError as e:
            assert e.code == CommentErrorCode.NOT_FOUND

    def test_get_paginated_comments(self) -> None:
        self.create_test_comment(account_id=self.account.id, task_id=self.task.id, content="a")
        self.create_test_comment(account_id=self.account.id, task_id=self.task.id, content="b")
        self.create_test_comment(account_id=self.account.id, task_id=self.task.id, content="c")
        pagination_params = PaginationParams(page=1, size=2, offset=0)
        params = GetPaginatedCommentsParams(
            account_id=self.account.id, task_id=self.task.id, pagination_params=pagination_params
        )
        result = CommentService.get_paginated_comments(params=params)
        assert len(result.items) == 2
        assert result.total_count == 3
        assert result.total_pages == 2

    def test_update_comment(self) -> None:
        created = self.create_test_comment(account_id=self.account.id, task_id=self.task.id, content="a")
        params = UpdateCommentParams(
            account_id=self.account.id, task_id=self.task.id, comment_id=created.id, content="updated"
        )
        updated = CommentService.update_comment(params=params)
        assert updated.id == created.id
        assert updated.content == "updated"

    def test_update_comment_not_found(self) -> None:
        params = UpdateCommentParams(
            account_id=self.account.id, task_id=self.task.id, comment_id="507f1f77bcf86cd799439011", content="x"
        )
        try:
            CommentService.update_comment(params=params)
            assert False, "Expected CommentNotFoundError"
        except CommentNotFoundError as e:
            assert e.code == CommentErrorCode.NOT_FOUND

    def test_delete_comment(self) -> None:
        created = self.create_test_comment(account_id=self.account.id, task_id=self.task.id, content="a")
        params = DeleteCommentParams(
            account_id=self.account.id, task_id=self.task.id, comment_id=created.id
        )
        deletion = CommentService.delete_comment(params=params)
        assert deletion.comment_id == created.id
        assert deletion.success is True
        assert isinstance(deletion.deleted_at, datetime)
        get_params = GetCommentParams(
            account_id=self.account.id, task_id=self.task.id, comment_id=created.id
        )
        try:
            CommentService.get_comment(params=get_params)
            assert False, "Expected CommentNotFoundError"
        except CommentNotFoundError:
            pass


