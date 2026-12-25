// ==========================================================
// BUILD STUDENT RESULT FOR BULK PRINTING
// Mirrors the data structure used by the existing individual result.
// ==========================================================

const { classModels } = require("./classModels");
const SchoolistAssessment = require("../../models/schoolist");
const Attendance = require("../../models/attendance");

// Keep this aligned with the academic year currently used by
// handler/check.result.js for individual student result rendering.
const RESULT_ACADEMIC_YEAR =
    process.env.RESULT_ACADEMIC_YEAR || "2026-27";

const buildStudentResult = async ({
    studentClass,
    admissionNumber,
    rollNumber
}) => {
    const selectedClass = String(studentClass || "").trim();
    const models = classModels[selectedClass];

    if (!models) {
        throw new Error(`Invalid class selected: ${selectedClass}`);
    }

    if (!admissionNumber && !rollNumber) {
        throw new Error("Admission number or roll number is required.");
    }

    const searchQuery = {};
    if (admissionNumber) searchQuery.admissionNumber = admissionNumber;
    if (rollNumber !== undefined && rollNumber !== null && rollNumber !== "") {
        searchQuery.rollNumber = rollNumber;
    }

    const examsToSearch = [
        "PT1", "PT2", "Halfyearly", "PT3", "PT4", "Annual"
    ];

    const [searchResults, schoolistData, attendanceData] = await Promise.all([
        Promise.all(examsToSearch.map(async examName => {
            const Model = models[examName];
            if (!Model) return { examName, data: null };
            const data = await Model.findOne(searchQuery).lean();
            return { examName, data };
        })),
        SchoolistAssessment.findOne({
            admissionNumber: String(admissionNumber || "").trim(),
            academicYear: RESULT_ACADEMIC_YEAR
        }).lean(),
        Attendance.findOne({
            admissionNumber: String(admissionNumber || "").trim(),
            academicYear: RESULT_ACADEMIC_YEAR
        }).lean()
    ]);

    const foundResults = searchResults.filter(result => result.data);
    if (!foundResults.length) return null;

    const firstResult = foundResults[0].data;

    const mergedData = {
        student: {
            name: firstResult.name || firstResult.studentName || "",
            admissionNumber: firstResult.admissionNumber || admissionNumber || "",
            class: selectedClass,
            // The individual result template reads student.roll.
            roll: firstResult.rollNumber ?? rollNumber ?? "",
            // Keep rollNumber too for compatibility with alternate partials.
            rollNumber: firstResult.rollNumber ?? rollNumber ?? ""
        },
        exams: {},
        // These exact keys are consumed by views/result.ejs.
        schoolist: schoolistData || null,
        attendance: attendanceData || null,
        totalMarks: selectedClass.toUpperCase() === "UKG" ? 600 : 800,
        isUKG: selectedClass.toUpperCase() === "UKG"
    };

    for (const result of foundResults) {
        mergedData.exams[result.examName] = result.data;
    }

    return mergedData;
};

module.exports = buildStudentResult;
