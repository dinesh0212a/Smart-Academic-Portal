const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGO_URI = 'mongodb://localhost:27017/university_dashboard';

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

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to DB. Clearing collections...');

  // 1. Clear Data
  await mongoose.connection.db.dropDatabase();
  console.log('Database dropped and ready for seeding.');

  // Schema definitions locally for seeding
  const UserSchema = new mongoose.Schema({ name: String, email: String, password: String, role: String, rollNo: String, subject: String, section: String, createdAt: { type: Date, default: Date.now } });
  const GroupSchema = new mongoose.Schema({ name: String, description: String, subject: String, createdBy: mongoose.Schema.Types.ObjectId, createdByName: String, members: [mongoose.Schema.Types.ObjectId], createdAt: { type: Date, default: Date.now } });
  const CourseSchema = new mongoose.Schema({ code: String, name: String, instructor: mongoose.Schema.Types.ObjectId, instructorName: String, section: String, slotLetter: String, students: [mongoose.Schema.Types.ObjectId], slots: [{ day: Number, period: Number }], syllabusProgress: Number, createdAt: { type: Date, default: Date.now } });
  const AttendanceSchema = new mongoose.Schema({ courseId: mongoose.Schema.Types.ObjectId, courseCode: String, courseName: String, studentId: mongoose.Schema.Types.ObjectId, date: Date, status: String });
  const MarkSchema = new mongoose.Schema({ courseId: mongoose.Schema.Types.ObjectId, courseCode: String, courseName: String, studentId: mongoose.Schema.Types.ObjectId, assessmentType: String, title: String, score: Number, outOf: Number, semester: String, date: Date });

  const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
  const GroupModel = mongoose.models.Group || mongoose.model('Group', GroupSchema);
  const CourseModel = mongoose.models.Course || mongoose.model('Course', CourseSchema);
  const AttendanceModel = mongoose.models.Attendance || mongoose.model('Attendance', AttendanceSchema);
  const MarkModel = mongoose.models.Mark || mongoose.model('Mark', MarkSchema);

  const hashedPassword = await bcrypt.hash('password123', 10);

  console.log('Creating Users...');
  const sections = ['A', 'B', 'C', 'D', 'E'];
  const students = [];
  let rollCounter = 1001;

  // 5 sections * 5 students = 25 students
  for (let sec of sections) {
    for (let i = 1; i <= 5; i++) {
      const student = await UserModel.create({
        name: `Student ${sec}${i}`,
        email: `student${sec.toLowerCase()}${i}@university.edu`,
        password: hashedPassword,
        role: 'student',
        rollNo: `2026CS${rollCounter++}`,
        section: sec,
      });
      students.push(student);
      
      // Seed Historic CGPA (Previous Semesters)
      await MarkModel.create({
         studentId: student._id,
         courseCode: 'PREV101',
         courseName: 'Previous Semester Overall',
         assessmentType: 'final',
         title: 'Semester 1 CGPA',
         score: (Math.random() * 2 + 7.5).toFixed(2), // 7.5 to 9.5 out of 10
         outOf: 10,
         semester: 'Sem 1',
         date: new Date('2025-12-15')
      });
    }
  }

  // 6 Teachers
  const teacherSubjects = ['CS101', 'CS201', 'CS301', 'CS401', 'CS501', 'CS601'];
  const teacherNames = ['Dr. Alan Turing', 'Dr. Grace Hopper', 'Dr. John von Neumann', 'Dr. Ada Lovelace', 'Dr. Claude Shannon', 'Dr. Margaret Hamilton'];
  const teachers = [];

  for (let i = 0; i < 6; i++) {
    const teacher = await UserModel.create({
      name: teacherNames[i],
      email: `faculty${i+1}@university.edu`,
      password: hashedPassword,
      role: 'faculty',
      subject: teacherSubjects[i],
    });
    teachers.push(teacher);
  }

  console.log('Creating Courses & Groups...');
  const startLetterMap = ['A', 'B', 'C', 'D', 'E', 'F']; 
  // Teacher 0 starts at A. Teacher 1 starts at B...
  const allLetters = ['A','B','C','D','E','F','G','H','I','J'];

  const startDate = new Date('2026-01-05'); // First Monday of Jan 2026
  const currentDate = new Date('2026-04-16');

  // To fast track attendance bulk insert
  const attendanceOps = [];

  for (let t = 0; t < teachers.length; t++) {
    const teacher = teachers[t];
    const startIndex = t; // T0 -> Sec A = A, Sec B = B ...

    for (let sIndex = 0; sIndex < sections.length; sIndex++) {
      const section = sections[sIndex];
      const slotLetter = allLetters[(startIndex + sIndex) % 10]; // Ensures mathematically distinct slots

      const sectionStudents = students.filter(s => s.section === section);
      const studentIds = sectionStudents.map(s => s._id);

      // Create Group
      const group = await GroupModel.create({
        name: `${section} ${teacher.subject}`,
        description: `Group for ${section} ${teacher.subject}`,
        subject: teacher.subject,
        createdBy: teacher._id,
        createdByName: teacher.name,
        members: [teacher._id, ...studentIds],
      });

      // Create Course
      const course = await CourseModel.create({
        code: teacher.subject,
        name: teacher.subject + ` (Sec ${section})`,
        instructor: teacher._id,
        instructorName: teacher.name,
        section: section,
        slotLetter: slotLetter,
        slots: SLOT_MAP[slotLetter],
        students: studentIds,
        syllabusProgress: Math.floor(Math.random() * 40) + 40, // 40-80%
      });

      // Generate Attendance from Jan to Current
      // Iterate every day. If day of week matches a slot, generate attendance.
      for (let d = new Date(startDate); d <= currentDate; d.setDate(d.getDate() + 1)) {
        const dayOfWeek = d.getDay() - 1; // 0=Mon, 4=Fri
        if (dayOfWeek < 0 || dayOfWeek > 4) continue; // Weekend

        const matchingSlots = SLOT_MAP[slotLetter].filter(sl => sl.day === dayOfWeek);
        if (matchingSlots.length > 0) {
           // For each matching class that day (could be 2 classes on the same day)
           for (let m = 0; m < matchingSlots.length; m++) {
              for (const student of sectionStudents) {
                 const isPresent = Math.random() > 0.15; // 85% attendance
                 attendanceOps.push({
                    insertOne: {
                       document: {
                          courseId: course._id,
                          courseCode: course.code,
                          courseName: course.name,
                          studentId: student._id,
                          date: new Date(d),
                          status: isPresent ? 'present' : 'absent'
                       }
                    }
                 });
              }
           }
        }
      }
    }
  }

  console.log(`Inserting ${attendanceOps.length} historical attendance records...`);
  // Bulk write chunks to avoid memory crash
  const chunkSize = 10000;
  for (let i = 0; i < attendanceOps.length; i += chunkSize) {
     await AttendanceModel.bulkWrite(attendanceOps.slice(i, i + chunkSize));
  }

  console.log('Seeding complete! You can log in using:');
  console.log('Faculty: faculty1@university.edu / password123');
  console.log('Student: studenta1@university.edu / password123');
  process.exit(0);
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
