const express = require('express');
const multer = require('multer');
const XLSX = require('xlsx');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const UserAdmin = require('../models/userAdmin');
const Student = require('../models/studentlist');
const StudentEnrollment = require('../models/resultV2/StudentEnrollment');
const AcademicSession = require('../models/resultV2/AcademicSession');
const SystemSetting = require('../models/systemSettings');
const { checkAdminAsSuperadminOrEditor } = require('../middleware/checkAdmin');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
router.use(checkAdminAsSuperadminOrEditor);
const popupUpload = upload.fields([1,2,3,4,5].map(n => ({ name: `image${n}`, maxCount: 1 })));
const POPUP_KEY = 'publicHomePopups';
const POPUP_UPLOAD_DIR = path.join(__dirname, '..', 'assets', 'popupImages');
const DEFAULT_POPUPS = [{ slot: 1, active: true, tag: 'BUILD A BRIGHTER FUTURE', title: 'Admissions Open 2027–28', description: 'Give your child the right foundation for a brighter future. Join St. Columbus Public School, Ekdara, Jhajha.', image: '/images/admopen.png', buttonText: 'Apply for Admission', link: '/admission/form', footer: 'Quality Education · Values · Excellence' }];
const SKILLS = ['listening','speaking','reading','writing','collaboration','peers','teachers','discipline','cleanliness','artCraft','drawing','musicDanceDrama'];
const SUBJECTS = ['english','hindi','math','gsc','gk','sst','computer','language'];
const EXAMS = ['PT1','PT2','Halfyearly','PT3','PT4','Annual'];
const CLASSES = ['Nursery','LKG','UKG','1','2','3','4','5','6','7','8'];
const sessionName = v => /^\d{4}-\d{4}$/.test(String(v || '').trim());

const normalizeClassValue = value => String(value || '').trim()
  .replace(/^STD[-\s]*/i, '')
  .replace(/^CLASS[-\s]*/i, '')
  .trim();

const getStudentClass = student => normalizeClassValue(
  student?.className || student?.class || student?.house || ''
);

const normalizeSessionValue = value => {
  const text = String(value || '').trim();
  const match = text.match(/^(\d{4})-(\d{2})$/);
  return match ? `${match[1]}-${match[1].slice(0, 2)}${match[2]}` : text;
};

