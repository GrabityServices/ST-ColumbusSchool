const express = require("express");
<<<<<<< HEAD
const { checkAdminAsSuperadminOrEditor } = require("../middleware/checkAdmin");
=======
const jwt = require("jsonwebtoken");
>>>>>>> origin/main
const Student = require("../models/studentlist");
const StudentEnrollment = require("../models/resultV2/StudentEnrollment");
const AcademicSession = require("../models/resultV2/AcademicSession");
const AuditLog = require("../models/adminMarksEditAudit");

const router = express.Router();

const EXAM_GROUPS = {
  I: ["PT1", "PT2", "Halfyearly"],
<<<<<<< HEAD
  II: ["PT3", "PT4", "Annual"],
  ALL: ["PT1", "PT2", "Halfyearly", "PT3", "PT4", "Annual"]
=======
  II: ["PT3", "PT4", "Annual"]
>>>>>>> origin/main
};

const CLASS_OPTIONS = [
  { value: "Nursery", label: "Nursery", folder: "Nursery", prefix: "Nursery" },
  { value: "LKG", label: "LKG", folder: "LKG", prefix: "LKG" },
  { value: "UKG", label: "UKG", folder: "UKG", prefix: "UKG" },
  ...Array.from({ length: 8 }, (_, i) => ({
    value: String(i + 1), label: `Class ${i + 1}`,
    folder: `Class${i + 1}`, prefix: `Class${i + 1}`
  }))
];

const EXAM_LABELS = {
  PT1: "PT-1", PT2: "PT-2", Halfyearly: "Half-Yearly",
  PT3: "PT-3", PT4: "PT-4", Annual: "Annual"
};

const SUBJECT_LABELS = {
  english: "English", hindi: "Hindi", math: "Mathematics",
  sst: "SST", gsc: "GSC", gk: "GK", computer: "Computer",
  language: "Language", sanskrit: "Sanskrit", drawing: "Drawing", oral: "Oral"
};

const EXAM_MODELS = {};
for (const item of CLASS_OPTIONS) {
  EXAM_MODELS[item.value] = {};
  for (const exam of ["PT1", "PT2", "Halfyearly", "PT3", "PT4", "Annual"]) {
    EXAM_MODELS[item.value][exam] = require(
      `../models/${item.folder}/${item.prefix}${exam}.js`
    );
  }
}

<<<<<<< HEAD
=======
function requireAdmin(req, res, next) {
  try {
    const token = req.cookies?.stadminis;
    if (!token) return res.redirect("/stcolumbus/admin/manage/login");

    const decoded = jwt.verify(token, process.env.JWTKEYIS);
    const role = String(decoded.role || "").toLowerCase();

    // In this project, "editor" is the normal admin/editor account role.
    // "superadmin" has the same correction access, and "principal" is treated
    // as the same authority as Admin as requested.
    if (decoded.blocked || !["editor", "superadmin", "principal"].includes(role)) {
      return res.status(403).send("Access denied. Admin/Editor/Principal access is required.");
    }

    req.adminUser = decoded;
    next();
  } catch (error) {
    return res.redirect("/stcolumbus/admin/manage/login");
  }
}

>>>>>>> origin/main
function normalizeClass(value) {
  return String(value ?? "").trim().toUpperCase()
    .replace(/^STD[-\s]*/, "")
    .replace(/^CLASS[-\s]*/, "");
}

function normalizeSection(value) {
  return String(value ?? "").trim().toUpperCase()
    .replace(/^SECTION\s*/i, "").trim();
}

function sessionVariants(value) {
  const text = String(value || "").trim();
  const match = text.match(/^(\d{4})-(\d{2}|\d{4})$/);
  if (!match) return [text];
  const end = match[2].length === 2
    ? `${match[1].slice(0, 2)}${match[2]}`
    : match[2];
  return [...new Set([text, `${match[1]}-${end}`, `${match[1]}-${match[2].slice(-2)}`])];
}

function sortStudents(a, b) {
  const ra = Number(a.rollNumber), rb = Number(b.rollNumber);
  const aValid = Number.isFinite(ra), bValid = Number.isFinite(rb);
  if (aValid && bValid && ra !== rb) return ra - rb;
  if (aValid !== bValid) return aValid ? -1 : 1;
  return String(a.name).localeCompare(String(b.name));
}

