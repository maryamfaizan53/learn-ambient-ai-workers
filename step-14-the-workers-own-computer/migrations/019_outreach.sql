-- Step 41: the founder's outreach tracker for the shop-to-shop referral channel (founder's "14.b").
-- It is the founder's own record, not a shop's books: no company_id, and only the founder's admin routes and
-- the Cron use it. A contact is a referred shop that wrote to Ledger Desk first (its opt-in); phone numbers stay
-- here, in Neon, never in Git. A batch is drafted from a template, and nothing in it is sent until the founder
-- approves that batch. Each (batch, contact) is sent at most once.
CREATE TABLE IF NOT EXISTS outreach_contacts (
  id            text PRIMARY KEY,                 -- opaque, e.g. "ref-0001"
  label         text NOT NULL,                    -- anonymised, e.g. "Shop F (referred by Grocer B)"
  wa_id         text NOT NULL UNIQUE,             -- WhatsApp number, digits only
  referred_by   text,                             -- the referring shop's company id, if any
  opted_in_at   timestamptz NOT NULL,             -- when the shop first wrote to us
  opted_out_at  timestamptz,                      -- "stop" or a no: never contacted again
  replied_at    timestamptz,                      -- last reply: no follow-up after a reply
  stage         text NOT NULL DEFAULT 'contacted' CHECK (stage IN ('contacted', 'demo', 'pilot', 'paying', 'lost')),
  created_at    timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE IF NOT EXISTS outreach_batches (
  id           text PRIMARY KEY,
  template     text NOT NULL CHECK (template IN ('first_follow_up', 'second_follow_up')),
  state        text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft', 'approved', 'cancelled')),
  created_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  approved_at  timestamptz
);
CREATE TABLE IF NOT EXISTS outreach_items (
  batch_id    text NOT NULL REFERENCES outreach_batches(id),
  contact_id  text NOT NULL REFERENCES outreach_contacts(id),
  text        text NOT NULL,
  state       text NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting', 'sending', 'sent', 'skipped', 'outcome_unknown')),
  sent_at     timestamptz,
  PRIMARY KEY (batch_id, contact_id)
);
-- Not shop data: the app role gets no access at all; the founder's routes connect as the owner role.
REVOKE ALL ON outreach_contacts, outreach_batches, outreach_items FROM PUBLIC;
