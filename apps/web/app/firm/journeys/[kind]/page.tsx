import { notFound } from "next/navigation";
import { FirmWorkflow } from "@/features/firm/Journey";

export default async function Page({params}:{params:Promise<{kind:string}>}) {
  const {kind}=await params;
  if (kind!=="onboarding" && kind!=="billing") notFound();
  return <FirmWorkflow kind={kind}/>;
}
