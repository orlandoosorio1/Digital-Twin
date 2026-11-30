import { Suspense } from "react";
import { FirmPerson } from "@/features/firm/Profile";

export const metadata = {title:"Employee profile"};
export default async function Page({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  return <Suspense fallback={<main className="portal-page" id="portal-main"><h1>Employee profile</h1></main>}><FirmPerson id={id}/></Suspense>;
}
