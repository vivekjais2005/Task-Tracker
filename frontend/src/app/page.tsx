"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Sidebar } from "@/components/Sidebar";
import { TaskForm } from "@/components/TaskForm";
import { TaskList } from "@/components/TaskList";
import { TaskToolbar } from "@/components/TaskToolbar";
import { ApiError, api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import type {
  SortOrder,
  Task,
  TaskCreateInput,
  TaskListItem,
  TaskSortBy,
  TaskStatusFilter,
  TaskUpdateInput,
  User,
} from "@/lib/types";

const PAGE_SIZE = 10;

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [lists, setLists] = useState<TaskListItem[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedListId, setSelectedListId] = useState<number | null>(null);

  const [statusFilter, setStatusFilter] = useState<TaskStatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState<TaskSortBy>("created_at");
  const [order, setOrder] = useState<SortOrder>("desc");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [isInitializing, setIsInitializing] = useState(true);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAuthError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        clearToken();
        router.replace("/login");
        return true;
      }
      return false;
    },
    [router]
  );

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchTasks = useCallback(async () => {
    setIsLoadingTasks(true);
    try {
      const res = await api.getTasks({
        list_id: selectedListId,
        status: statusFilter,
        search: debouncedSearch,
        sort_by: sortBy,
        order,
        page,
        page_size: PAGE_SIZE,
      });
      setTasks(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err instanceof Error ? err.message : "Failed to load tasks");
      }
    } finally {
      setIsLoadingTasks(false);
    }
  }, [selectedListId, statusFilter, debouncedSearch, sortBy, order, page, handleAuthError]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    let cancelled = false;

    async function init() {
      try {
        const [me, userLists] = await Promise.all([api.me(), api.getLists()]);
        if (cancelled) return;
        setUser(me);
        setLists(userLists);
      } catch (err) {
        if (!cancelled && !handleAuthError(err)) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard");
        }
      } finally {
        if (!cancelled) {
          setIsInitializing(false);
        }
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [router, handleAuthError]);

  useEffect(() => {
    if (!isInitializing && user) {
      fetchTasks();
    }
  }, [isInitializing, user, fetchTasks]);

  function handleSelectList(listId: number | null) {
    setError(null);
    setSelectedListId(listId);
    setPage(1);
  }

  async function handleCreateList(name: string) {
    setError(null);
    try {
      const created = await api.createList(name);
      setLists((prev) => [...prev, created]);
      setSelectedListId(created.id);
      setPage(1);
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err instanceof Error ? err.message : "Failed to create list");
      }
    }
  }

  async function handleCreateTask(payload: TaskCreateInput) {
    setError(null);
    try {
      await api.createTask(payload);
      if (page !== 1) {
        setPage(1);
      } else {
        await fetchTasks();
      }
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err instanceof Error ? err.message : "Failed to create task");
      }
    }
  }

  async function handleToggleDone(task: Task) {
    setError(null);
    try {
      await api.updateTask(task.id, { is_done: !task.is_done });
      await fetchTasks();
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err instanceof Error ? err.message : "Failed to update task");
      }
    }
  }

  async function handleUpdateTask(taskId: number, payload: TaskUpdateInput) {
    setError(null);
    try {
      await api.updateTask(taskId, payload);
      await fetchTasks();
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err instanceof Error ? err.message : "Failed to update task");
      }
    }
  }

  async function handleDeleteTask(taskId: number) {
    setError(null);
    try {
      await api.deleteTask(taskId);
      if (tasks.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await fetchTasks();
      }
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err instanceof Error ? err.message : "Failed to delete task");
      }
    }
  }

  function handleLogout() {
    clearToken();
    router.replace("/login");
  }

  if (isInitializing || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
      </div>
    );
  }

  const activeListName =
    selectedListId === null
      ? "All Lists"
      : lists.find((l) => l.id === selectedListId)?.name ?? "Tasks";

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 md:flex-row">
      <Sidebar
        user={user}
        lists={lists}
        selectedListId={selectedListId}
        onSelectList={handleSelectList}
        onCreateList={handleCreateList}
        onLogout={handleLogout}
      />

      <main className="flex-1 p-6 md:p-10">
        <div className="mx-auto max-w-4xl space-y-6">
          <header className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">{activeListName}</h2>
              <p className="text-sm text-slate-500">
                Manage your tasks, due dates, and priorities
              </p>
            </div>
          </header>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <TaskForm
            lists={lists}
            selectedListId={selectedListId}
            onCreateTask={handleCreateTask}
          />

          <TaskToolbar
            status={statusFilter}
            search={searchInput}
            sortBy={sortBy}
            order={order}
            page={page}
            totalPages={totalPages}
            total={total}
            onStatusChange={(next) => {
              setStatusFilter(next);
              setPage(1);
            }}
            onSearchChange={setSearchInput}
            onSortByChange={(next) => {
              setSortBy(next);
              setPage(1);
            }}
            onToggleOrder={() => {
              setOrder((prev) => (prev === "asc" ? "desc" : "asc"));
              setPage(1);
            }}
            onPageChange={setPage}
          />

          <TaskList
            tasks={tasks}
            lists={lists}
            selectedListId={selectedListId}
            isLoading={isLoadingTasks}
            onToggleDone={handleToggleDone}
            onUpdate={handleUpdateTask}
            onDelete={handleDeleteTask}
          />
        </div>
      </main>
    </div>
  );
}
