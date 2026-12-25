const fs = require("fs");
const path = require("path");

function recordMarksEditAudit(entry) {
    const logsDir = path.join(process.cwd(), "logs");
    fs.mkdirSync(logsDir, { recursive: true });
    const file = path.join(logsDir, "marks-edit-audit.jsonl");

    const record = {
        event: "STUDENT_MARKS_UPDATED",
        timestamp: new Date().toISOString(),
        editedBy: {
            userId: String(entry.userId || ""),
            uniqId: String(entry.uniqId || ""),
            name: String(entry.name || ""),
            email: String(entry.email || "")
        },
        student: {
            admissionNumber: String(entry.admissionNumber || ""),
            name: String(entry.studentName || ""),
            className: String(entry.className || "")
        },
        examType: String(entry.examType || ""),
        changedFields: entry.changedFields || {},
        ip: String(entry.ip || ""),
        userAgent: String(entry.userAgent || "")
    };

    fs.appendFileSync(file, JSON.stringify(record) + "\n", {
        encoding: "utf8",
        mode: 0o600
    });
    return record;
}

module.exports = recordMarksEditAudit;
