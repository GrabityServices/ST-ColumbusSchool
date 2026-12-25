const mongoose = require("mongoose");
const { marksheetDB } = require("../connectdb");

const schema = new mongoose.Schema({
  academicSession: { type: String, required: true, trim: true },
  className: { type: String, required: true, trim: true },
  section: { type: String, required: true, trim: true },
<<<<<<< HEAD
  term: { type: String, required: true, enum: ["I", "II", "ALL"] },
=======
  term: { type: String, required: true, enum: ["I", "II"] },
>>>>>>> origin/main
  examType: { type: String, required: true },
  admissionNumber: { type: String, required: true, trim: true },
  studentName: { type: String, required: true, trim: true },
  subject: { type: String, required: true, trim: true },
  oldValue: { type: Number, required: true },
  newValue: { type: Number, required: true },
  actorId: { type: String, required: true },
  actorName: { type: String, default: "Admin" },
  actorEmail: { type: String, default: "" },
  actorRole: { type: String, required: true },
  status: { type: String, enum: ["pending", "committed", "failed"], default: "pending", index: true },
  failureMessage: { type: String, default: "" }
}, { timestamps: true, collection: "admin_marks_edit_audit_v1" });

schema.index({ academicSession: 1, className: 1, section: 1, createdAt: -1 });
module.exports = marksheetDB.models.AdminMarksEditAuditV1 ||
  marksheetDB.model("AdminMarksEditAuditV1", schema);
