"use client";
import {useState} from "react";
import {Heading,Panel,Pager,QueryFeedback} from "@/components/Shared/Workspace/Shared";
import {AdminTable} from "@/components/Shared/Workspace/AdminTable";
import {useQuery} from "@/shared/utils/hooks";
import {governance} from "@/shared/api/governance";
import type {Listing} from "@/shared/api/admin";
type Entry={_id:string;createdAt:string;actor:string;action:string;result:number|null};
export default function AuditLogs(){
  const [page,setPage]=useState(1);
  const path="/audit-logs?page="+page;
  const query=useQuery(path,()=>governance<Listing<Entry>>(path));
  return <><Heading title="Audit logs" description="Administrative changes and their HTTP outcomes."/><Panel>
    <QueryFeedback {...query} retry={query.refetch}/>
    {!query.loading && !query.error && <><AdminTable label="Audit records" columns={["Time","Administrator","Operation","Outcome"]}>
      {query.data?.items.map(e=><tr key={e._id}><td>{new Date(e.createdAt).toLocaleString()}</td><td>{e.actor}</td><td>{e.action}</td><td>{e.result??"Pending"}</td></tr>)}
    </AdminTable>{!query.data?.items.length && <p className="p-4">No activity recorded.</p>}<Pager pagination={query.data?.pagination} onChange={setPage}/></>}
  </Panel></>;
}
