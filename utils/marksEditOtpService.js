const crypto = require("crypto");
const {
    storeMarksEditOTP,
    getMarksEditOTP,
    incrementMarksEditOTPAttempts,
    deleteMarksEditOTP,
    consumeMarksEditOTP
} = require("./redis");

const OTP_TTL_SECONDS = 300;
const MAX_OTP_ATTEMPTS = 5;

function generateOTP() {
    return crypto.randomInt(100000, 1000000).toString();
}
function generateChallengeId() {
    return crypto.randomBytes(32).toString("hex");
}
function sha256(value) {
    return crypto.createHash("sha256").update(String(value)).digest("hex");
}
function stableValue(value) {
    if (Array.isArray(value)) return value.map(stableValue);
    if (value && typeof value === "object") {
        return Object.keys(value).sort().reduce((out, key) => {
            out[key] = stableValue(value[key]);
            return out;
        }, {});
    }
    return value;
}
function marksPayloadFingerprint(body = {}) {
    const payload = { ...body };
    delete payload.otp;
    delete payload.otpChallengeId;
    return sha256(JSON.stringify(stableValue(payload)));
}

async function createMarksEditOTP({ user, admissionNumber, className, examType, body }) {
    if (!user?.id || !user?.uniqId || !user?.email) {
        throw new Error("Authenticated teacher identity is missing.");
    }
    const challengeId = generateChallengeId();
    const otp = generateOTP();
    await storeMarksEditOTP(challengeId, {
        otpHash: sha256(otp),
        userId: String(user.id),
        uniqId: String(user.uniqId),
        email: String(user.email).toLowerCase(),
        admissionNumber: String(admissionNumber),
        className: String(className),
        examType: String(examType),
        payloadHash: marksPayloadFingerprint(body),
        createdAt: Date.now()
    });
    return { challengeId, otp, expiresIn: OTP_TTL_SECONDS };
}

async function verifyMarksEditOTP({ challengeId, otp, user, admissionNumber, className, examType, body }) {
    const cleanChallengeId = String(challengeId || "").trim();
    const cleanOTP = String(otp || "").trim();
    if (!cleanChallengeId || !/^\d{6}$/.test(cleanOTP)) {
        return { success: false, message: "Enter the valid 6-digit OTP." };
    }
    const stored = await getMarksEditOTP(cleanChallengeId);
    if (!stored) {
        return { success: false, message: "OTP expired or already used. Submit the marks again to request a new OTP." };
    }

    const matchesContext =
        String(stored.userId) === String(user?.id) &&
        String(stored.uniqId) === String(user?.uniqId) &&
        String(stored.email).toLowerCase() === String(user?.email || "").toLowerCase() &&
        String(stored.admissionNumber) === String(admissionNumber) &&
        String(stored.className) === String(className) &&
        String(stored.examType) === String(examType) &&
        stored.payloadHash === marksPayloadFingerprint(body);

    if (!matchesContext) {
        return { success: false, message: "This OTP does not match your account or the marks currently submitted. Submit again to get a fresh OTP." };
    }

    const attempts = await incrementMarksEditOTPAttempts(cleanChallengeId);
    const submittedHash = Buffer.from(sha256(cleanOTP), "hex");
    const expectedHash = Buffer.from(String(stored.otpHash || ""), "hex");
    const validHash = submittedHash.length === expectedHash.length &&
        crypto.timingSafeEqual(submittedHash, expectedHash);

    if (!validHash) {
        if (attempts >= MAX_OTP_ATTEMPTS) {
            await deleteMarksEditOTP(cleanChallengeId);
            return { success: false, message: "Too many incorrect attempts. Submit the marks again to request a new OTP." };
        }
        return { success: false, message: `Incorrect OTP. ${MAX_OTP_ATTEMPTS - attempts} attempt(s) remaining.` };
    }

    // Atomic consume prevents two parallel requests from reusing one OTP.
    const consumed = await consumeMarksEditOTP(cleanChallengeId);
    if (!consumed || consumed.otpHash !== stored.otpHash) {
        return { success: false, message: "This OTP has already been used. Submit the marks again to request a new OTP." };
    }

    return { success: true };
}

module.exports = { createMarksEditOTP, verifyMarksEditOTP };
