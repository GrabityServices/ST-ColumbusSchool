# Student identity and academic-session safety

## Current collections
- `Student` is the permanent student profile. `admissionNo` is globally unique (unique index enabled in the Student schema).
- `StudentEnrollment` is one student's class/section/roll record for one academic session. Its compound unique index is `(admissionNo, academicSession)`.

## Existing data state
The supplied project has a `StudentEnrollment` model but the collection was reported empty. The updated Student Management and marks editor pages backfill missing enrollments for the active session from existing `Student` master records. This does not delete or rewrite existing enrollment documents. Rows without a usable admission number, class, student name, section or positive roll number are skipped.

The class fallback accepts legacy `house` values such as `STD-7` when `className` is blank.

## Import behavior
- Existing admission number: reuse the existing `Student` identity.
- New academic session: create a new `StudentEnrollment` document.
- Existing enrollment in the same session: skip it; do not overwrite its class, section or roll.
- Same admission number with a different student name: flag as a conflict; do not update the profile.
- Duplicate admission numbers inside the uploaded sheet: reject later duplicate rows.
- Import does not delete students or old enrollments.

## Promotion
When the next academic session becomes active, import the student roster into that session. The same admission number is reused, while the new enrollment gets the promoted class, section and roll number. Previous session enrollment documents remain unchanged.

## Important marks limitation
The legacy class examination collections (`Class1PT1`, `Class1PT2`, etc.) do not currently carry an academic-session key. The bulk marks editor therefore permits editing only in the active session and shows historical sessions as read-only. Do not treat legacy marks as historically separated until a dedicated session-aware marks migration has been completed and verified against the school's source records.

## Bulk marks editor
Select `All examinations` and `All sections — complete class` to edit PT1, PT2, Half-Yearly, PT3, PT4 and Annual for all enrolled students in one form. Only already-existing mark documents/filled fields are editable; the tool does not silently create missing examination records. Updates are audited.
