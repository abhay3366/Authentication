"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MemberDashboard() {
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const router = useRouter();

  // Check session and setup SSE
  useEffect(() => {
    const checkSession = async () => {
      try {
        const response = await fetch("http://localhost:3001/api/auth/check", {
          credentials: "include"
        });
        const data = await response.json();
        
        if (!data.loggedIn) {
          router.push("/login");
          return;
        }

        setUser(data.user);
        setupSSEConnection(data.user);
        
      } catch (err) {
        console.error("Session check error:", err);
        router.push("/login");
      } finally {
        setLoading(false);
      }
    };

    checkSession();

    // Cleanup function
    return () => {
      // SSE connection will close automatically
    };
  }, [router]);

  const setupSSEConnection = (userData) => {
    console.log("🔗 Setting up SSE connection for:", userData.username);
    
    const eventSource = new EventSource(
      `http://localhost:3001/api/notifications/notifications`,
      { withCredentials: true }
    );

    eventSource.onopen = () => {
      console.log("✅ SSE Connected");
      setConnected(true);
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        if (data.type === "connected") {
          console.log("📡 SSE:", data.message);
          return;
        }

        console.log("📨 New notification received:", data);
        
        // Add new notification to the top
        setNotifications(prev => [data, ...prev]);
        
        // Play notification sound (optional)
        playNotificationSound();
        
        // Show browser notification (optional)
        if (Notification.permission === "granted") {
          new Notification(`New message from ${data.sender}`, {
            body: data.body,
            icon: "/favicon.ico"
          });
        }

      } catch (err) {
        console.error("Error parsing SSE data:", err);
      }
    };

    eventSource.onerror = (err) => {
      console.error("❌ SSE Error:", err);
      setConnected(false);
      eventSource.close();
      
      // Try to reconnect after 5 seconds
      setTimeout(() => {
        if (user) {
          setupSSEConnection(user);
        }
      }, 5000);
    };
  };

  const playNotificationSound = () => {
    // Simple notification sound
    const audio = new Audio("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAA==");
    audio.play().catch(e => console.log("Audio play failed:", e));
  };

  const requestNotificationPermission = () => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("http://localhost:3001/api/auth/logout", {
        method: "POST",
        credentials: "include"
      });
      router.push("/login");
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-gray-100">
      {/* Header */}
      <div className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Team Dashboard</h1>
              <div className="flex items-center mt-1">
                <div className={`h-3 w-3 rounded-full mr-2 ${connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                <p className="text-gray-600">
                  {user?.username} • {user?.department} Department • 
                  <span className={`ml-2 ${connected ? 'text-green-600' : 'text-red-600'}`}>
                    {connected ? 'Connected' : 'Disconnected'}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={requestNotificationPermission}
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                Enable Notifications
              </button>
              <button
                onClick={clearNotifications}
                className="text-gray-600 hover:text-gray-800 text-sm"
                disabled={notifications.length === 0}
              >
                Clear All
              </button>
              <button
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Connection Status */}
          <div className="mb-6">
            <div className={`p-4 rounded-lg ${
              connected 
                ? 'bg-green-50 border border-green-200' 
                : 'bg-red-50 border border-red-200'
            }`}>
              <div className="flex items-center">
                <div className={`h-4 w-4 rounded-full mr-3 ${connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                <div>
                  <p className={`font-medium ${connected ? 'text-green-800' : 'text-red-800'}`}>
                    {connected 
                      ? '✅ Live connection established. You will receive real-time messages from your admin.'
                      : '❌ Connection lost. Attempting to reconnect...'
                    }
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Notifications Count */}
          <div className="bg-white rounded-lg shadow p-4 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-800">Team Messages</h2>
                <p className="text-gray-600">Messages from your department admin</p>
              </div>
              <div className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full font-bold">
                {notifications.length} {notifications.length === 1 ? 'Message' : 'Messages'}
              </div>
            </div>
          </div>

          {/* Notifications List */}
          <div className="space-y-4">
            {notifications.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <svg className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/>
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No messages yet</h3>
                <p className="text-gray-500 max-w-md mx-auto">
                  When your admin sends a message to the {user?.department} team, 
                  it will appear here in real-time.
                </p>
              </div>
            ) : (
              notifications.map((notification, index) => (
                <div 
                  key={notification.id || index}
                  className="bg-white rounded-lg shadow-lg border-l-4 border-blue-500 transform transition-all hover:scale-[1.01] animate-in slide-in-from-top duration-300"
                >
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">
                          {notification.title}
                        </h3>
                        <p className="text-sm text-gray-500 mt-1">
                          From: <span className="font-semibold">{notification.sender}</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-gray-400 bg-gray-50 px-2 py-1 rounded">
                          {notification.date}
                        </div>
                        <div className="text-sm font-medium text-gray-600 mt-1">
                          {notification.time}
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-gray-50 p-4 rounded-lg mt-4">
                      <p className="text-gray-700 leading-relaxed">
                        {notification.body}
                      </p>
                    </div>
                    
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                      <div className="flex items-center">
                        <div className="h-2 w-2 bg-blue-500 rounded-full mr-2"></div>
                        <span className="text-sm text-gray-500">
                          {user?.department} Department
                        </span>
                      </div>
                      <span className="text-xs text-gray-400">
                        Received just now
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Instructions */}
          <div className="bg-white rounded-lg shadow p-6 mt-8">
            <h3 className="text-lg font-medium text-gray-900 mb-4">About This Dashboard</h3>
            <ul className="space-y-3 text-gray-600">
              <li className="flex items-start">
                <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-100 text-blue-800 mr-3">📨</span>
                <span>You will receive real-time messages from your department admin</span>
              </li>
              <li className="flex items-start">
                <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-100 text-blue-800 mr-3">🔔</span>
                <span>Click Enable Notifications to receive browser notifications</span>
              </li>
              <li className="flex items-start">
                <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-100 text-blue-800 mr-3">💚</span>
                <span>Green dot indicates youre connected and receiving messages</span>
              </li>
              <li className="flex items-start">
                <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-100 text-blue-800 mr-3">📱</span>
                <span>Messages are only visible to members of your department</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}