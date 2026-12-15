import { Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { NotFound } from "./components/Page";
import { Department, Departments } from "./pages/Departments";
import { Document, Documents } from "./pages/Documents";
import { Engagement } from "./pages/Engagement";
import { Engagements } from "./pages/Engagements";
import { Organization } from "./pages/Organization";
import { Overview } from "./pages/Overview";
import { People } from "./pages/People";
import { Person } from "./pages/Person";
import { Search } from "./pages/Search";
import { Simulations } from "./pages/Simulations";
import { System } from "./pages/System";
import { Systems } from "./pages/Systems";
import { Workstream } from "./pages/Workstream";

/** The site map. URLs use the IDs from the data, e.g. /people/EMP-000006 or /engagements/ENG-003. */
export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Overview />} />
        <Route path="people" element={<People />} />
        <Route path="people/:employeeId" element={<Person />} />
        <Route path="organization" element={<Organization />} />
        <Route path="departments" element={<Departments />} />
        <Route path="departments/:departmentId" element={<Department />} />
        <Route path="engagements" element={<Engagements />} />
        <Route path="engagements/:engagementId" element={<Engagement />} />
        <Route path="workstreams/:workstreamId" element={<Workstream />} />
        <Route path="systems" element={<Systems />} />
        <Route path="systems/:systemId" element={<System />} />
        <Route path="documents" element={<Documents />} />
        <Route path="documents/:engagementId" element={<Document />} />
        <Route path="simulations" element={<Simulations />} />
        <Route path="search" element={<Search />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
