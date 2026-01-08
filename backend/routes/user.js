const express = require('express');
const router = express.Router();


const users = [
  { id: 1, username: "it1", password: "123", dept: "IT", role: "LEADER" },
  { id: 2, username: "sales1", password: "123", dept: "SALES", role: "LEADER" },
  { id: 3, username: "hr1", password: "123", dept: "HR", role: "LEADER" },
];

/**
 * Architecture Core:
 * Map<Department, SSE Clients[]>
 */
let clientsByDept = {
    IT: [],
    SALES: [],
    HR: []
};

/**
 * ================================
 * SSE CONNECTION (Client → Server)
 * ================================
 */
router.get('/notifications', (req, res) => {
    const dept = req.query.dept; // IT / SALES / HR

    if (!dept || !clientsByDept[dept]) {
        return res.status(400).json({ error: "Invalid department" });
    }

    // SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    // Initial handshake
    res.write(`data: Connected to ${dept} channel\n\n`);

    const clientId = Date.now();
    const client = { id: clientId, res };

    // 🔑 Register client under department
    clientsByDept[dept].push(client);

    console.log(
        `Client ${clientId} connected to ${dept}, total: ${clientsByDept[dept].length}`
    );

    // Cleanup on disconnect
    req.on('close', () => {
        clientsByDept[dept] =
            clientsByDept[dept].filter(c => c.id !== clientId);

        console.log(`Client ${clientId} disconnected from ${dept}`);
    });
});

/**
 * ================================
 * TRIGGER (Leader → Server)
 * ================================
 */
router.post('/trigger', (req, res) => {
    const { dept, message } = req.body;

    if (!dept || !clientsByDept[dept]) {
        return res.status(400).json({ error: "Invalid department" });
    }

    const notification = {
        title: `${dept} Team Notification`,
        body: message,
        time: new Date().toLocaleTimeString()
    };

    // 🔔 Notify ONLY that department
    clientsByDept[dept].forEach(client => {
        client.res.write(`data: ${JSON.stringify(notification)}\n\n`);
    });

    console.log(
        `Notification sent to ${dept} (${clientsByDept[dept].length} clients)`
    );

    res.json({ status: `Notification sent to ${dept}` });
});


// Login
router.post("/login", (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username && u.password === password);

  if (!user) return res.status(401).send("Invalid credentials");

  // Save user in session
  req.session.user = { id: user.id, username: user.username, dept: user.dept, role: user.role };

  res.redirect("/dashboard.html");
});


// Logout
router.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login.html");
});

module.exports = router;
