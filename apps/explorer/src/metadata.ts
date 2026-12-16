import { company } from "./data/snapshot";
import { formatCount } from "./data/labels";

const firm = "Osorio Consulting Group";
const size = formatCount(company.employed.length);
const landingPages = new Map([
  ["/", `Explore a digital twin of ${firm}, a fictional ${size}-person consulting firm. Follow a contract from its client team to the systems they use.`],
  ["/people", `Browse ${size} current and ${company.leavers.length} former employees of ${firm}, a fictional firm. Filter by department, office or staffing status.`],
  ["/organization", `Trace reporting lines for ${size} people at ${firm}, a fictional firm. Find a manager and see who reports to them.`],
  ["/departments", `Meet the people who lead the ${company.departments.length} client practices and internal departments of ${firm}, a fictional consulting firm.`],
  ["/engagements", `Follow ${company.engagements.length} fictional client engagements at ${firm}, including project teams, delivery milestones and billing.`],
  ["/systems", `Compare owners, annual costs and dependencies across ${company.systems.length} software systems at ${firm}, a fictional consulting firm.`],
  ["/documents", `Read the fictional statements of work for ${firm}. Follow a contract to its client team, milestones and billing records.`],
  ["/simulations", `Preview eight scenarios at ${firm}, a fictional consulting firm, from a sign-in outage to delays in billing.`],
  ["/search", `Search the fictional records of ${firm} by name or ID, including people, clients, workstreams and systems.`],
]);

function record<T>(index: ReadonlyMap<string, T>, id: string) {
  const row = index.get(id);
  if (!row) throw new Error(`Cannot describe missing record ${id}.`);
  return row;
}

/** Static copy comes from the same public records as the page, never from the query. */
function describe(path: string): string {
  const landing = landingPages.get(path);
  if (landing) return landing;
  const [, family, id] = path.split("/");
  if (id) {
    switch (family) {
      case "people": {
        const person = record(company.employeeById, id);
        const department = record(company.departmentById, person.departmentId);
        const role = company.isEmployed(person) ? person.jobTitle : `former ${person.jobTitle}`;
        return `${person.displayName}, ${role} in ${department.name}. A fictional employee record at ${firm}.`;
      }
      case "departments": {
        const department = record(company.departmentById, id);
        const head = record(company.employeeById, department.headEmployeeId);
        return `${head.displayName} leads ${department.name} at ${firm}, a fictional firm. Explore the team and its work.`;
      }
      case "engagements":
      case "documents": {
        const job = record(company.engagementById, id);
        const client = record(company.clientById, job.clientId);
        const subject = family === "documents" ? "Statement of work" : "Engagement and project team";
        return `${subject} for ${job.name} at ${client.name}. A fictional client project of ${firm}.`;
      }
      case "workstreams": {
        const work = record(company.workstreamById, id);
        const job = record(company.engagementById, work.engagementId);
        return `Explore the ${work.name} team on ${job.name}, a fictional engagement at ${firm}.`;
      }
      case "systems": {
        const system = record(company.systemById, id);
        return `${system.name} at ${firm}, a fictional consulting firm. ${system.purpose}`;
      }
    }
  }
  throw new Error(`No page description for ${path}`);
}

export function metadata(path: string) {
  return {
    description: describe(path),
    indexable: path !== "/search" && !path.startsWith("/people/"),
  };
}
