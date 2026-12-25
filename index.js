const express = require("express");
const dotenv = require("dotenv");

dotenv.config();
const {connectDB} = require("./connectdb");
const stcolumbus = require("./routes/routes.js");
const Path = require("path");
const logging = require("./middleware/logging.js");
const errorHandler = require("./middleware/errorHandler.js");
const uniqueUser = require("./middleware/countVisiter.js");
const cookieParser = require("cookie-parser");
const { adminroute } = require("./routes/adminRoutes.js");
const Admin = require("./models/admins.js");
const Gallery = require("./models/gallery.js");
const Notice = require("./models/notice.js");
const { checkAdmin, checkAdminAsEditor, checkAdminAsSuperadmin } = require("./middleware/checkAdmin.js");
const { adminManagment } = require("./routes/adminRoutes.js");
const handleAdmissionForm = require("./handler/handelAdmissionForm.js");
const Admission = require("./models/admission.js");
const Feestuct = require("./models/feeStructure.js");
const adminMarksEditRoutes =
    require("./routes/adminMarksEditRoutes.js");
<<<<<<< HEAD
const adminToolsRoutes = require("./routes/adminToolsRoutes.js");
const Contact = require("./models/contact.js");
const SystemSetting = require("./models/systemSettings.js");
=======
const Contact = require("./models/contact.js");
>>>>>>> origin/main

const {
  getPublicKey,
  subscribePush,
} = require("./controllers/pushController.js");


// require("./utils/codeCleanup.js")
const app = express();

app.use(express.urlencoded({
    extended: true
}));

app.use(
  express.urlencoded({
    extended: true,
    parameterLimit: 20000,
    limit: "10mb",
  }),
);

app.use(express.json());


const cors = require('cors');
const allowedOrigin = process.env.ALLOWED_ORIGNI;
const { logUnauthorizedOrigin } = require("./middleware/logUnauthorizedOrigin");
const VideoGall = require("./models/videoEmbedded.js");
const client = require("./connectRedis.js");
const marksheet = require("./routes/marksheet.js");
const CheckResult = require("./handler/check.result.js");
app.set("view engine", "ejs");
const otpRoutes = require("./routes/otp");


app.set("views", Path.join(__dirname, "views"));
app.use(express.static(Path.join(__dirname, "public")));
app.use(express.static(Path.join(__dirname, "assets")));
// app.use(express.static('public'))

app.use(cookieParser());
// app middelwares---------------------------------------
app.use(logging);
app.use(uniqueUser);


// app.use(
  //   cors({
    //     origin: true,          // Allow all origins
    //     methods: ["GET", "POST"], // Expand if needed
    //     credentials: true,     // Keep if you need cookies/auth
    //   })
    // );
    
    // app apis for manage data --------------------------------------------
    
    const schoolistAttendance =
    require("./routes/schoolistAttendance");
    const exportRoutes = require("./routes/export");
    
    app.use("/api/otp", otpRoutes);
    app.use("/home", checkAdmin, stcolumbus);
    app.use("/stcolumbus/jaj/ekdara/admin", checkAdmin, adminroute);
<<<<<<< HEAD
app.use("/stcolumbus/jaj/ekdara/admin/tools", checkAdmin, adminToolsRoutes);
=======
>>>>>>> origin/main
    app.use("/stcolumbus/admin/manage", adminManagment);
    app.use("/data",checkAdmin,checkAdminAsSuperadmin, exportRoutes);
    app.use("/admin/marks-edit",checkAdmin, adminMarksEditRoutes);


