📋 Project Overview
TeamFlow is a real-time team communication platform built with Node.js, Express, MongoDB, and modern web technologies. The system enables role-based messaging between teams with instant notifications and user management capabilities.

🏗️ Technical Architecture
Tech Stack
Backend: Node.js + Express.js

Database: MongoDB Atlas

Frontend: HTML5, CSS3, Vanilla JavaScript

Real-time: Server-Sent Events (SSE)

Styling: Modern CSS with Glassmorphism effects

Icons: Font Awesome 6.4.0

Hosting: Local server with MongoDB cloud

System Architecture
text
┌─────────────────────────────────────────────────────────────┐
│                      CLIENT SIDE                            │
├─────────────────────────────────────────────────────────────┤
│  Login Page → Dashboard → Real-time Updates → User Mgmt     │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP/SSE
┌──────────────────────────▼──────────────────────────────────┐
│                     SERVER SIDE                             │
├─────────────────────────────────────────────────────────────┤
│  Express Server → MongoDB → SSE Engine → API Endpoints      │
└─────────────────────────────────────────────────────────────┘
