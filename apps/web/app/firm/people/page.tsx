import { Suspense } from "react";
import { FirmDirectory } from "@/features/firm/Directory";

export const metadata = {title:"Workforce"};
export default function Page() {return <Suspense fallback={<main className="portal-page" id="portal-main"><h1>Workforce</h1></main>}><FirmDirectory/></Suspense>;}
