const jwt = require("jsonwebtoken");

/**
 * Marks editing is available to authenticated editor/superadmin accounts.
 * A second, long-lived email-verification cookie is intentionally not used:
 * every marks submission is protected by its own administrator OTP.
 */
module.exports = function verifyEdit(req, res, next) {
    try {
        const loginToken = req.cookies?.stadminis;
        if (!loginToken) {
            return res.redirect("/stcolumbus/admin/manage/login");
        }

        const decoded = jwt.verify(loginToken, process.env.JWTKEYIS);

        if (decoded.blocked) {
            return res.status(403).send("This account is blocked.");
        }

        if (!["editor", "superadmin"].includes(decoded.role)) {
            return res.status(403).send("You are not permitted to edit student marks.");
        }

        // The existing edit page URL contains the signed-in email.
        if (
            req.params?.id &&
            String(req.params.id).toLowerCase() !== String(decoded.email || "").toLowerCase()
        ) {
            return res.status(403).send("The edit URL does not match the signed-in account.");
        }

        if (!decoded.id || !decoded.uniqId || !decoded.email) {
            return res.status(401).send("Your login session is incomplete. Please sign in again.");
        }

        req.user = decoded;
        req.editVerified = null;
        return next();
    } catch (error) {
        console.error("verifyEdit authentication error:", error.message);
        res.clearCookie("stadminis", { path: "/" });
        return res.redirect("/stcolumbus/admin/manage/login");
    }
};
