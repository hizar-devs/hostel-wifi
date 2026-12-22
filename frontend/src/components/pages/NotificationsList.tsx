"use client";

import { useState } from "react";
import { Badge, Button, Card, EmptyState, ErrorBox, formatDateTime, Loading, PageHeader } from "@/components/ui/kit";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";

interface Item { id: number; title: string; message: string; severity: string; category: string | null; isRead: boolean; createdAt: string }

export function NotificationsList({ base, title }: { base: "/notifications" | "/me/notifications"; title: string }) {
  const { data, loading, error, reload } = useApi<Item[]>(base);
  const [failure, setFailure] = useState<string | null>(null);

  async function markRead(id: number) {
    try {
      await api(`${base}/${id}`, { method: "PATCH", body: { isRead: true } });
      reload();
    } catch {
      setFailure("Could not update the notification.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title={title} subtitle="Announcements, complaint updates and payment reminders." />
      {failure && <ErrorBox message={failure} />}
      <Card>
        {error ? <ErrorBox message={error} onRetry={reload} /> : loading && !data ? <Loading /> : !data?.length ? (
          <EmptyState title="No notifications yet." hint="New announcements and updates will appear here." />
        ) : (
          <ul className="divide-y divide-slate-800">
            {data.map((item) => (
              <li key={item.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={`font-medium ${item.isRead ? "text-slate-300" : "text-white"}`}>{item.title}</p>
                    <Badge value={item.severity} />
                    {item.category && <Badge value={item.category} tone="slate" />}
                    {!item.isRead && <Badge value="New" tone="blue" />}
                  </div>
                  <p className="text-sm text-slate-300">{item.message}</p>
                  <p className="text-xs text-slate-500">{formatDateTime(item.createdAt)}</p>
                </div>
                {!item.isRead && <Button variant="secondary" onClick={() => void markRead(item.id)}>Mark as read</Button>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
