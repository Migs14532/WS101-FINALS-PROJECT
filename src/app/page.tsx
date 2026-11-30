import Link from "next/link";

import { EmptyState } from "@/components/EmptyState";
import { OverviewCard } from "@/components/OverviewCard";
import { PageHeader } from "@/components/PageHeader";
import {
  ArrowRightIcon,
  ClockIcon,
  NotesIcon,
  ProjectsIcon,
  SubjectsIcon,
  TasksIcon,
} from "@/components/icons";

const workspaces = [
  {
    key: "subjects",
    label: "Subjects",
    href: "/subjects",
    hint: "Organize classes and course work.",
    icon: <SubjectsIcon className="h-5 w-5" />,
  },
  {
    key: "projects",
    label: "Projects",
    href: "/projects",
    hint: "Group related work into projects.",
    icon: <ProjectsIcon className="h-5 w-5" />,
  },
  {
    key: "tasks",
    label: "Tasks",
    href: "/tasks",
    hint: "Track what needs to get done.",
    icon: <TasksIcon className="h-5 w-5" />,
  },
  {
    key: "notes",
    label: "Notes",
    href: "/notes",
    hint: "Keep ideas and references nearby.",
    icon: <NotesIcon className="h-5 w-5" />,
  },
] as const;

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Welcome to TaskFlow"
        description="A focused workspace for planning school subjects, projects, tasks, and notes in one place."
      />

      <div className="mb-8 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-800">
        <strong className="font-semibold">UI shell stage.</strong> The values
        below are placeholders. No live database counts or activity are shown.
      </div>

      <section aria-labelledby="overview-heading">
        <h2
          id="overview-heading"
          className="mb-4 text-lg font-semibold text-slate-900"
        >
          Workspace overview
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {workspaces.map((workspace) => (
            <OverviewCard
              key={workspace.key}
              title={workspace.label}
              hint={workspace.hint}
              icon={workspace.icon}
              href={workspace.href}
              linkLabel={`Open ${workspace.label}`}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="quick-actions-heading" className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="quick-actions-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Quick navigation
          </h2>
          <p className="text-xs text-slate-500">Choose a workspace to explore</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {workspaces.map((workspace) => (
            <Link
              key={workspace.key}
              href={workspace.href}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:border-blue-200 hover:bg-blue-50/40"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                  {workspace.icon}
                </span>
                <span className="truncate text-sm font-semibold text-slate-800">
                  {workspace.label}
                </span>
              </span>
              <ArrowRightIcon className="h-4 w-4 shrink-0 text-slate-400" />
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="activity-heading" className="mt-8">
        <div className="mb-4">
          <h2
            id="activity-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Recent activity
          </h2>
        </div>
        <EmptyState
          icon={<ClockIcon className="h-6 w-6" />}
          title="No recent activity yet"
          description="Activity will appear here once records are connected. This shell does not use sample or live data."
        />
      </section>
    </>
  );
}
