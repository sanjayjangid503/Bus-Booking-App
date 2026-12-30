
"use client";

import { useState } from "react";
import { Button } from "@/components/Shared/UI/Button";
import { adminAccount, type SessionRecord } from "@/features/auth/admin-auth";
import { useQuery } from "@/shared/utils/hooks";
import { ConfirmAction, Panel, QueryFeedback } from "@/components/Shared/Workspace/Shared";
import { AdminTable } from "@/components/Shared/Workspace/AdminTable";

const time = (value: string) => new Date(value).toLocaleString();

export function AdminSessions() {
  const sessions = useQuery("admin-sessions", adminAccount.sessions);
  const [selected, setSelected] = useState<SessionRecord | null>(null);
  return (
    <Panel>
      <h2 className="mb-4 font-bold">Active sessions</h2>
      <QueryFeedback loading={sessions.loading} error={sessions.error} retry={sessions.refetch} />
      {!sessions.loading && !sessions.error && (
        sessions.data?.length ? (
          <AdminTable label="Active sessions" columns={["Signed in", "Expires", "Action"]}>
            {sessions.data.map(session => (
              <tr key={session.id}>
                <td>{time(session.createdAt)}</td><td>{time(session.expiresAt)}</td>
                <td>{session.current ? "Current session" : (
                  <Button variant="secondary" size="sm" onClick={() => setSelected(session)}>Revoke</Button>
                )}</td>
              </tr>
            ))}
          </AdminTable>
        ) : <p className="text-sm text-muted">No active sessions.</p>
      )}
      {selected && (
        <ConfirmAction title="Revoke this session?" description="This signs out the other session immediately."
          action={() => adminAccount.revokeSession(selected.id)} done={sessions.refetch} onClose={() => setSelected(null)} />
      )}
    </Panel>
  );
}
