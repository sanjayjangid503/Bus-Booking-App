"use client";
import {useState} from "react";
import {toast} from "sonner";
import {Heading,Panel,Pager,QueryFeedback} from "@/components/Shared/Workspace/Shared";
import {AdminForm,formText} from "@/components/Shared/Workspace/Auth/AdminForm";
import {AdminTable} from "@/components/Shared/Workspace/AdminTable";
import {Input,Select} from "@/components/Shared/UI/Field";
import {PasswordInput} from "@/components/Shared/Auth/PasswordInput";
import {Button} from "@/components/Shared/UI/Button";
import {Modal} from "@/components/Shared/UI/Modal";
import {useQuery} from "@/shared/utils/hooks";
import {governance} from "@/shared/api/governance";
import type {AdminUser,Listing} from "@/shared/api/admin";
import {Applications} from "@/components/SuperAdmin/Accounts/Applications";

type Account = AdminUser & {accountStatus?:string};
const statusOf=(user:Account)=>user.isBlocked ? (user.accountStatus==="SUSPENDED" ? "SUSPENDED":"INACTIVE") : "ACTIVE";

export function Directory({admins=false}:{admins?:boolean}) {
  const [search,setSearch]=useState("");
  const [page,setPage]=useState(1);
  const [editing,setEditing]=useState<Account|null>(null);
  const [creating,setCreating]=useState(false);
  const params=new URLSearchParams({role:admins?"ADMIN":"USER",q:search,page:String(page)});
  const path="/accounts?"+params;
  const query=useQuery(path,()=>governance<Listing<Account>>(path));
  function saved(){setEditing(null);setCreating(false);query.refetch();toast.success("Account saved");}
  return <div className="space-y-5">
    <Heading title={admins?"Administrators":"Users"} description="Search accounts and manage their access."
      action={admins && <Button onClick={()=>setCreating(true)}>Create admin</Button>}/>
    <Panel>
      <Input label="Search accounts" placeholder="Name or email" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/>
      <QueryFeedback {...query} retry={query.refetch}/>
      {!query.loading && !query.error && <>
        <AdminTable columns={["Name","Email","Status","Action"]} label="Accounts">
          {query.data?.items.map(user=><tr key={user._id}><td>{user.name}</td><td>{user.email}</td><td>{statusOf(user)}</td>
            <td><Button size="sm" variant="secondary" onClick={()=>setEditing(user)}>Manage</Button></td></tr>)}
        </AdminTable>
        {!query.data?.items.length && <p className="p-4 text-muted">No matching accounts.</p>}
        <Pager pagination={query.data?.pagination} onChange={setPage}/>
      </>}
    </Panel>
    {admins && <Applications/>}
    {creating && <Modal open onClose={()=>setCreating(false)} title="Create administrator">
      <AdminForm submitLabel="Create administrator" onSubmit={async data=>{
        await governance("/admins","POST",Object.fromEntries(data));saved();
      }}><Input name="name" label="Name" required/><Input name="email" label="Email" type="email" required/>
        <PasswordInput name="password" label="Password" minLength={12} autoComplete="new-password" required/></AdminForm>
    </Modal>}
    {editing && <Modal open onClose={()=>setEditing(null)} title={"Manage "+editing.name}>
      <AdminForm submitLabel="Save access" onSubmit={async data=>{
        await governance("/accounts/"+editing._id,"PATCH",{role:formText(data,"role"),status:formText(data,"status")});saved();
      }}><Select label="Role" name="role" defaultValue={editing.role}><option value="USER">User</option><option value="ADMIN">Admin</option></Select>
        <Select name="status" label="Account status" defaultValue={statusOf(editing)}>
          <option value="ACTIVE">Active</option><option value="INACTIVE">Deactivated</option><option value="SUSPENDED">Suspended</option>
        </Select></AdminForm>
    </Modal>}
  </div>;
}
