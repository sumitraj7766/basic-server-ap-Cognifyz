require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const axios = require('axios');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const User = require('./models/User');
const emailQueue = require('./jobs/emailJob');

const app = express();

// ===============================
// 🧱 MIDDLEWARE
// ===============================
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.set('view engine', 'ejs');

// ===============================
// 🚦 RATE LIMITING
// ===============================
const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10
});
app.use(limiter);

// ===============================
// 🧱 DATABASE
// ===============================
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("✅ MongoDB Connected"))
.catch(err => console.log("❌ DB Error:", err));

// ===============================
// 🌤️ WEATHER API (External API)
// ===============================
app.get('/weather/:city', async (req, res) => {
    try {
        const city = req.params.city;

        const response = await axios.get(
            `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${process.env.WEATHER_API_KEY}&units=metric`
        );

        res.json({
            city: response.data.name,
            temperature: response.data.main.temp,
            weather: response.data.weather[0].description
        });

    } catch (error) {
        res.status(500).json({ message: "Failed to fetch weather data" });
    }
});

// ===============================
// 📧 EMAIL QUEUE (Task 8)
// ===============================
app.post('/send-email', async (req, res) => {
    try {
        await emailQueue.add('sendWelcomeEmail', {
            email: req.body.email
        });

        res.send("Email job added");

    } catch (error) {
        res.status(500).send("Failed to add email job");
    }
});

// ===============================
// 🌐 HOME PAGE
// ===============================
app.get('/', (req, res) => {
    res.render('index');
});

// ===============================
// 👤 CREATE USER
// ===============================
app.post('/api/users', async (req, res) => {
    try {
        const { name, email, age } = req.body;

        if (!name || !email || !age) {
            return res.status(400).json({ message: "All fields required" });
        }

        if (age < 18) {
            return res.status(400).json({ message: "Age must be 18+" });
        }

        const user = new User({ name, email, age });
        await user.save();

        res.json(user);

    } catch (error) {
        res.status(500).json({ message: "Server Error" });
    }
});

// ===============================
// 📥 GET USERS
// ===============================
app.get('/api/users', async (req, res) => {
    try {
        const users = await User.find();
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: "Server Error" });
    }
});

// ===============================
// ❌ DELETE USER
// ===============================
app.delete('/api/users/:id', async (req, res) => {
    console.log("👉 DELETE HIT");
    console.log("ID RECEIVED:", req.params.id);

    await User.findByIdAndDelete(req.params.id);

    res.json({ message: "User deleted" });
});

// ===============================
// ✏️ UPDATE USER
// ===============================
app.put('/api/users/:id', async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        res.json(user);
    } catch (error) {
        res.status(500).json({ message: "Server Error" });
    }
});

// ===============================
// 🚀 START SERVER
// ===============================
app.listen(3000, () => {
    console.log('🚀 Server running on http://localhost:3000');
});