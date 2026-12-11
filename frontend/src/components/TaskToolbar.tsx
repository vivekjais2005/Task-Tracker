"use client";

import { ArrowDownUp, ChevronLeft, ChevronRight, Search } from "lucide-react";

import type { SortOrder, TaskSortBy, TaskStatusFilter } from "@/lib/types";

interface TaskToolbarProps {
  status: TaskStatusFilter;
  search: string;
  sortBy: TaskSortBy;
  order: SortOrder;
  page: number;
  totalPages: number;
  total: number;
  onStatusChange: (status: TaskStatusFilter) => void;
  onSearchChange: (search: string) => void;
  onSortByChange: (sortBy: TaskSortBy) => void;
  onToggleOrder: () => void;
  onPageChange: (page: number) => void;
}

const STATUS_TABS: { label: string; value: TaskStatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Completed", value: "completed" },
];

export function TaskToolbar({
  status,
  search,
  sortBy,
  order,
  page,
  totalPages,
  total,
  onStatusChange,
  onSearchChange,
  onSortByChange,
  onToggleOrder,
  onPageChange,
}: TaskToolbarProps) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex rounded-lg bg-slate-100 p-1" role="tablist" aria-label="Task status filter">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={status === tab.value}
              onClick={() => onStatusChange(tab.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                status === tab.value
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search tasks..."
              aria-label="Search tasks"
              className="w-full rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => onSortByChange(e.target.value as TaskSortBy)}
              aria-label="Sort by"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="created_at">Sort: Created</option>
              <option value="due_date">Sort: Due Date</option>
              <option value="priority">Sort: Priority</option>
            </select>

            <button
              type="button"
              onClick={onToggleOrder}
              aria-label={`Sort order: ${order === "asc" ? "Ascending" : "Descending"}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <ArrowDownUp className="h-3.5 w-3.5" />
              <span className="uppercase">{order}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>
          {total} {total === 1 ? "task" : "tasks"} total
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Previous</span>
          </button>
          <span className="font-medium text-slate-700">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
