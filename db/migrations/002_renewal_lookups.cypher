CREATE INDEX terms_by_key IF NOT EXISTS
FOR (t:Term) ON (t.ds, t.key, t.validFrom);
CREATE INDEX window_by_start IF NOT EXISTS
FOR (w:UsageWindow) ON (w.ds, w.start);
