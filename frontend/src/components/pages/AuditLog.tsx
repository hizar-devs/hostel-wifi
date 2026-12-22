"use client";

import { Card, DataTable, EmptyState, ErrorBox, formatDateTime, Loading, PageHeader } from "@/components/ui/kit";
import { useApi } from "@/lib/useApi";

interface Entry { id: number; actorType: string; actorId: number | null; action: string; entityType: string; entityId: string | null; createdAt: string }

export function AuditLog() {
  const { data, loading, error, reload } = useApi<Entry[]>("/audit-logs?limit=200");
  return (
    <div className="space-y-6">
      <PageHeader title="Audit log" subtitle="Who signed in, changed or recorded what. Passwords and secrets are never logged. Administrators only." />
      <Card>
        {error ? <ErrorBox message={error} onRetry={reload} /> : loading && !data ? <Loading /> : !data?.length ? <EmptyState title="Nothing recorded yet." /> : (
          <DataTable rows={data} rowKey={(r) => String(r.id)} columns={[
            { header: "When", render: (r) => formatDateTime(r.createdAt) },
            { header: "Who", render: (r) => `${r.actorType}${r.actorId ? ` #${r.actorId}` : ""}` },
            { header: "Action", render: (r) => r.action.replaceAll("_", " ") },
            { header: "Item", render: (r) => `${r.entityType}${r.entityId ? ` · ${r.entityId}` : ""}` },
          ]} />
        )}
      </Card>
    </div>
  );
}
