const express = require("express");
const User = require("../models/User");
const router = express.Router();

// ================= REGISTER =================
router.post("/register", async (req, res) => {
    try {
        const { username, password, department, role } = req.body;

        // Check duplicate user
        const exists = await User.findOne({ username });
        if (exists) {
            return res.status(400).json({ message: "User already exists" });
        }

        // Save in MongoDB
        const newUser = await User.create({
            username,
            password,
            department,
            role
        });

        console.log("✅ User saved:", username);

        res.status(201).json({
            success: true,
            message: "Registration successful",
            user: {
                id: newUser._id,
                username: newUser.username,
                department: newUser.department,
                role: newUser.role
            }
        });

    } catch (err) {
        console.error("❌ Register error:", err);
        res.status(500).json({ message: "Server error" });
    }
});

// ================= LOGIN =================
// routes/auth.js
router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;
        
        console.log("🔐 Login attempt for:", username); // Debug log
        
        // User को find करें
        const user = await User.findOne({ username, password });

        if (!user) {
            console.log("❌ User not found:", username);
            return res.status(401).json({ 
                success: false,
                message: "Invalid login credentials" 
            });
        }

        console.log("✅ User found:", user.username, "Role:", user.role);
        
        // Session में store करें
        req.session.user = {
            id: user._id.toString(),
            username: user.username,
            role: user.role,
            department: user.department
        };

        // Session save करें
        req.session.save((err) => {
            if (err) {
                console.error("❌ Session save error:", err);
                return res.status(500).json({ 
                    success: false,
                    message: "Session error" 
                });
            }

            console.log("💾 Session saved successfully");
            console.log("Session ID:", req.sessionID);
            console.log("Session data:", req.session.user);
            
            // ✅ JSON response भेजें (HTML नहीं)
            res.json({
                success: true,
                message: "Login successful",
                user: {
                    id: user._id,
                    username: user.username,
                    role: user.role,
                    department: user.department
                },
                redirectUrl: user.role === "ADMIN" ? "/admin" : "/member",
                sessionId: req.sessionID
            });
        });

    } catch (err) {
        console.error("🔥 Login error:", err);
        // ✅ JSON response भेजें error के लिए भी
        res.status(500).json({ 
            success: false,
            message: "Server error: " + err.message 
        });
    }
});

// ================= SESSION CHECK =================
router.get("/check", (req, res) => {
    if (req.session.user) {
        res.json({
            loggedIn: true,
            user: req.session.user
        });
    } else {
        res.json({
            loggedIn: false,
            message: "No active session"
        });
    }
});

// ================= LOGOUT =================
router.post("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ message: "Logout failed" });
        }
        res.json({ success: true, message: "Logged out successfully" });
    });
});

module.exports = router;