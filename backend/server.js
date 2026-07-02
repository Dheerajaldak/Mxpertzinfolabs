import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import dns from "dns";
import cors from "cors";
import bcrypt from "bcryptjs";

dns.setServers(["8.8.8.8", "8.8.4.4"]);
dotenv.config();

const app = express();
const port = process.env.PORT || 4000;

app.use(express.json());
app.use(cors());

async function dbConnection() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected to MongoDB");
    } catch (error) {
        console.log("Database connection error: ", error);
    }
}
dbConnection();

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, required: true, enum: ["patient", "doctor"] },
    specialization: { type: String },
    age: { type: Number },
    gender: { type: String },
    phone: { type: String }
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

const appointmentSchema = new mongoose.Schema({
    patient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true },
    timeSlot: { type: String, required: true },
    reason: { type: String, required: true },
    status: { type: String, enum: ["booked", "cancelled"], default: "booked" }
}, { timestamps: true });

const Appointment = mongoose.model("Appointment", appointmentSchema);

app.post("/api/auth/register", async (req, res) => {
    try {
        const { username, email, password, role, specialization, age, gender, phone } = req.body;

        if (!username || !email || !password || !role) {
            return res.status(400).json({ error: "Missing required fields: username, email, password, role" });
        }

        if (role !== "patient" && role !== "doctor") {
            return res.status(400).json({ error: "Invalid role. Must be 'patient' or 'doctor'" });
        }

        const existingUser = await User.findOne({ $or: [{ email }, { username }] });
        if (existingUser) {
            return res.status(400).json({ error: "Username or Email already registered" });
        }

        // const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            username,
            email,
            // password: hashedPassword,
            password,
            role,
            specialization: role === "doctor" ? specialization : undefined,
            age: role === "patient" ? age : undefined,
            gender: role === "patient" ? gender : undefined,
            phone
        });

        const savedUser = await newUser.save();
        const userResponse = savedUser.toObject();
        delete userResponse.password;

        res.status(201).json(userResponse);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post("/api/auth/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: "Please enter both username and password" });
        }

        const user = await User.findOne({ username });
        if (!user) {
            return res.status(400).json({ error: "Invalid username or password" });
        }

        // const isMatch = await bcrypt.compare(password, user.password);
        // if (!isMatch) {
        //     return res.status(400).json({ error: "Invalid username or password" });
        // }

        const userResponse = user.toObject();
        delete userResponse.password;

        res.status(200).json(userResponse);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post("/api/users", async (req, res) => {
    req.body.role = req.body.role || "patient";
    try {
        const { username, email, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ error: "Username and password required" });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({
            ...req.body,
            password: hashedPassword
        });
        const savedUser = await newUser.save();
        res.status(201).json(savedUser);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get("/api/users", async (req, res) => {
    try {
        const { role } = req.query;
        const filter = {};
        if (role) {
            filter.role = role;
        }
        const users = await User.find(filter).select("-password");
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post("/api/appointments", async (req, res) => {
    try {
        const { patientId, doctorId, date, timeSlot, reason } = req.body;
        if (!patientId || !doctorId || !date || !timeSlot || !reason) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        const patientUser = await User.findById(patientId);
        const doctorUser = await User.findById(doctorId);
        if (!patientUser || patientUser.role !== "patient") {
            return res.status(400).json({ error: "Invalid patient ID" });
        }
        if (!doctorUser || doctorUser.role !== "doctor") {
            return res.status(400).json({ error: "Invalid doctor ID" });
        }

        const newAppointment = new Appointment({
            patient: patientId,
            doctor: doctorId,
            date,
            timeSlot,
            reason
        });

        const savedAppointment = await newAppointment.save();
        const populated = await Appointment.findById(savedAppointment._id)
            .populate("patient", "username email phone age gender")
            .populate("doctor", "username email phone specialization");

        res.status(201).json(populated);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get("/api/appointments", async (req, res) => {
    try {
        const { patientId, doctorId } = req.query;
        const filter = {};
        if (patientId) filter.patient = patientId;
        if (doctorId) filter.doctor = doctorId;

        const appointments = await Appointment.find(filter)
            .populate("patient", "username email phone age gender")
            .populate("doctor", "username email phone specialization")
            .sort({ createdAt: -1 });

        res.status(200).json(appointments);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put("/api/appointments/:id/cancel", async (req, res) => {
    try {
        const appointment = await Appointment.findByIdAndUpdate(
            req.params.id,
            { status: "cancelled" },
            { new: true }
        ).populate("patient", "username email phone age gender")
         .populate("doctor", "username email phone specialization");

        if (!appointment) {
            return res.status(404).json({ error: "Appointment not found" });
        }
        res.status(200).json(appointment);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete("/api/appointments/:id", async (req, res) => {
    try {
        const appointment = await Appointment.findByIdAndDelete(req.params.id);
        if (!appointment) {
            return res.status(404).json({ error: "Appointment not found" });
        }
        res.status(200).json({ message: "Appointment deleted/cancelled successfully", appointment });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
