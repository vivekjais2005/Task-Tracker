import { clearToken, getToken } from "./auth";
import type {
  AuthResponse,
  PaginatedTasksResponse,
  Task,
  TaskCreateInput,
  TaskListItem,
  TaskQueryParams,
  TaskUpdateInput,
  User,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401) {
      clearToken();
    }
    const detail =
      typeof data === "object" && data !== null && "detail" in data
        ? String((data as { detail: unknown }).detail)
        : `Request failed with status ${response.status}`;
    throw new ApiError(detail, response.status);
  }

  return data as T;
}

export const api = {
  signup(email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  login(email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  me(): Promise<User> {
    return request<User>("/auth/me");
  },

  getLists(): Promise<TaskListItem[]> {
    return request<TaskListItem[]>("/lists");
  },

  createList(name: string): Promise<TaskListItem> {
    return request<TaskListItem>("/lists", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  },

  getTasks(params: TaskQueryParams = {}): Promise<PaginatedTasksResponse> {
    const searchParams = new URLSearchParams();
    if (params.list_id !== undefined && params.list_id !== null) {
      searchParams.set("list_id", String(params.list_id));
    }
    if (params.status) {
      searchParams.set("status", params.status);
    }
    if (params.search && params.search.trim()) {
      searchParams.set("search", params.search.trim());
    }
    if (params.sort_by) {
      searchParams.set("sort_by", params.sort_by);
    }
    if (params.order) {
      searchParams.set("order", params.order);
    }
    if (params.page) {
      searchParams.set("page", String(params.page));
    }
    if (params.page_size) {
      searchParams.set("page_size", String(params.page_size));
    }

    const qs = searchParams.toString();
    return request<PaginatedTasksResponse>(`/tasks${qs ? `?${qs}` : ""}`);
  },

  createTask(payload: TaskCreateInput): Promise<Task> {
    return request<Task>("/tasks", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateTask(taskId: number, payload: TaskUpdateInput): Promise<Task> {
    return request<Task>(`/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteTask(taskId: number): Promise<void> {
    return request<void>(`/tasks/${taskId}`, {
      method: "DELETE",
    });
  },
};
