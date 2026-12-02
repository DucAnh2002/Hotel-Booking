import React from "react";
import { Search, Calendar, Bell } from "lucide-react";
import { Button } from "../ui/button";
import type { ButtonVariant, ButtonSize } from "../ui/button";

interface HeaderAction {
  label: string;
  variant: ButtonVariant;
  onClick: () => void;
  size?: ButtonSize;
}

interface HeaderProps {
  title: string;
  actions?: HeaderAction[];
}

export const Header: React.FC<HeaderProps> = ({ title, actions = [] }) => {
  const currentDate = new Date().toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return (
    <header className="flex min-h-16 flex-wrap items-center justify-between gap-4 bg-white px-6 py-3">
      <h1 className="text-xl font-bold text-slate-800">{title}</h1>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-72">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Tìm kiếm..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
          <Calendar size={18} />
          <span>{currentDate}</span>
        </div>

        <button
          type="button"
          className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
        >
          <Bell size={18} />
          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500" />
        </button>

        {actions.map((action) => (
          <Button
            key={action.label}
            variant={action.variant}
            size={action.size ?? "md"}
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        ))}
      </div>
    </header>
  );
};
