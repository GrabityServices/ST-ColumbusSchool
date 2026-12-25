const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: mongoose.Schema.Types.Mixed, default: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'userAsAdmin' }
}, { timestamps: true });
module.exports = mongoose.models.SystemSetting || mongoose.model('SystemSetting', schema);
