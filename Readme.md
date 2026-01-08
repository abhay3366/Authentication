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


<!-- flow -->

Application System
└── Authentication Layer
    └── Login Page
        └── User Role Selection
            ├── Team Member
            │   └── User Dashboard
            │       ├── Message Center
            │       │   ├── View Team Messages
            │       │   └── Receive Real-time Notifications
            │       │       └── SSE / WebSocket Listener
            │       │
            │       ├── Team Directory
            │       │   └── See Team Members
            │       │
            │       └── Communication Module
            │           └── Send Message
            │               └── Real-time Delivery Engine
            │                   └── All Team Members Notified
            │
            └── Admin User
                ├── Admin Dashboard
                │   ├── User Management
                │   │   └── Manage Users
                │   │
                │   ├── Message Center
                │   │   └── Send Broadcast Message
                │   │       └── Real-time Delivery Engine
                │   │           └── All Team Members Notified
                │   │
                │   └── Team Directory
                │       └── See Team Members
