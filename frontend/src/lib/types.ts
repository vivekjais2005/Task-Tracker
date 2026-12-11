export type PriorityLevel = "Low" | "Medium" | "High";
export type TaskStatusFilter = "all" | "active" | "completed";
export type TaskSortBy = "created_at" | "due_date" | "priority";
export type SortOrder = "asc" | "desc";

export interface User {
  id: number;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface TaskListItem {
  id: number;
  name: string;
  user_id: number;
  created_at: string;
}

export interface Task {
  id: number;
  title: string;
  is_done: boolean;
  due_date: string | null;
  priority: PriorityLevel;
  list_id: number;
  user_id: number;
  created_at: string;
}

export interface PaginatedTasksResponse {
  items: Task[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TaskQueryParams {
  list_id?: number | null;
  status?: TaskStatusFilter;
  search?: string;
  sort_by?: TaskSortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface TaskCreateInput {
  title: string;
  list_id: number;
  due_date?: string | null;
  priority?: PriorityLevel;
}

export interface TaskUpdateInput {
  title?: string;
  is_done?: boolean;
  due_date?: string | null;
  priority?: PriorityLevel;
}
