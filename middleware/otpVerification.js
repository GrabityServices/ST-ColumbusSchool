const {
    createMarksEditOTP,
    verifyMarksEditOTP
} = require("../utils/marksEditOtpService");
const sendOTPVerificationEmail = require("../utils/sendOTPVerificationEmail");

async function requireMarksEditOTP(req, res, next) {
    try {
        const admissionNumber = String(req.params?.admissionNumber || "").trim();
        const bodyAdmissionNumber = String(req.body?.studentId || "").trim();
        const className = String(req.body?.class || "").trim();
        const examType = String(req.body?.examType || "").trim();

        if (!admissionNumber || bodyAdmissionNumber !== admissionNumber) {
            return res.status(400).json({ success: false, message: "Student admission number is missing or does not match the edit URL." });
        }
        if (!className || !examType) {
            return res.status(400).json({ success: false, message: "Class and examination are required." });
        }
        if (!req.user?.id || !req.user?.uniqId || !req.user?.email) {
            return res.status(401).json({ success: false, message: "Please sign in again before editing marks." });
        }

        const challengeId = String(req.body?.otpChallengeId || "").trim();
        const enteredOTP = String(req.body?.otp || "").trim();

        if (!challengeId || !enteredOTP) {
            const challenge = await createMarksEditOTP({
                user: req.user, admissionNumber, className, examType, body: req.body
            });

            try {
                const emailResult = await sendOTPVerificationEmail({
                    otp: challenge.otp,
                    teacherId: req.user.uniqId,
                    teacherName: req.user.name,
                    studentId: admissionNumber,
                    className,
                    examType
                });
                console.info("Marks-edit OTP sent", {
                    teacherUniqId: req.user.uniqId,
                    admissionNumber, className, examType,
                    recipient: emailResult.recipient
                });
            } catch (emailError) {
                const { deleteMarksEditOTP } = require("../utils/redis");
                await deleteMarksEditOTP(challenge.challengeId);
                throw emailError;
            }

            return res.status(202).json({
                success: false,
                verificationRequired: true,
                message: "A verification OTP has been sent to the school administrator.",
                otpChallengeId: challenge.challengeId,
                expiresIn: challenge.expiresIn
            });
        }

        const verification = await verifyMarksEditOTP({
            challengeId, otp: enteredOTP, user: req.user,
            admissionNumber, className, examType, body: req.body
        });

        if (!verification.success) {
            return res.status(401).json({
                success: false,
                verificationRequired: true,
                message: verification.message
            });
        }

        req.marksEditOtpVerified = true;
        return next();
    } catch (error) {
        console.error("Marks edit OTP middleware error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to send or verify the marks-edit OTP. Check administrator email configuration."
        });
    }
}

module.exports = { requireMarksEditOTP };
