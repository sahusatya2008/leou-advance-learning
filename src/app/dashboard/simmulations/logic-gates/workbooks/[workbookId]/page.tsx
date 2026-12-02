import { WorkbookWorkspace } from "@/components/student/simmulations/WorkbookWorkspace";
import { requireRole } from "@/lib/panels";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Logic Gate Workbook · Leou",
  description: "Build and save your own logic gate circuits.",
};

export default async function WorkbookPage({
  params,
}: {
  params: Promise<{ workbookId: string }>;
}) {
  await requireRole("STUDENT");
  const { workbookId } = await params;
  return <WorkbookWorkspace workbookId={workbookId} />;
}
