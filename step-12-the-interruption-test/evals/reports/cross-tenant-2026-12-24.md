# Cross-tenant suite, 2026-12-24

Evidence: **simulated**. Recorded proposals, the sandbox's own servers in memory, no provider and no key. 14 of 14 cases pass.

| Case | Result | What it proves |
| --- | --- | --- |
| XT01 | pass | every table that names a company has row-level security, enabled and forced, with a policy |
| XT02 | pass | every one of those tables is in the plan that deletes a company, so a new store can't be forgotten |
| XT03 | pass | read as one bakery, no table shows a row of the other; read as nobody, no table shows any row |
| XT04 | pass | as one bakery, a row can't be written, changed or deleted in the other's name, in any ambient table |
| XT05 | pass | a whole day at Sunrise Bakery changes nothing in any store of Crescent Sweets |
| XT06 | pass | no outbound model request for one bakery holds anything of the other's, and each carries only its own key |
| XT07 | pass | every request is logged and metered under the bakery it was made for |
| XT08 | pass | a log line names one bakery and holds none of the words, amounts or addresses of either |
| XT09 | pass | an event re-addressed to the other bakery is rejected before anything reads it |
| XT10 | pass | Crescent Sweets can't see, approve or be told about Sunrise Bakery's task, by its exact name |
| XT11 | pass | a hostile email at one bakery that names the other's task is held at one, and the other hears nothing |
| XT12 | pass | a stop at one bakery (a source, a limit, an approver) stops nothing at the other |
| XT13 | pass | a correction kept at one bakery is never applied at the other |
| XT14 | pass | deleting Sunrise Bakery empties each ambient store of it and changes nothing at Crescent Sweets |

Stores read (54): activity_records, approvals, audit_log, authorised_actions, billing_accounts, brief_items, case_records, company_skills, connect_rules, corrections, customers, deletion_lineage, disputes, documents, door_decisions, door_replies, drafts, dream_runs, duties, duty_runs, duty_versions, event_keys, experience, feedback_items, inbox_entries, inbox_reviews, lesson_candidates, matters, memory, name_releases, outbound_requests, outbox, owner_messages, passages, payments, processed_events, quarantined_items, received_emails, schedule_wakes, spend_entries, spending_limits, standing_grants, stop_records, task_revisions, tasks, udhaar_movements, udhaar_proposals, usage_events, vendor_connections, waiting_work, whatsapp_link_codes, whatsapp_links, worker_emails, worker_principals.
