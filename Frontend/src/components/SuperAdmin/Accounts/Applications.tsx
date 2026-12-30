"use client";
import {useState} from "react";
import {Panel,Pager,QueryFeedback,ConfirmAction} from "@/components/Shared/Workspace/Shared";
import {Button} from "@/components/Shared/UI/Button";
import {Input} from "@/components/Shared/UI/Field";
import {governance} from "@/shared/api/governance";
import {useQuery} from "@/shared/utils/hooks";
import type {Listing} from "@/shared/api/admin";
type Application={_id:string;name:string;email:string};
export function Applications(){
  const [page,setPage]=useState(1);
  const [review,setReview]=useState<{request:Application;decision:string}|null>(null);
  const [invite,setInvite]=useState<{email:string;token:string}|null>(null);
  const path="/requests?page="+page;
  const query=useQuery(path,()=>governance<Listing<Application>>(path));
  return <Panel><h2 className="mb-4 font-bold">Pending admin applications</h2>
    <QueryFeedback {...query} retry={query.refetch}/>
    {!query.loading && !query.error && <>{query.data?.items.map(r=><div key={r._id} className="flex flex-wrap items-center gap-3 border-b border-border py-3">
      <span className="flex-1">{r.name} · {r.email}</span>{["APPROVED","REJECTED"].map(d=><Button key={d} size="sm" variant="secondary" onClick={()=>setReview({request:r,decision:d})}>{d==="APPROVED"?"Approve":"Reject"}</Button>)}</div>)}
      {!query.data?.items.length && <p className="text-sm text-muted">No pending applications.</p>}<Pager pagination={query.data?.pagination} onChange={setPage}/></>}
    {review && <ConfirmAction title={review.decision==="APPROVED"?"Approve application?":"Reject application?"} description={review.request.email}
      action={async()=>{const result=await governance<{email:string;token?:string}>("/requests/"+review.request._id,"POST",{decision:review.decision});
        if(result.token)setInvite({email:result.email,token:result.token});}} done={query.refetch} onClose={()=>setReview(null)}/>}
    {invite && <div className="mt-4"><Input label={"Share this invitation privately with "+invite.email} readOnly value={invite.token}/><p className="text-sm">Use at /admin/register within 24 hours.</p></div>}
  </Panel>;
}
