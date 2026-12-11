"use client";

import { FormEvent, useState } from "react";
import { CheckSquare, Folder, Layers, LogOut, Plus } from "lucide-react";

import type { TaskListItem, User } from "@/lib/types";

interface SidebarProps {
  user: User;
  lists: TaskListItem[];
  selectedListId: number | null;
  onSelectList: (listId: number | null) => void;
  onCreateList: (name: string) => Promise<void>;
  onLogout: () => void;
}

export function Sidebar({
  user,
  lists,
  selectedListId,
  onSelectList,
  onCreateList,
  onLogout,
}: SidebarProps) {
  const [newListName, setNewListName] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed || isCreating) return;

    setIsCreating(true);
    try {
      await onCreateList(trimmed);
      setNewListName("");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <aside className="flex w-full flex-col border-b border-slate-200 bg-white md:min-h-screen md:w-72 md:border-b-0 md:border-r">
      <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <CheckSquare className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-bold text-slate-900">Task Tracker</h1>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-4" aria-label="Task lists">
        <button
          type="button"
          onClick={() => onSelectList(null)}
          className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
            selectedListId === null
              ? "bg-indigo-50 text-indigo-700"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Layers className="h-4 w-4 shrink-0" />
          <span>All Lists</span>
        </button>

        <div className="pt-3">
          <p className="px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            My Lists
          </p>
          <div className="space-y-1">
            {lists.map((list) => (
              <button
                key={list.id}
                type="button"
                onClick={() => onSelectList(list.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                  selectedListId === list.id
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Folder className="h-4 w-4 shrink-0" />
                <span className="truncate">{list.name}</span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="pt-4">
          <label htmlFor="new-list-name" className="sr-only">
            New list name
          </label>
          <div className="flex gap-2">
            <input
              id="new-list-name"
              type="text"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="New list..."
              maxLength={120}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <button
              type="submit"
              disabled={isCreating || !newListName.trim()}
              aria-label="Create list"
              className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-2.5 py-1.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </form>
      </nav>

      <div className="border-t border-slate-200 p-4">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
