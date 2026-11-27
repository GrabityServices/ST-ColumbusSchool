const mongoose = require('mongoose');
const { marksheetDB } = require('../../connectdb');

const enrollmentSchema = new mongoose.Schema({
  admissionNo: { type: String, required: true, trim: true },
  academicSession: { type: String, required: true, index: true },
  className: { type: String, required: true, trim: true },
  section: { type: String, required: true, trim: true, uppercase: true },
  rollNo: { type: Number, required: true, min: 1 },
  studentName: { type: String, required: true, trim: true },
  fatherName: { type: String, default: '' },
  motherName: { type: String, default: '' },
  dateOfBirth: Date,
  gender: String,
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  sourceStudentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' }
}, { timestamps: true });

enrollmentSchema.index({ admissionNo: 1, academicSession: 1 }, { unique: true });
enrollmentSchema.index({ academicSession: 1, className: 1, section: 1, rollNo: 1 }, { unique: true });
module.exports = marksheetDB.model('StudentEnrollmentV2', enrollmentSchema);
