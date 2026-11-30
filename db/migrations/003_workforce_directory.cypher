CREATE INDEX workforce_directory IF NOT EXISTS
FOR (p:Person) ON (p.ds, p.displayName, p.id);