// The StudentEnrollment collection was empty in the supplied project.
// Seed only missing rows for the active session; never change an existing
// enrollment and never copy a student from a different explicitly stored session.
async function ensureActiveSessionEnrollments(session) {
  const existingRows = await StudentEnrollment.find({ academicSession: session })
    .select('admissionNo').lean();
  const totalEnrollments = await StudentEnrollment.estimatedDocumentCount();
  // First-run bootstrap only. Once any session has enrollments, a new session
  // must be populated explicitly through the import workflow.
  if (totalEnrollments > 0 && existingRows.length === 0) return { created: 0, skipped: 0 };
  const existingAdmissions = new Set(existingRows.map(row => String(row.admissionNo)));
  const masters = await Student.find({ status: { $ne: 'Inactive' } }).lean();
  let created = 0;
  for (const student of masters) {
    const admissionNo = String(student.admissionNo || student.admissionNumber || '').trim();
    const className = getStudentClass(student);
    const section = String(student.section || 'A').trim().toUpperCase();
    const rollNo = Number(student.rollNo ?? student.rollNumber);
    const studentName = String(student.studentName || student.name || '').trim();
    if (!admissionNo || existingAdmissions.has(admissionNo) || !className ||
        !studentName || !Number.isInteger(rollNo) || rollNo < 1) continue;
    try {
      await StudentEnrollment.create({
        admissionNo, academicSession: session, className, section, rollNo,
        studentName, fatherName: student.fatherName || '',
        motherName: student.motherName || '', dateOfBirth: student.dateOfBirth,
        gender: student.gender, status: 'Active', sourceStudentId: student._id
      });
      existingAdmissions.add(admissionNo);
      created++;
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
  return { created, skipped: masters.length - created };
}




// Public home-page promotional popups (maximum five editable slots).
router.get('/popups', checkAdminAsSuperadminOrEditor, async (req, res) => {
  const setting = await SystemSetting.findOne({ key: POPUP_KEY }).lean();
  const saved = Array.isArray(setting?.value) ? setting.value : [];
  const slots = Array.from({ length: 5 }, (_, i) => {
    const current = saved.find(x => Number(x.slot) === i + 1) || DEFAULT_POPUPS.find(x => x.slot === i + 1) || {};
    return { slot: i + 1, active: Boolean(current.active), tag: current.tag || '', title: current.title || '', description: current.description || '', image: current.image || '', buttonText: current.buttonText || '', link: current.link || '', footer: current.footer || '' };
  });
  res.render('admin/popup-management', { popups: slots, message: req.query.saved ? 'Popup settings saved.' : '' });
});

router.post('/popups', checkAdminAsSuperadminOrEditor, popupUpload, async (req, res) => {
  try {
    fs.mkdirSync(POPUP_UPLOAD_DIR, { recursive: true });
    const existingSetting = await SystemSetting.findOne({ key: POPUP_KEY }).lean();
    const existing = Array.isArray(existingSetting?.value) ? existingSetting.value : [];
    const popups = [];
    for (let slot = 1; slot <= 5; slot++) {
      const old = existing.find(x => Number(x.slot) === slot) || DEFAULT_POPUPS.find(x => x.slot === slot) || {};
      const file = req.files?.[`image${slot}`]?.[0];
      let image = String(req.body[`imageUrl${slot}`] || old.image || '').trim();
      if (file) {
        if (!/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) return res.status(400).send(`Popup ${slot}: upload JPG, PNG, WEBP or GIF image only.`);
        const ext = ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' })[file.mimetype];
        const filename = `popup-${slot}${ext}`;
        fs.writeFileSync(path.join(POPUP_UPLOAD_DIR, filename), file.buffer);
        image = `/popupImages/${filename}`;
      }
      const title = String(req.body[`title${slot}`] || '').trim();
      const description = String(req.body[`description${slot}`] || '').trim();
      const active = req.body[`active${slot}`] === 'on';
      const buttonText = String(req.body[`buttonText${slot}`] || '').trim().slice(0, 60);
      let link = String(req.body[`link${slot}`] || '').trim().slice(0, 500);
      if (link && !link.startsWith('/') && !/^https:\/\//i.test(link)) return res.status(400).send(`Popup ${slot}: button link must be a local path or HTTPS URL.`);
      if (link.startsWith('//')) return res.status(400).send(`Popup ${slot}: protocol-relative links are not allowed.`);
      if (image && image.startsWith('//')) return res.status(400).send(`Popup ${slot}: protocol-relative image URLs are not allowed.`);
      if (image && !image.startsWith('/') && !/^https:\/\//i.test(image)) return res.status(400).send(`Popup ${slot}: image must be a local path or HTTPS URL.`);
      if (active && (!title || !image)) return res.status(400).send(`Popup ${slot}: an active popup requires a title and an image.`);
      popups.push({
        slot, active, tag: String(req.body[`tag${slot}`] || '').trim().slice(0, 150),
        title: title.slice(0, 150), description: description.slice(0, 1200), image,
        buttonText, link,
        footer: String(req.body[`footer${slot}`] || '').trim().slice(0, 180)
      });
    }
    await SystemSetting.findOneAndUpdate({ key: POPUP_KEY }, { $set: { value: popups, updatedBy: req.adminUser._id } }, { upsert: true, new: true, setDefaultsOnInsert: true });
    res.redirect('/stcolumbus/jaj/ekdara/admin/tools/popups?saved=1');
  } catch (error) {
    console.error('Home popup save failed:', error);
    res.status(500).send('Unable to save popup settings. ' + error.message);
  }
});

router.get('/control-center', checkAdminAsSuperadminOrEditor, async (req,res) => {
  const [admins, sessions, setting] = await Promise.all([
    UserAdmin.find({}).select('name email uniqId role blocked status').sort({name:1}).lean(),
    AcademicSession.find({}).sort({name:-1}).lean(),
    SystemSetting.findOne({key:'teacherDashboardEnabled'}).lean()
  ]);
  res.render('admin/control-center', { admins, sessions, teacherDashboardEnabled: setting ? setting.value !== false : true });
});

router.post('/control-center/teacher-access', checkAdminAsSuperadminOrEditor, async (req,res) => {
  const enabled = req.body.enabled === 'true';
  await SystemSetting.findOneAndUpdate({key:'teacherDashboardEnabled'}, {$set:{value:enabled,updatedBy:req.adminUser._id}}, {upsert:true,new:true,setDefaultsOnInsert:true});
  res.redirect('/stcolumbus/jaj/ekdara/admin/tools/control-center');
});

router.post('/control-center/account/:id/status', checkAdminAsSuperadminOrEditor, async (req,res) => {
  const status = req.body.status === 'active' ? 'active' : 'inactive';
  const target = await UserAdmin.findById(req.params.id);
  if (!target) return res.status(404).send('Admin account not found.');
  if (String(target._id) === String(req.adminUser._id) && status === 'inactive') return res.status(400).send('You cannot deactivate your own active Super Admin account.');
  target.status = status; target.blocked = status === 'inactive'; await target.save();
  res.redirect('/stcolumbus/jaj/ekdara/admin/tools/control-center');
});


router.get('/students/manage', async (req,res) => {
  try {
    const q = String(req.query.q || '').trim();
    const filter = q ? {$or:[
      {admissionNo:q},
      {studentName:{$regex:q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'}},
      {fatherName:{$regex:q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'}},
      {motherName:{$regex:q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'}}
    ]} : {};
    let sessions = await AcademicSession.find({}).sort({name:-1}).lean();
    if (!sessions.length) {
      const initial = process.env.RESULT_INITIAL_SESSION || '2026-2027';
      try { await AcademicSession.create({name:initial,status:'active',openedAt:new Date()}); }
      catch(e) { if(e.code!==11000) throw e; }
      sessions = await AcademicSession.find({}).sort({name:-1}).lean();
    }
    const activeSession = sessions.find(s=>s.status==='active') || sessions[0];
    if (activeSession) await ensureActiveSessionEnrollments(activeSession.name);
    const students = await Student.find(filter).sort({studentName:1}).limit(50).lean();
    const studentIds = students.map(s=>String(s._id));
    const enrollments = activeSession ? await StudentEnrollment.find({
      academicSession: activeSession.name,
      sourceStudentId: { $in: students.map(s=>s._id) }
    }).lean() : [];
    const enrollmentMap = new Map(enrollments.map(e=>[String(e.sourceStudentId),e]));
    const decorated = students.map(s=>{
      const e = enrollmentMap.get(String(s._id));
      return {...s, displayClass:e?.className || getStudentClass(s),
        displaySection:e?.section || s.section || '',
        displayRoll:e?.rollNo ?? s.rollNo ?? '',
        activeEnrollment:e || null};
    });
    res.render('admin/student-management',{
      students:decorated,sessions,activeSession:activeSession?.name || '',
      query:q,student:null,error:null,
      importMessage:req.query.imported ? `Created ${req.query.imported} new enrollment(s).` : '',
      importSummary:(()=>{try{return req.query.summary?JSON.parse(String(req.query.summary)):null;}catch(_){return null;}})()
    });
  } catch(error) {
    console.error('Student management load error:',error);
    res.status(500).send('Unable to load student management: '+error.message);
  }
});

router.post('/students/manage/add', async (req,res) => {
  try {
    const b=req.body;
    const admissionNo=String(b.admissionNo||'').trim();
    const session=String(b.academicSession||'').trim();
    const studentName=String(b.studentName||'').trim();
    const className=normalizeClassValue(b.className);
    const section=String(b.section||'A').trim().toUpperCase();
    const rollNo=Number(b.rollNo);
    const fatherName = String(b.fatherName || '').trim();
    if(!admissionNo||!studentName||!fatherName||!CLASSES.includes(className)||!section||!sessionName(session)||!Number.isInteger(rollNo)||rollNo<1)
      return res.status(400).send('Admission number, student name, father name, valid class, section, roll number and academic session are required.');
    const sessionDoc = await AcademicSession.findOne({name:session}).lean();
    if(!sessionDoc || sessionDoc.status !== 'active')
      return res.status(423).send('Only the active academic session can receive new or changed enrollments.');

    const studentStatus = b.status === 'Inactive' ? 'Inactive' : 'Active';
    let student=await Student.findOne({admissionNo});
    if(student && b.mode !== 'edit')
      return res.status(409).send('This admission number already exists. Search the student and use Edit instead of adding a duplicate.');
    if(!student && b.mode === 'edit')
      return res.status(404).send('Student record not found. Search again before editing.');
    if(student) {
      // Update only the permanent profile fields represented by the original Student model.
      student.studentName=studentName;
      student.fatherName=fatherName;
      student.motherName=String(b.motherName||'').trim();
      student.house=String(b.house||'').trim();
      student.dateOfBirth=b.dateOfBirth || undefined;
      student.gender=b.gender || undefined;
      student.mobileNo=String(b.mobileNo||'').trim();
      student.address=String(b.address||'').trim();
      // Master class fields remain a current snapshot; old session enrollment is not changed.
      student.className=className;
      student.section=section;
      student.rollNo=rollNo;
      student.session=session;
      student.status=studentStatus;
      await student.save();
    } else {
      student=await Student.create({
        admissionNo,studentName,fatherName,
        motherName:String(b.motherName||'').trim(),house:String(b.house||'').trim(),
        className,section,rollNo,dateOfBirth:b.dateOfBirth||undefined,
        gender:b.gender||undefined,mobileNo:String(b.mobileNo||'').trim(),
        address:String(b.address||'').trim(),session,status:studentStatus
      });
    }

    // Session enrollment is an upsert for this exact student + session only.
    // Existing enrollments in other sessions are never modified.
    await StudentEnrollment.findOneAndUpdate(
      {admissionNo,academicSession:session},
      {$setOnInsert:{
        admissionNo,academicSession:session,className,section,rollNo,
        studentName:student.studentName,fatherName:student.fatherName||'',
        motherName:student.motherName||'',dateOfBirth:student.dateOfBirth,
        gender:student.gender,status:'Active',sourceStudentId:student._id
      }},
      {upsert:true,new:true,runValidators:true}
    );
    // For the selected session, allow deliberate edits to that session's enrollment.
    await StudentEnrollment.updateOne(
      {admissionNo,academicSession:session},
      {$set:{className,section,rollNo,studentName:student.studentName,
        fatherName:student.fatherName||'',motherName:student.motherName||'',
        dateOfBirth:student.dateOfBirth,gender:student.gender,status:studentStatus,
        sourceStudentId:student._id}}
    );
    res.redirect('/stcolumbus/jaj/ekdara/admin/tools/students/manage?q='+encodeURIComponent(admissionNo));
  } catch(e) {
    console.error('Student create/update error',e);
    res.status(400).send('Unable to save student: '+e.message);
  }
});

router.get('/students/manage/:id', async (req,res) => {
  try {
    const [student,sessions]=await Promise.all([
      Student.findById(req.params.id).lean(),
      AcademicSession.find({}).sort({name:-1}).lean()
    ]);
    if(!student) return res.status(404).send('Student not found.');
    const activeSession=sessions.find(s=>s.status==='active') || sessions[0];
    if(activeSession) await ensureActiveSessionEnrollments(activeSession.name);
    const enrollments=await StudentEnrollment.find({admissionNo:student.admissionNo}).sort({academicSession:-1}).lean();
    const selectedEnrollment=enrollments.find(e=>e.academicSession===activeSession?.name) || enrollments[0] || null;
    const normalizedStudent={
      ...student,
      className:selectedEnrollment?.className || getStudentClass(student),
      section:selectedEnrollment?.section || student.section || 'A',
      rollNo:selectedEnrollment?.rollNo ?? student.rollNo ?? 1
    };
    const students=[{...student,displayClass:normalizedStudent.className,
      displaySection:normalizedStudent.section,displayRoll:normalizedStudent.rollNo}];
    res.render('admin/student-management',{
      students,sessions,activeSession:activeSession?.name||'',
      query:student.admissionNo,student:normalizedStudent,error:null,
      importMessage:'',
      importSummary:null
    });
  } catch(e) {
    console.error(e);
    res.status(500).send('Unable to open student: '+e.message);
  }
});

router.post('/students/import', upload.single('file'), async (req,res) => {
  try {
    const session=String(req.body.academicSession||'').trim();
    if(!sessionName(session)) return res.status(400).send('Select a valid academic session.');
    const sessionDoc=await AcademicSession.findOne({name:session}).lean();
    if(!sessionDoc) return res.status(400).send('Academic session does not exist. Create it first.');
    if(sessionDoc.status!=='active') return res.status(423).send('Cannot import students into a closed session.');
    if(!req.file) return res.status(400).send('Choose an Excel/CSV file.');
    const wb=XLSX.read(req.file.buffer,{type:'buffer'});
    const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''});
    const seen=new Set();
    const duplicates=[];
    const invalid=[];
    let created=0,alreadyEnrolled=0,profileMatched=0,conflicts=0;
    for(let i=0;i<rows.length;i++){
      const row=rows[i];
      const admissionNo=String(row['Admission No.']??row.admissionNo??row['Admission Number']??'').trim();
      const studentName=String(row['Student Name']??row.studentName??row.Name??'').trim();
      if(!admissionNo||!studentName){invalid.push(i+2);continue;}
      if(seen.has(admissionNo)){duplicates.push(admissionNo);continue;}
      seen.add(admissionNo);
      const className=normalizeClassValue(row.Class??row.className??row.House??row.house??'');
      const section=String(row.Section??row.section??'A').trim().toUpperCase();
      const rollNo=Number(row.RollNo??row['Roll No']??row.rollNo);
      if(!className||!section||!Number.isInteger(rollNo)||rollNo<1){invalid.push(i+2);continue;}
      const fatherName=String(row['Father Name']??row.fatherName??'').trim();
      if(!fatherName){invalid.push(i+2);continue;}
      let student=await Student.findOne({admissionNo});
      if(student){
        // Never silently replace permanent identity details from an import.
        if(student.studentName.toLowerCase()!==studentName.toLowerCase()) {
          conflicts++; continue;
        }
        profileMatched++;
      } else {
        student=await Student.create({
          admissionNo,studentName,fatherName,
          motherName:String(row['Mother Name']??row.motherName??'').trim(),
          className,section,rollNo,house:String(row.House??row.house??'').trim(),
          session,status:'Active'
        });
      }
      const existing=await StudentEnrollment.findOne({admissionNo,academicSession:session}).lean();
      if(existing){alreadyEnrolled++;continue;}
      try {
        await StudentEnrollment.create({
          admissionNo,academicSession:session,className,section,rollNo,
          studentName:student.studentName,fatherName:student.fatherName||fatherName,
          motherName:student.motherName||'',status:'Active',sourceStudentId:student._id
        });
        created++;
      } catch(enrollmentError) {
        if(enrollmentError.code===11000){conflicts++;continue;}
        throw enrollmentError;
      }
    }
    const summary=encodeURIComponent(JSON.stringify({created,alreadyEnrolled,profileMatched,conflicts,duplicates:duplicates.length,invalid:invalid.length}));
    return res.redirect('/stcolumbus/jaj/ekdara/admin/tools/students/manage?imported='+created+'&summary='+summary);
  } catch(e){
    console.error('Student import failed:',e);
    return res.status(400).send('Student import failed: '+e.message);
  }
});

router.get('/sessions', checkAdminAsSuperadminOrEditor, async(req,res)=>{
  const sessions=await AcademicSession.find({}).sort({name:-1}).lean();
  res.render('admin/session-management',{sessions});
});
router.post('/sessions', checkAdminAsSuperadminOrEditor, async(req,res)=>{
  const name=String(req.body.name||'').trim();
  if(!sessionName(name)) return res.status(400).send('Session must use YYYY-YYYY format, e.g. 2026-2027.');
  try { await AcademicSession.create({name,status:'closed'}); res.redirect('/stcolumbus/jaj/ekdara/admin/tools/sessions'); }
  catch(e){ if(e.code===11000) return res.status(409).send('This academic session already exists.'); return res.status(400).send(e.message); }
});
router.post('/sessions/:id/status', checkAdminAsSuperadminOrEditor, async(req,res)=>{
  const target=await AcademicSession.findById(req.params.id); if(!target) return res.status(404).send('Session not found.');
  if(req.body.status==='active'){
    await AcademicSession.updateMany({status:'active'},{$set:{status:'closed',closedAt:new Date(),closedBy:req.adminUser._id}});
    target.status='active'; target.openedAt=new Date(); target.openedBy=req.adminUser._id; target.closedAt=undefined; target.closedBy=undefined;
  } else { target.status='closed'; target.closedAt=new Date(); target.closedBy=req.adminUser._id; }
  await target.save(); res.redirect('/stcolumbus/jaj/ekdara/admin/tools/sessions');
});

router.get('/temporary-result', async(req,res)=>res.render('admin/temporary-result',{error:null,values:{}}));
router.post('/temporary-result', async(req,res)=>{
  try {
    const b=req.body; const student={admissionNumber:String(b.admissionNumber||'').trim(),name:String(b.name||'').trim(),class:String(b.className||'').trim(),roll:b.roll||''};
    if(!student.name||!student.class) return res.status(400).send('Student name and class are required.');
    const exams={};
    for(const exam of EXAMS){ exams[exam]={}; for(const sub of SUBJECTS){ const v=b[`${exam}_${sub}`]; if(v!==undefined&&v!=='') exams[exam][sub]=v==='AB'?'AB':Number(v); } }
    const schoolist={termI:{},termII:{}};
    for(const term of ['termI','termII']) for(const key of SKILLS) schoolist[term][key]=b[`${term}_${key}`]||'';
    const attendance={termI:{workingDays:b.termI_workingDays||'',present:b.termI_present||'',absent:b.termI_absent||''},termII:{workingDays:b.termII_workingDays||'',present:b.termII_present||'',absent:b.termII_absent||''}};
    return res.render('result.ejs',{data:{student,exams,schoolist,attendance,remarks:b.remarks||''},print:false,showNavigation:false});
  } catch(e){ console.error('Temporary result render error',e); return res.status(400).send('Unable to generate temporary result: '+e.message); }
});
module.exports=router;