function getSubjectDefinitions(className, term) {
  const definitions = new Map();
  for (const exam of EXAM_GROUPS[term]) {
    const Model = EXAM_MODELS[className]?.[exam];
    if (!Model) continue;

    for (const [key, schemaPath] of Object.entries(Model.schema.paths)) {
      if (["_id", "__v", "rollNumber", "admissionNumber", "name", "createdAt", "updatedAt"].includes(key)) continue;
      if (schemaPath.instance !== "Number") continue;

      if (!definitions.has(key)) {
        definitions.set(key, {
          key,
          label: SUBJECT_LABELS[key] || key.replace(/([A-Z])/g, " $1").replace(/^./, c => c.toUpperCase()),
          exams: {}
        });
      }
      definitions.get(key).exams[exam] = {
        max: Number.isFinite(Number(schemaPath.options.max)) ? Number(schemaPath.options.max) : null,
        min: Number.isFinite(Number(schemaPath.options.min)) ? Number(schemaPath.options.min) : 0
      };
    }
  }
  return [...definitions.values()].sort((a, b) => a.label.localeCompare(b.label));
}

function studentFromEnrollment(row) {
  return {
    admissionNumber: String(row.admissionNo || "").trim(),
    name: String(row.studentName || "").trim(),
    rollNumber: row.rollNo ?? "",
    section: normalizeSection(row.section)
  };
}

function studentFromMaster(row) {
  return {
    admissionNumber: String(row.admissionNo ?? row.admissionNumber ?? "").trim(),
    name: String(row.studentName ?? row.name ?? "").trim(),
    rollNumber: row.rollNo ?? row.rollNumber ?? "",
    section: normalizeSection(row.section)
  };
}

<<<<<<< HEAD

