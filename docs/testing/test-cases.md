# Manual Test Cases — CCS Consultation System

## Traceability List
*(Update Req. IDs to match your `docs/requirements.md`)*

| Req. | Requirement (short) | Priority | Test Cases |
|---|---|---|---|
| FR-01 | Student registration and login | Must | TC-01, TC-02, TC-03 |
| FR-02 | Student finds faculty and books a consultation | Must | TC-04, TC-05, TC-06, TC-07 |
| FR-03 | Faculty views and decides consultation requests | Must | TC-08, TC-09 |
| FR-04 | Admin manages faculty, students, and appointments | Must | TC-10, TC-11 |
| NFR-01 | Input validation & data integrity | Must | TC-02, TC-05, TC-06, TC-12 |
| NFR-02 | Access control & authorization | Must | TC-13, TC-14 |
| NFR-03 | Keyboard accessibility | Must | TC-15 |

## Test Cases

| ID | Title | Category | Precondition | Steps | Expected result | Req. | AI | Actual | Result | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-01 | Student login with valid seeded credentials | Functional | Logged out | 1. Open `/login` 2. Enter Student ID `2026-0001` and password `student123` 3. Click Log in | Status 302 redirect to `/student/home`; student name "Juan Dela Cruz" is shown | FR-01 | — | | | `docs/evidence/TC-01-login-valid.png` |
| TC-02 | Registration with password below minimum (7 chars) | Boundary | Logged out | 1. Open `/register` 2. Fill valid name `Test Student`, ID `2026-9999`, Year `1`, Program `BSIT`, email `t9999@student.cspc.example.edu`, password `abc1234` 3. Submit | Status 422; error shown requiring at least 8 characters; form values preserved; no row inserted | FR-01 | — | | | `docs/evidence/TC-02-pw-boundary.png` |
| TC-03 | Registration with `ñ` and `O'Brien` in name | Boundary | Logged out | 1. Open `/register` 2. Full name `Ma. Niño O'Brien`, ID `2026-0099`, Year `2`, Program `BSIT`, email `nino@student.cspc.example.edu`, password `Password1` 3. Submit | Account created without encoding/SQL error; name renders properly as `Ma. Niño O'Brien` | FR-01 | — | | | `docs/evidence/TC-03-special-chars.png` |
| TC-04 | Register with empty required fields | Negative | Logged out | 1. Open `/register` 2. Leave all fields empty 3. Click Create an account | Status 422; validation errors listed in `role="alert"`; no account created | FR-01 | — | | | `docs/evidence/TC-04-register-empty.png` |
| TC-05 | Booking topic with leading/trailing spaces | Boundary | Logged in as Juan (`2026-0001`) | 1. Open `/student/find` 2. Pick Prof. Reyes, an open slot, purpose `Other`, topic `   Thesis check   ` 3. Submit | Booking saved; spaces trimmed in display (`Thesis check`) | FR-02 | — | | | `docs/evidence/TC-05-topic-spaces.png` |
| TC-06 | Double-booking an already active faculty slot | Negative | Logged in as Pedro (`2026-0002`); Juan has pending/approved slot with Prof. Reyes | 1. Open `/student/find` 2. Try booking the exact same date & time slot as Juan's active booking with Prof. Reyes | Booking is rejected (unique index prevents double-booking); error message shown | FR-02 | — | | | `docs/evidence/TC-06-double-book.png` |
| TC-07 | View student's own appointments | Functional | Logged in as Juan (`2026-0001`) | 1. Open `/student/appointments` | Status 200; lists only Juan's appointments (pending, approved, completed) | FR-02 | — | | | `docs/evidence/TC-07-student-appts.png` |
| TC-08 | Faculty views pending requests | Functional | Logged in as Prof. Reyes (`FAC-001` / `faculty123`) | 1. Open `/faculty/requests` | Status 200; pending requests from Juan appear with Approve/Decline controls | FR-03 | — | | | `docs/evidence/TC-08-faculty-requests.png` |
| TC-09 | Faculty updates availability | Functional | Logged in as Prof. Reyes (`FAC-001`) | 1. Open `/faculty/availability` 2. Toggle a slot 3. Save | Status 200/302; updated slot persists after page reload | FR-03 | — | | | `docs/evidence/TC-09-availability.png` |
| TC-10 | Admin views dashboard metrics | Functional | Logged in as Admin (`ADMIN` / `admin123`) | 1. Open `/admin/dashboard` | Status 200; dashboard renders without 500 error | FR-04 | — | | | `docs/evidence/TC-10-admin-dash.png` |
| TC-11 | Admin views faculty & student lists | Functional | Logged in as Admin (`ADMIN`) | 1. Open `/admin/faculty` then `/admin/students` | Status 200 on both pages; seeded faculty and students are listed | FR-04 | — | | | `docs/evidence/TC-11-admin-lists.png` |
| TC-12 | Wrong password login attempt | Negative | Logged out | 1. Open `/login` 2. Enter `2026-0001` and wrong password `wrongpass` 3. Submit | Status 401/422; error message shown; user remains logged out | NFR-01 | — | | | `docs/evidence/TC-12-wrong-pw.png` |
| TC-13 | Cross-account access attempt | Security | Logged in as Pedro (`2026-0002`); Juan owns an appointment | 1. Attempt to access or modify Juan's appointment URL/ID directly | Status 403 or 404; Juan's appointment details are not exposed or modified | NFR-02 | — | | | `docs/evidence/TC-13-cross-account.png` |
| TC-14 | Student tries to open Admin dashboard | Security | Logged in as Juan (`2026-0001`, role: student) | 1. Navigate directly to `/admin/dashboard` | Status 403/404 or redirect to `/student/home`; admin data is hidden | NFR-02 | — | | | `docs/evidence/TC-14-admin-block.png` |
| TC-15 | Keyboard-only navigation & form submit | Accessibility | Logged out | 1. Open `/login` 2. Use only `Tab`, `Shift+Tab`, and `Enter` to fill credentials and submit | Visible focus indicator stays on every control; form submits without mouse | NFR-03 | — | | | `docs/evidence/TC-15-keyboard.png` |
