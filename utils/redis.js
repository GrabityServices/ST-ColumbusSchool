const client = require("../connectRedis.js");


// ==========================================
// NORMAL / FORGOT PASSWORD OTP
// ==========================================

async function storeOtp(email, otp) {

    try {

        await client.set(
            `${email}:fotp`,
            String(otp),
            {
                EX: 600
            }
        );

        console.log("Forgot OTP stored successfully");

    } catch (err) {

        console.error(
            "Error storing forgot OTP:",
            err
        );

        throw err;
    }
}


async function getOtp(email) {

    try {

        return await client.get(
            `${email}:fotp`
        );

    } catch (err) {

        console.error(
            "Error getting forgot OTP:",
            err
        );

        throw err;
    }
}


async function deleteOtp(email) {

    try {

        await client.del(
            `${email}:fotp`
        );

    } catch (err) {

        console.error(
            "Error deleting forgot OTP:",
            err
        );

        throw err;
    }
}



// ==========================================
// OLD EDIT OTP
// ==========================================

async function storeEditOtp(email, otp) {

    try {

        await client.set(
            `${email}:eotp`,
            String(otp),
            {
                EX: 60
            }
        );

        console.log("Edit OTP stored successfully");

    } catch (err) {

        console.error(
            "Error storing edit OTP:",
            err
        );

        throw err;
    }
}


async function getEditOtp(email) {

    try {

        return await client.get(
            `${email}:eotp`
        );

    } catch (err) {

        console.error(
            "Error getting edit OTP:",
            err
        );

        throw err;
    }
}


async function deleteEditOtp(email) {

    try {

        await client.del(
            `${email}:eotp`
        );

    } catch (err) {

        console.error(
            "Error deleting edit OTP:",
            err
        );

        throw err;
    }
}



// ============================================================
// MARKS EDIT SUBMISSION OTP
// ============================================================

const MARKS_EDIT_OTP_PREFIX = "marks_edit_verification:";
const MARKS_EDIT_OTP_EXPIRY = 300;

async function storeMarksEditOTP(challengeId, payload) {
    const key = `${MARKS_EDIT_OTP_PREFIX}${challengeId}`;
    await client.set(key, JSON.stringify(payload), { EX: MARKS_EDIT_OTP_EXPIRY });
    return true;
}

async function getMarksEditOTP(challengeId) {
    const data = await client.get(`${MARKS_EDIT_OTP_PREFIX}${challengeId}`);
    return data ? JSON.parse(data) : null;
}

async function incrementMarksEditOTPAttempts(challengeId) {
    const key = `${MARKS_EDIT_OTP_PREFIX}${challengeId}:attempts`;
    const attempts = await client.incr(key);
    if (attempts === 1) await client.expire(key, MARKS_EDIT_OTP_EXPIRY);
    return Number(attempts);
}

async function deleteMarksEditOTP(challengeId) {
    await client.del([
        `${MARKS_EDIT_OTP_PREFIX}${challengeId}`,
        `${MARKS_EDIT_OTP_PREFIX}${challengeId}:attempts`
    ]);
}

async function consumeMarksEditOTP(challengeId) {
    const key = `${MARKS_EDIT_OTP_PREFIX}${challengeId}`;
    const data = await client.getDel(key);
    await client.del(`${MARKS_EDIT_OTP_PREFIX}${challengeId}:attempts`);
    return data ? JSON.parse(data) : null;
}

// ============================================================
// EXPORT
// ============================================================

module.exports = {

    // Forgot password
    storeOtp,
    getOtp,
    deleteOtp,

    // Old edit OTP
    storeEditOtp,
    getEditOtp,
    deleteEditOtp,

    // NEW marks edit verification
    storeMarksEditOTP,
    getMarksEditOTP,
    incrementMarksEditOTPAttempts,
    deleteMarksEditOTP,
    consumeMarksEditOTP

};