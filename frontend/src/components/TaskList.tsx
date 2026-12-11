"use client";

import { CheckCircle2, Loader2 } from "lucide-react";

import type { Task, TaskListItem, TaskUpdateInput } from "@/lib/types";
import { TaskItem } from "./TaskItem";

interface TaskListProps {
  tasks: Task[];
  lists: TaskListItem[];
  selectedListId: number | null;
  isLoading: boolean;
  onToggleDone: (task: Task) => Promise<void>;
  onUpdate: (taskId: number, payload: TaskUpdateInput) => Promise<void>;
  onDelete: (taskId: number) => Promise<void>;
}

export function TaskList({
  tasks,
  lists,
  selectedListId,
  isLoading,
  onToggleDone,
  onUpdate,
  onDelete,
}: TaskListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-12 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
        <span className="text-sm">Loading tasks...</span>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
        <CheckCircle2 className="mb-3 h-10 w-10 text-slate-300" />
        <p className="text-sm font-medium text-slate-700">No tasks found</p>
        <p className="mt-1 text-xs text-slate-500">
          Try adjusting your filters or add a new task above.
        </p>
      </div>
    );
  }

  const listMap = new Map(lists.map((l) => [l.id, l.name]));

  if (selectedListId === null) {
    const grouped = new Map<number, Task[]>();
    for (const task of tasks) {
      const existing = grouped.get(task.list_id) ?? [];
      existing.push(task);
      grouped.set(task.list_id, existing);
    }

    return (
      <div className="space-y-6">
        {Array.from(grouped.entries()).map(([listId, groupTasks]) => (
          <section key={listId} className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {listMap.get(listId) ?? "List"} ({groupTasks.length})
            </h3>
            <div className="space-y-2">
              {groupTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggleDone={onToggleDone}
                  onUpdate={onUpdate}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          onToggleDone={onToggleDone}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
