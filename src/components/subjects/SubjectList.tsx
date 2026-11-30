"use client";

import {
  PencilIcon,
  RefreshIcon,
  SubjectsIcon,
  TrashIcon,
} from "@/components/icons";
import type { Subject } from "@/lib/subjects-api";

export function SubjectList({
  subjects,
  loaded,
  loading,
  busy,
  onEdit,
  onDelete,
  onRefresh,
}: {
  subjects: Subject[];
  loaded: boolean;
  loading: boolean;
  busy: boolean;
  onEdit: (subject: Subject) => void;
  onDelete: (subject: Subject) => void;
  onRefresh: () => void;
}) {
  return (
    <section
      aria-labelledby="subject-list-heading"
      aria-busy={loading}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <h2
            id="subject-list-heading"
            className="text-base font-semibold text-slate-900"
          >
            All subjects
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {loading
              ? "Loading subjects…"
              : !loaded
                ? "Subjects unavailable"
                : subjects.length === 1
                  ? "1 subject"
                  : `${subjects.length} subjects`}
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={busy || loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          <RefreshIcon className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="space-y-3 p-5">
          <div className="h-14 rounded-xl bg-slate-100" />
          <div className="h-14 rounded-xl bg-slate-100" />
          <div className="h-14 rounded-xl bg-slate-100" />
        </div>
      ) : !loaded ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <RefreshIcon className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            Could not load subjects
          </h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
            The subject list could not be loaded. Existing subjects were not
            removed. Try again.
          </p>
          <button
            type="button"
            onClick={onRefresh}
            disabled={busy}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            Retry
          </button>
        </div>
      ) : subjects.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <SubjectsIcon className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            No subjects yet
          </h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
            Use the Add Subject button above to create the first subject.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Subjects</caption>
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Code
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Name
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-3 text-right font-semibold"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {subjects.map((subject) => (
                  <tr key={subject.id}>
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                      {subject.code}
                    </td>
                    <td className="px-5 py-4 text-slate-700">{subject.name}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(subject)}
                          disabled={busy}
                          aria-label={`Edit ${subject.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(subject)}
                          disabled={busy}
                          aria-label={`Delete ${subject.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-slate-200 md:hidden">
            {subjects.map((subject) => (
              <li key={subject.id} className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                  {subject.code}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {subject.name}
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(subject)}
                    disabled={busy}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
                  >
                    <PencilIcon className="h-4 w-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(subject)}
                    disabled={busy}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
                  >
                    <TrashIcon className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
