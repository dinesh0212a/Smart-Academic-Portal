# Smart Academic Portal 🎓

A comprehensive full-stack university management system built with modern web technologies. Features real-time communication, classroom management, assignment submissions, and student-faculty interactions.

## 🌟 Features

- **User Authentication**: Secure login/signup with JWT tokens
- **Classroom Management**: Create, join, and manage courses
- **Real-time Chat**: WhatsApp-like messaging within classrooms
- **Announcements**: Faculty can post important announcements
- **Assignments**: Submit and manage assignments with deadlines
- **File Sharing**: Upload and download PDFs and other documents
- **Student Dashboard**: View grades, courses, and assignments
- **Faculty Dashboard**: Manage students, post materials, and track submissions
- **Role-based Access Control**: Different views for students and faculty
- **Responsive UI**: Mobile-friendly interface with Tailwind CSS

## 📋 Project Structure

```
Smart Academic Portal/
├── frontend/              # React + TypeScript + Vite
├── backend/               # Express.js + MongoDB
├── README.md
├── .gitignore
├── .env.example
├── LICENSE
└── CONTRIBUTING.md
```

## 🔧 Tech Stack

### Frontend
- **React 18**: UI library
- **TypeScript**: Type safety
- **Vite**: Fast build tool
- **Tailwind CSS**: Styling
- **Radix UI**: Accessible components
- **React Router**: Navigation
- **Axios**: HTTP client

### Backend
- **Node.js**: Runtime
- **Express.js**: Web framework
- **MongoDB**: NoSQL database
- **Mongoose**: ODM
- **JWT**: Authentication
- **Bcryptjs**: Password hashing
- **Multer**: File uploads
- **CORS**: Cross-origin requests

## 📦 Prerequisites

- **Node.js**: v18 or higher
- **npm**: v9 or higher
- **MongoDB**: Running locally or MongoDB Atlas
- **Git**: For version control

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/smart-academic-portal.git
cd smart-academic-portal
```

### 2. Backend Setup

```bash
cd backend
npm install
```

#### Configure Environment Variables

Create a `.env` file in the `backend` directory (use `.env.example` as reference):

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/university_dashboard
JWT_SECRET=your_secret_key_here
```

#### Start MongoDB

**Local MongoDB:**
```bash
mongod
```

**Or use MongoDB Atlas:**
- Update `MONGODB_URI` in `.env` with your Atlas connection string

#### Seed Database (Optional)

```bash
node seed.js
```

#### Start Backend Server

```bash
npm start
# or for development with auto-reload
npm run dev
```

Backend runs on: **http://localhost:5000**

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on: **http://localhost:5173**

### 4. Access the Application

Open your browser and navigate to:
```
http://localhost:5173
```

## 📝 Default Credentials (After Seeding)

Use these credentials to test the application:

**Student:**
- Email: `student@example.com`
- Password: `password123`

**Faculty:**
- Email: `faculty@example.com`
- Password: `password123`

## 🔐 Environment Variables

### Backend (.env)

```env
# Server Configuration
PORT=5000

# Database
MONGODB_URI=mongodb://localhost:27017/university_dashboard
# OR MongoDB Atlas
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/university_dashboard

# JWT Authentication
JWT_SECRET=university_secret_key_2026
```

### Frontend

The frontend automatically connects to `http://localhost:5000/api` during development.

## 🏗️ Architecture

### Frontend Structure
```
frontend/src/
├── app/
│   ├── components/       # Reusable UI components
│   ├── pages/           # Page components (Login, Faculty, Student)
│   ├── context/         # React Context (Auth)
│   ├── services/        # API calls
│   ├── App.tsx          # Main app component
│   └── routes.ts        # Route definitions
├── styles/              # Global styles
└── main.tsx             # Entry point
```

### Backend Structure
```
backend/
├── server.js            # Express server setup
├── seed.js              # Database seeding script
├── .env                 # Environment variables
└── uploads/             # File storage
```

## 🎯 Available Scripts

### Frontend
```bash
npm run dev       # Start development server
npm run build     # Build for production
npm run preview   # Preview production build
```

### Backend
```bash
npm start         # Start production server
npm run dev       # Start with auto-reload (requires --watch flag)
```

## 📚 API Endpoints

Base URL: `http://localhost:5000/api`

### Authentication
- `POST /auth/signup` - Register new user
- `POST /auth/login` - Login user
- `POST /auth/logout` - Logout user

### Courses
- `GET /courses` - Get all courses
- `POST /courses` - Create course (Faculty)
- `POST /courses/:id/join` - Join course (Student)

### Announcements
- `GET /announcements` - Get announcements
- `POST /announcements` - Post announcement (Faculty)

### Assignments
- `GET /assignments` - Get assignments
- `POST /assignments` - Create assignment (Faculty)
- `POST /submissions` - Submit assignment

### Chat
- `GET /messages/:courseId` - Get chat messages
- `POST /messages` - Send message

### Files
- `POST /upload` - Upload file
- `GET /files/:fileId` - Download file

## 🐛 Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution**: Ensure MongoDB is running. Start with `mongod` or use MongoDB Atlas.

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Solution**: Change the PORT in `.env` or kill the process using that port.

### CORS Errors
```
Access to XMLHttpRequest blocked by CORS policy
```
**Solution**: Ensure backend is running on port 5000 and frontend on 5173.

### Module Not Found
```
Error: Cannot find module '@/...'
```
**Solution**: Run `npm install` in both frontend and backend directories.

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

For detailed contribution guidelines, see [CONTRIBUTING.md](CONTRIBUTING.md)

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## ✉️ Contact & Support

For questions, issues, or suggestions:
- Open an issue on GitHub
- Create a discussion in the repository
- Contact: your-email@example.com

## 🙏 Acknowledgments

- Built with [React](https://react.dev)
- Styled with [Tailwind CSS](https://tailwindcss.com)
- UI Components from [Radix UI](https://www.radix-ui.com)
- Icons from [Lucide React](https://lucide.dev)
- Backend powered by [Express.js](https://expressjs.com)
- Database by [MongoDB](https://www.mongodb.com)

## 📅 Version History

- **v1.0.0** (Current) - Initial release with full stack features
  - User authentication
  - Classroom management
  - Real-time chat
  - Assignment system
  - File sharing

---

**Happy coding! 🚀**
