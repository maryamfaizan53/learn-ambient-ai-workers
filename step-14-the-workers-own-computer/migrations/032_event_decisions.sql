-- Step 9: the filter's decision on every event, kept with the event itself, so a day can be explained from the records
-- (and never from the model's own account of it): the class, who decided it (a sender rule, the model, or code
-- overruling the model), why, and what the duty's rule did with it. `duplicates` counts later deliveries of an event
-- that was already done.
ALTER TABLE event_keys ADD COLUMN IF NOT EXISTS decision jsonb;
ALTER TABLE event_keys ADD COLUMN IF NOT EXISTS duplicates integer NOT NULL DEFAULT 0;
GRANT UPDATE (decision, duplicates) ON event_keys TO ledger_app;
