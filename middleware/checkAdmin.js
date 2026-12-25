const jwt = require("jsonwebtoken");
const UserAdmin = require("../models/userAdmin");
const SystemSetting = require("../models/systemSettings");

async function getLiveAdmin(req) {
  const token = req.cookies?.stadminis;
  if (!token) return null;
  const decoded = jwt.verify(token, process.env.JWTKEYIS);
  const user = await UserAdmin.findById(decoded.id).select("name email uniqId role blocked status permissions").lean();
  if (!user || user.blocked || user.status === "inactive") return null;
  const isTeacher = String(user.uniqId || "").startsWith("S0");
  if (isTeacher) {
    const setting = await SystemSetting.findOne({ key: "teacherDashboardEnabled" }).lean();
    if (setting && setting.value === false) return { denied: "dashboard-disabled", user };
  }
  return { ...decoded, ...user, id: String(user._id), _id: user._id };
}

function checkAdmin(req, res, next) {
  getLiveAdmin(req).then((admin) => {
    if (!admin) return res.redirect("/stcolumbus/admin/manage/login");
    if (admin.denied) {
      res.clearCookie("stadminis", { path: "/" });
      return res.status(403).send("Teacher/Admin dashboard access is currently disabled by the Super Admin.");
    }
    req.adminUser = admin;
    return next();
  }).catch(() => res.redirect("/stcolumbus/admin/manage/login"));
}

function checkAdminAsEditor(req, res, next) {
  getLiveAdmin(req).then((admin) => {
    if (!admin) return res.redirect("/stcolumbus/admin/manage/login");
    if (admin.denied) return res.status(403).send("Dashboard access is disabled.");
    if (!String(admin.uniqId || "").startsWith("S0") && String(admin.uniqId || "").charAt(1).toUpperCase() === "E") { req.adminUser = admin; return next(); }
    return res.redirect("/stcolumbus/jaj/ekdara/admin");
  }).catch(() => res.redirect("/stcolumbus/admin/manage/login"));
}

function checkAdminAsSuperadmin(req, res, next) {
  getLiveAdmin(req).then((admin) => {
    if (!admin) return res.redirect("/stcolumbus/admin/manage/login");
    if (admin.role !== "superadmin") return res.redirect("/stcolumbus/jaj/ekdara/admin");
    req.adminUser = admin;
    return next();
  }).catch(() => res.redirect("/stcolumbus/admin/manage/login"));
}


function checkAdminAsSuperadminOrEditor(req, res, next) {
  getLiveAdmin(req).then((admin) => {
    if (!admin) return res.redirect("/stcolumbus/admin/manage/login");
    const id = String(admin.uniqId || "");
    const isTeacher = id.startsWith("S0");
    const isEditor = !isTeacher && id.charAt(1).toUpperCase() === "E";
    if (admin.role !== "superadmin" && !isEditor) {
      return res.status(403).send("Access denied. Super Admin or Editor access is required.");
    }
    req.adminUser = admin;
    return next();
  }).catch(() => res.redirect("/stcolumbus/admin/manage/login"));
}

module.exports = { checkAdmin, checkAdminAsEditor, checkAdminAsSuperadmin, checkAdminAsSuperadminOrEditor };
