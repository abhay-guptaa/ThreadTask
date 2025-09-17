import APIService from 'frontend/services/api.service';
import { AccessToken, ApiResponse } from 'frontend/types';
import { JsonObject } from 'frontend/types/common-types';
import { Task, Comment } from 'frontend/types/task';

type PaginatedResult<T> = {
  items: T[];
  pagination_params: { page: number; size: number; offset: number };
  total_count: number;
  total_pages: number;
};

export default class TaskService extends APIService {
  getTasks = async (
    token: AccessToken,
    page = 1,
    size = 10,
  ): Promise<ApiResponse<PaginatedResult<Task>>> => {
    const response = await this.apiClient.get<JsonObject>(
      `/accounts/${token.accountId}/tasks?page=${page}&size=${size}`,
      { headers: { Authorization: `Bearer ${token.token}` } },
    );

    const json = response.data as JsonObject;
    const items = (json.items as JsonObject[]).map((i) => new Task(i));
    return new ApiResponse({
      items,
      pagination_params: json.pagination_params as PaginatedResult<Task>['pagination_params'],
      total_count: json.total_count as number,
      total_pages: json.total_pages as number,
    });
  };

  createTask = async (
    token: AccessToken,
    title: string,
    description: string,
  ): Promise<ApiResponse<Task>> => {
    const response = await this.apiClient.post<JsonObject>(
      `/accounts/${token.accountId}/tasks`,
      { title, description },
      { headers: { Authorization: `Bearer ${token.token}` } },
    );
    return new ApiResponse(new Task(response.data));
  };

  updateTask = async (
    token: AccessToken,
    taskId: string,
    title: string,
    description: string,
  ): Promise<ApiResponse<Task>> => {
    const response = await this.apiClient.patch<JsonObject>(
      `/accounts/${token.accountId}/tasks/${taskId}`,
      { title, description },
      { headers: { Authorization: `Bearer ${token.token}` } },
    );
    return new ApiResponse(new Task(response.data));
  };

  deleteTask = async (
    token: AccessToken,
    taskId: string,
  ): Promise<ApiResponse<void>> => {
    await this.apiClient.delete(`/accounts/${token.accountId}/tasks/${taskId}`,
      { headers: { Authorization: `Bearer ${token.token}` } },
    );
    return new ApiResponse<void>();
  };

  // Comments
  getComments = async (
    token: AccessToken,
    taskId: string,
    page = 1,
    size = 10,
  ): Promise<ApiResponse<PaginatedResult<Comment>>> => {
    const response = await this.apiClient.get<JsonObject>(
      `/accounts/${token.accountId}/tasks/${taskId}/comments?page=${page}&size=${size}`,
      { headers: { Authorization: `Bearer ${token.token}` } },
    );
    const json = response.data as JsonObject;
    const items = (json.items as JsonObject[]).map((i) => new Comment(i));
    return new ApiResponse({
      items,
      pagination_params: json.pagination_params as PaginatedResult<Comment>['pagination_params'],
      total_count: json.total_count as number,
      total_pages: json.total_pages as number,
    });
  };

  createComment = async (
    token: AccessToken,
    taskId: string,
    content: string,
  ): Promise<ApiResponse<Comment>> => {
    const response = await this.apiClient.post<JsonObject>(
      `/accounts/${token.accountId}/tasks/${taskId}/comments`,
      { content },
      { headers: { Authorization: `Bearer ${token.token}` } },
    );
    return new ApiResponse(new Comment(response.data));
  };

  updateComment = async (
    token: AccessToken,
    taskId: string,
    commentId: string,
    content: string,
  ): Promise<ApiResponse<Comment>> => {
    const response = await this.apiClient.patch<JsonObject>(
      `/accounts/${token.accountId}/tasks/${taskId}/comments/${commentId}`,
      { content },
      { headers: { Authorization: `Bearer ${token.token}` } },
    );
    return new ApiResponse(new Comment(response.data));
  };

  deleteComment = async (
    token: AccessToken,
    taskId: string,
    commentId: string,
  ): Promise<ApiResponse<void>> => {
    await this.apiClient.delete(`/accounts/${token.accountId}/tasks/${taskId}/comments/${commentId}`,
      { headers: { Authorization: `Bearer ${token.token}` } },
    );
    return new ApiResponse<void>();
  };
}


