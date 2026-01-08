const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const app = express();
const PORT = 3000;

// MongoDB Connection
const MONGODB_URI = 'mongodb+srv://abhay:abhay123@cluster0.tgbglpm.mongodb.net/MERNAuth';

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB connected successfully');
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err);
  });


// MongoDB Schemas
const userSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  role: { type: String, required: true },
  department: { 
    type: String, 
    required: true,
    enum: ['it', 'field', 'sales', 'hr', 'finance'] // Add more as needed
  },
  isAdmin: { type: Boolean, default: false },
  password: { type: String }, // For future auth
  createdAt: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true }
});

const messageSchema = new mongoose.Schema({
  senderId: { type: String, required: true },
  senderName: { type: String, required: true },
  senderTeam: { type: String, required: true },
  targetTeam: { type: String, required: true },
  message: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  isAdminMessage: { type: Boolean, default: true },
  readBy: [{ type: String }] // Array of user IDs who read the message
});

const teamSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  description: { type: String },
  adminId: { type: String, required: true },
  memberIds: [{ type: String }],
  createdAt: { type: Date, default: Date.now }
});

// Models
const User = mongoose.model('User', userSchema);
const Message = mongoose.model('Message', messageSchema);
const Team = mongoose.model('Team', teamSchema);

// Store active user connections
const userConnections = new Map();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Helper functions
async function getUserById(userId) {
  return await User.findOne({ id: userId, isActive: true });
}

async function getUserTeam(userId) {
  const user = await getUserById(userId);
  return user ? user.department : null;
}

async function saveMessage(messageData) {
  const message = new Message({
    senderId: messageData.senderId,
    senderName: messageData.senderName,
    senderTeam: messageData.senderTeam,
    targetTeam: messageData.targetTeam,
    message: messageData.message,
    isAdminMessage: true
  });
  
  return await message.save();
}

async function getMessagesForUser(userId) {
  const user = await getUserById(userId);
  if (!user) return [];
  
  // Get messages sent to user's team
  const messages = await Message.find({ 
    targetTeam: user.department 
  }).sort({ timestamp: -1 }).limit(50);
  
  return messages;
}

async function getTeamUsers(teamName) {
  return await User.find({ 
    department: teamName, 
    isActive: true 
  });
}

async function getAllTeams() {
  const teams = await User.distinct('department');
  return teams.filter(team => team); // Remove null/undefined
}

// Create initial users if not exists
async function initializeDefaultUsers() {
  const defaultUsers = [
    // IT Team
    { id: 'admin_it', name: 'IT Admin', email: 'itadmin@company.com', 
      role: 'IT Team Admin', department: 'it', isAdmin: true },
    { id: 'it1', name: 'Rahul Sharma', email: 'rahul@company.com', 
      role: 'Senior Developer', department: 'it', isAdmin: false },
    { id: 'it2', name: 'Priya Patel', email: 'priya@company.com', 
      role: 'UI/UX Designer', department: 'it', isAdmin: false },
    { id: 'it3', name: 'Amit Kumar', email: 'amit@company.com', 
      role: 'DevOps Engineer', department: 'it', isAdmin: false },
    
    // Field Team
    { id: 'admin_field', name: 'Field Admin', email: 'fieldadmin@company.com', 
      role: 'Field Team Admin', department: 'field', isAdmin: true },
    { id: 'field1', name: 'Suresh Yadav', email: 'suresh@company.com', 
      role: 'Field Supervisor', department: 'field', isAdmin: false },
    { id: 'field2', name: 'Neha Singh', email: 'neha@company.com', 
      role: 'Site Engineer', department: 'field', isAdmin: false },
    { id: 'field3', name: 'Raj Verma', email: 'raj@company.com', 
      role: 'Technician', department: 'field', isAdmin: false },
    
    // Sales Team
    { id: 'admin_sales', name: 'Sales Admin', email: 'salesadmin@company.com', 
      role: 'Sales Team Admin', department: 'sales', isAdmin: true },
    { id: 'sales1', name: 'Vikram Malhotra', email: 'vikram@company.com', 
      role: 'Sales Manager', department: 'sales', isAdmin: false },
    { id: 'sales2', name: 'Anjali Gupta', email: 'anjali@company.com', 
      role: 'Account Executive', department: 'sales', isAdmin: false },
    { id: 'sales3', name: 'Karan Joshi', email: 'karan@company.com', 
      role: 'Business Development', department: 'sales', isAdmin: false }
  ];

  for (const userData of defaultUsers) {
    const existingUser = await User.findOne({ id: userData.id });
    if (!existingUser) {
      const user = new User(userData);
      await user.save();
      console.log(`Created user: ${userData.name}`);
    }
  }
}

