

const express = require("express");
// ==========================================================
// SUPER ADMIN RESULT PRINT CONTROLLERS
// ==========================================================

const showClassResultPrintPage =
    require("../controllers/ResultPrint/showClassResultPrintPage.js")

const getClassStudentsForPrint =
    require("../controllers/ResultPrint/getClassStudentsForPrint.js");

const printSelectedClassResults =
    require("../controllers/ResultPrint/printSelectedClassResults.js");

const printAllClassResults =
    require("../controllers/ResultPrint/printAllClassResults.js");


const adminroute = express.Router();
const adminManagment = express.Router();
const { adminAccountAvt, saveAdminAccountAvt } = require("../utils/updateAdminAccountImg.js");
const { checkAdminAsSuperadmin } = require("../middleware/checkAdmin.js");
const jwt = require("jsonwebtoken")
const { checkAdmin, checkAdminAsEditor } = require("../middleware/checkAdmin.js");



const multer = require("multer");
const XLSX = require("xlsx");

const Student = require("../models/studentlist.js");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

// ======================accpunt Handlers==============
const {
  handleStAdmin,
  hadnleLoginForm,
  handleForgotForm,
  hadnleSignupForm,
  setNewPass,
} = require("../handler/stcolumbusadmin.js");
//==============UserAdmin Updates Handler=============================
const {
  handleUpdateAdminImg,
  handleUpdateAdminDet,
  handleDeleteAdmin,
  hadnleUpdateBySuperAdmin,
} = require("../handler/stcolumbusadmin.js");
const { storeOtp, getOtp,storeEditOtp, getEditOtp } = require("../utils/redis.js");
const UserAdmin = require("../models/userAdmin.js");
const modifiedemail = require("../utils/modifyemail.js");
const sendOtp = require("../handler/auth.controller.js");

//==================admin work=================================
adminroute.route("").get(handleStAdmin);
adminroute
  .route("/update/img/:id")
  .get((req, res) =>
    res.render("takeFile.ejs", {
      id: req.params.id,
      adminUpdate: false,
      userAdminUpdate: true,
      galleryUpdate: false,
      noticeUpdate: false,
    })
  )
  .post(adminAccountAvt.single("img"), saveAdminAccountAvt, handleUpdateAdminImg);

adminroute
  .route("/update/det/:id")
  .get(async (req, res) => {
    const data = await jwt.verify(req.cookies.stadminis, process.env.JWTKEYIS)
    let fname = ""
    let lname = ""
    try {
      const name = data.name
      const newName = name.split(" ")
      fname = newName[0]
      lname = newName[1]
    } catch (err) {
      console.log(err)
    }
    res.render("updateAdminAccountDet.ejs", { id: req.params.id, pre: [fname, lname, data.email] })
  })
  .post(handleUpdateAdminDet);

adminroute
  .route("/update/det/superadmin/:id")
  .get(checkAdminAsSuperadmin, async (req, res) => {
    const target = await UserAdmin.findById(req.params.id).select("uniqId role blocked status").lean();
    if (!target) return res.status(404).send("Admin not found");
    res.render("updateBySuperAdmin.ejs", { id: req.params.id, target });
  })
  .post(checkAdminAsSuperadmin, hadnleUpdateBySuperAdmin);

adminroute.route("/delete/:id").get(checkAdminAsSuperadmin, handleDeleteAdmin);


//=======================admin login logout section=========================================
adminManagment
  .route("/login")
  .get((req, res) => {
    if (req.cookies.stadminis) {
      return res.redirect("/stcolumbus/jaj/ekdara/admin");
    }
    res.render("loginForm.ejs");
  })
  .post(hadnleLoginForm);

adminManagment
  .route("/signup")
  .get(checkAdminAsSuperadmin, (req, res) => res.render("signupForm.ejs"))
  .post(checkAdminAsSuperadmin, hadnleSignupForm);

adminManagment
  .route("/forgot/pass")
  .get((req, res) => res.render("forgotAdminPass.ejs", { user: false }))
  .post(handleForgotForm);
  
