require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const session = require("express-session");
const path = require("path");

// Database Model Configurations
const Student = require('./models/student');
const Result = require('./models/result');
const AuditLog = require('./models/AuditLog');
const connectDB = require('./config/db');

const app = express();

// Initialize MongoDB Atlas connection engine
connectDB();

// Middleware & Path Configurations
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.set("view engine", "ejs");
app.set('views', path.join(__dirname, 'views')); 
app.use(express.static("public"));

app.use(session({
    secret: process.env.SESSION_SECRET || 'vision-secret-key',
    resave: false,
    saveUninitialized: false
}));

// --- GET Routes ---

app.get('/', (req, res) => {
    res.redirect('/student/login');
});

// Student Self-Registration Interface Route
app.get('/student/register', (req, res) => {
    res.render('student/register');
});

app.get('/student/login', (req, res) => {
    res.render('student/login'); 
});

app.get('/admin/login', (req, res) => {
    res.render('admin/admin-login'); 
});

app.get('/student/dashboard', async (req, res) => {
    if (!req.session.isStudent) return res.redirect('/student/login');
    try {
        const student = await Student.findById(req.session.studentId);
        const results = await Result.find({ matricNumber: req.session.matricNumber });
        res.render('student/dashboard', { student, results }); 
    } catch (error) {
        console.error(error);
        res.status(500).send("Error initializing student portal registry profile.");
    }
});

app.get('/student/courses', async (req, res) => {
    if (!req.session.isStudent) return res.redirect('/student/login');
    try {
        const student = await Student.findById(req.session.studentId);
        res.render('student/courses', { student });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error loading course registration dashboard.");
    }
});

app.get(['/student/profile', '/student/personal-profile'], async (req, res) => {
    if (!req.session.isStudent) return res.redirect('/student/login');
    try {
        const student = await Student.findById(req.session.studentId);
        res.render('student/profile', { student });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error loading database profile parameters.");
    }
});

app.get('/student/results', async (req, res) => {
    if (!req.session.isStudent) return res.redirect('/student/login');
    try {
        const student = await Student.findById(req.session.studentId);
        const results = await Result.find({ matricNumber: req.session.matricNumber });
        res.render('student/results', { student, results });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error compiling grades statement sheet.");
    }
});

app.get(['/student/logout', '/logout'], (req, res) => {
    req.session.destroy(() => {
        res.redirect('/student/login');
    });
});

app.get('/admin/dashboard', async (req, res) => {
    if (!req.session.isAdmin) return res.redirect('/admin/login');
    try {
        const students = await Student.find({});
        const logs = await AuditLog.find({}).sort({ timestamp: -1 });
        res.render('admin/dashboard', { students, logs }); 
    } catch (error) {
        console.error(error);
        res.status(500).send("Error loading admin system registry interface.");
    }
});

app.get('/admin/edit-student/:id', async (req, res) => {
    if (!req.session.isAdmin) return res.redirect('/admin/login');
    try {
        const student = await Student.findById(req.params.id);
        if (!student) return res.send("Student profile not found.");
        res.render('admin/edit-student', { student }); 
    } catch (error) {
        console.error(error);
        res.status(500).send("Error pulling student database profile.");
    }
});


// --- POST Routes ---

// Student Self-Registration Engine Processing Core
app.post('/student/register', async (req, res) => {
    try {
        const { name, matricNumber, department, level, email, password } = req.body;
        
        // Match string-based or numeric based level queries flawlessly
        const cleanMatric = matricNumber.trim();
        const existingStudent = await Student.findOne({ matricNumber: cleanMatric });
        
        if (existingStudent) {
            return res.send("Registration Aborted: This Matric Number is already registered.");
        }

        const securePassword = await bcrypt.hash(password, 10);
        
        const registeredStudent = new Student({
            name,
            matricNumber: cleanMatric,
            department,
            level: Number(level),
            email,
            password: securePassword,
            isFirstLogin: false
        });
        
        await registeredStudent.save({ strict: false });

        await AuditLog.create({
            action: 'STUDENT_SELF_REG',
            details: `New student self-registered: ${name} (${cleanMatric})`,
            timestamp: new Date()
        });

        res.send(`
            <div style="font-family:sans-serif; text-align:center; padding:50px;">
                <h2 style="color:#7D265A;">Registration Successful!</h2>
                <p>Your profile data ledger has been initialized securely.</p>
                <a href="/student/login" style="color:#7D265A; font-weight:bold;">Click here to Login</a>
            </div>
        `);
    } catch (error) {
        console.error(error);
        res.status(500).send("Error compiling standard portal registration profile.");
    }
});

