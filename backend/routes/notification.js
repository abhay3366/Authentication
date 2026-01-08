const express = require("express");
const router = express.Router();

// 🔥 SSE Clients Storage
let clients = [];

// ================= SSE NOTIFICATIONS =================
router.get("/notifications", (req, res) => {
    const user = req.session.user;
    
    if (!user) {
        return res.status(401).end();
    }

    console.log("🔗 SSE Connected for:", user.username);

    // Set SSE headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "http://localhost:3000");
    res.flushHeaders();

    const clientId = Date.now();

    // Add client to list
    clients.push({
        id: clientId,
        res: res,
        department: user.department,
        userId: user.id,
        username: user.username
    });

    // Send connection confirmation
    res.write(`data: ${JSON.stringify({ type: "connected", message: "Connected to notifications" })}\n\n`);

    // Handle client disconnect
    req.on("close", () => {
        console.log("❌ SSE Disconnected:", user.username);
        clients = clients.filter(c => c.id !== clientId);
    });
});

// ================= ADMIN SEND MESSAGE =================
router.post("/send-message", (req, res) => {
    try {
        const user = req.session.user;
        
        if (!user) {
            return res.status(401).json({ message: "Not authenticated" });
        }

        if (user.role !== "ADMIN") {
            return res.status(403).json({ message: "Only admins can send messages" });
        }

        const { message } = req.body;
        
        if (!message || message.trim() === "") {
            return res.status(400).json({ message: "Message cannot be empty" });
        }

        const notification = {
            id: Date.now(),
            type: "message",
            title: `Message from ${user.username}`,
            body: message,
            department: user.department,
            sender: user.username,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            date: new Date().toLocaleDateString()
        };

        console.log(`📤 Admin ${user.username} sending to ${user.department}:`, message);

        // Send to all clients in the same department
        const departmentClients = clients.filter(client => 
            client.department === user.department
        );

        console.log(`📨 Sending to ${departmentClients.length} clients in ${user.department}`);

        departmentClients.forEach(client => {
            client.res.write(`data: ${JSON.stringify(notification)}\n\n`);
        });

        res.json({
            success: true,
            message: `Message sent to ${user.department} team`,
            sentTo: departmentClients.length,
            notification: notification
        });

    } catch (err) {
        console.error("❌ Send message error:", err);
        res.status(500).json({ message: "Server error" });
    }
});

// ================= GET ACTIVE CLIENTS =================
router.get("/active-clients", (req, res) => {
    const user = req.session.user;
    
    if (!user || user.role !== "ADMIN") {
        return res.status(403).json({ message: "Access denied" });
    }

    const departmentClients = clients.filter(c => c.department === user.department);
    
    res.json({
        department: user.department,
        activeCount: departmentClients.length,
        clients: departmentClients.map(c => ({
            username: c.username,
            connectedAt: new Date(c.id).toLocaleTimeString()
        }))
    });
});

module.exports = router;