adminManagment.route("/forgot/pass/setpass").post(setNewPass)


adminManagment.route("/change/pass").get((req, res) => {
  res.render("forgotAdminPass.ejs", { user: true });
});


adminManagment.route("/logout").get((req, res) => {
  res.cookie("stadminis", null, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    expires: new Date(Date.now()),
  });
  res.redirect('/stcolumbus/admin/manage/login')
})

adminManagment
  .route("/verify/email/:id")
  .get(async (req, res) => {
    console.log(req.params.id);
    let otp = await getOtp(req.params.id);
    if (!otp) {
      const unqid = await UserAdmin.findOne({ email: req.params.id }).select('uniqId');
      otp = await sendOtp(req.params.id, unqid.uniqId,edit=false);
      if (otp) {
        storeOtp(req.params.id, otp)
        const email = req.params.id;
        const modified = await modifiedemail(email)
        console.log("otp sent again", modified);
        
        res.render("Otp.ejs", { memail: modified, email:email, reenter: false, edit: false  })
    }
    else {
        res.redirect("http://localhost:3000/stcolumbus/admin/manage/forgot/pass")
    }
} else {
    const email = req.params.id;
    const modified = await modifiedemail(email)
    console.log("otp sent again", modified);
      res.render("Otp.ejs", { memail: modified, email:email, reenter: false, edit: false  })
    }
  })
  .post(async (req, res) => {
    const id = req.params.id
    const otp = await getOtp(id)
    if (otp == req.body.fotp) {
      console.log("otp matched");
      res.render("forgotAdminPass.ejs", {
        user: true,
        idOrEmail: id
      });
    } else {
      const email = req.params.id;
      const modified = await modifiedemail(email)
      console.log("otp not matched", modified);
      res.render("Otp.ejs", { memail: modified, email, reenter: true, edit: false })
    }
  })


adminManagment
    .route("/verify/email/edit/:id")
    .get(checkAdmin, checkAdminAsEditor, (req, res) => {
        try {
            const decoded = jwt.verify(req.cookies.stadminis, process.env.JWTKEYIS);
            if (String(req.params.id).toLowerCase() !== String(decoded.email || "").toLowerCase()) {
                return res.status(403).send("The requested email does not match the signed-in account.");
            }
            return res.redirect(`/marksheet/edit/${encodeURIComponent(decoded.email)}`);
        } catch (error) {
            console.error("Marks edit access redirect error:", error.message);
            return res.redirect("/stcolumbus/admin/manage/login");
        }
    })
    .post(checkAdmin, checkAdminAsEditor, (req, res) => {
        try {
            const decoded = jwt.verify(req.cookies.stadminis, process.env.JWTKEYIS);
            return res.redirect(`/marksheet/edit/${encodeURIComponent(decoded.email)}`);
        } catch (error) {
            return res.redirect("/stcolumbus/admin/manage/login");
        }
    });


adminroute
  .get("/import-students", checkAdmin, (req, res) => {
    return res.redirect("/stcolumbus/jaj/ekdara/admin/tools/students/manage");
  })
  .post("/import-students", checkAdmin, (req, res) => {
    return res.status(410).send(
      "The old import endpoint has been retired to prevent overwriting student records. Use Student Management → Import students from Excel/CSV."
    );
  });

// ==========================================================
// SUPER ADMIN CLASS RESULT PRINT SYSTEM
// ==========================================================
// Exact routes first

adminroute.get(
    "/result/print",checkAdmin,
    showClassResultPrintPage
);


adminroute.post(
    "/result/print/selected",checkAdmin,
    printSelectedClassResults
);


// Specific parameter routes
adminroute.get(
    "/result/print/class/:className",checkAdmin,
    getClassStudentsForPrint
);

adminroute.get(
    "/result/print/all/:className",checkAdmin,
    printAllClassResults
);



module.exports = router;
module.exports = { adminroute, adminManagment };