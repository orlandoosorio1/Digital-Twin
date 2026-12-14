import { departmentStyle } from "../data/departmentColors";
import { OnThisPage } from "../components/OnThisPage";
import { Link, useParams } from "react-router";
import { Blocks } from "../components/Blocks";
import { EngagementLink, PersonLink } from "../components/links";
import { Breadcrumbs, Facts, NotFound, usePageTitle } from "../components/Page";
import { CellText, Table } from "../components/Table";
import { formatDate } from "../data/dates";
import { statementOfWork } from "../data/queries";
import { company, SNAPSHOT_FOLDER } from "../data/snapshot";

export function Documents() {
  usePageTitle("Documents");
  return (
    <>
      <header className="index-lead on-field bleed">
        <h1>Documents</h1>
        <p>The statement of work agreed with each client.</p>
      </header>
      <Table>
        <thead>
          <tr>
            <th scope="col">Statement of work</th>
            <th scope="col">Client</th>
            <th scope="col">Agreed</th>
            <th scope="col">Delivery period</th>
          </tr>
        </thead>
        <tbody>
          {company.engagements.map((engagement) => {
            const sow = statementOfWork(engagement.engagementId);
            if (!sow) return null;
            return (
              <tr
                key={engagement.engagementId}
                className="statement-row"
                style={departmentStyle(engagement.leadDepartmentId)}
              >
                <td>
                  <Link to={`/documents/${engagement.engagementId}`}>
                    <CellText value={engagement.name} />
                  </Link>
                </td>
                <td>{company.clientById.get(engagement.clientId)?.name}</td>
                <td>{formatDate(sow.agreementDate)}</td>
                <td>
                  {formatDate(sow.deliveryStart)} – {formatDate(sow.deliveryLastDay)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}

export function Document() {
  const { engagementId = "" } = useParams();
  const engagement = company.engagementById.get(engagementId);
  const sow = engagement ? statementOfWork(engagement.engagementId) : null;
  usePageTitle(sow ? `Statement of work: ${engagement?.name}` : "Not found");
  if (!engagement || !sow) return <NotFound what="document" />;

  const sponsor = company.sponsorById.get(engagement.sponsorId);

  return (
    <>
      <Breadcrumbs trail={[{ label: "Documents", to: "/documents" }, { label: engagement.name }]} />
      <div className="document-title bleed on-field" style={departmentStyle(engagement.leadDepartmentId)}>
        <p>
          Statement of work · {engagement.engagementId} · {formatDate(sow.agreementDate)}
        </p>
        <h1>{sow.title}</h1>
      </div>
      <OnThisPage />
      <div className="agreement">
        <article>
          <Blocks blocks={sow.blocks.slice(1)} />
        </article>
        <aside>
          <h2>Related</h2>
          <Facts
            rows={[
              ["Engagement", <EngagementLink id={engagement.engagementId} />],
              ["Client", company.clientById.get(engagement.clientId)?.name],
              ["Client sponsor", sponsor ? `${sponsor.displayName}, ${sponsor.jobTitle}` : undefined],
              ["Accountable partner", <PersonLink id={engagement.partnerEmployeeId} />],
              ["Delivery lead", <PersonLink id={engagement.deliveryLeadEmployeeId} />],
              ["Source file", `${SNAPSHOT_FOLDER}/${engagement.sowPath}`],
            ]}
          />
        </aside>
      </div>
    </>
  );
}
