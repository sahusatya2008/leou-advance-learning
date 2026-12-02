import { LogicGateLab } from "@/components/student/simmulations/LogicGateLab";
import { requireRole } from "@/lib/panels";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Logic Gates Lab · Leou",
  description: "Build, run and understand logic gate circuits in an animated 3D lab.",
};

export default async function LogicGatesPage() {
  // The dashboard layout already requires a STUDENT session. Calling it here as
  // well keeps this route correct if the layout is ever reorganised. This page
  // deliberately lives outside (guarded) so it needs no plan or onboarding gate.
  await requireRole("STUDENT");

  return <LogicGateLab />;
}