async function ensureActiveSessionEnrollments(sessionName) {
  const existingRows = await StudentEnrollment.find({ academicSession: sessionName }).select("admissionNo").lean();
  const totalEnrollments = await StudentEnrollment.estimatedDocumentCount();
  // Bootstrap only when the enrollment collection has never been populated.
  // A later academic session must be explicitly imported/promoted.
  if (totalEnrollments > 0 && existingRows.length === 0) return;
  const existingAdmissions = new Set(existingRows.map(row => String(row.admissionNo)));
  const rows = await Student.find({ status: { $ne: "Inactive" } }).lean();
  for (const row of rows) {
    const admissionNo = String(row.admissionNo || row.admissionNumber || "").trim();
    const className = normalizeClass(row.className || row.class || row.house || "");
    const section = normalizeSection(row.section || "A");
    const rollNo = Number(row.rollNo ?? row.rollNumber);
    const studentName = String(row.studentName || row.name || "").trim();
    if (!admissionNo || existingAdmissions.has(admissionNo) || !className || !section || !studentName || !Number.isInteger(rollNo) || rollNo < 1) continue;
    try {
      await StudentEnrollment.create({
        admissionNo, academicSession: sessionName, className, section, rollNo,
        studentName, fatherName: row.fatherName || "", motherName: row.motherName || "",
        dateOfBirth: row.dateOfBirth, gender: row.gender, status: "Active",
        sourceStudentId: row._id
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
}

=======
>>>>>>> origin/main
async function getSections({ academicSession, className, activeSessionName }) {
  const targetClass = normalizeClass(className);
  const sectionSet = new Set();

  // Prefer the session-aware enrollment collection (the new result system).
  const enrollments = await StudentEnrollment.find({
    academicSession,
    status: "Active"
  }).select("className section").lean();

  for (const row of enrollments) {
    if (normalizeClass(row.className) === targetClass) {
      const section = normalizeSection(row.section);
      if (section) sectionSet.add(section);
    }
  }

  // Backward-compatible fallback for the legacy student master collection.
  const masterRows = await Student.find({}).select(
    "session className class house section status"
  ).lean();

  const variants = sessionVariants(academicSession);
  const isActive = academicSession === activeSessionName;

  for (const row of masterRows) {
    const rowSession = String(row.session || "").trim();
    const sessionMatches = rowSession
      ? variants.includes(rowSession)
      : isActive; // Old records with no session are assigned only to the active session.
    if (!sessionMatches) continue;
    if (String(row.status || "Active").toLowerCase() === "inactive") continue;

<<<<<<< HEAD
    const rowClass = normalizeClass(row.className || row.class || row.house || "");
=======
    const rowClass = normalizeClass(row.className ?? row.class ?? row.house ?? "");
>>>>>>> origin/main
    if (rowClass !== targetClass) continue;

    const section = normalizeSection(row.section);
    if (section) sectionSet.add(section);
  }

  return [...sectionSet].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

async function getRoster({ academicSession, className, section, activeSessionName }) {
  const targetClass = normalizeClass(className);
  const targetSection = normalizeSection(section);
  const rosterMap = new Map();

  // Session-specific enrollment is authoritative when it exists.
  const enrollments = await StudentEnrollment.find({
    academicSession,
    status: "Active"
  }).lean();

  for (const row of enrollments) {
    if (normalizeClass(row.className) !== targetClass) continue;
<<<<<<< HEAD
    if (targetSection !== "ALL" && normalizeSection(row.section) !== targetSection) continue;
=======
    if (normalizeSection(row.section) !== targetSection) continue;
>>>>>>> origin/main
    const student = studentFromEnrollment(row);
    if (student.admissionNumber) rosterMap.set(student.admissionNumber, student);
  }

  // Legacy fallback: use Student.session when populated; missing session is
  // allowed only for the active session, never for a closed historical session.
  if (!rosterMap.size) {
    if (academicSession !== activeSessionName) {
      throw new Error("No session-specific enrollment exists for this historical session. Legacy marks cannot be safely separated by year.");
    }

    const rows = await Student.find({}).lean();
    const variants = sessionVariants(academicSession);

    for (const row of rows) {
      const rowSession = String(row.session || "").trim();
      if (rowSession && !variants.includes(rowSession)) continue;
      if (String(row.status || "Active").toLowerCase() === "inactive") continue;
<<<<<<< HEAD
      if (normalizeClass(row.className || row.class || row.house || "") !== targetClass) continue;
      if (targetSection !== "ALL" && normalizeSection(row.section) !== targetSection) continue;
=======
      if (normalizeClass(row.className ?? row.class ?? row.house ?? "") !== targetClass) continue;
      if (normalizeSection(row.section) !== targetSection) continue;
>>>>>>> origin/main

      const student = studentFromMaster(row);
      if (student.admissionNumber) rosterMap.set(student.admissionNumber, student);
    }
  }

  const roster = [...rosterMap.values()];
  const seen = new Set();
  for (const student of roster) {
    if (seen.has(student.admissionNumber)) {
      throw new Error(`Duplicate admission number ${student.admissionNumber} in the selected enrollment. Fix the duplicate before editing.`);
    }
    seen.add(student.admissionNumber);
  }
  return roster.sort(sortStudents);
}

function redirectQuery({ academicSession, className, section, term, notice }) {
  const query = new URLSearchParams({ academicSession, className, section, term });
  if (notice) query.set("notice", notice);
  return `/admin/marks-edit?${query.toString()}`;
}

<<<<<<< HEAD
router.use(checkAdminAsSuperadminOrEditor);
=======
router.use(requireAdmin);
>>>>>>> origin/main

router.get("/", async (req, res) => {
  try {
    // The new session collection is the primary source. It is independent of
    // Student.session, which may be blank in older imported student records.
    const sessionDocs = await AcademicSession.find({}).sort({ name: -1 }).lean();
    let activeSession = sessionDocs.find(item => item.status === "active");

    if (!activeSession) {
      const initial = process.env.RESULT_INITIAL_SESSION || "2026-2027";
      try {
        await AcademicSession.create({ name: initial, status: "active", openedAt: new Date() });
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
      activeSession = await AcademicSession.findOne({ status: "active" }).lean();
    }

    if (!activeSession) throw new Error("No active academic session is configured.");
<<<<<<< HEAD
    await ensureActiveSessionEnrollments(activeSession.name);
=======
>>>>>>> origin/main

    const sessionMap = new Map();
    for (const item of sessionDocs) sessionMap.set(String(item.name), item.status);
    sessionMap.set(String(activeSession.name), "active");

    // Include old session labels only when explicitly stored in the legacy list.
    const legacySessions = await Student.distinct("session");
    for (const value of legacySessions) {
      const text = String(value || "").trim();
      if (text && !sessionMap.has(text)) sessionMap.set(text, "closed");
    }

    const sessions = [...sessionMap.keys()].sort((a, b) =>
      b.localeCompare(a, undefined, { numeric: true })
    );

    const selected = {
      academicSession: String(req.query.academicSession || activeSession.name).trim(),
      className: String(req.query.className || "").trim(),
      section: normalizeSection(req.query.section || ""),
      term: String(req.query.term || "I").trim()
    };

    const validClass = CLASS_OPTIONS.some(item => item.value === selected.className);
    const validTerm = Object.prototype.hasOwnProperty.call(EXAM_GROUPS, selected.term);
    const selectedSessionStatus = sessionMap.get(selected.academicSession) || "closed";
    const sessionEditable = selected.academicSession === activeSession.name && selectedSessionStatus === "active";

    let sections = [];
    let students = [];
    let subjects = [];
    let loadError = "";

    if (selected.academicSession && validClass) {
      sections = await getSections({
        academicSession: selected.academicSession,
        className: selected.className,
        activeSessionName: activeSession.name
      });
    }

    if (selected.academicSession && validClass && selected.section && validTerm) {
      if (!sessionEditable) {
        loadError = "This academic session is closed. Historical marks are read-only and are not loaded from legacy examination collections because those collections do not store an academic session.";
      } else {
        students = await getRoster({
          academicSession: selected.academicSession,
          className: selected.className,
          section: selected.section,
          activeSessionName: activeSession.name
        });
        subjects = getSubjectDefinitions(selected.className, selected.term);
        const admissions = students.map(student => student.admissionNumber);

        for (const exam of EXAM_GROUPS[selected.term]) {
          const Model = EXAM_MODELS[selected.className][exam];
          const docs = admissions.length
            ? await Model.find({ admissionNumber: { $in: admissions } }).lean()
            : [];
          const byAdmission = new Map();
          for (const doc of docs) {
            const admission = String(doc.admissionNumber || "").trim();
            if (byAdmission.has(admission)) {
              throw new Error(`Duplicate marks documents found for admission number ${admission} in ${EXAM_LABELS[exam]}. Resolve duplicates before editing.`);
            }
            byAdmission.set(admission, doc);
          }
          students.forEach(student => {
            if (!student.exams) student.exams = {};
            student.exams[exam] = byAdmission.get(student.admissionNumber) || null;
          });
        }
      }
    } else if (!validTerm) {
      loadError = "Invalid term selected.";
    }

    res.render("admin/admin-marks-edit-v1.ejs", {
      admin: req.adminUser,
      sessions,
      sessionStatuses: Object.fromEntries(sessionMap),
      activeSession: activeSession.name,
      sessionEditable,
      classes: CLASS_OPTIONS.map(({ value, label }) => ({ value, label })),
      terms: [
        { value: "I", label: "Term I — PT-1, PT-2, Half-Yearly" },
        { value: "II", label: "Term II — PT-3, PT-4, Annual" }
      ],
      examGroups: EXAM_GROUPS,
      examLabels: EXAM_LABELS,
      selected,
      sections,
      students,
      subjects,
      loadError,
      notice: String(req.query.notice || "")
    });
  } catch (error) {
    console.error("Admin marks editor load error:", error);
    return res.status(500).send(`Unable to load Admin marks editor: ${error.message}`);
  }
});

router.post("/save", async (req, res) => {
  const academicSession = String(req.body.academicSession || "").trim();
  const className = String(req.body.className || "").trim();
  const section = normalizeSection(req.body.section || "");
  const term = String(req.body.term || "").trim();
  const submittedMarks = req.body.marks || {};

  if (!academicSession || !section || !EXAM_GROUPS[term] || !EXAM_MODELS[className]) {
    return res.status(400).send("Invalid session, class, section or term.");
  }
  if (!submittedMarks || typeof submittedMarks !== "object" || Array.isArray(submittedMarks)) {
    return res.status(400).send("Invalid marks payload.");
  }

  let dbSession;
  try {
    const activeSession = await AcademicSession.findOne({ status: "active" }).lean();
    if (!activeSession || activeSession.name !== academicSession) {
      return res.status(423).send("This academic session is locked. Only the active session can be corrected.");
    }

    const roster = await getRoster({
      academicSession, className, section, activeSessionName: activeSession.name
    });
    const rosterMap = new Map(roster.map(student => [student.admissionNumber, student]));
    const subjectDefinitions = getSubjectDefinitions(className, term);
    const subjectMap = new Map(subjectDefinitions.map(subject => [subject.key, subject]));
    const changesByExam = new Map(EXAM_GROUPS[term].map(exam => [exam, new Map()]));
    const auditEntries = [];
    const existingByExam = {};

    for (const exam of EXAM_GROUPS[term]) {
      const Model = EXAM_MODELS[className][exam];
      const docs = roster.length
        ? await Model.find({ admissionNumber: { $in: roster.map(student => student.admissionNumber) } }).lean()
        : [];
      existingByExam[exam] = new Map(docs.map(doc => [String(doc.admissionNumber), doc]));
    }

    for (const [admissionNumber, examPayload] of Object.entries(submittedMarks)) {
      if (!rosterMap.has(admissionNumber)) {
        return res.status(400).send("A submitted student does not belong to the selected active class and section.");
      }
      if (!examPayload || typeof examPayload !== "object" || Array.isArray(examPayload)) continue;
      const student = rosterMap.get(admissionNumber);

      for (const [exam, subjectPayload] of Object.entries(examPayload)) {
        if (!EXAM_GROUPS[term].includes(exam)) return res.status(400).send("Invalid examination in submitted marks.");
        if (!subjectPayload || typeof subjectPayload !== "object" || Array.isArray(subjectPayload)) continue;

        const Model = EXAM_MODELS[className][exam];
        const existingDoc = existingByExam[exam].get(admissionNumber);
        if (!existingDoc) continue;

        for (const [subject, rawValue] of Object.entries(subjectPayload)) {
          const definition = subjectMap.get(subject);
          const schemaPath = Model.schema.path(subject);
          if (!definition || !schemaPath || schemaPath.instance !== "Number") {
            return res.status(400).send(`Invalid subject field: ${subject}`);
          }

          const oldRaw = existingDoc[subject];
          if (oldRaw === undefined || oldRaw === null || oldRaw === "") continue;

          const trimmed = String(rawValue ?? "").trim();
          if (!trimmed) return res.status(400).send(`A filled mark cannot be cleared (${student.name} — ${subject}).`);
          const newValue = Number(trimmed);
          const oldValue = Number(oldRaw);
          if (!Number.isFinite(newValue)) return res.status(400).send(`Invalid numeric mark for ${student.name} — ${subject}.`);

          const min = Number.isFinite(Number(schemaPath.options.min)) ? Number(schemaPath.options.min) : 0;
          const max = Number(schemaPath.options.max);
          if (newValue < min || (Number.isFinite(max) && newValue > max)) {
            return res.status(400).send(`${student.name} — ${definition.label} (${EXAM_LABELS[exam]}): marks must be between ${min} and ${Number.isFinite(max) ? max : "the allowed maximum"}.`);
          }
          if (newValue === oldValue) continue;

          const grouped = changesByExam.get(exam);
          if (!grouped.has(admissionNumber)) grouped.set(admissionNumber, { _id: existingDoc._id, set: {} });
          grouped.get(admissionNumber).set[subject] = newValue;

          auditEntries.push({
            academicSession, className, section, term, examType: exam,
            admissionNumber, studentName: student.name || existingDoc.name || "Unknown",
            subject, oldValue, newValue,
            actorId: String(req.adminUser.id || req.adminUser._id || "admin"),
            actorName: String(req.adminUser.name || "Admin"),
            actorEmail: String(req.adminUser.email || ""),
            actorRole: String(req.adminUser.role || "superadmin"),
            status: "pending"
          });
        }
      }
    }

    if (!auditEntries.length) {
      return res.redirect(redirectQuery({ academicSession, className, section, term, notice: "no-changes" }));
    }

    const mongoose = require("mongoose");
    const { marksheetDB } = require("../connectdb");
    dbSession = await marksheetDB.startSession();

    await dbSession.withTransaction(async () => {
      const audits = await AuditLog.insertMany(auditEntries, { ordered: true, session: dbSession });
      const auditIds = audits.map(item => item._id);

      for (const exam of EXAM_GROUPS[term]) {
        const grouped = changesByExam.get(exam);
        const operations = [...grouped.entries()].map(([admissionNumber, change]) => ({
          updateOne: {
            filter: { _id: change._id, admissionNumber },
            update: { $set: change.set },
            upsert: false
          }
        }));
        if (!operations.length) continue;

        const result = await EXAM_MODELS[className][exam].bulkWrite(operations, {
          ordered: true, session: dbSession
        });
        if (result.matchedCount !== operations.length) {
          throw new Error(`Concurrent update detected in ${EXAM_LABELS[exam]}. Reload and retry.`);
        }
      }

      await AuditLog.updateMany(
        { _id: { $in: auditIds } },
        { $set: { status: "committed" } },
        { session: dbSession }
      );
    });

    return res.redirect(redirectQuery({
      academicSession, className, section, term, notice: `saved-${auditEntries.length}`
    }));
  } catch (error) {
    console.error("Admin marks correction save error:", error);
    return res.status(400).send(`Unable to save marks: ${error.message || "Please try again."}`);
  } finally {
    if (dbSession) await dbSession.endSession().catch(() => {});
  }
});

module.exports = router;
