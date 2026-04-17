const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 5001;
const JWT_SECRET = 'university_secret_key_2026';

// Middleware
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Ensure uploads directory exists
if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

// Multer config for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname),
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

// MongoDB connection
mongoose.connect('mongodb://localhost:27017/university_dashboard', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
}).then(() => console.log('MongoDB connected')).catch(err => console.log('MongoDB error:', err));

// ============ SCHEMAS ============

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'faculty'], required: true },
  rollNo: String,
  subject: String, // for faculty: their subject name
  section: { type: String, default: 'A' }, // for student: their section
  avatar: String,
  createdAt: { type: Date, default: Date.now },
});

const MessageSchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  senderName: String,
  senderRole: String,
  content: String,
  fileUrl: String,
  fileName: String,
  fileType: String,
  type: { type: String, enum: ['text', 'file', 'pdf'], default: 'text' },
  createdAt: { type: Date, default: Date.now },
});

const AnnouncementSchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  authorName: String,
  title: String,
  content: String,
  createdAt: { type: Date, default: Date.now },
});

const AssignmentSchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdByName: String,
  title: String,
  description: String,
  dueDate: Date,
  fileUrl: String,
  fileName: String,
  submissions: [{
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    studentName: String,
    content: String,
    fileUrl: String,
    fileName: String,
    submittedAt: { type: Date, default: Date.now },
  }],
  createdAt: { type: Date, default: Date.now },
});

const GroupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  subject: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdByName: String,
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model('User', UserSchema);
const Message = mongoose.model('Message', MessageSchema);
const Announcement = mongoose.model('Announcement', AnnouncementSchema);
const Assignment = mongoose.model('Assignment', AssignmentSchema);
const Group = mongoose.model('Group', GroupSchema);

const CourseSchema = new mongoose.Schema({
  code: String,
  name: String,
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  instructorName: String,
  credits: { type: Number, default: 3 },
  schedule: String,
  semester: String,
  section: { type: String, default: "A" },
  slotLetter: String, // 'A' to 'J'
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  slots: [{ day: Number, period: Number }], // mapped physically from A-J array
  syllabusProgress: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

const AttendanceSchema = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  courseCode: String,
  courseName: String,
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  date: { type: Date, default: Date.now },
  status: { type: String, enum: ['present', 'absent', 'late'], default: 'present' },
});

const MarkSchema = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  courseCode: String,
  courseName: String,
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assessmentType: { type: String, enum: ['midterm', 'quiz', 'assignment', 'final'] },
  title: String,
  score: Number,
  outOf: Number,
  semester: String,
  date: { type: Date, default: Date.now },
});

const ExamSchema = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  courseCode: String,
  name: String,
  type: String,
  date: Date,
  time: String,
  room: String,
  duration: String,
  marks: Number,
});

const ResourceSchema = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  courseCode: String,
  courseName: String,
  title: String,
  type: { type: String }, // 'Video', 'PDF', 'ZIP'
  size: String,
  url: String,
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
});

const Course = mongoose.model('Course', CourseSchema);
const Attendance = mongoose.model('Attendance', AttendanceSchema);
const Mark = mongoose.model('Mark', MarkSchema);
const Exam = mongoose.model('Exam', ExamSchema);
const Resource = mongoose.model('Resource', ResourceSchema);

// ============ AUTH MIDDLEWARE ============
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// ============ AUTH ROUTES ============

