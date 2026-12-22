# Triage Exercise (16-Hour Fix Window)

Total estimated effort for all 15 defects: **27.75 hours**  
Available fixing time: **16.00 hours** (3 group members)  
Scheduled: **15.75 hours** | Deferred: **12.00 hours**

| Order | ID | Defect | Severity | Priority | Est. (h) | Running Total (h) | Decision |
|---:|---|---|---|---|---:|---:|---|
| 1 | H-01 | Student can open another student's request by changing the ID in `/requests/:id` | Critical | P1 | 2.00 | 2.00 | **Fix** |
| 2 | H-04 | Failed login attempts write the typed password to the server log | Critical | P1 | 1.00 | 3.00 | **Fix** |
| 3 | H-11 | DB unreachable page exposes full stack trace, file paths, and DB user | Critical | P1 | 1.00 | 4.00 | **Fix** |
| 4 | H-05 | Request form has no CSRF token; saved form submits from another site | Major | P1 | 2.00 | 6.00 | **Fix** |
| 5 | H-12 | Logout is a GET link (CSRF logout via `<img>` tag) | Major | P1 | 1.00 | 7.00 | **Fix** |
| 6 | H-10 | Stylesheet removes focus outlines on every page | Major | P2 | 0.50 | 7.50 | **Fix** |
| 7 | H-06 | Request status is shown by colour alone; pills carry no text | Major | P2 | 1.50 | 9.00 | **Fix** |
| 8 | H-07 | Pressing F5 after submitting files a second, identical request | Major | P2 | 1.50 | 10.50 | **Fix** |
| 9 | H-14 | Staff queue shows submission times 8 hours behind (UTC instead of PHT) | Major | P2 | 2.00 | 12.50 | **Fix** |
| 10 | H-13 | Long purpose pushes the request table off the screen on phones | Minor | P2 | 1.00 | 13.50 | **Fix** |
| 11 | H-02 | Login page heading reads "Registar Office" | Trivial | P2 | 0.25 | 13.75 | **Fix** |
| 12 | H-08 | CSV export garbles names with `ñ` when opened in Excel | Minor | P2 | 2.00 | 15.75 | **Fix** |
| — | — | **— 16-HOUR CUTOFF LINE (0.25h buffer left) —** | — | — | — | **15.75** | — |
| 13 | H-03 | Monthly report crashes with 500 error when a month has no requests | Major | P3 | 3.00 | — | **Defer** |
| 14 | H-09 | Staff queue takes 9s with 500 requests (NFR-01 requires 2s) | Major | P3 | 4.00 | — | **Defer** |
| 15 | H-15 | Bulk import fails for files over 1,000 rows | Minor | P4 | 5.00 | — | **Defer** |

## Deferral Justifications (for README Known Issues)

- **H-03 (3h, Deferred):** Only the office head uses `/admin/reports/monthly` at month end, so it does not block the Round 2 showcase and cannot fit in the remaining 0.25 hours.
- **H-09 (4h, Deferred):** The 9-second load time only occurs at 500+ requests; the showcase uses a smaller seeded dataset, and optimizing the query exceeds the 16-hour window.
- **H-15 (5h, Deferred):** Bulk import of >1,000 rows is planned for next semester and will not be demonstrated at the Round 2 showcase.
