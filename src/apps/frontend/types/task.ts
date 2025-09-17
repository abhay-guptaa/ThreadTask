import { JsonObject } from 'frontend/types/common-types';

export class Task {
  id: string;
  accountId: string;
  title: string;
  description: string;

  constructor(json: JsonObject) {
    this.id = json.id as string;
    this.accountId = json.account_id as string;
    this.title = json.title as string;
    this.description = json.description as string;
  }
}

export class Comment {
  id: string;
  accountId: string;
  taskId: string;
  content: string;

  constructor(json: JsonObject) {
    this.id = json.id as string;
    this.accountId = json.account_id as string;
    this.taskId = json.task_id as string;
    this.content = json.content as string;
  }
}