app.use("/marksheet",checkAdmin , marksheet);
// webpage routes
app.get("/", async (req, res) => {
  try {
    const admins = await Admin.find({});
    const titles = await Gallery.distinct("title");
    let gallery = await Promise.all(
      titles.map(async (tit) => {
        const data = await Gallery.findOne({ title: tit });
        return data;
      })
    );
<<<<<<< HEAD
    const popupSetting = await SystemSetting.findOne({ key: "publicHomePopups" }).lean();
    const configuredPopups = Array.isArray(popupSetting?.value) ? popupSetting.value : [];
    const defaultPopups = [{ slot: 1, active: true, tag: "YOUR CHILD'S FUTURE STARTS HERE", title: "Admissions Open 2027–28", description: "Give your child the right foundation for a brighter future. Join St. Columbus Public School, Ekdara, Jhajha.", image: "/images/admopen.png", buttonText: "Apply for Admission", link: "/admission/form", footer: "Quality Education · Values · Excellence" }];
    const popups = (configuredPopups.length ? configuredPopups : defaultPopups).filter(item => item && item.active && item.title && item.image).slice(0, 5);
    res.render("home.ejs", { admins, gallery, popups, popupsVersion: popupSetting?.updatedAt ? new Date(popupSetting.updatedAt).getTime() : "default" });
=======
    res.render("home.ejs", { admins, gallery });
>>>>>>> origin/main
  } catch (err) {
    console.error(err);
    res.status(500).send("Error occurred");
  }
});

app.get("/academics", async (req, res) => {
  res.render("academics.ejs");
});

app.get("/about", async (req, res) => {
  const admins = await Admin.find({});

  res.render("about.ejs", { admins });
});

app.get("/notice", async (req, res) => {
  const notices = await Notice.find({}).sort({ messDate: -1 });
  res.render("notices.ejs", { notices });
});

app.get("/contact", (req, res) => {
  res.render("contact.ejs");
});

app.post("/contact", async (req, res) => {
  try {
    const { name, email, mess, location } = req.body;

    // Basic validation
    if (!name || !email || !mess) {
      return res.status(400).json({ message: "All fields are required." });
    }

    // Check if email already submitted
    const existingContact = await Contact.findOne({ email: email.trim() });
    if (existingContact) {
      return res.status(400).json({ message: "This email has already submitted a form." });
    }

    // Save to DB
    await Contact.create({ name, email, mess, location });

    // Send success response
    res.status(200).json({ message: "Message sent successfully!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to send message. Please try again." });
  }
});

app.get("/gallery", async (req, res) => {
  let images = await Gallery.find({});
  const videos = await VideoGall.find({}).sort({createdAt: -1});
  res.render("gallery.ejs", { images, videos });
});

app.get("/admission", async (req, res) => {
  const fee = await Feestuct.find({});
  res.render("admission.ejs", { fees: fee[0] });
});

app.get("/admission/form", (req, res) => {
  res.render("addFrom.ejs");
});
app.post("/admission/form", handleAdmissionForm);

app.get("/admission/getEnroll", (req, res) => {
  res.render("getAdmissionInfo.ejs");
});

app.post("/admission/getEnroll", async (req, res) => {
  const newAdmission = await Admission.findOne({
    $or: [{ email: req.body.emailorID }, { processId: req.body.emailorID }],
  });

  if (newAdmission) {
    return res.render("processid.ejs", { data: newAdmission, editor: false });
  }
  res.send("No admission filled with email : " + req.body.emailorID);
});

app.get("/check/result",(req,res)=>{
  res.render("student-result-page.ejs")
})

app.get("/check/result", (req, res) => {

    res.render(
        "student-result-page.ejs",
        {
            error: null
        }
    );

});

app.post("/check/result", CheckResult );

app.get(
    "/push/public-key",
    getPublicKey
  );

app.post(
    "/push/subscribe",
    subscribePush
  );



// error handling ----------------
app.use(errorHandler);

app.use((req, res) => {
  res.render("404.ejs", { path: req.path });
});

// ---------------------------- Listening--------------------------

const PORT = process.env.PORT || 8000;
async function main() {
  await connectDB()
    .then(() => console.log("DB connected"))
    .catch((err) => {
      console.log("Error ", err);
    });
    
  app.listen(PORT, () => console.log(PORT,"Code cleanup need when student imported"));
}

main().catch((err) => console.log(err));
