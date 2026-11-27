
const sendEmail = require("../mail/user.mailtrap");
const TEMPLATE = require("../mail/marksEditVerificationEmail");

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
}

async function sendOTPVerificationEmail({ otp, teacherId, teacherName, studentId, className, examType }) {
    const recipient = String(
        process.env.MARKS_EDIT_OTP_EMAIL || process.env.GMAIL_USER || ""
    ).trim();

    if (!recipient) {
        throw new Error("Set MARKS_EDIT_OTP_EMAIL or GMAIL_USER in .env before enabling marks editing.");
    }

    const replacements = {
        "{verificationCode}": escapeHtml(otp),
        "{teacherId}": escapeHtml(teacherId),
        "{teacherName}": escapeHtml(teacherName),
        "{studentId}": escapeHtml(studentId),
        "{className}": escapeHtml(className),
        "{examType}": escapeHtml(examType)
    };

    let message = TEMPLATE;
    for (const [token, value] of Object.entries(replacements)) message = message.replaceAll(token, value);

    const sent = await sendEmail(
        message,
        "Marks Editing OTP — St. Columbus Public School",
        "MARKS_EDIT_SECURITY",
        recipient
    );
    if (!sent) throw new Error("Unable to send marks-edit OTP to the configured administrator email.");
    return { recipient };
}

module.exports = sendOTPVerificationEmail;

