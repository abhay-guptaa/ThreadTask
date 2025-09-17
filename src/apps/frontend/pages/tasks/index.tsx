import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { Task, Comment, AccessToken } from 'frontend/types';
import { useAccountContext } from 'frontend/contexts';
import { TaskService } from 'frontend/services';
import { getAccessTokenFromStorage } from 'frontend/utils/storage-util';

const taskService = new TaskService();

const TasksPage: React.FC = () => {
  const { accountDetails } = useAccountContext();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');

  const token: AccessToken | null = useMemo(() => getAccessTokenFromStorage(), []);

  const loadTasks = async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const resp = await taskService.getTasks(token, 1, 50);
      setTasks(resp.data?.items ?? []);
    } catch (e) {
      toast.error('Failed to load tasks');
    } finally {
      setIsLoading(false);
    }
  };

  const loadComments = async (taskId: string) => {
    if (!token) return;
    try {
      const resp = await taskService.getComments(token, taskId, 1, 50);
      setComments(resp.data?.items ?? []);
    } catch (e) {
      toast.error('Failed to load comments');
    }
  };

  useEffect(() => {
    loadTasks();
  }, [accountDetails?.id]);

  const handleCreateTask = async () => {
    if (!token) return;
    if (!newTaskTitle.trim() || !newTaskDescription.trim()) {
      toast.error('Title and Description are required');
      return;
    }
    try {
      const resp = await taskService.createTask(token, newTaskTitle, newTaskDescription);
      if (resp.data) {
        setTasks((prev) => [resp.data as Task, ...prev]);
        setNewTaskTitle('');
        setNewTaskDescription('');
        toast.success('Task created');
      }
    } catch (e) {
      toast.error('Failed to create task');
    }
  };

  const handleSelectTask = async (task: Task) => {
    setSelectedTask(task);
    setEditTitle(task.title);
    setEditDescription(task.description);
    await loadComments(task.id);
  };

  const handleUpdateTask = async () => {
    if (!token || !selectedTask) return;
    if (!editTitle.trim() || !editDescription.trim()) {
      toast.error('Title and Description are required');
      return;
    }
    try {
      const resp = await taskService.updateTask(token, selectedTask.id, editTitle, editDescription);
      if (resp.data) {
        setTasks((prev) => prev.map((t) => (t.id === selectedTask.id ? (resp.data as Task) : t)));
        setSelectedTask(resp.data as Task);
        toast.success('Task updated');
      }
    } catch (e) {
      toast.error('Failed to update task');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!token) return;
    try {
      await taskService.deleteTask(token, taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      if (selectedTask?.id === taskId) {
        setSelectedTask(null);
        setComments([]);
      }
      toast.success('Task deleted');
    } catch (e) {
      toast.error('Failed to delete task');
    }
  };

  const handleAddComment = async () => {
    if (!token || !selectedTask) return;
    if (!newComment.trim()) {
      toast.error('Comment cannot be empty');
      return;
    }
    try {
      const resp = await taskService.createComment(token, selectedTask.id, newComment.trim());
      if (resp.data) {
        setComments((prev) => [resp.data as Comment, ...prev]);
        setNewComment('');
        toast.success('Comment added');
      }
    } catch (e) {
      toast.error('Failed to add comment');
    }
  };

  const handleUpdateComment = async (comment: Comment, content: string) => {
    if (!token || !selectedTask) return;
    try {
      const resp = await taskService.updateComment(token, selectedTask.id, comment.id, content);
      if (resp.data) {
        setComments((prev) => prev.map((c) => (c.id === comment.id ? (resp.data as Comment) : c)));
        toast.success('Comment updated');
      }
    } catch (e) {
      toast.error('Failed to update comment');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!token || !selectedTask) return;
    try {
      await taskService.deleteComment(token, selectedTask.id, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      toast.success('Comment deleted');
    } catch (e) {
      toast.error('Failed to delete comment');
    }
  };

  return (
    <div className="p-6">
      <h1 className="mb-4 text-2xl font-semibold">Tasks</h1>
      <div className="mb-6 flex flex-col gap-3 rounded-md bg-white p-4 shadow dark:bg-boxdark">
        <h2 className="text-lg font-semibold">Create Task</h2>
        <input
          className="rounded border border-stroke bg-transparent p-2 outline-none transition focus:border-primary"
          placeholder="Title"
          value={newTaskTitle}
          onChange={(e) => setNewTaskTitle(e.target.value)}
        />
        <textarea
          className="rounded border border-stroke bg-transparent p-2 outline-none transition focus:border-primary"
          placeholder="Description"
          value={newTaskDescription}
          onChange={(e) => setNewTaskDescription(e.target.value)}
        />
        <button
          onClick={handleCreateTask}
          className="w-max rounded bg-primary px-4 py-2 font-medium text-white"
          disabled={isLoading}
        >
          Add Task
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-md bg-white p-4 shadow dark:bg-boxdark">
          <h2 className="mb-3 text-lg font-semibold">Task List</h2>
          <ul className="flex flex-col gap-2">
            {tasks.map((task) => (
              <li key={task.id} className="flex items-center justify-between rounded border p-3">
                <div className="cursor-pointer" onClick={() => handleSelectTask(task)}>
                  <div className="font-medium">{task.title}</div>
                  <div className="text-sm text-bodydark2">{task.description}</div>
                </div>
                <button
                  onClick={() => handleDeleteTask(task.id)}
                  className="rounded bg-red-600 px-3 py-1 text-white"
                >
                  Delete
                </button>
              </li>
            ))}
            {!tasks.length && <div className="text-bodydark2">No tasks</div>}
          </ul>
        </div>

        <div className="rounded-md bg-white p-4 shadow dark:bg-boxdark">
          <h2 className="mb-3 text-lg font-semibold">Task Details</h2>
          {selectedTask ? (
            <div className="flex flex-col gap-3">
              <input
                className="rounded border border-stroke bg-transparent p-2 outline-none transition focus:border-primary"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
              <textarea
                className="rounded border border-stroke bg-transparent p-2 outline-none transition focus:border-primary"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
              />
              <button
                onClick={handleUpdateTask}
                className="w-max rounded bg-primary px-4 py-2 font-medium text-white"
              >
                Save
              </button>

              <div className="mt-4">
                <h3 className="mb-2 font-semibold">Comments</h3>
                <div className="mb-3 flex gap-2">
                  <input
                    className="flex-1 rounded border border-stroke bg-transparent p-2 outline-none transition focus:border-primary"
                    placeholder="Write a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                  />
                  <button
                    onClick={handleAddComment}
                    className="rounded bg-primary px-3 py-2 text-white"
                  >
                    Add
                  </button>
                </div>
                <ul className="flex flex-col gap-2">
                  {comments.map((c) => (
                    <li key={c.id} className="rounded border p-3">
                      <div className="flex items-start justify-between gap-3">
                        <EditableText
                          text={c.content}
                          onSave={(val) => handleUpdateComment(c, val)}
                        />
                        <button
                          onClick={() => handleDeleteComment(c.id)}
                          className="rounded bg-red-600 px-3 py-1 text-white"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                  {!comments.length && <div className="text-bodydark2">No comments</div>}
                </ul>
              </div>
            </div>
          ) : (
            <div className="text-bodydark2">Select a task to edit and view comments</div>
          )}
        </div>
      </div>
    </div>
  );
};

const EditableText: React.FC<{ text: string; onSave: (value: string) => void }> = ({ text, onSave }) => {
  const [value, setValue] = useState(text);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => setValue(text), [text]);

  return (
    <div className="flex flex-1 items-center gap-2">
      {isEditing ? (
        <input
          className="flex-1 rounded border border-stroke bg-transparent p-2 outline-none transition focus:border-primary"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      ) : (
        <div>{value}</div>
      )}
      {isEditing ? (
        <button
          onClick={() => {
            onSave(value);
            setIsEditing(false);
          }}
          className="rounded bg-primary px-3 py-1 text-white"
        >
          Save
        </button>
      ) : (
        <button onClick={() => setIsEditing(true)} className="rounded bg-gray-200 px-3 py-1 dark:bg-meta-4">
          Edit
        </button>
      )}
    </div>
  );
};

export default TasksPage;