app.post('/student/login', async (req, res) => {
    try {
        const { matricNumber, password } = req.body;
        const student = await Student.findOne({ matricNumber: matricNumber.trim() });
        
        if (!student) {
            return res.send("Access Denied: Invalid Matric Number or password profile.");
        }
        
        const isMatch = await bcrypt.compare(password, student.password);
        if (!isMatch) {
            return res.send("Access Denied: Invalid Matric Number or password profile.");
        }
        
        req.session.studentId = student._id;
        req.session.matricNumber = student.matricNumber;
        req.session.isStudent = true;
        
        res.redirect('/student/dashboard');
    } catch (error) {
        console.error(error);
        res.status(500).send("Error handling student login process.");
    }
});

app.post('/admin/login', async (req, res) => {
    try {
        const identifier = req.body.email || req.body.username || req.body.adminId || "";
        const submittedPassword = req.body.password;
        
        const rootAdmin = process.env.ADMIN_EMAIL || "admin@vision.com";
        const rootPass = process.env.ADMIN_PASSWORD || "admin123";
        
        if ((identifier.trim() === rootAdmin || identifier.trim() === "admin") && submittedPassword === rootPass) {
            req.session.isAdmin = true;
            return res.redirect('/admin/dashboard');
        }
        
        res.send("Access Denied: Invalid secure master administrative credentials.");
    } catch (error) {
        console.error(error);
        res.status(500).send("Error executing root administrative verification sequence.");
    }
});

app.post('/admin/provision-student', async (req, res) => {
    if (!req.session.isAdmin) return res.status(403).send("Access Denied");
    try {
        const { name, matricNumber, department, level, email, password } = req.body;
        const securePassword = await bcrypt.hash(password || "vision123", 10);
        
        const newStudent = new Student({
            name,
            matricNumber: matricNumber.trim(),
            department,
            level: Number(level),
            email,
            password: securePassword,
            isFirstLogin: false
        });
        
        await newStudent.save({ strict: false });

        await AuditLog.create({
            action: 'PROVISION_STUDENT',
            details: `Account provisioned for: ${name} (${matricNumber.trim()})`,
            timestamp: new Date()
        });

        res.redirect('/admin/dashboard?tab=registry');
    } catch (error) {
        console.error(error);
        res.status(500).send("Error provisioning student.");
    }
});

app.post('/admin/edit-student/:id', async (req, res) => {
    if (!req.session.isAdmin) return res.status(403).send("Access Denied");
    try {
        const { name, department, level, email, password } = req.body;
        
        const safeLevelValue = Number(level);
        const updateData = { name, department, level: safeLevelValue, email };
        
        if (password && password.trim() !== "") {
            updateData.password = await bcrypt.hash(password, 10);
        }

        const updatedStudent = await Student.findByIdAndUpdate(
            req.params.id, 
            updateData, 
            { new: true, strict: false }
        );

        await AuditLog.create({
            action: 'EDIT_STUDENT',
            details: `Admin updated profile parameters for: ${updatedStudent.name} (${updatedStudent.matricNumber})`,
            timestamp: new Date()
        });

        res.redirect('/admin/dashboard?tab=registry');
    } catch (error) {
        console.error(error);
        res.status(500).send("Error saving changes to the student ledger.");
    }
});

app.post('/admin/upload-grade', async (req, res) => {
    if (!req.session.isAdmin) return res.status(403).send("Access Denied");
    try {
        const { matricNumber, course, creditUnit, score, grade } = req.body;
        
        const student = await Student.findOne({ matricNumber: matricNumber.trim() });
        if (!student) return res.send("Execution Halted: Target Matric Number does not exist.");

        await Result.create({
            matricNumber: matricNumber.trim(),
            course: course.toUpperCase(),
            creditUnit: Number(creditUnit),
            score: Number(score),
            grade: grade.toUpperCase()
        });

        await AuditLog.create({
            action: 'GRADE_INPUT',
            details: `Grade ${grade} uploaded for ${matricNumber.trim()} in ${course.toUpperCase()}`,
            timestamp: new Date()
        });

        res.redirect('/admin/dashboard?tab=grades');
    } catch (error) {
        console.error(error);
        res.status(500).send("Error committing grade document.");
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Vision System Operational on port ${PORT}`);
});
