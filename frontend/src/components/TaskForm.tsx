"use client";

import { FormEvent, useEffect, useState } from "react";
import { Plus } from "lucide-react";

import type { PriorityLevel, TaskCreateInput, TaskListItem } from "@/lib/types";

interface TaskFormProps {
  lists: TaskListItem[];
  selectedListId: number | null;
  onCreateTask: (payload: TaskCreateInput) => Promise<void>;
}

export function TaskForm({ lists, selectedListId, onCreateTask }: TaskFormProps) {
  const [title, setTitle] = useState("");
  const [targetListId, setTargetListId] = useState<number>(selectedListId ?? lists[0]?.id ?? 0);
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<PriorityLevel>("Medium");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (selectedListId !== null) {
      setTargetListId(selectedListId);
    } else if (lists.length > 0 && !lists.some((l) => l.id === targetListId)) {
      setTargetListId(lists[0].id);
    }
  }, [selectedListId, lists, targetListId]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || !targetListId || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onCreateTask({
        title: trimmed,
        list_id: targetListId,
        due_date: dueDate || null,
        priority,
      });
      setTitle("");
      setDueDate("");
      setPriority("Medium");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (lists.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
        Create a list in the sidebar before adding tasks.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a new task..."
          maxLength={500}
          aria-label="Task title"
          className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={targetListId}
            onChange={(e) => setTargetListId(Number(e.target.value))}
            aria-label="Target list"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {lists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label="Due date"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as PriorityLevel)}
            aria-label="Priority"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>

          <button
            type="submit"
            disabled={isSubmitting || !title.trim() || !targetListId}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </form>
  );
}
