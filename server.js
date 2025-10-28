import express from "express";
import dotenv from "dotenv";
import fetch from "node-fetch";
import csv from "csvtojson";
import cors from "cors";

dotenv.config();
const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static("public"));

// Data containers
let students = [];
let teachers = [];
let exams = [];
let payments = [];

// Load CSV from Google Sheets
async function loadSheet(url) {
  try {
    const res = await fetch(url);
    const csvData = await res.text();
    return await csv().fromString(csvData);
  } catch (err) {
    console.error("🔥 Failed to load sheet:", url, err);
    return [];
  }
}

// Load all sheets
async function loadAllSheets() {
  students = await loadSheet(process.env.SHEET_STUDENTS_URL);
  teachers = await loadSheet(process.env.SHEET_TEACHERS_URL);
  exams = await loadSheet(process.env.SHEET_EXAMS_URL);
  payments = await loadSheet(process.env.SHEET_PAYMENTS_URL);
  console.log(`✅ Sheets loaded: students(${students.length}), teachers(${teachers.length}), exams(${exams.length}), payments(${payments.length})`);
}

await loadAllSheets();

// Routes to get data
app.get("/student/:id", (req, res) => {
  const id = req.params.id;
  const student = students.find(s => s.ID === id || s.ID === Number(id));
  if (!student) return res.json({ error: "لم يتم العثور على الطالب!" });
  res.json(student);
});

app.get("/teachers", (req, res) => {
  res.json(teachers);
});

app.get("/exams", (req, res) => {
  res.json(exams);
});

app.get("/payments", (req, res) => {
  res.json(payments);
});

// Chat route (mock AI for demo)
app.post("/chat", (req, res) => {
  const { message, student } = req.body;
  if (!student) return res.json({ reply: "خطأ: لم يتم التعرف على الطالب!" });

  // Demo AI replies using student info
  const replies = [
    `لقد فهمت سؤالك: "${message}"`,
    `مرحباً ${student.Name}, سأساعدك على ذلك!`,
    `حسنًا، بالنسبة للصف ${student.Class} والمربي ${student.Homeroom}...`
  ];
  const reply = replies[Math.floor(Math.random() * replies.length)];
  res.json({ reply });
});

app.listen(3000, () => console.log("🚀 Server running at http://localhost:3000"));
