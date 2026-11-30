import type { ReactNode } from "react";

import { PlusIcon } from "./icons";

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        {icon}
      </span>
      <h2 className="mt-4 text-base font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
        {description}
      </p>
      {actionLabel && (
        <>
          <button
            type="button"
            aria-disabled="true"
            title="Available in a later stage"
            className="mt-6 inline-flex cursor-not-allowed items-center gap-2 rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <PlusIcon className="h-4 w-4" />
            {actionLabel}
          </button>
          <span className="mt-3 text-xs text-slate-500">
            Available in a later stage
          </span>
        </>
      )}
    </div>
  );
}
