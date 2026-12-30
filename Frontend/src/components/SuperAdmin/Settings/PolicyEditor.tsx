"use client";
import {toast} from "sonner";
import {Panel,QueryFeedback} from "@/components/Shared/Workspace/Shared";
import {AdminForm} from "@/components/Shared/Workspace/Auth/AdminForm";
import {governance} from "@/shared/api/governance";
import {useQuery} from "@/shared/utils/hooks";
interface Policy {available:string[];permissions:string[];acceptRequests:boolean}
export function PolicyEditor({permissions=false}:{permissions?:boolean}){
  const query=useQuery("global-policy",()=>governance<Policy>("/policy"));
  return <Panel><QueryFeedback {...query} retry={query.refetch}/>
    {!query.loading && !query.error && query.data && <AdminForm submitLabel="Save changes" onSubmit={async data=>{
      await governance("/policy","PATCH",permissions?{permissions:data.getAll("permission")}:{acceptRequests:data.has("acceptRequests")});
      toast.success("Policy updated");query.refetch();
    }}>{permissions ? query.data.available.map(key=><label key={key} className="flex items-center gap-2">
      <input type="checkbox" name="permission" value={key} defaultChecked={query.data!.permissions.includes(key)}/>{key.split(".").join(" · ")}</label>)
      : <label className="flex items-center gap-2"><input type="checkbox" name="acceptRequests" defaultChecked={query.data.acceptRequests}/>Accept new admin applications</label>}
    </AdminForm>}</Panel>;
}
