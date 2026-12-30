import {PolicyEditor} from "@/components/SuperAdmin/Settings/PolicyEditor";
import {Heading} from "@/components/Shared/Workspace/Shared";
export default function Roles(){return <><Heading title="Roles and permissions" description="Choose the operations available to the Admin role. Assign individual roles in Administrators or Users."/><PolicyEditor permissions/></>;}
