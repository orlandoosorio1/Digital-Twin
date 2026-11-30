"""Read the catalog, directory and individual access records of one published firm."""

from fastapi import HTTPException

from ..snapshot import metadata


def firm_date(tx, ds):
    meta = metadata(tx, ds)
    if meta["schemaVersion"] != 2:
        raise HTTPException(404, "This snapshot has no consulting portfolio")
    return meta["asOf"]


def employee(person, department):
    return (f"{person} {{.id,.displayName,.office,.jobFamily,.jobTitle,"
            f"departmentId:{department}.id,departmentName:{department}.name}}")


def anchors(node):
    return f"[({node})-[:SUPPORTED_BY]->(e:Evidence {{ds:$ds}}) | e.id]"


DEPARTMENTS = """
    MATCH (dept:Department {ds:$ds})
    RETURN dept {.id,.name,headcount:COUNT { (dept)<-[:MEMBER_OF]-(:Person {ds:$ds}) }} AS item
    ORDER BY dept.name, dept.id
"""
APPLICATION = """
    MATCH (a:Application {ds:$ds})-[:OWNED_BY]->(p:Person {ds:$ds})-[:MEMBER_OF]->(d:Department {ds:$ds})
"""
APP_VIEW = f"""
    RETURN a {{.id,.name,.vendor,.kind,.purpose,.typicalUsers,owner:{employee('p','d')},
               evidenceIds:{anchors('a')}}} AS item
    ORDER BY a.name,a.id
"""
ACTIVE = "g.validFrom <= date($asOf) AND (g.validTo IS NULL OR g.validTo > date($asOf))"


def summary(tx, ds):
    as_of = firm_date(tx, ds)
    departments = tx.run(DEPARTMENTS, ds=ds).value("item")
    return dict(ds=ds, asOf=as_of, headcount=sum(d["headcount"] for d in departments),
                departments=departments, applications=tx.run(APPLICATION + APP_VIEW, ds=ds).value("item"))


FILTERED = """
    MATCH (p:Person {ds:$ds})-[:MEMBER_OF]->(d:Department {ds:$ds})
    WHERE ($q = '' OR toLower(p.displayName) CONTAINS $q OR toLower(p.id) CONTAINS $q)
      AND ($department = '' OR d.id = $department)
      AND ($office = '' OR p.office = $office)
      AND ($jobFamily = '' OR p.jobFamily = $jobFamily)
"""


def directory(tx, ds, q, department, office, job_family, page, size):
    firm_date(tx, ds)
    filters = dict(ds=ds, q=q.strip().lower(), department=department, office=office, jobFamily=job_family)
    total = tx.run(FILTERED + " RETURN count(p)", **filters).single(strict=True)[0]
    people = tx.run(FILTERED + f" RETURN {employee('p','d')} AS item ORDER BY p.displayName,p.id "
                               "SKIP $offset LIMIT $size", **filters, offset=(page - 1)*size, size=size).value("item")
    facets = tx.run("MATCH (p:Person {ds:$ds}) RETURN collect(DISTINCT p.office) AS offices, "
                    "collect(DISTINCT p.jobFamily) AS families", ds=ds).single(strict=True)
    return dict(ds=ds, people=people, total=total, page=page, pageSize=size,
                departments=tx.run(DEPARTMENTS, ds=ds).value("item"),
                offices=sorted(facets["offices"]), jobFamilies=sorted(facets["families"]))


def profile(tx, ds, person_id):
    as_of = firm_date(tx, ds)
    row = tx.run(f"""
        MATCH (p:Person {{ds:$ds,id:$id}})-[:MEMBER_OF]->(d:Department {{ds:$ds}})
        OPTIONAL MATCH (p)-[:REPORTS_TO]->(m:Person {{ds:$ds}})-[:MEMBER_OF]->(md:Department {{ds:$ds}})
        RETURN {employee('p','d')} AS employee, {employee('m','md')} AS manager,
               p.responsibility AS responsibility,p.status AS status,toString(p.startDate) AS startDate,
               {anchors('p')} AS evidenceIds,
               COLLECT {{
                  MATCH (p)<-[:HELD_BY]-(g:AccessGrant {{ds:$ds}})-[:FOR_APP]->(a:Application {{ds:$ds}})
                  WHERE {ACTIVE}
                  RETURN g {{.id,.role,.reason, application:a {{.id,.name}},validFrom:toString(g.validFrom),
                             validTo:toString(g.validTo),evidenceIds:{anchors('g')}}} AS grant
                  ORDER BY a.name,g.role,g.id
               }} AS grants,
               COLLECT {{
                  MATCH (p)<-[:HELD_BY]-(s:HostSeat {{ds:$ds}})
                  RETURN s {{.id,.historicalSeatId,.historicalDataset,.historicalPersonId,
                             evidenceIds:{anchors('s')}}} AS seat ORDER BY s.id
               }} AS hostSeats,
               COLLECT {{
                  MATCH (p)<-[:OWNED_BY]-(a:Application {{ds:$ds}})
                  RETURN a {{.id,.name}} AS app ORDER BY a.name,a.id
               }} AS ownedApplications
        """, ds=ds, id=person_id, asOf=as_of).single()
    if row is None:
        raise HTTPException(404, "Unknown employee in this portfolio")
    data = dict(row)
    return dict(ds=ds, asOf=as_of, **data.pop("employee"), **data)


def application(tx, ds, app_id):
    as_of = firm_date(tx, ds)
    app = tx.run(APPLICATION + " WHERE a.id = $id " + APP_VIEW, ds=ds, id=app_id).single()
    if app is None:
        raise HTTPException(404, "Unknown application in this portfolio")
    grants = """
        MATCH (a:Application {ds:$ds,id:$id})<-[:FOR_APP]-(g:AccessGrant {ds:$ds})-[:HELD_BY]->(p:Person {ds:$ds})
        WHERE """ + ACTIVE
    params = dict(ds=ds, id=app_id, asOf=as_of)
    totals = tx.run(grants + " RETURN count(DISTINCT p) AS people, count(g) AS grants", **params).single(strict=True)
    roles = tx.run(grants + f"""
        WITH p,g ORDER BY p.displayName,p.id,g.id
        WITH g.role AS role,count(DISTINCT p) AS people,head(collect(p)) AS example,head(collect(g)) AS grant
        RETURN role,people,example {{.id,name:example.displayName}} AS examplePerson,{anchors('grant')} AS evidenceIds
        ORDER BY role""", **params).data()
    seats = tx.run("MATCH (:Application {ds:$ds,id:$id})<-[:FOR_APP]-(s:HostSeat {ds:$ds}) RETURN count(s)",
                   ds=ds,id=app_id).single(strict=True)[0]
    deps = tx.run(f"""
        MATCH (c:Application {{ds:$ds}})-[:CONSUMES]->(d:Dependency {{ds:$ds}})-[:PROVIDER]->(p:Application {{ds:$ds}})
        WHERE c.id=$id OR p.id=$id
        RETURN d.id AS id,d.purpose AS purpose,c {{.id,.name}} AS consumer,p {{.id,.name}} AS provider,
               {anchors('d')} AS evidenceIds ORDER BY c.name,p.name,d.id""",ds=ds,id=app_id).data()
    return dict(ds=ds,asOf=as_of,**app["item"],peopleWithAccess=totals["people"],activeGrantCount=totals["grants"],
                paidHostSeats=seats,roles=roles,dependencies=deps)