// Home page - Login with Modern UI
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>TeamFlow | Login</title>
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        :root {
          --primary: #6366f1;
          --primary-dark: #4f46e5;
          --secondary: #10b981;
          --danger: #ef4444;
          --warning: #f59e0b;
          --dark: #1f2937;
          --dark-light: #374151;
          --light: #f9fafb;
          --gray: #6b7280;
          --gray-light: #e5e7eb;
          --border: #e5e7eb;
          --shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
          --shadow-lg: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
          --radius: 12px;
          --radius-sm: 8px;
        }

        body {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .glass-container {
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(10px);
          border-radius: var(--radius);
          box-shadow: var(--shadow-lg);
          width: 100%;
          max-width: 1200px;
          overflow: hidden;
        }

        .header {
          padding: 40px 40px 20px;
          text-align: center;
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
          color: white;
        }

        .logo {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-bottom: 20px;
          font-size: 28px;
          font-weight: 700;
        }

        .logo i {
          font-size: 32px;
        }

        .header h1 {
          font-size: 32px;
          font-weight: 700;
          margin-bottom: 12px;
        }

        .header p {
          font-size: 16px;
          opacity: 0.9;
          max-width: 600px;
          margin: 0 auto 20px;
        }

        .tag {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          background: rgba(255, 255, 255, 0.2);
          border-radius: 20px;
          font-size: 14px;
          font-weight: 600;
        }

        .main-content {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0;
          min-height: 600px;
        }

        .users-section {
          padding: 30px;
          border-right: 1px solid var(--border);
          overflow-y: auto;
          max-height: 600px;
        }

        .form-section {
          padding: 30px;
          background: var(--light);
        }

        .section-title {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 24px;
          font-size: 18px;
          font-weight: 600;
          color: var(--dark);
          padding-bottom: 12px;
          border-bottom: 2px solid var(--border);
        }

        .section-title i {
          color: var(--primary);
          font-size: 20px;
        }

        .admin-title {
          color: var(--danger);
        }

        .admin-title i {
          color: var(--danger);
        }

        .members-title {
          color: var(--secondary);
        }

        .members-title i {
          color: var(--secondary);
        }

        .user-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
          margin-bottom: 30px;
        }

        .user-card {
          display: flex;
          align-items: center;
          padding: 16px;
          background: white;
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all 0.3s ease;
          border: 1px solid var(--border);
          position: relative;
          overflow: hidden;
        }

        .user-card:hover {
          transform: translateY(-2px);
          box-shadow: var(--shadow-lg);
          border-color: var(--primary);
        }

        .user-card.admin:hover {
          border-color: var(--danger);
        }

        .user-avatar {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 600;
          font-size: 18px;
          margin-right: 16px;
          flex-shrink: 0;
        }

        .user-info {
          flex: 1;
          min-width: 0;
        }

        .user-name {
          font-weight: 600;
          font-size: 16px;
          margin-bottom: 4px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .user-role {
          font-size: 13px;
          color: var(--gray);
        }

        .user-meta {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 6px;
        }

        .team-badge {
          font-size: 11px;
          font-weight: 600;
          padding: 4px 10px;
          border-radius: 6px;
          text-transform: uppercase;
        }

        .admin-badge {
          background: linear-gradient(135deg, #fecaca 0%, #fca5a5 100%);
          color: #dc2626;
        }

        .member-badge {
          background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%);
          color: #059669;
        }

        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--secondary);
        }

        .create-user-form {
          background: white;
          padding: 24px;
          border-radius: var(--radius);
          box-shadow: var(--shadow);
        }

        .form-group {
          margin-bottom: 20px;
        }

        .form-label {
          display: block;
          font-size: 14px;
          font-weight: 500;
          margin-bottom: 8px;
          color: var(--dark);
        }

        .form-control {
          width: 100%;
          padding: 12px 16px;
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          font-size: 14px;
          transition: all 0.2s;
        }

        .form-control:focus {
          outline: none;
          border-color: var(--primary);
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .checkbox-group {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 0;
        }

        .checkbox-group input {
          width: 18px;
          height: 18px;
        }

        .checkbox-group label {
          font-size: 14px;
          font-weight: 500;
        }

        .btn {
          padding: 14px 24px;
          border: none;
          border-radius: var(--radius-sm);
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .btn-primary {
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
          color: white;
          width: 100%;
        }

        .btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 20px rgba(99, 102, 241, 0.3);
        }

        .notification {
          position: fixed;
          top: 20px;
          right: 20px;
          padding: 16px 24px;
          border-radius: var(--radius-sm);
          background: var(--secondary);
          color: white;
          font-weight: 500;
          box-shadow: var(--shadow-lg);
          display: none;
          z-index: 1000;
          animation: slideIn 0.3s ease;
        }

        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }

        .loading {
          text-align: center;
          padding: 40px;
          color: var(--gray);
        }

        .spinner {
          width: 40px;
          height: 40px;
          border: 3px solid var(--gray-light);
          border-top-color: var(--primary);
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 20px;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .dept-tag {
          font-size: 11px;
          padding: 4px 10px;
          border-radius: 6px;
          font-weight: 600;
        }

        .it { background: #dcfce7; color: #166534; }
        .field { background: #dbeafe; color: #1e40af; }
        .sales { background: #fef3c7; color: #92400e; }
        .hr { background: #f3e8ff; color: #6b21a8; }
        .finance { background: #ffe4e6; color: #9f1239; }

        @media (max-width: 900px) {
          .main-content {
            grid-template-columns: 1fr;
          }
          
          .users-section {
            border-right: none;
            border-bottom: 1px solid var(--border);
            max-height: 400px;
          }
        }
      </style>
    </head>
    <body>
      <div class="glass-container">
        <div class="header">
          <div class="logo">
            <i class="fas fa-broadcast-tower"></i>
            <span>TeamFlow</span>
          </div>
          <h1>Team Notification System</h1>
          <p>Seamless communication between teams with role-based permissions</p>
          <div class="tag">
            <i class="fas fa-shield-alt"></i>
            <span>Users can send messages to their own team members</span>
          </div>
        </div>

        <div class="main-content">
          <div class="users-section">
            <div class="section-title admin-title">
              <i class="fas fa-crown"></i>
              <span>Team Admins</span>
              <span class="dept-tag admin-badge">ADMIN</span>
            </div>
            
            <div id="adminsList" class="user-grid">
              <div class="loading">
                <div class="spinner"></div>
                <p>Loading admins...</p>
              </div>
            </div>

            <div class="section-title members-title">
              <i class="fas fa-users"></i>
              <span>Team Members</span>
              <span class="dept-tag member-badge">MEMBER</span>
            </div>
            
            <div id="membersList" class="user-grid">
              <div class="loading">
                <div class="spinner"></div>
                <p>Loading members...</p>
              </div>
            </div>
          </div>

          <div class="form-section">
            <div class="section-title">
              <i class="fas fa-user-plus"></i>
              <span>Create New User</span>
            </div>
            
            <div class="create-user-form">
              <div class="form-group">
                <div class="form-row">
                  <div>
                    <label class="form-label">User ID</label>
                    <input type="text" id="newUserId" class="form-control" placeholder="e.g., it4">
                  </div>
                  <div>
                    <label class="form-label">Full Name</label>
                    <input type="text" id="newUserName" class="form-control" placeholder="John Doe">
                  </div>
                </div>
              </div>

              <div class="form-group">
                <div class="form-row">
                  <div>
                    <label class="form-label">Email Address</label>
                    <input type="email" id="newUserEmail" class="form-control" placeholder="john@company.com">
                  </div>
                  <div>
                    <label class="form-label">Role</label>
                    <input type="text" id="newUserRole" class="form-control" placeholder="e.g., Developer">
                  </div>
                </div>
              </div>

              <div class="form-group">
                <div class="form-row">
                  <div>
                    <label class="form-label">Department</label>
                    <select id="newUserDept" class="form-control">
                      <option value="it">IT Team</option>
                      <option value="field">Field Team</option>
                      <option value="sales">Sales Team</option>
                      <option value="hr">HR Team</option>
                      <option value="finance">Finance Team</option>
                    </select>
                  </div>
                  <div>
                    <label class="form-label">Permissions</label>
                    <div class="checkbox-group">
                      <input type="checkbox" id="newUserIsAdmin">
                      <label for="newUserIsAdmin">Grant Admin Privileges</label>
                    </div>
                  </div>
                </div>
              </div>

              <button class="btn btn-primary" onclick="createUser()">
                <i class="fas fa-plus-circle"></i>
                <span>Create User</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="notification" id="loginNotification"></div>

      <script>
        // Load users from API
        async function loadUsers() {
          try {
            const response = await fetch('/api/users');
            const users = await response.json();
            
            // Separate admins and members
            const admins = users.filter(user => user.isAdmin);
            const members = users.filter(user => !user.isAdmin);
            
            // Group members by department
            const membersByDept = {};
            members.forEach(member => {
              if (!membersByDept[member.department]) {
                membersByDept[member.department] = [];
              }
              membersByDept[member.department].push(member);
            });
            
            // Render admins
            const adminsList = document.getElementById('adminsList');
            adminsList.innerHTML = admins.map(admin => {
              const teamColors = {
                'it': '#10b981',
                'field': '#3b82f6',
                'sales': '#f59e0b',
                'hr': '#8b5cf6',
                'finance': '#ef4444'
              };
              const avatarColor = teamColors[admin.department] || '#6366f1';
              return \`
                <div class="user-card admin" onclick="loginAs('\${admin.id}')">
                  <div class="user-avatar" style="background: linear-gradient(135deg, \${avatarColor} 0%, \${avatarColor}80 100%);">
                    \${admin.name.charAt(0)}
                  </div>
                  <div class="user-info">
                    <div class="user-name">
                      \${admin.name}
                      <i class="fas fa-crown" style="color: #dc2626; font-size: 14px;"></i>
                    </div>
                    <div class="user-role">\${admin.role}</div>
                    <div class="user-meta">
                      <span class="team-badge \${admin.department}">\${admin.department.toUpperCase()}</span>
                      <span class="admin-badge">ADMIN</span>
                    </div>
                  </div>
                  <div class="status-dot"></div>
                </div>
              \`;
            }).join('');
            
            // Render members
            const membersList = document.getElementById('membersList');
            membersList.innerHTML = Object.entries(membersByDept).map(([dept, deptMembers]) => {
              const teamColors = {
                'it': '#10b981',
                'field': '#3b82f6',
                'sales': '#f59e0b',
                'hr': '#8b5cf6',
                'finance': '#ef4444'
              };
              const avatarColor = teamColors[dept] || '#6366f1';
              return \`
                <div style="margin-bottom: 20px;">
                  <div style="font-size: 14px; font-weight: 600; color: var(--dark); margin-bottom: 12px; padding-left: 8px; border-left: 3px solid \${avatarColor};">
                    \${dept.toUpperCase()} TEAM
                  </div>
                  \${deptMembers.map(member => \`
                    <div class="user-card" onclick="loginAs('\${member.id}')">
                      <div class="user-avatar" style="background: linear-gradient(135deg, \${avatarColor} 0%, \${avatarColor}80 100%);">
                        \${member.name.charAt(0)}
                      </div>
                      <div class="user-info">
                        <div class="user-name">\${member.name}</div>
                        <div class="user-role">\${member.role}</div>
                        <div class="user-meta">
                          <span class="team-badge \${dept}">\${dept.toUpperCase()}</span>
                          <span class="member-badge">MEMBER</span>
                        </div>
                      </div>
                      <div class="status-dot"></div>
                    </div>
                  \`).join('')}
                </div>
              \`;
            }).join('');
            
          } catch (error) {
            console.error('Error loading users:', error);
            adminsList.innerHTML = '<div style="color: var(--danger); padding: 20px; text-align: center;">Error loading admins</div>';
            membersList.innerHTML = '<div style="color: var(--danger); padding: 20px; text-align: center;">Error loading members</div>';
          }
        }
        
        async function createUser() {
          const userId = document.getElementById('newUserId').value.trim();
          const name = document.getElementById('newUserName').value.trim();
          const email = document.getElementById('newUserEmail').value.trim();
          const role = document.getElementById('newUserRole').value.trim();
          const department = document.getElementById('newUserDept').value;
          const isAdmin = document.getElementById('newUserIsAdmin').checked;
          
          if (!userId || !name || !email || !role) {
            alert('Please fill all required fields');
            return;
          }
          
          try {
            const response = await fetch('/api/users/create', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: userId,
                name: name,
                email: email,
                role: role,
                department: department,
                isAdmin: isAdmin
              })
            });
            
            const data = await response.json();
            
            if (data.success) {
              showNotification('✅ User created successfully!');
              document.getElementById('newUserId').value = '';
              document.getElementById('newUserName').value = '';
              document.getElementById('newUserEmail').value = '';
              document.getElementById('newUserRole').value = '';
              document.getElementById('newUserIsAdmin').checked = false;
              
              loadUsers();
            } else {
              showNotification('❌ Error: ' + data.error, 'danger');
            }
          } catch (error) {
            console.error('Error creating user:', error);
            showNotification('❌ Error creating user', 'danger');
          }
        }
        
        function loginAs(userId) {
          fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: userId })
          })
          .then(response => response.json())
          .then(data => {
            if (data.success) {
              localStorage.setItem('userSession', JSON.stringify(data.user));
              
              showNotification(\`🎉 Logged in as \${data.user.name}\`, data.user.isAdmin ? 'danger' : 'success');
              
              setTimeout(() => {
                window.location.href = '/dashboard';
              }, 1000);
            }
          })
          .catch(error => {
            console.error('Login error:', error);
            showNotification('❌ Login failed', 'danger');
          });
        }
        
        function showNotification(message, type = 'success') {
          const notification = document.getElementById('loginNotification');
          notification.textContent = message;
          notification.style.display = 'block';
          notification.style.background = type === 'danger' ? 'var(--danger)' : 'var(--secondary)';
          
          setTimeout(() => {
            notification.style.display = 'none';
          }, 3000);
        }
        
        // Load users on page load
        loadUsers();
        
        // Check for existing session
        if (localStorage.getItem('userSession')) {
          window.location.href = '/dashboard';
        }
      </script>
    </body>
    </html>
  `);
});

// Login API
app.post('/api/login', async (req, res) => {
  const { userId } = req.body;
  const user = await getUserById(userId);
  
  if (user) {
    res.json({
      success: true,
      user: user,
      sessionId: Date.now().toString()
    });
  } else {
    res.status(404).json({ success: false, error: 'User not found' });
  }
});

// Dashboard page with Modern UI
app.get('/dashboard', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>TeamFlow | Dashboard</title>
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        :root {
          --primary: #6366f1;
          --primary-dark: #4f46e5;
          --secondary: #10b981;
          --danger: #ef4444;
          --warning: #f59e0b;
          --info: #3b82f6;
          --dark: #1f2937;
          --dark-light: #374151;
          --light: #f9fafb;
          --gray: #6b7280;
          --gray-light: #e5e7eb;
          --border: #e5e7eb;
          --shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
          --shadow-lg: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
          --radius: 12px;
          --radius-sm: 8px;
        }

        body {
          background: var(--light);
          color: var(--dark);
          min-height: 100vh;
        }

        /* Header Styles */
        .header {
          background: white;
          padding: 0 30px;
          box-shadow: var(--shadow);
          position: sticky;
          top: 0;
          z-index: 100;
          border-bottom: 1px solid var(--border);
        }

        .header-content {
          max-width: 1400px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 18px 0;
        }

        .logo {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 24px;
          font-weight: 700;
          color: var(--primary);
          text-decoration: none;
        }

        .logo i {
          font-size: 28px;
        }

        .user-area {
          display: flex;
          align-items: center;
          gap: 24px;
        }

        .user-profile {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .user-avatar {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 600;
          font-size: 18px;
          position: relative;
        }

        .user-details {
          display: flex;
          flex-direction: column;
        }

        .user-name {
          font-weight: 600;
          font-size: 16px;
          color: var(--dark);
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .user-role {
          font-size: 13px;
          color: var(--gray);
          margin-top: 2px;
        }

        .badge {
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .badge-admin {
          background: linear-gradient(135deg, #fecaca 0%, #fca5a5 100%);
          color: #dc2626;
        }

        .badge-team {
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
          color: white;
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .btn {
          padding: 10px 20px;
          border-radius: var(--radius-sm);
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: none;
        }

        .btn-icon {
          padding: 10px;
          width: 40px;
          height: 40px;
        }

        .btn-primary {
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
          color: white;
        }

        .btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 20px rgba(99, 102, 241, 0.3);
        }

        .btn-danger {
          background: linear-gradient(135deg, var(--danger) 0%, #dc2626 100%);
          color: white;
        }

        .btn-danger:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 20px rgba(239, 68, 68, 0.3);
        }

        .btn-success {
          background: linear-gradient(135deg, var(--secondary) 0%, #059669 100%);
          color: white;
        }

        /* Main Layout */
        .dashboard-container {
          max-width: 1400px;
          margin: 0 auto;
          padding: 30px;
          display: grid;
          grid-template-columns: 1fr 380px;
          gap: 30px;
        }

        /* Messages Panel */
        .messages-panel {
          background: white;
          border-radius: var(--radius);
          box-shadow: var(--shadow);
          overflow: hidden;
        }

        .panel-header {
          padding: 25px 30px;
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .panel-header h2 {
          font-size: 20px;
          font-weight: 700;
          color: var(--dark);
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .filters {
          display: flex;
          gap: 10px;
        }

        .filter-btn {
          padding: 8px 16px;
          background: var(--light);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          font-size: 13px;
          font-weight: 500;
          color: var(--gray);
          cursor: pointer;
          transition: all 0.3s;
        }

        .filter-btn:hover {
          background: var(--gray-light);
        }

        .filter-btn.active {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }

        .messages-container {
          padding: 20px;
          max-height: 600px;
          overflow-y: auto;
        }

        /* Message Cards */
        .message-card {
          background: white;
          border-radius: var(--radius);
          padding: 20px;
          margin-bottom: 16px;
          border: 1px solid var(--border);
          transition: all 0.3s;
          position: relative;
          animation: slideIn 0.3s ease;
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .message-card:hover {
          box-shadow: var(--shadow);
        }

        .message-card.it {
          border-left: 4px solid #10b981;
          background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
        }

        .message-card.field {
          border-left: 4px solid #3b82f6;
          background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
        }

        .message-card.sales {
          border-left: 4px solid #f59e0b;
          background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
        }

        .message-card.hr {
          border-left: 4px solid #8b5cf6;
          background: linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%);
        }

        .message-card.finance {
          border-left: 4px solid #ef4444;
          background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%);
        }

        .message-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          margin-bottom: 12px;
        }

        .message-sender {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .sender-avatar {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 600;
          font-size: 16px;
        }

        .sender-info {
          display: flex;
          flex-direction: column;
        }

        .sender-name {
          font-weight: 600;
          font-size: 15px;
          color: var(--dark);
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .sender-team {
          font-size: 12px;
          color: var(--gray);
          margin-top: 2px;
        }

        .message-time {
          font-size: 12px;
          color: var(--gray);
          background: rgba(255, 255, 255, 0.8);
          padding: 4px 8px;
          border-radius: 6px;
        }

        .message-content {
          font-size: 15px;
          line-height: 1.6;
          color: var(--dark-light);
          margin-bottom: 16px;
          padding-left: 52px;
        }

        .message-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-left: 52px;
          font-size: 12px;
          color: var(--gray);
        }

        .message-tags {
          display: flex;
          gap: 8px;
        }

        .tag {
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .tag-admin {
          background: rgba(239, 68, 68, 0.1);
          color: var(--danger);
        }

        .tag-team {
          background: rgba(59, 130, 246, 0.1);
          color: var(--info);
        }

        /* Sidebar */
        .sidebar {
          display: flex;
          flex-direction: column;
          gap: 30px;
        }

        .stats-card {
          background: white;
          border-radius: var(--radius);
          padding: 25px;
          box-shadow: var(--shadow);
        }

        .stats-card h3 {
          font-size: 18px;
          font-weight: 600;
          margin-bottom: 20px;
          color: var(--dark);
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
        }

        .stat-item {
          background: var(--light);
          padding: 15px;
          border-radius: var(--radius-sm);
          text-align: center;
        }

        .stat-value {
          font-size: 24px;
          font-weight: 700;
          color: var(--primary);
          margin-bottom: 5px;
        }

        .stat-label {
          font-size: 12px;
          color: var(--gray);
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        /* Team Panel */
        .team-panel {
          background: white;
          border-radius: var(--radius);
          padding: 25px;
          box-shadow: var(--shadow);
        }

        .team-panel h3 {
          font-size: 18px;
          font-weight: 600;
          margin-bottom: 20px;
          color: var(--dark);
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .team-members {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .member-card {
          display: flex;
          align-items: center;
          padding: 12px;
          background: var(--light);
          border-radius: var(--radius-sm);
          transition: all 0.3s;
        }

        .member-card:hover {
          background: var(--gray-light);
          transform: translateX(5px);
        }

        .member-avatar {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 600;
          font-size: 16px;
          margin-right: 12px;
          flex-shrink: 0;
        }

        .member-info {
          flex: 1;
        }

        .member-name {
          font-weight: 600;
          font-size: 14px;
          color: var(--dark);
        }

        .member-role {
          font-size: 12px;
          color: var(--gray);
          margin-top: 2px;
        }

        .online-indicator {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--secondary);
        }

        /* Message Controls */
        .message-controls {
          background: white;
          border-radius: var(--radius);
          padding: 25px;
          box-shadow: var(--shadow);
        }

        .message-controls h3 {
          font-size: 18px;
          font-weight: 600;
          margin-bottom: 20px;
          color: var(--dark);
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .message-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .form-label {
          font-size: 14px;
          font-weight: 500;
          color: var(--dark);
        }

        .form-textarea {
          padding: 12px;
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          font-size: 14px;
          min-height: 120px;
          resize: vertical;
          font-family: inherit;
        }

        .form-textarea:focus {
          outline: none;
          border-color: var(--primary);
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }

        /* Empty State */
        .empty-state {
          text-align: center;
          padding: 60px 20px;
          color: var(--gray);
        }

        .empty-state i {
          font-size: 48px;
          margin-bottom: 20px;
          opacity: 0.5;
        }

        .empty-state h4 {
          font-size: 18px;
          margin-bottom: 10px;
          color: var(--dark);
        }

        /* Loading */
        .loading {
          text-align: center;
          padding: 40px;
          color: var(--gray);
        }

        .spinner {
          width: 40px;
          height: 40px;
          border: 3px solid var(--gray-light);
          border-top-color: var(--primary);
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 20px;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        /* Modal */
        .modal {
          display: none;
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(5px);
          z-index: 1000;
          align-items: center;
          justify-content: center;
          animation: fadeIn 0.3s ease;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .modal-content {
          background: white;
          border-radius: var(--radius);
          padding: 30px;
          width: 90%;
          max-width: 800px;
          max-height: 80vh;
          overflow-y: auto;
          box-shadow: var(--shadow-lg);
          animation: slideUp 0.3s ease;
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 25px;
        }

        .modal-title {
          font-size: 20px;
          font-weight: 700;
          color: var(--dark);
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .close-modal {
          background: none;
          border: none;
          font-size: 24px;
          color: var(--gray);
          cursor: pointer;
          padding: 5px;
          border-radius: 6px;
        }

        .close-modal:hover {
          background: var(--light);
        }

        .users-table {
          width: 100%;
          border-collapse: collapse;
        }

        .users-table th,
        .users-table td {
          padding: 12px 16px;
          text-align: left;
          border-bottom: 1px solid var(--border);
        }

        .users-table th {
          font-weight: 600;
          color: var(--dark);
          font-size: 14px;
          background: var(--light);
        }

        .users-table tr:hover {
          background: var(--light);
        }

        .action-buttons {
          display: flex;
          gap: 8px;
        }

        .btn-sm {
          padding: 6px 12px;
          font-size: 12px;
        }

        .btn-edit {
          background: var(--info);
          color: white;
        }

        .btn-delete {
          background: var(--danger);
          color: white;
        }

        .btn-toggle {
          background: var(--warning);
          color: white;
        }

        .status-badge {
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
        }

        .status-active {
          background: rgba(16, 185, 129, 0.1);
          color: var(--secondary);
        }

        .status-inactive {
          background: rgba(239, 68, 68, 0.1);
          color: var(--danger);
        }

        /* Toast Notification */
        .toast {
          position: fixed;
          bottom: 30px;
          right: 30px;
          background: white;
          padding: 16px 24px;
          border-radius: var(--radius);
          box-shadow: var(--shadow-lg);
          display: flex;
          align-items: center;
          gap: 12px;
          z-index: 1000;
          animation: slideInRight 0.3s ease;
          max-width: 350px;
        }

        .toast-icon {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 18px;
          flex-shrink: 0;
        }

        .toast-content {
          flex: 1;
        }

        .toast-title {
          font-weight: 600;
          font-size: 14px;
          color: var(--dark);
        }

        .toast-message {
          font-size: 13px;
          color: var(--gray);
          margin-top: 4px;
        }

        /* Responsive */
        @media (max-width: 1024px) {
          .dashboard-container {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 768px) {
          .header-content {
            flex-direction: column;
            gap: 15px;
            padding: 15px 0;
          }
          
          .user-area {
            width: 100%;
            justify-content: space-between;
          }
          
          .dashboard-container {
            padding: 20px;
          }
          
          .panel-header {
            flex-direction: column;
            gap: 15px;
            align-items: flex-start;
          }
          
          .filters {
            width: 100%;
            overflow-x: auto;
            padding-bottom: 10px;
          }
        }
      </style>
    </head>
    <body>
      <!-- Header -->
      <div class="header">
        <div class="header-content">
          <a href="/dashboard" class="logo">
            <i class="fas fa-broadcast-tower"></i>
            <span>TeamFlow</span>
          </a>
          
          <div class="user-area">
            <div class="user-profile">
              <div class="user-avatar" id="userAvatar">U</div>
              <div class="user-details">
                <div class="user-name" id="userName">Loading...</div>
                <div class="user-role" id="userRole">Team: Loading...</div>
              </div>
            </div>
            
            <div class="header-actions">
              <span class="badge badge-team" id="teamBadge">Loading...</span>
              <span class="badge badge-admin" id="adminBadge" style="display: none;">ADMIN</span>
              <button class="btn btn-primary btn-icon" id="manageUsersBtn" style="display: none;" onclick="showUserManagement()" title="Manage Users">
                <i class="fas fa-users-cog"></i>
              </button>
              <button class="btn btn-danger" onclick="logout()">
                <i class="fas fa-sign-out-alt"></i>
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Main Dashboard -->
      <div class="dashboard-container">
        <!-- Messages Panel -->
        <div class="messages-panel">
          <div class="panel-header">
            <h2>
              <i class="fas fa-envelope"></i>
              <span>Team Messages</span>
            </h2>
            <div class="filters" id="messageFilters">
              <button class="filter-btn active" onclick="filterMessages('all')">All</button>
              <!-- Filters will be loaded dynamically -->
            </div>
          </div>
          
          <div class="messages-container" id="messagesContainer">
            <div class="loading" id="loadingMessages">
              <div class="spinner"></div>
              <p>Loading messages...</p>
            </div>
          </div>
        </div>

        <!-- Sidebar -->
        <div class="sidebar">
          <!-- Stats Card -->
          <div class="stats-card">
            <h3><i class="fas fa-chart-bar"></i> Statistics</h3>
            <div class="stats-grid">
              <div class="stat-item">
                <div class="stat-value" id="totalMembers">0</div>
                <div class="stat-label">Team Members</div>
              </div>
              <div class="stat-item">
                <div class="stat-value" id="totalMessages">0</div>
                <div class="stat-label">Total Messages</div>
              </div>
            </div>
          </div>

          <!-- Team Panel -->
          <div class="team-panel">
            <h3><i class="fas fa-users"></i> Team Members</h3>
            <div class="team-members" id="teamMembers">
              <div class="loading" id="loadingMembers">
                <div class="spinner"></div>
                <p>Loading team...</p>
              </div>
            </div>
          </div>

          <!-- Message Controls -->
          <div class="message-controls">
            <h3><i class="fas fa-comment"></i> Send Message</h3>
            <div class="message-form">
              <div class="form-group">
                <label class="form-label">To: <span id="targetTeamLabel" style="font-weight: bold; color: var(--primary);"></span></label>
                <div style="padding: 12px; background: var(--light); border-radius: var(--radius-sm);">
                  <span id="teamNameDisplay" style="font-weight: 600;"></span>
                  <span style="color: var(--gray); font-size: 13px; margin-left: 10px;">
                    (Your team only)
                  </span>
                </div>
              </div>
              
              <div class="form-group">
                <label class="form-label">Your Message</label>
                <textarea class="form-textarea" id="messageInput" placeholder="Type your message here..."></textarea>
              </div>
              
              <button class="btn btn-primary" id="sendBtn" onclick="sendMessage()">
                <i class="fas fa-paper-plane"></i>
                <span>Send to Team</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- User Management Modal -->
      <div class="modal" id="userManagementModal">
        <div class="modal-content">
          <div class="modal-header">
            <div class="modal-title">
              <i class="fas fa-users-cog"></i>
              User Management
            </div>
            <button class="close-modal" onclick="hideUserManagement()">×</button>
          </div>
          
          <table class="users-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Department</th>
                <th>Admin</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="usersTableBody">
              <tr>
                <td colspan="8" style="text-align: center; padding: 40px;">
                  <div class="loading">
                    <div class="spinner"></div>
                    <p>Loading users...</p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Notification Sound -->
      <audio id="notificationSound" preload="auto">
        <source src="https://assets.mixkit.co/sfx/preview/mixkit-correct-answer-tone-2870.mp3" type="audio/mpeg">
      </audio>

      <script>
        let currentUser = null;
        let eventSource = null;
        let allMessages = [];
        let currentFilter = 'all';
        let allTeams = [];
        
        // Load user from session
        async function loadUser() {
          const sessionData = localStorage.getItem('userSession');
          if (!sessionData) {
            window.location.href = '/';
            return;
          }
          
          currentUser = JSON.parse(sessionData);
          
          // Update UI
          document.getElementById('userName').textContent = currentUser.name;
          document.getElementById('userRole').textContent = \`\${currentUser.role}\`;
          
          const avatar = document.getElementById('userAvatar');
          avatar.textContent = currentUser.name.charAt(0);
          
          // Set team badge
          const teamBadge = document.getElementById('teamBadge');
          teamBadge.textContent = \`\${currentUser.department.toUpperCase()} TEAM\`;
          
          // Set avatar color based on team
          const teamColors = {
            'it': '#10b981',
            'field': '#3b82f6',
            'sales': '#f59e0b',
            'hr': '#8b5cf6',
            'finance': '#ef4444'
          };
          
          const userColor = teamColors[currentUser.department] || '#6366f1';
          avatar.style.background = \`linear-gradient(135deg, \${userColor} 0%, \${userColor}80 100%)\`;
          
          if (currentUser.isAdmin) {
            document.getElementById('adminBadge').style.display = 'inline-flex';
            document.getElementById('manageUsersBtn').style.display = 'inline-flex';
          }
          
          // Set team badge color
          teamBadge.style.background = \`linear-gradient(135deg, \${userColor} 0%, \${userColor}80 100%)\`;
          teamBadge.style.color = 'white';
          
          // Set target team display
          document.getElementById('teamNameDisplay').textContent = \`\${currentUser.department.charAt(0).toUpperCase() + currentUser.department.slice(1)} Team\`;
          document.getElementById('targetTeamLabel').textContent = \`\${currentUser.department.toUpperCase()} Team\`;
          
          // Load team members and messages
          await Promise.all([
            loadTeamMembers(),
            loadMessages()
          ]);
          
          // Connect to SSE
          connectSSE();
          
          // Request notification permission
          if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
          }
        }
        
        async function loadTeamMembers() {
          try {
            const response = await fetch(\`/api/teams/\${currentUser.department}/members\`);
            const teamData = await response.json();
            
            const container = document.getElementById('teamMembers');
            const loading = document.getElementById('loadingMembers');
            const stats = document.getElementById('totalMembers');
            
            loading.style.display = 'none';
            stats.textContent = teamData.length;
            
            container.innerHTML = '';
            
            // Add users
            teamData.forEach(user => {
              const teamColors = {
                'it': '#10b981',
                'field': '#3b82f6',
                'sales': '#f59e0b',
                'hr': '#8b5cf6',
                'finance': '#ef4444'
              };
              
              const bgColor = user.isAdmin ? '#ef4444' : (teamColors[user.department] || '#6366f1');
              
              const memberCard = document.createElement('div');
              memberCard.className = 'member-card';
              memberCard.innerHTML = \`
                <div class="member-avatar" style="background: linear-gradient(135deg, \${bgColor} 0%, \${bgColor}80 100%);">
                  \${user.name.charAt(0)}
                </div>
                <div class="member-info">
                  <div class="member-name">
                    \${user.name}
                    \${user.isAdmin ? '<span style="color: #ef4444; font-size: 11px; margin-left: 6px;">👑</span>' : ''}
                  </div>
                  <div class="member-role">\${user.role}</div>
                </div>
                <div class="online-indicator" id="online-\${user.id}"></div>
              \`;
              container.appendChild(memberCard);
            });
            
          } catch (error) {
            console.error('Error loading team members:', error);
          }
        }
        
        async function loadMessages() {
          try {
            const response = await fetch(\`/api/user/\${currentUser.id}/messages\`);
            allMessages = await response.json();
            
            // Update stats
            document.getElementById('totalMessages').textContent = allMessages.length;
            
            renderMessages();
          } catch (error) {
            console.error('Error loading messages:', error);
          }
        }
        
        function renderMessages() {
          const container = document.getElementById('messagesContainer');
          const loading = document.getElementById('loadingMessages');
          
          loading.style.display = 'none';
          
          if (allMessages.length === 0) {
            container.innerHTML = \`
              <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <h4>No messages yet</h4>
                <p>Send your first message to your team!</p>
              </div>
            \`;
            return;
          }
          
          container.innerHTML = '';
          
          allMessages.forEach(msg => {
            addMessageToUI(msg, false);
          });
        }
        
        function getTeamColor(team) {
          const colors = {
            'it': '#10b981',
            'field': '#3b82f6',
            'sales': '#f59e0b',
            'hr': '#8b5cf6',
            'finance': '#ef4444'
          };
          return colors[team] || '#6366f1';
        }
        
        function connectSSE() {
          if (eventSource) {
            eventSource.close();
          }
          
          eventSource = new EventSource(\`/notifications/user/\${currentUser.id}\`);
          
          eventSource.onmessage = async (event) => {
            const data = JSON.parse(event.data);
            
            if (data.type === 'message') {
              await loadMessages();
              
              playNotificationSound();
              showDesktopNotification(data);
              
              // Show toast notification
              showToast(\`New message from \${data.senderName}\`, data.message);
            }
          };
          
          eventSource.onerror = (error) => {
            console.error('SSE error:', error);
            setTimeout(connectSSE, 3000);
          };
        }
        
        function addMessageToUI(messageData, isNew) {
          const container = document.getElementById('messagesContainer');
          
          const messageDiv = document.createElement('div');
          messageDiv.className = \`message-card \${messageData.targetTeam}\`;
          
          if (isNew) {
            messageDiv.style.animation = 'slideIn 0.3s ease';
          }
          
          const time = new Date(messageData.timestamp);
          const timeStr = time.toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit'
          });
          
          const dateStr = time.toLocaleDateString([], {
            month: 'short',
            day: 'numeric'
          });
          
          messageDiv.innerHTML = \`
            <div class="message-header">
              <div class="message-sender">
                <div class="sender-avatar" style="background: linear-gradient(135deg, \${getTeamColor(messageData.senderTeam)} 0%, \${getTeamColor(messageData.senderTeam)}80 100%);">
                  \${messageData.senderName.charAt(0)}
                </div>
                <div class="sender-info">
                  <div class="sender-name">
                    \${messageData.senderName}
                    \${messageData.isAdminMessage ? '<span class="tag tag-admin">ADMIN</span>' : ''}
                  </div>
                  <div class="sender-team">\${messageData.senderTeam.toUpperCase()} Team</div>
                </div>
              </div>
              <div class="message-time">\${dateStr} at \${timeStr}</div>
            </div>
            
            <div class="message-content">
              \${messageData.message}
            </div>
            
            <div class="message-footer">
              <div class="message-tags">
                <span class="tag tag-team" style="background: rgba(\${hexToRgb(getTeamColor(messageData.targetTeam))}, 0.1); color: \${getTeamColor(messageData.targetTeam)};">
                  To: \${messageData.targetTeam.toUpperCase()}
                </span>
              </div>
            </div>
          \`;
          
          container.prepend(messageDiv);
        }
        
        function hexToRgb(hex) {
          hex = hex.replace('#', '');
          const r = parseInt(hex.substring(0, 2), 16);
          const g = parseInt(hex.substring(2, 4), 16);
          const b = parseInt(hex.substring(4, 6), 16);
          return \`\${r}, \${g}, \${b}\`;
        }
        
        function playNotificationSound() {
          const sound = document.getElementById('notificationSound');
          sound.currentTime = 0;
          sound.play().catch(e => console.log('Audio play failed:', e));
        }
        
        function showDesktopNotification(messageData) {
          if (Notification.permission === 'granted') {
            new Notification(\`\${messageData.targetTeam.toUpperCase()} Team Message\`, {
              body: \`\${messageData.senderName}: \${messageData.message}\`,
              icon: 'https://cdn-icons-png.flaticon.com/512/733/733585.png',
              tag: 'team-message'
            });
          }
        }
        
        function showToast(title, message) {
          const toast = document.createElement('div');
          toast.className = 'toast';
          toast.innerHTML = \`
            <div class="toast-icon" style="background: linear-gradient(135deg, \${getTeamColor(currentUser.department)} 0%, \${getTeamColor(currentUser.department)}80 100%);">
              <i class="fas fa-bell"></i>
            </div>
            <div class="toast-content">
              <div class="toast-title">\${title}</div>
              <div class="toast-message">\${message}</div>
            </div>
          \`;
          
          document.body.appendChild(toast);
          
          setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100px)';
            setTimeout(() => {
              document.body.removeChild(toast);
            }, 300);
          }, 5000);
        }
        
        async function sendMessage() {
          const message = document.getElementById('messageInput').value.trim();
          
          if (!message) {
            showToast('Validation Error', 'Please enter a message');
            return;
          }
          
          const sendBtn = document.getElementById('sendBtn');
          sendBtn.disabled = true;
          sendBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Sending...</span>';
          
          try {
            const response = await fetch('/api/send-message', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                senderId: currentUser.id,
                targetTeam: currentUser.department,
                message: message
              })
            });
            
            const data = await response.json();
            
            if (data.success) {
              document.getElementById('messageInput').value = '';
              
              showToast('Success', \`Message sent to your team!\`);
              
              await loadMessages();
            } else {
              showToast('Error', data.error);
            }
          } catch (error) {
            console.error('Error sending message:', error);
            showToast('Error', 'Failed to send message');
          } finally {
            sendBtn.disabled = false;
            sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i><span>Send to Team</span>';
          }
        }
        
        async function showUserManagement() {
          if (!currentUser.isAdmin) {
            showToast('Permission Denied', 'Only admins can manage users');
            return;
          }
          
          try {
            const response = await fetch('/api/users');
            const users = await response.json();
            
            const tableBody = document.getElementById('usersTableBody');
            tableBody.innerHTML = '';
            
            users.forEach(user => {
              const row = document.createElement('tr');
              if (!user.isActive) {
                row.style.opacity = '0.6';
              }
              
              row.innerHTML = \`
                <td><strong>\${user.id}</strong></td>
                <td>
                  <div style="display: flex; align-items: center; gap: 10px;">
                    <div style="width: 32px; height: 32px; border-radius: 8px; background: linear-gradient(135deg, \${getTeamColor(user.department)} 0%, \${getTeamColor(user.department)}80 100%); color: white; display: flex; align-items: center; justify-content: center; font-weight: 600;">
                      \${user.name.charAt(0)}
                    </div>
                    <span>\${user.name}</span>
                  </div>
                </td>
                <td>\${user.email}</td>
                <td>\${user.role}</td>
                <td>
                  <span class="badge badge-team" style="background: \${getTeamColor(user.department)}; color: white;">
                    \${user.department.toUpperCase()}
                  </span>
                </td>
                <td>\${user.isAdmin ? '✅ Yes' : '❌ No'}</td>
                <td>
                  <span class="status-badge \${user.isActive ? 'status-active' : 'status-inactive'}">
                    \${user.isActive ? '🟢 Active' : '🔴 Inactive'}
                  </span>
                </td>
                <td>
                  <div class="action-buttons">
                    <button class="btn btn-toggle btn-sm" onclick="toggleUserStatus('\${user.id}', \${user.isActive})">
                      <i class="fas fa-power-off"></i>
                      \${user.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button class="btn btn-edit btn-sm" onclick="editUser('\${user.id}')">
                      <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-delete btn-sm" onclick="deleteUser('\${user.id}')">
                      <i class="fas fa-trash"></i>
                    </button>
                  </div>
                </td>
              \`;
              tableBody.appendChild(row);
            });
            
            document.getElementById('userManagementModal').style.display = 'flex';
          } catch (error) {
            console.error('Error loading users:', error);
            showToast('Error', 'Failed to load users');
          }
        }
        
        function hideUserManagement() {
          document.getElementById('userManagementModal').style.display = 'none';
        }
        
        async function toggleUserStatus(userId, currentStatus) {
          if (!confirm(\`Are you sure you want to \${currentStatus ? 'deactivate' : 'activate'} this user?\`)) {
            return;
          }
          
          try {
            const response = await fetch(\`/api/users/\${userId}/toggle-status\`, {
              method: 'PUT'
            });
            
            const data = await response.json();
            
            if (data.success) {
              showToast('Success', \`User \${currentStatus ? 'deactivated' : 'activated'} successfully\`);
              showUserManagement();
            } else {
              showToast('Error', data.error);
            }
          } catch (error) {
            console.error('Error toggling user status:', error);
            showToast('Error', 'Failed to update user status');
          }
        }
        
        function editUser(userId) {
          alert('Edit functionality will be implemented in the next version');
        }
        
        async function deleteUser(userId) {
          if (!confirm(\`Are you sure you want to delete user \${userId}? This action cannot be undone.\`)) {
            return;
          }
          
          try {
            const response = await fetch(\`/api/users/\${userId}\`, {
              method: 'DELETE'
            });
            
            const data = await response.json();
            
            if (data.success) {
              showToast('Success', 'User deleted successfully');
              showUserManagement();
            } else {
              showToast('Error', data.error);
            }
          } catch (error) {
            console.error('Error deleting user:', error);
            showToast('Error', 'Failed to delete user');
          }
        }
        
        function logout() {
          localStorage.removeItem('userSession');
          if (eventSource) {
            eventSource.close();
          }
          window.location.href = '/';
        }
        
        // Initialize on page load
        window.onload = loadUser;
        
        // Auto-refresh messages every 30 seconds
        setInterval(loadMessages, 30000);
      </script>
    </body>
    </html>
  `);
});

// SSE endpoint for individual user
app.get('/notifications/user/:userId', (req, res) => {
  const userId = req.params.userId;
  
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });
  
  userConnections.set(userId, res);
  
  res.write(`data: ${JSON.stringify({
    type: 'connection',
    message: `Connected as ${userId}`,
    timestamp: new Date().toISOString()
  })}\n\n`);
  
  const heartbeat = setInterval(() => {
    try {
      res.write(': heartbeat\n\n');
    } catch (error) {
      clearInterval(heartbeat);
    }
  }, 30000);
  
  req.on('close', () => {
    clearInterval(heartbeat);
    userConnections.delete(userId);
  });
});

// API to send messages (Admin only) - ISKO CHANGED KARNA HAI
app.post('/api/send-message', async (req, res) => {
  const { senderId, targetTeam, message } = req.body;
  
  const sender = await getUserById(senderId);
  if (!sender) {
    return res.status(404).json({ success: false, error: 'Sender not found' });
  }
  
  // Check if sender is admin - REMOVE THIS CHECK FOR ALL USERS
  // if (!sender.isAdmin) {
  //   return res.status(403).json({ success: false, error: 'Only admins can send messages' });
  // }
  
  // Check if target team exists (has users)
  const teamUsers = await getTeamUsers(targetTeam);
  if (teamUsers.length === 0) {
    return res.status(404).json({ success: false, error: 'Target team not found or has no users' });
  }
  
  // Save message to MongoDB
  const savedMessage = await saveMessage({
    senderId: sender.id,
    senderName: sender.name,
    senderTeam: sender.department,
    targetTeam: targetTeam,
    message: message
  });
  
  // Send to all users in target team (including admin)
  let recipients = 0;
  
  teamUsers.forEach(user => {
    const connection = userConnections.get(user.id);
    if (connection) {
      try {
        connection.write(`data: ${JSON.stringify({
          type: 'message',
          ...savedMessage.toObject()
        })}\n\n`);
        recipients++;
      } catch (error) {
        console.error(`Error sending to ${user.name}:`, error);
      }
    }
  });
  
  res.json({
    success: true,
    message: `Message sent to ${targetTeam} team`,
    recipients: recipients,
    targetTeam: targetTeam
  });
});

// Get all users API
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find().sort({ department: 1, isAdmin: -1, name: 1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get team data API
app.get('/api/teams/:team/members', async (req, res) => {
  const teamName = req.params.team;
  try {
    const members = await User.find({ 
      department: teamName, 
      isActive: true 
    }).sort({ isAdmin: -1, name: 1 });
    res.json(members);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user's messages API
app.get('/api/user/:userId/messages', async (req, res) => {
  const userId = req.params.userId;
  try {
    const messages = await getMessagesForUser(userId);
    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all teams API
app.get('/api/teams', async (req, res) => {
  try {
    const teams = await getAllTeams();
    res.json(teams);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new user API
app.post('/api/users/create', async (req, res) => {
  const { id, name, email, role, department, isAdmin } = req.body;
  
  try {
    // Check if user already exists
    const existingUser = await User.findOne({ id });
    if (existingUser) {
      return res.status(400).json({ success: false, error: 'User ID already exists' });
    }
    
    // Check if email already exists
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(400).json({ success: false, error: 'Email already registered' });
    }
    
    // Create new user
    const newUser = new User({
      id,
      name,
      email,
      role,
      department,
      isAdmin: isAdmin || false,
      isActive: true
    });
    
    await newUser.save();
    
    res.json({
      success: true,
      message: 'User created successfully',
      user: newUser
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Toggle user status API
app.put('/api/users/:userId/toggle-status', async (req, res) => {
  const userId = req.params.userId;
  
  try {
    const user = await User.findOne({ id: userId });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    user.isActive = !user.isActive;
    await user.save();
    
    res.json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      user: user
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete user API
app.delete('/api/users/:userId', async (req, res) => {
  const userId = req.params.userId;
  
  try {
    const user = await User.findOne({ id: userId });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    await User.deleteOne({ id: userId });
    
    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Start server
app.listen(PORT, async () => {
  await initializeDefaultUsers();
  console.log(`
  🚀 Server running on http://localhost:${PORT}
  
  📊 MongoDB Connected: ${MONGODB_URI}
  
  👑 DEFAULT ADMIN LOGINS (Can Send Messages):
  • IT Admin: admin_it
  • Field Admin: admin_field  
  • Sales Admin: admin_sales
  
  👥 DEFAULT MEMBER LOGINS (Receive Only):
  • IT Members: it1, it2, it3
  • Field Members: field1, field2, field3
  • Sales Members: sales1, sales2, sales3
  
  🎨 MODERN UI FEATURES:
  • Sleek glassmorphism design with gradients
  • Dark/light theme with proper color palette
  • Smooth animations and transitions
  • Responsive grid layout
  • Professional typography (Inter font)
  • Card-based interface
  • Toast notifications
  • Better user experience
  
  🧪 TESTING:
  1. Login as IT Admin (admin_it)
  2. Create new users from login page
  3. Send messages to any team
  4. Manage users from dashboard
  5. All data persists across server restarts
  `);
});