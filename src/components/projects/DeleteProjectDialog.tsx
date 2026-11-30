"use client";

import { useEffect, useRef } from "react";

import type { Project } from "@/lib/projects-api";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter((element) => element.getAttribute("aria-hidden") !== "true");
}

export function DeleteProjectDialog({
  project,
  subjectLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  project: Project;
  subjectLabel: string;
  busy: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmedRef = useRef(false);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;

    cancelRef.current?.focus();
    if (!dialog) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = getFocusableElements(dialog);
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === dialog)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);

      const addButton = document.getElementById("projects-add-button");
      const preferred = confirmedRef.current ? addButton : previouslyFocused;

      if (preferred?.isConnected) {
        preferred.focus();
      } else if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      } else {
        addButton?.focus();
      }
    };
  }, [onCancel]);

  async function handleConfirmClick() {
    confirmedRef.current = true;

    try {
      await onConfirm();
    } catch {
      confirmedRef.current = false;
      cancelRef.current?.focus();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close delete confirmation"
        onClick={onCancel}
        className="absolute inset-0 bg-slate-900/40"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-project-title"
        aria-describedby="delete-project-description delete-project-warning"
        tabIndex={-1}
        className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl focus:outline-none"
      >
        <h2
          id="delete-project-title"
          className="text-lg font-semibold text-slate-900"
        >
          Delete project
        </h2>
        <p
          id="delete-project-description"
          className="mt-2 text-sm leading-6 text-slate-600"
        >
          Are you sure you want to delete{" "}
          <strong className="font-semibold text-slate-900">{project.name}</strong>{" "}
          for <span className="font-medium">{subjectLabel}</span>?
        </p>

        <div
          id="delete-project-warning"
          className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-800"
        >
          <strong className="font-semibold">Warning:</strong> Deleting this
          project permanently cascades to its associated tasks and linked notes.
          This action cannot be undone.
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmClick}
            disabled={busy}
            className="inline-flex items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-300"
          >
            {busy ? "Deleting…" : "Delete project"}
          </button>
        </div>
        <p className="mt-3 text-xs text-slate-500">Press Escape to cancel.</p>
      </div>
    </div>
  );
}
