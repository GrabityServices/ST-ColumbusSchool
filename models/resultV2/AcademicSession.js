const mongoose = require('mongoose');
const { marksheetDB } = require('../../connectdb');

const academicSessionSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true, match: /^\d{4}-\d{4}$/ },
  status: { type: String, enum: ['active', 'closed'], default: 'closed', index: true },
  openedAt: Date,
  closedAt: Date,
  openedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'userAsAdmin' },
  closedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'userAsAdmin' }
}, { timestamps: true });

academicSessionSchema.index({ status: 1 }, { unique: true, partialFilterExpression: { status: 'active' } });
module.exports = marksheetDB.model('AcademicSessionV2', academicSessionSchema);
