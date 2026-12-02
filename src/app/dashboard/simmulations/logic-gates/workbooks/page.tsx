import { WorkbookManager } from "@/components/student/simmulations/WorkbookManager";
import { requireRole } from "@/lib/panels";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Logic Gate Workbooks · Leou",
  description: "Create and open your own logic gate circuit workbooks.",
};

export default async function LogicGateWorkbooksPage() {
  await requireRole("STUDENT");
  return <WorkbookManager />;
}
