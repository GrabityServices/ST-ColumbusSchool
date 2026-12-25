# St. Columbus ERP – requested improvements

## Included

1. Gallery titles accept any characters, punctuation, symbols and emoji. The limit is 150 Unicode code points (so an emoji counts as one character). Server-side validation and the gallery edit/create forms use the same limit.
2. Existing `superadmin` and `editor` roles are retained. Privileged control-center and academic-session routes require a Super Admin.
3. Super Admin can disable/enable dashboard access for all non-Super-Admin accounts in one click. The switch is enforced at login and on every protected request; existing sessions are denied when the switch is off.
4. Super Admin can set an admin account Active/Inactive. Account state is checked against MongoDB on every protected request, so blocking takes effect without waiting for the JWT to expire.
5. Student management supports manual student creation and Excel/CSV import into the master student collection and session enrollment collection.
6. Student records can be searched by admission number, student name or father name and edited.
7. Student enrollments are stored by academic session using the existing `StudentEnrollmentV2` model, preserving each session's class/section/roll snapshot.
8. Super Admin can create, activate and close academic sessions. Activating a session closes the previously active session. The existing session-aware marks editor uses the active session for corrections and treats closed sessions as read-only.
9. Temporary Result Generator accepts student details, all six exams, scholastic-area entries for both terms, attendance and remarks, then renders the existing `result.ejs` report format. The POST handler does not write student or mark data to MongoDB.

## Important compatibility note about historical marks

The original project stores examination marks in legacy class/exam collections whose records are keyed by admission number and do not carry an academic-session field. This update deliberately does not rewrite or migrate those records, because that could silently assign old marks to the wrong session or damage existing reports. Session-wise student enrollment and session controls are integrated with the existing session-aware marks editor, but a fully independent historical marks archive requires an explicit migration plan and validation of which legacy academic year each existing marks collection represents.

## Setup

1. Copy `.env.example` to `.env` and enter your existing MongoDB, Redis, mail and JWT settings.
2. Run `npm install`.
3. Run `npm start`.
4. Sign in with an existing Super Admin account.
5. Open **Super Admin Control Center** from the admin dashboard to manage account status, teacher/editor dashboard access and sessions.
6. Open **Student Management** for student import and editing, or **Temporary Result Generator** for a non-persistent report.

The original `.env` file is intentionally excluded from this ZIP to avoid distributing database credentials, mail passwords and JWT secrets.
