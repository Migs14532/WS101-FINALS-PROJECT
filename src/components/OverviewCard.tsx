import Link from "next/link";
import type { ReactNode } from "react";

import { ArrowRightIcon } from "./icons";

export function OverviewCard({
  title,
  value = "—",
  hint,
  icon,
  href,
  linkLabel,
}: {
  title: string;
  value?: string;
  hint: string;
  icon: ReactNode;
  href: string;
  linkLabel: string;
}) {
  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p
            className="mt-3 text-3xl font-semibold text-slate-900"
            aria-label={`${title}: no data available yet`}
          >
            {value}
          </p>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          {icon}
        </span>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">{hint}</p>
      <Link
        href={href}
        className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:text-blue-700"
      >
        {linkLabel}
        <ArrowRightIcon className="h-4 w-4" />
      </Link>
    </article>
  );
}
