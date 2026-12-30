
import type { ReactNode } from "react";
import { tableClass } from "@/components/Shared/Workspace/Shared";

export function AdminTable({ columns, children, label }: { columns: string[]; children: ReactNode; label: string }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={label}>
      <table className={tableClass}>
        <thead><tr>{columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
