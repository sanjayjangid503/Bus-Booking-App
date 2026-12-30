import {PolicyEditor} from "@/components/SuperAdmin/Settings/PolicyEditor";
import AccountSettings from "@/components/Shared/Workspace/Account/Settings";
export default function Settings(){return <div className="space-y-6"><section><h2 className="mb-3 text-xl font-bold">Global registration settings</h2><PolicyEditor/></section><AccountSettings/></div>;}
