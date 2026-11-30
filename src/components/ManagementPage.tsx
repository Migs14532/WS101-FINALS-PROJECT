import type { ReactNode } from "react";

import { EmptyState } from "./EmptyState";
import { PageHeader } from "./PageHeader";

export function ManagementPage({
  title,
  description,
  addLabel,
  icon,
  emptyTitle,
  emptyDescription,
}: {
  title: string;
  description: string;
  addLabel: string;
  icon: ReactNode;
  emptyTitle: string;
  emptyDescription: string;
}) {
  return (
    <>
      <PageHeader
        eyebrow="Manage"
        title={title}
        description={description}
      />
      <EmptyState
        icon={icon}
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={addLabel}
      />
    </>
  );
}
