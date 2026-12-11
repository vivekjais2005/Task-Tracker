"use client";

import { FormEvent, useState } from "react";
import { Calendar, Check, Pencil, Trash2, X } from "lucide-react";

import type { PriorityLevel, Task, TaskUpdateInput } from "@/lib/types";

interface TaskItemProps {
  task: Task;
  listName?: string;
  onToggleDone: (task: Task) => Promise<void>;
  onUpdate: (taskId: number, payload: TaskUpdateInput) => Promise<void>;
  onDelete: (taskId: number) => Promise<void>;
}

const PRIORITY_STYLES: Record<PriorityLevel, string> = {
  Low: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Medium: "bg-amber-50 text-amber-700 border-amber-200",
  High: "bg-rose-50 text-rose-700 border-rose-200",
};

function formatDueDate(dueDate: string | null): string | null {
  if (!dueDate) return null;
  const parsed = new Date(`${dueDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dueDate;
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function TaskItem({ task, listName, onToggleDone, onUpdate, onDelete }: TaskItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDueDate, setEditDueDate] = useState(task.due_date ?? "");
  const [editPriority, setEditPriority] = useState<PriorityLevel>(task.priority);
  const [isSaving, setIsSaving] = useState(false);

  function startEditing() {
    setEditTitle(task.title);
    setEditDueDate(task.due_date ?? "");
    setEditPriority(task.priority);
    setIsEditing(true);
  }

  function cancelEditing() {
    setIsEditing(false);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = editTitle.trim();
    if (!trimmed || isSaving) return;

    setIsSaving(true);
    try {
      await onUpdate(task.id, {
        title: trimmed,
        due_date: editDueDate || null,
        priority: editPriority,
      });
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  }

  if (isEditing) {
    return (
      <form
        onSubmit={handleSave}
        className="flex flex-col gap-3 rounded-xl border border-indigo-300 bg-white p-4 shadow-sm"
      >
        <input
          type="text"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          maxLength={500}
          aria-label="Edit task title"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={editDueDate}
              onChange={(e) => setEditDueDate(e.target.value)}
              aria-label="Edit due date"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
            />
            <select
              value={editPriority}
              onChange={(e) => setEditPriority(e.target.value as PriorityLevel)}
              aria-label="Edit priority"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={cancelEditing}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancel</span>
            </button>
            <button
              type="submit"
              disabled={isSaving || !editTitle.trim()}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Save</span>
            </button>
          </div>
        </div>
      </form>
    );
  }

  const formattedDate = formatDueDate(task.due_date);

  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm transition hover:border-slate-300 sm:flex-row sm:items-center">
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={task.is_done}
          onChange={() => onToggleDone(task)}
          className="h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />
        <span
          className={`truncate text-sm font-medium ${
            task.is_done ? "text-slate-400 line-through" : "text-slate-800"
          }`}
        >
          {task.title}
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-2 pl-7 sm:pl-0">
        {formattedDate && (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            <Calendar className="h-3 w-3" />
            {formattedDate}
          </span>
        )}
        <span
          className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${
            PRIORITY_STYLES[task.priority]
          }`}
        >
          {task.priority}
        </span>
        {listName && (
          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
            {listName}
          </span>
        )}
        <button
          type="button"
          onClick={startEditing}
          aria-label={`Edit ${task.title}`}
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(task.id)}
          aria-label={`Delete ${task.title}`}
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