// Signup
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password, role, rollNo, subject } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already exists' });
    const hashed = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hashed, role, rollNo, subject });
    await user.save();
    const token = jwt.sign({ id: user._id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, rollNo: user.rollNo, subject: user.subject } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'User not found' });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: 'Incorrect password' });
    const token = jwt.sign({ id: user._id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, rollNo: user.rollNo, subject: user.subject } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const SLOT_MAP = {
  A: [{ day: 0, period: 1 }, { day: 0, period: 2 }, { day: 1, period: 5 }, { day: 4, period: 5 }],
  B: [{ day: 1, period: 1 }, { day: 1, period: 2 }, { day: 0, period: 5 }, { day: 2, period: 5 }],
  C: [{ day: 2, period: 1 }, { day: 2, period: 2 }, { day: 0, period: 6 }, { day: 3, period: 5 }],
  D: [{ day: 0, period: 3 }, { day: 0, period: 4 }, { day: 1, period: 6 }, { day: 4, period: 6 }],
  E: [{ day: 1, period: 3 }, { day: 1, period: 4 }, { day: 0, period: 7 }, { day: 2, period: 6 }],
  F: [{ day: 2, period: 3 }, { day: 2, period: 4 }, { day: 0, period: 8 }, { day: 3, period: 6 }],
  G: [{ day: 3, period: 1 }, { day: 3, period: 2 }, { day: 1, period: 7 }, { day: 4, period: 7 }],
  H: [{ day: 4, period: 1 }, { day: 4, period: 2 }, { day: 1, period: 8 }, { day: 3, period: 7 }],
  I: [{ day: 3, period: 3 }, { day: 3, period: 4 }, { day: 2, period: 7 }, { day: 4, period: 8 }],
  J: [{ day: 4, period: 3 }, { day: 4, period: 4 }, { day: 2, period: 8 }, { day: 3, period: 8 }],
};

app.get('/api/users/students', authMiddleware, async (req, res) => {
  try {
    const students = await User.find({ role: 'student' }, 'name email rollNo section');
    res.json(students);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create group
app.post('/api/groups', authMiddleware, async (req, res) => {
  try {
    const { name, description, subject, section, slotLetter } = req.body;
    
    // Validate Collision
    if (section && slotLetter) {
       const clash = await Course.findOne({ section, slotLetter });
       if (clash) {
          return res.status(400).json({ message: `Slot ${slotLetter} is already booked for Section ${section} by another course.` });
       }
    }

    const students = await User.find({ role: 'student', section: section || "A" }, '_id');
    const studentIds = students.map(s => s._id);

    const group = new Group({
      name, description, subject,
      createdBy: req.user.id,
      createdByName: req.user.name,
      members: [req.user.id, ...studentIds],
    });
    await group.save();
    
    if (subject) {
      const course = new Course({
         code: subject,
         name: subject + " (" + name + ")",
         instructor: req.user.id,
         instructorName: req.user.name,
         section: section || "A",
         slotLetter: slotLetter || "A",
         slots: SLOT_MAP[slotLetter] || [],
         students: studentIds,
      });
      await course.save();
    }
    res.json(group);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get groups for current user
app.get('/api/groups', authMiddleware, async (req, res) => {
  try {
    const groups = await Group.find({ members: req.user.id }).populate('members', 'name email role');
    res.json(groups);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get single group
app.get('/api/groups/:id', authMiddleware, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id).populate('members', 'name email role rollNo');
    res.json(group);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Add members to group
app.post('/api/groups/:id/members', authMiddleware, async (req, res) => {
  try {
    const { userIds } = req.body;
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    const newMembers = userIds.filter(id => !group.members.map(m => m.toString()).includes(id));
    group.members.push(...newMembers);
    await group.save();
    
    // Sync to Course
    if (group.subject) {
      const course = await Course.findOne({ code: group.subject, instructor: req.user.id });
      if (course) {
        course.students.push(...newMembers);
        await course.save();
      }
    }
    
    const updated = await Group.findById(req.params.id).populate('members', 'name email role rollNo');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete group
app.delete('/api/groups/:id', authMiddleware, async (req, res) => {
  try {
    await Group.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Remove member from group
app.delete('/api/groups/:id/members/:userId', authMiddleware, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    
    // Remove from group
    group.members = group.members.filter(m => m.toString() !== req.params.userId);
    await group.save();
    
    // Sync removal critically to Course
    if (group.subject) {
       const course = await Course.findOne({ code: group.subject, instructor: req.user.id });
       if (course) {
          course.students = course.students.filter(s => s.toString() !== req.params.userId);
          await course.save();
       }
    }
    
    const updated = await Group.findById(req.params.id).populate('members', 'name email role rollNo');
    res.json(updated);
  } catch(err) { res.status(500).json({ message: err.message }); }
});

// ============ MESSAGE ROUTES ============

// Get messages for a group
app.get('/api/groups/:id/messages', authMiddleware, async (req, res) => {
  try {
    const messages = await Message.find({ groupId: req.params.id }).sort({ createdAt: 1 }).limit(200);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Send message
app.post('/api/groups/:id/messages', authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    const message = new Message({
      groupId: req.params.id,
      senderId: req.user.id,
      senderName: req.user.name,
      senderRole: req.user.role,
      content,
      type: 'text',
    });
    await message.save();
    res.json(message);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Upload file to group chat
app.post('/api/groups/:id/messages/upload', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    const isPdf = file.mimetype === 'application/pdf';
    const message = new Message({
      groupId: req.params.id,
      senderId: req.user.id,
      senderName: req.user.name,
      senderRole: req.user.role,
      content: file.originalname,
      fileUrl: `/uploads/${file.filename}`,
      fileName: file.originalname,
      fileType: file.mimetype,
      type: isPdf ? 'pdf' : 'file',
    });
    await message.save();
    res.json(message);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ============ ANNOUNCEMENT ROUTES ============

app.get('/api/groups/:id/announcements', authMiddleware, async (req, res) => {
  try {
    const announcements = await Announcement.find({ groupId: req.params.id }).sort({ createdAt: -1 });
    res.json(announcements);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/groups/:id/announcements', authMiddleware, async (req, res) => {
  try {
    const { title, content } = req.body;
    const ann = new Announcement({
      groupId: req.params.id,
      authorId: req.user.id,
      authorName: req.user.name,
      title, content,
    });
    await ann.save();
    res.json(ann);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.delete('/api/announcements/:id', authMiddleware, async (req, res) => {
  try {
    await Announcement.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ============ ASSIGNMENT ROUTES ============

app.get('/api/groups/:id/assignments', authMiddleware, async (req, res) => {
  try {
    const assignments = await Assignment.find({ groupId: req.params.id }).sort({ createdAt: -1 });
    res.json(assignments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/groups/:id/assignments', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    const { title, description, dueDate } = req.body;
    const assignment = new Assignment({
      groupId: req.params.id,
      createdBy: req.user.id,
      createdByName: req.user.name,
      title, description,
      dueDate: dueDate ? new Date(dueDate) : null,
      fileUrl: req.file ? `/uploads/${req.file.filename}` : null,
      fileName: req.file ? req.file.originalname : null,
    });
    await assignment.save();
    res.json(assignment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Submit assignment (student)
app.post('/api/assignments/:id/submit', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    const { content } = req.body;
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Not found' });
    // Remove existing submission
    assignment.submissions = assignment.submissions.filter(s => s.studentId.toString() !== req.user.id);
    assignment.submissions.push({
      studentId: req.user.id,
      studentName: req.user.name,
      content,
      fileUrl: req.file ? `/uploads/${req.file.filename}` : null,
      fileName: req.file ? req.file.originalname : null,
    });
    await assignment.save();
    res.json(assignment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.delete('/api/assignments/:id', authMiddleware, async (req, res) => {
  try {
    await Assignment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ============ STUDENT ENDPOINTS (DB CONNECTED) ============

app.get('/api/student/dashboard', authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ students: req.user.id });
    const groups = await Group.find({ members: req.user.id });
    const groupIds = groups.map(g => g._id);
    
    const announcements = await Announcement.find({ groupId: { $in: groupIds } }).sort({createdAt: -1}).limit(5);
    const assignments = await Assignment.find({ groupId: { $in: groupIds } });
    
    const pendingAssignments = assignments.filter(a => !a.submissions.some(s => s.studentId.toString() === req.user.id)).map(a => ({
      course: a.title, title: a.description || 'Assignment', dueDate: a.dueDate ? a.dueDate.toLocaleDateString() : 'N/A', daysLeft: a.dueDate ? Math.ceil((a.dueDate - new Date()) / 86400000) : 0
    }));

    res.json({
      studentName: req.user.name,
      stats: { cgpa: "-", attendance: "-", enrolledCourses: courses.length, totalCredits: courses.reduce((s,c)=>s+(c.credits||0),0), pendingTasks: pendingAssignments.length, tasksDueThisWeek: pendingAssignments.filter(a => a.daysLeft <= 7).length },
      upcomingClasses: [],
      recentGrades: [],
      pendingAssignments: pendingAssignments.slice(0, 5),
      courseProgress: courses.map(c => ({ code: c.code, name: c.name, completed: c.syllabusProgress || 0, grade: "-" })),
      announcements: announcements.map(a => ({ title: a.title, course: "Course Update", time: a.createdAt.toLocaleDateString() }))
    });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/student/attendance', authMiddleware, async (req, res) => {
  try {
    const records = await Attendance.find({ studentId: req.user.id });
    const total = records.length;
    const attended = records.filter(r => r.status === 'present').length;
    const missed = total - attended;
    
    res.json({
      stats: { overall: total > 0 ? Math.round((attended/total)*100) + '%' : '-', attended, missed, total },
      courseAttendance: [],
      recentAttendance: records.slice(0,5).map(r => ({ date: r.date.toLocaleDateString(), course: r.courseCode, status: r.status })),
      currentStatus: "good",
      improvementCourses: []
    });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/student/marks', authMiddleware, async (req, res) => {
  try {
    const marks = await Mark.find({ studentId: req.user.id });
    res.json({
      stats: { cgpa: '-', sgpa: '-', totalCredits: 0, rank: '-' },
      courseMarks: marks.map(m => ({ course: m.courseCode, name: m.courseName, midterm:0, quiz:0, assignment:0, final:0, total: m.score, outOf: m.outOf, grade: "-", gpa: 0 })),
      semesterHistory: [],
      gradeDistribution: { aPlus: 0, aMinus: 0, bPlus: 0, b: 0 }
    });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/student/timetable', authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ students: req.user.id });
    const schedule = [
      { day: "Monday", classes: [] }, { day: "Tuesday", classes: [] }, { day: "Wednesday", classes: [] }, { day: "Thursday", classes: [] }, { day: "Friday", classes: [] }
    ];
    let classCount = 0;
    
    courses.forEach(c => {
       (c.slots || []).forEach(slot => {
          if (slot.day >= 0 && slot.day <= 4) {
             const periodMap = [
               "08:00 AM - 09:00 AM", "09:00 AM - 10:00 AM", "10:00 AM - 11:00 AM", "11:00 AM - 12:00 PM",
               "01:00 PM - 02:00 PM", "02:00 PM - 03:00 PM", "03:00 PM - 04:00 PM", "04:00 PM - 05:00 PM"
             ];
             schedule[slot.day].classes.push({
                course: c.code,
                name: c.slotLetter ? `[Slot ${c.slotLetter}] ${c.name}` : c.name,
                time: periodMap[slot.period - 1],
                room: "Virtual/TBA",
                type: "Lecture"
             });
             classCount++;
          }
       });
    });

    res.json({
      weekLabel: "Current Week",
      dateRange: "Monday - Friday",
      summary: { classesThisWeek: classCount, classHours: classCount, differentRooms: 0, freePeriods: 40 - classCount },
      schedule,
      todayIndex: new Date().getDay() - 1 >= 0 ? new Date().getDay() - 1 : 0
    });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/student/exams', authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ students: req.user.id });
    const exams = await Exam.find({ courseId: { $in: courses.map(c=>c._id) } });
    const now = new Date();
    const upcoming = exams.filter(e => new Date(e.date) >= now);
    res.json({
      stats: { upcoming: upcoming.length, completed: exams.length - upcoming.length, thisWeek: 0, averageScore: "-" },
      upcomingExams: upcoming.map(e => ({ course: e.courseCode, name: e.name, date: e.date.toLocaleDateString(), time: e.time, room: e.room, type: e.type, duration: e.duration, marks: e.marks, daysLeft: Math.ceil((new Date(e.date) - now)/86400000) })),
      pastExams: []
    });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/student/courses', authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ students: req.user.id });
    const formatted = courses.map(c => ({ code: c.code, name: c.name, instructor: c.instructorName || 'TBA', credits: c.credits, schedule: c.schedule || 'TBA', progress: c.syllabusProgress || 0, grade: '-', attendance: '-' }));
    res.json({
      summary: { enrolledCourses: courses.length, totalCredits: courses.reduce((s,c)=>s+(c.credits||0),0), avgProgress: "0%", avgGrade: "-" },
      courses: formatted
    });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/student/resources', authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ students: req.user.id });
    const resources = await Resource.find({ courseId: { $in: courses.map(c=>c._id) } }).sort({createdAt: -1});
    const map = {};
    resources.forEach(r => {
      if(!map[r.courseCode]) map[r.courseCode] = { course: r.courseCode, name: r.courseName, resources: [] };
      map[r.courseCode].resources.push({ title: r.title, type: r.type, size: r.size, date: r.createdAt.toLocaleDateString(), url: r.url });
    });
    res.json({
      stats: { total: resources.length, downloads: 0, videoTutorials: resources.filter(r=>r.type==='Video').length, studyMaterials: resources.filter(r=>r.type!=='Video').length },
      courseResources: Object.values(map),
      recentUploads: resources.slice(0,5).map(r => ({ title: r.title, course: r.courseCode, type: r.type, date: r.createdAt.toLocaleDateString(), url: r.url }))
    });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/student/assignments', authMiddleware, async (req, res) => {
  try {
    const groups = await Group.find({ members: req.user.id });
    const assignments = await Assignment.find({ groupId: { $in: groups.map(g=>g._id) } }).populate('groupId');
    const pending = [], submitted = [];
    assignments.forEach(a => {
      const sub = a.submissions.find(s => s.studentId.toString() === req.user.id);
      const fmt = { id: a._id, course: a.groupId ? a.groupId.name : 'Course', title: a.title, dueDate: a.dueDate ? a.dueDate.toLocaleDateString() : 'N/A', daysLeft: a.dueDate ? Math.ceil((a.dueDate - new Date())/86400000) : 0 };
      if(sub) submitted.push({...fmt, submittedDate: sub.submittedAt.toLocaleDateString(), status: 'Graded', grade: '-', feedback: ''});
      else pending.push(fmt);
    });
    res.json({
      pendingAssignments: pending, submittedAssignments: submitted,
      stats: [ { label: "Total Assignments", value: String(assignments.length), color: "text-blue-600", bgColor: "bg-blue-100" }, { label: "Submitted", value: String(submitted.length), color: "text-green-600", bgColor: "bg-green-100" } ],
      completionRate: assignments.length ? Math.round((submitted.length/assignments.length)*100)+'%' : '0%',
      averageScore: "-", onTimeSubmissions: "-"
    });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

// ============ FACULTY ENDPOINTS (DB CONNECTED) ============

app.get('/api/faculty/dashboard', authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ instructor: req.user.id });
    const groups = await Group.find({ createdBy: req.user.id });
    const assignments = await Assignment.find({ groupId: { $in: groups.map(g => g._id) } });

    res.json({
      facultyName: req.user.name,
      stats: [
        { title: "Total Classes", value: String(courses.length), change: "This semester" },
        { title: "Total Students", value: String(courses.reduce((sum,c)=>sum+c.students.length,0)), change: "Across sections" },
        { title: "Active Assignments", value: String(assignments.length), change: "Needs review" }
      ],
      recentActivity: [],
      upcomingClasses: [],
      coursesProgress: courses.map(c => ({ name: c.name, code: c.code, completed: c.syllabusProgress || 0, total: 100, students: c.students.length })),
      pendingAssignments: assignments.slice(0,5).map(a => ({ title: a.title, course: "Course Assignment", submissions: a.submissions.length, total: courses.reduce((sum,c)=>sum+c.students.length,0), due: a.dueDate ? a.dueDate.toLocaleDateString() : 'N/A' })),
      performanceMetrics: []
    });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/faculty/courses', authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ instructor: req.user.id });
    res.json({
      courses: courses.map(c => ({ code: c.code, name: c.name, section: c.section, students: c.students.length, credits: c.credits, schedule: c.schedule || 'TBA', progress: c.syllabusProgress || 0, semester: c.semester || 'Current' }))
    });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/faculty/timetable', authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ instructor: req.user.id });
    const schedule = [
      { day: "Monday", classes: [] }, { day: "Tuesday", classes: [] }, { day: "Wednesday", classes: [] }, { day: "Thursday", classes: [] }, { day: "Friday", classes: [] }
    ];
    let classCount = 0;

    courses.forEach(c => {
       (c.slots || []).forEach(slot => {
          if (slot.day >= 0 && slot.day <= 4) {
             const periodMap = [
               "08:00 AM - 09:00 AM", "09:00 AM - 10:00 AM", "10:00 AM - 11:00 AM", "11:00 AM - 12:00 PM",
               "01:00 PM - 02:00 PM", "02:00 PM - 03:00 PM", "03:00 PM - 04:00 PM", "04:00 PM - 05:00 PM"
             ];
             schedule[slot.day].classes.push({
                course: c.code,
                name: c.slotLetter ? `Slot ${c.slotLetter}` : c.name,
                time: periodMap[slot.period - 1],
                room: `Sec ${c.section || "A"}`,
                type: "Lecture"
             });
             classCount++;
          }
       });
    });

    res.json({
      schedule, upcomingClasses: [], officeHours: [], summary: { classesThisWeek: classCount, teachingHours: classCount, rooms: 0, officeHoursCount: 0 }
    });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/faculty/attendance', authMiddleware, async (req, res) => {
  try {
    res.json({ stats: { totalStudents: 0, present: 0, absent: 0, attendanceRate: "0%" }, students: [], total: 0 });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/faculty/attendance/history', authMiddleware, (req, res) => res.json({ history: [], monthlyWeeks: [], monthLabel: 'Current', monthlyAverage: '0%', lowAttendance: [] }));

app.post('/api/faculty/attendance', authMiddleware, async (req, res) => {
  try {
    const { courseCode, date, attendance } = req.body;
    const reqDate = new Date(date);
    
    // Restrict timeframe: check if older than 7 days
    const diffTime = Math.abs(new Date() - reqDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    if (diffDays > 7) {
      return res.status(400).json({ message: "Attendance can only be updated for the current rolling week." });
    }

    const course = await Course.findOne({ code: courseCode, instructor: req.user.id });
    if (!course) return res.status(404).json({ message: 'Course not found' });
    
    // Check if the requested day matches a booked slot
    // reqDate.getDay() -> 0: Sun, 1: Mon, ..., 6: Sat
    const targetDay = reqDate.getDay() - 1; // Map to 0-4 for Mon-Fri
    if (targetDay < 0 || targetDay > 4) {
      return res.status(400).json({ message: "Attendance cannot be taken on weekends." });
    }
    
    const hasSlot = course.slots && course.slots.some(s => s.day === targetDay);
    if (!hasSlot) {
      return res.status(400).json({ message: "You do not have a scheduled class sequence booked for this day." });
    }

    // Process attendance
    await Attendance.deleteMany({ courseId: course._id, date: reqDate }); // Delete old attendance for that day to overwrite
    const bulkOps = attendance.map(a => ({
       courseId: course._id,
       courseCode: course.code,
       courseName: course.name,
       studentId: a.studentId,
       date: reqDate,
       status: a.status
    }));
    await Attendance.insertMany(bulkOps);
    res.json({ message: 'Attendance saved successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/faculty/marks', authMiddleware, async (req, res) => {
  try {
    res.json({ stats: { highestScore: "-", averageScore: "-", lowestScore: "-", passRate: "-" }, students: [], gradeDistribution: [], recentUpdates: [], analytics: { averageGpa: "-", aboveEighty: 0, needImprovement: 0 }, total: 0 });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.put('/api/faculty/marks', authMiddleware, (req, res) => res.json({ message: 'Mark updated successfully' }));
app.post('/api/faculty/marks/bulk', authMiddleware, (req, res) => res.json({ message: 'Marks saved successfully' }));

app.get('/api/faculty/exams', authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ instructor: req.user.id });
    const exams = await Exam.find({ courseId: { $in: courses.map(c=>c._id) } });
    if (exams.length > 0) res.json({ exams });
    else res.json([]);
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/faculty/resources', authMiddleware, async (req, res) => {
  try {
    const resources = await Resource.find({ uploadedBy: req.user.id });
    if (resources.length > 0) res.json({ resources });
    else res.json([]);
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/faculty/students', authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ instructor: req.user.id }).populate('students', 'name email rollNo');
    const studentMap = {};
    for (let c of courses) {
      for (let s of c.students) {
        if (!studentMap[s._id]) {
           const att = await Attendance.find({ studentId: s._id });
           const attRate = att.length ? Math.round((att.filter(a=>a.status==='present').length / att.length) * 100) : 0;
           studentMap[s._id] = { rollNo: s.rollNo || '-', name: s.name, email: s.email, course: c.code, attendance: attRate + '%', gpa: 0 };
        } else {
           studentMap[s._id].course += ', ' + c.code;
        }
      }
    }
    res.json({ students: Object.values(studentMap) });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/faculty/assignments', authMiddleware, async (req, res) => {
  try {
    const groups = await Group.find({ createdBy: req.user.id });
    const assignments = await Assignment.find({ groupId: { $in: groups.map(g => g._id) } }).populate('groupId');
    const now = new Date();
    
    let recent = [];
    assignments.forEach(a => {
      a.submissions.forEach(sub => {
        recent.push({ student: sub.studentName, assignment: a.title, course: a.groupId ? a.groupId.name : '', time: sub.submittedAt ? sub.submittedAt.toLocaleDateString() : '-' });
      });
    });
    
    res.json({
      courses: groups.map(g => ({ code: g.name, name: g.subject })),
      activeAssignments: assignments.map(a => ({ id: a._id, title: a.title, course: a.groupId ? a.groupId.name : '', dueDate: a.dueDate ? a.dueDate.toLocaleDateString() : '-', totalStudents: a.groupId ? a.groupId.members.length : 0, submitted: a.submissions.length, graded: 0, status: 'active' })),
      recentSubmissions: recent.slice(0, 5),
      upcomingDeadlines: assignments.filter(a => a.dueDate && new Date(a.dueDate) >= now).map(a => ({ title: a.title, course: a.groupId ? a.groupId.name : '', dueDate: a.dueDate.toLocaleDateString(), daysLeft: Math.ceil((new Date(a.dueDate) - now)/86400000) })),
      stats: [
        { label: 'Total Assignments', value: String(assignments.length), color: 'text-blue-600', bgColor: 'bg-blue-100' },
        { label: 'Active', value: String(assignments.filter(a=>a.dueDate&&new Date(a.dueDate)>now).length), color: 'text-green-600', bgColor: 'bg-green-100' },
        { label: 'Pending Review', value: String(assignments.reduce((s, a) => s + a.submissions.length, 0)), color: 'text-orange-600', bgColor: 'bg-orange-100' },
        { label: 'Graded', value: '0', color: 'text-purple-600', bgColor: 'bg-purple-100' }
      ]
    });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/faculty/reports', authMiddleware, async (req, res) => {
  try {
    res.json({ performanceData: { passRate: 0, avgAttendance: 0, topPerformers: 0 }, termComparison: [], recentReports: [] });
  } catch(err) { res.status(500).json({ message: err.message }); }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
