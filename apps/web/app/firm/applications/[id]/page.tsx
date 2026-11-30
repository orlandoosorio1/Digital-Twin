import { notFound } from "next/navigation";
import { FirmApplication } from "@/features/firm/Application";

export const metadata = {title:"Application"};
export default async function Page({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  let appId:string;
  try {appId=decodeURIComponent(id);} catch {notFound();}
  return <FirmApplication id={appId}/>;
}
