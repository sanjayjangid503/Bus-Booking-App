
import { Heading } from "@/components/Shared/Workspace/Shared";
import { UserDirectory } from "@/components/Admin/Users/UserDirectory";

export default function UsersPage() {
  return (
    <>
      <Heading title="Users" description="Manage account access and view customer booking history." />
      <UserDirectory />
    </>
  );
}
