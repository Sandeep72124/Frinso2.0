"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface ReportCard {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  lightColor: string;
  route: string;
}

interface Schedule {
  id: number;
  sno: number;
  reportType: string;
  reportFormat: string;
  reportDay: string;
  reportTime: string;
  email: string;
  deviceIds: string;
  isActive: boolean;
  lastSent: string | null;
  createdAt: string;
  updatedAt: string;
  createdById?: number;
  createdBy?: string;
  createdByEmail?: string;  // 🔥 NEW: For email matching
  organizationId?: number;
  vendorId?: number;
}

interface UserInfo {
  id: number;
  name: string;
  email: string;
  role: string;
  organizationId?: number | null;
  vendorId?: number | null;
}

const reportCards: ReportCard[] = [
  {
    id: "meter-reading",
    title: "Meter Reading",
    description: "View real-time meter readings and sensor data with detailed analytics",
    icon: "📊",
    color: "#7c3aed",
    lightColor: "#f5f3ff",
    route: "/home/Report/meter-reading",
  },
  {
    id: "consumption-summary",
    title: "Consumption Summary",
    description: "Analyze daily, weekly, and monthly consumption patterns",
    icon: "📈",
    color: "#f59e0b",
    lightColor: "#fffbeb",
    route: "/home/Report/consumption-summary",
  },
  {
    id: "consumption-summary-2",
    title: "Consumption Summary 2",
    description: "Advanced analytics with trend analysis and comparisons",
    icon: "📉",
    color: "#059669",
    lightColor: "#ecfdf5",
    route: "/home/Report/consumption-summary-2",
  },
  {
    id: "statistics-summary",
    title: "Statistics Summary",
    description: "Statistical overview with min, max, avg of all metrics",
    icon: "📋",
    color: "#0891b2",
    lightColor: "#ecfeff",
    route: "/home/Report/statistics-summary",
  },
  {
    id: "all-device-stats",
    title: "All Device Stats",
    description: "Comprehensive statistics for all connected devices",
    icon: "🖥️",
    color: "#db2777",
    lightColor: "#fdf2f8",
    route: "/home/Report/all-device-stats",
  },
];

function isAdminRole(role: string) {
  return ['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(role);
}

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<"generate" | "schedule">("generate");
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [scheduleCount, setScheduleCount] = useState(0);
  const router = useRouter();

  const fetchCurrentUser = useCallback(async () => {
    try {
      const response = await fetch("http://localhost:3000/api/auth/me", { credentials: "include" });
      if (response.ok) {
        const data = await response.json();
        setCurrentUser(data.user);
        localStorage.setItem('user', JSON.stringify(data.user));
      } else {
        const cached = localStorage.getItem('user');
        if (cached) setCurrentUser(JSON.parse(cached));
      }
    } catch (error) {
      console.error("Error fetching user:", error);
      const cached = localStorage.getItem('user');
      if (cached) setCurrentUser(JSON.parse(cached));
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const getRoleBadgeColor = (role: string) => {
    const colors: Record<string, string> = {
      SUPER_ADMIN: "#7c3aed",
      ADMIN: "#7c3aed",
      SUB_ADMIN: "#0891b2",
      ORGANIZATION: "#2563eb",
      VENDOR: "#ea580c",
      END_USER: "#16a34a",
    };
    return colors[role] || "#6b7280";
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc" }}>
      {/* Header */}
      <div
        style={{
          background: "white",
          borderBottom: "1px solid #e2e8f0",
          padding: "24px 40px",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h1
              style={{
                fontSize: "1.75rem",
                fontWeight: "700",
                color: "#0f172a",
                margin: 0,
              }}
            >
              {/* 🔥 Dynamic title based on user role */}
              {isAdminRole(currentUser?.role || '') ? 'Reports' : 'My Reports'}
            </h1>
            <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "0.95rem" }}>
              {isAdminRole(currentUser?.role || '') 
                ? 'Generate and schedule automated reports' 
                : 'Generate and manage your scheduled reports'}
            </p>
          </div>

          {currentUser && (
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{ textAlign: "right" }}>
                <p style={{ margin: 0, fontWeight: "600", color: "#0f172a" }}>
                  {currentUser.name}
                </p>
                <span
                  style={{
                    fontSize: "0.75rem",
                    background: getRoleBadgeColor(currentUser.role),
                    color: "white",
                    padding: "2px 8px",
                    borderRadius: "4px",
                  }}
                >
                  {currentUser.role.replace(/_/g, " ")}
                </span>
              </div>
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "50%",
                  background: "#e2e8f0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: "600",
                  color: "#475569",
                  fontSize: "1.1rem",
                }}
              >
                {currentUser.name?.charAt(0).toUpperCase()}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "32px 40px" }}>
        {/* Tab Navigation */}
        <div
          style={{
            display: "flex",
            gap: "8px",
            marginBottom: "32px",
            background: "#f1f5f9",
            padding: "6px",
            borderRadius: "12px",
            width: "fit-content",
          }}
        >
          <button
            onClick={() => setActiveTab("generate")}
            style={{
              padding: "12px 24px",
              background: activeTab === "generate" ? "white" : "transparent",
              color: activeTab === "generate" ? "#0f172a" : "#64748b",
              border: "none",
              borderRadius: "8px",
              fontWeight: "600",
              fontSize: "0.95rem",
              cursor: "pointer",
              transition: "all 0.2s ease",
              boxShadow: activeTab === "generate" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span>📄</span> Generate Report
          </button>
          <button
            onClick={() => setActiveTab("schedule")}
            style={{
              padding: "12px 24px",
              background: activeTab === "schedule" ? "white" : "transparent",
              color: activeTab === "schedule" ? "#0f172a" : "#64748b",
              border: "none",
              borderRadius: "8px",
              fontWeight: "600",
              fontSize: "0.95rem",
              cursor: "pointer",
              transition: "all 0.2s ease",
              boxShadow: activeTab === "schedule" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span>📅</span> {isAdminRole(currentUser?.role || '') ? 'All Scheduled Reports' : 'My Scheduled Reports'}
            {scheduleCount > 0 && (
              <span
                style={{
                  background: "#0891b2",
                  color: "white",
                  padding: "2px 8px",
                  borderRadius: "10px",
                  fontSize: "0.75rem",
                  fontWeight: "700",
                }}
              >
                {scheduleCount}
              </span>
            )}
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "generate" ? (
          <GenerateReportTab cards={reportCards} router={router} />
        ) : (
          <ScheduleReportListTab 
            currentUser={currentUser} 
            onCountChange={setScheduleCount} 
          />
        )}
      </div>
    </div>
  );
}

// Generate Report Tab Component - 🔥 IMPROVED UI
const GenerateReportTab = ({
  cards,
  router,
}: {
  cards: ReportCard[];
  router: ReturnType<typeof useRouter>;
}) => {
  return (
    <div>
      {/* Section Header */}
      <div style={{ marginBottom: "24px" }}>
        <h2 style={{ fontSize: "1.25rem", fontWeight: "700", color: "#0f172a", margin: 0 }}>
          📊 Available Reports
        </h2>
        <p style={{ color: "#64748b", margin: "6px 0 0 0", fontSize: "0.9rem" }}>
          Select a report type to generate detailed analytics
        </p>
      </div>

      {/* Report Cards Grid - 🔥 IMPROVED */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
          gap: "24px",
        }}
      >
        {cards.map((card) => (
          <div
            key={card.id}
            onClick={() => router.push(card.route)}
            style={{
              background: "white",
              borderRadius: "16px",
              border: `2px solid ${card.color}20`,
              overflow: "hidden",
              cursor: "pointer",
              transition: "all 0.3s ease",
              boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
              position: "relative",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-6px)";
              e.currentTarget.style.boxShadow = `0 20px 40px ${card.color}25`;
              e.currentTarget.style.borderColor = card.color;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "0 4px 15px rgba(0,0,0,0.05)";
              e.currentTarget.style.borderColor = `${card.color}20`;
            }}
          >
            {/* Top Color Bar */}
            <div
              style={{
                height: "6px",
                background: `linear-gradient(90deg, ${card.color}, ${card.color}99)`,
              }}
            />

            <div style={{ padding: "28px" }}>
              {/* Icon and Badge Row */}
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "20px" }}>
                <div
                  style={{
                    width: "64px",
                    height: "64px",
                    borderRadius: "16px",
                    background: `linear-gradient(135deg, ${card.lightColor}, ${card.color}15)`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "2rem",
                    boxShadow: `0 4px 12px ${card.color}20`,
                    border: `2px solid ${card.color}30`,
                  }}
                >
                  {card.icon}
                </div>
                
                {/* Generate Button Badge */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px 16px",
                    background: `linear-gradient(135deg, ${card.color}, ${card.color}dd)`,
                    color: "white",
                    fontWeight: "700",
                    fontSize: "0.8rem",
                    borderRadius: "25px",
                    boxShadow: `0 4px 12px ${card.color}40`,
                    transition: "all 0.3s ease",
                  }}
                >
                  Generate
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </div>
              </div>

              {/* Title */}
              <h3
                style={{
                  fontSize: "1.25rem",
                  fontWeight: "800",
                  color: "#0f172a",
                  margin: "0 0 10px 0",
                  letterSpacing: "-0.02em",
                }}
              >
                {card.title}
              </h3>
              
              {/* Description */}
              <p
                style={{
                  fontSize: "0.9rem",
                  color: "#64748b",
                  margin: 0,
                  lineHeight: "1.6",
                }}
              >
                {card.description}
              </p>

              {/* Bottom Info Row */}
              <div
                style={{
                  marginTop: "20px",
                  paddingTop: "16px",
                  borderTop: `2px solid ${card.color}15`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <div
                    style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      background: "#10b981",
                      animation: "pulse 2s infinite",
                    }}
                  />
                  <span style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "600" }}>
                    Ready to generate
                  </span>
                </div>
                
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    color: card.color,
                    fontSize: "0.8rem",
                    fontWeight: "700",
                  }}
                >
                  <span>View Details</span>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pulse Animation */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.1); }
        }
      `}</style>
    </div>
  );
};

// 🔥 FIXED: Schedule Report List Tab Component with RBAC filtering
const ScheduleReportListTab = ({ 
  currentUser, 
  onCountChange 
}: { 
  currentUser: UserInfo | null;
  onCountChange: (count: number) => void;
}) => {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");

  // 🔥 FIXED: Fetch schedules with RBAC filtering
  const fetchSchedules = useCallback(async () => {
    if (!currentUser) return;
    
    try {
      setLoading(true);
      
      // 🔥 Pass ALL user info for backend RBAC filtering
      const params = new URLSearchParams();
      params.append('userId', currentUser.id.toString());
      params.append('userRole', currentUser.role);
      params.append('userEmail', currentUser.email);
      if (currentUser.organizationId) params.append('organizationId', currentUser.organizationId.toString());
      if (currentUser.vendorId) params.append('vendorId', currentUser.vendorId.toString());
      
      console.log('🔍 Fetching schedules with params:', Object.fromEntries(params));
      
      const res = await fetch(`http://localhost:3000/api/report?${params.toString()}`, { 
        credentials: "include" 
      });
      const data = await res.json();
      
      console.log('📅 API Response:', data);
      
      // 🔥 Backend should already filter, but we do frontend filtering as BACKUP
      let fetchedSchedules = data.schedules || [];
      
      // 🔥 Frontend filtering only for non-admin (as backup)
      if (!isAdminRole(currentUser.role) && fetchedSchedules.length > 0) {
        const userEmailLower = currentUser.email?.toLowerCase() || '';
        
        fetchedSchedules = fetchedSchedules.filter((schedule: Schedule) => {
          // Match 1: createdById
          if (schedule.createdById === currentUser.id) {
            return true;
          }
          
          // Match 2: Email (most reliable for old data)
          if (schedule.email && userEmailLower) {
            if (schedule.email.toLowerCase() === userEmailLower) {
              return true;
            }
          }
          
          // Match 3: Organization
          if (currentUser.role === 'ORGANIZATION' && currentUser.organizationId) {
            if (schedule.organizationId === currentUser.organizationId) {
              return true;
            }
          }
          
          // Match 4: Vendor
          if (currentUser.role === 'VENDOR' && currentUser.vendorId) {
            if (schedule.vendorId === currentUser.vendorId) {
              return true;
            }
          }
          
          return false;
        });
      }
      
      console.log('📋 Final schedules count:', fetchedSchedules.length);
      
      setSchedules(fetchedSchedules);
      onCountChange(fetchedSchedules.length);
    } catch (error) {
      console.error("❌ Failed to fetch schedules:", error);
    } finally {
      setLoading(false);
    }
  }, [currentUser, onCountChange]);

  useEffect(() => {
    if (currentUser) {
      fetchSchedules();
    }
  }, [currentUser, fetchSchedules]);

  const handleToggleStatus = async (id: number, currentStatus: boolean) => {
    if (!currentUser) return;
    
    try {
      const res = await fetch("http://localhost:3000/api/report", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          id, 
          isActive: !currentStatus,
          userId: currentUser.id,
          userRole: currentUser.role,
          userEmail: currentUser.email,  // 🔥 Pass email for ownership check
        }),
      });

      const data = await res.json();
      
      if (!res.ok) {
        showToast(data.error || "Failed to update status", "error");
        return;
      }

      setSchedules((prev) =>
        prev.map((s) => (s.id === id ? { ...s, isActive: !currentStatus } : s))
      );
      showToast(`Schedule ${!currentStatus ? "activated" : "paused"} successfully`, "success");
    } catch (error) {
      console.error("Failed to toggle status:", error);
      showToast("Failed to update status", "error");
    }
  };

  const handleDelete = async (id: number) => {
    if (!currentUser) return;
    if (!confirm("Are you sure you want to delete this schedule?")) return;

    try {
      // 🔥 Pass userId, userRole, and userEmail in query params for ownership check
      const params = new URLSearchParams();
      params.append('id', id.toString());
      params.append('userId', currentUser.id.toString());
      params.append('userRole', currentUser.role);
      params.append('userEmail', currentUser.email);  // 🔥 Pass email
      
      const res = await fetch(`http://localhost:3000/api/report?${params.toString()}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await res.json();
      
      if (!res.ok) {
        showToast(data.error || "Failed to delete schedule", "error");
        return;
      }

      setSchedules((prev) => prev.filter((s) => s.id !== id));
      onCountChange(schedules.length - 1);
      showToast("Schedule deleted successfully", "success");
    } catch (error) {
      console.error("Failed to delete schedule:", error);
      showToast("Failed to delete schedule", "error");
    }
  };

  const showToast = (message: string, type: "success" | "error") => {
    const toast = document.createElement("div");
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${type === "success" ? "#10b981" : "#ef4444"};
      color: white;
      padding: 14px 24px;
      border-radius: 8px;
      font-weight: 500;
      font-size: 0.9rem;
      z-index: 10000;
      animation: slideIn 0.3s ease;
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = "slideOut 0.3s ease";
      setTimeout(() => document.body.removeChild(toast), 300);
    }, 3000);
  };

  // Filter and Pagination
  const filteredSchedules = schedules.filter(
    (s) =>
      s.reportType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const totalPages = Math.ceil(filteredSchedules.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedSchedules = filteredSchedules.slice(startIndex, endIndex);

  const activeCount = schedules.filter((s) => s.isActive).length;
  const isAdmin = isAdminRole(currentUser?.role || '');

  return (
    <div>
      {/* Stats Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        <div
          style={{
            background: "white",
            borderRadius: "12px",
            padding: "20px",
            border: "1px solid #e2e8f0",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                background: "#f1f5f9",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.25rem",
              }}
            >
              📅
            </div>
            <div>
              <p style={{ margin: 0, color: "#64748b", fontSize: "0.8rem" }}>
                {isAdmin ? 'Total Schedules' : 'My Schedules'}
              </p>
              <p style={{ margin: 0, fontSize: "1.5rem", fontWeight: "700", color: "#0f172a" }}>
                {schedules.length}
              </p>
            </div>
          </div>
        </div>

        <div
          style={{
            background: "white",
            borderRadius: "12px",
            padding: "20px",
            border: "1px solid #e2e8f0",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                background: "#dcfce7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.25rem",
              }}
            >
              ✅
            </div>
            <div>
              <p style={{ margin: 0, color: "#64748b", fontSize: "0.8rem" }}>Active</p>
              <p style={{ margin: 0, fontSize: "1.5rem", fontWeight: "700", color: "#16a34a" }}>
                {activeCount}
              </p>
            </div>
          </div>
        </div>

        <div
          style={{
            background: "white",
            borderRadius: "12px",
            padding: "20px",
            border: "1px solid #e2e8f0",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                background: "#fef3c7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.25rem",
              }}
            >
              ⏸️
            </div>
            <div>
              <p style={{ margin: 0, color: "#64748b", fontSize: "0.8rem" }}>Inactive</p>
              <p style={{ margin: 0, fontSize: "1.5rem", fontWeight: "700", color: "#d97706" }}>
                {schedules.length - activeCount}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Actions */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <input
            type="text"
            placeholder="Search by report type or email..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            style={{
              padding: "10px 16px",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
              width: "280px",
              fontSize: "0.9rem",
              outline: "none",
              transition: "border-color 0.2s",
            }}
            onFocus={(e) => (e.target.style.borderColor = "#0891b2")}
            onBlur={(e) => (e.target.style.borderColor = "#e2e8f0")}
          />
          <span style={{ color: "#64748b", fontSize: "0.875rem" }}>
            {filteredSchedules.length} {isAdmin ? 'schedules' : 'of your schedules'}
          </span>
        </div>

        <button
          onClick={fetchSchedules}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "10px 16px",
            background: "#f1f5f9",
            color: "#475569",
            border: "none",
            borderRadius: "8px",
            fontSize: "0.875rem",
            fontWeight: "500",
            cursor: "pointer",
            transition: "background 0.2s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "#e2e8f0")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "#f1f5f9")}
        >
          🔄 Refresh
        </button>
      </div>

      {/* Table */}
      <div
        style={{
          background: "white",
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          overflow: "hidden",
        }}
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "900px" }}>
            <thead>
              <tr style={{ background: "#f8fafc" }}>
                <th style={tableHeaderStyle}>#</th>
                <th style={tableHeaderStyle}>Report Type</th>
                <th style={tableHeaderStyle}>Format</th>
                <th style={tableHeaderStyle}>Schedule</th>
                <th style={tableHeaderStyle}>Email</th>
                <th style={tableHeaderStyle}>Last Sent</th>
                <th style={tableHeaderStyle}>Status</th>
                <th style={tableHeaderStyle}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: "60px" }}>
                    <div
                      style={{
                        width: "36px",
                        height: "36px",
                        border: "3px solid #e2e8f0",
                        borderTopColor: "#0891b2",
                        borderRadius: "50%",
                        animation: "spin 1s linear infinite",
                        margin: "0 auto 12px",
                      }}
                    />
                    <p style={{ color: "#64748b", margin: 0 }}>Loading schedules...</p>
                  </td>
                </tr>
              ) : paginatedSchedules.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: "60px" }}>
                    <div style={{ fontSize: "2.5rem", marginBottom: "12px" }}>📭</div>
                    <p style={{ color: "#64748b", margin: 0, fontWeight: "500" }}>
                      {searchQuery 
                        ? "No schedules match your search" 
                        : isAdmin 
                          ? "No scheduled reports found"
                          : "You haven't scheduled any reports yet"}
                    </p>
                    {!searchQuery && !isAdmin && (
                      <p style={{ color: "#94a3b8", margin: "8px 0 0 0", fontSize: "0.875rem" }}>
                        Go to a report page and click "Schedule Report" to create one
                      </p>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedSchedules.map((schedule, index) => (
                  <tr
                    key={schedule.id}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      transition: "background 0.15s",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "#fafafa")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "white")}
                  >
                    <td style={tableCellStyle}>
                      <span
                        style={{
                          background: "#f1f5f9",
                          padding: "4px 10px",
                          borderRadius: "6px",
                          fontWeight: "600",
                          fontSize: "0.8rem",
                          color: "#64748b",
                        }}
                      >
                        {startIndex + index + 1}
                      </span>
                    </td>
                    <td style={tableCellStyle}>
                      <span style={{ fontWeight: "600", color: "#0f172a" }}>{schedule.reportType}</span>
                    </td>
                    <td style={tableCellStyle}>
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: "6px",
                          background: schedule.reportFormat === "Excel" ? "#dcfce7" : "#fee2e2",
                          color: schedule.reportFormat === "Excel" ? "#166534" : "#991b1b",
                          fontSize: "0.8rem",
                          fontWeight: "600",
                        }}
                      >
                        {schedule.reportFormat}
                      </span>
                    </td>
                    <td style={tableCellStyle}>
                      <div>
                        <p style={{ margin: 0, fontWeight: "500", color: "#0f172a" }}>
                          {schedule.reportDay}
                        </p>
                        <p style={{ margin: 0, fontSize: "0.8rem", color: "#64748b" }}>
                          at {schedule.reportTime}
                        </p>
                      </div>
                    </td>
                    <td style={tableCellStyle}>
                      <span
                        style={{
                          fontSize: "0.875rem",
                          color: "#475569",
                          maxWidth: "180px",
                          display: "block",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                        title={schedule.email}
                      >
                        {schedule.email}
                      </span>
                    </td>
                    <td style={tableCellStyle}>
                      <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
                        {schedule.lastSent
                          ? new Date(schedule.lastSent).toLocaleDateString()
                          : "Never"}
                      </span>
                    </td>
                    <td style={tableCellStyle}>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          padding: "4px 10px",
                          borderRadius: "20px",
                          background: schedule.isActive ? "#dcfce7" : "#f1f5f9",
                          color: schedule.isActive ? "#166534" : "#64748b",
                          fontSize: "0.8rem",
                          fontWeight: "600",
                        }}
                      >
                        <div
                          style={{
                            width: "6px",
                            height: "6px",
                            borderRadius: "50%",
                            background: schedule.isActive ? "#16a34a" : "#94a3b8",
                          }}
                        />
                        {schedule.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td style={tableCellStyle}>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          onClick={() => handleToggleStatus(schedule.id, schedule.isActive)}
                          style={{
                            padding: "6px 12px",
                            background: schedule.isActive ? "#fef3c7" : "#dcfce7",
                            color: schedule.isActive ? "#92400e" : "#166534",
                            border: "none",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "0.8rem",
                            fontWeight: "600",
                            transition: "opacity 0.2s",
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.8")}
                          onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                        >
                          {schedule.isActive ? "Pause" : "Activate"}
                        </button>
                        <button
                          onClick={() => handleDelete(schedule.id)}
                          style={{
                            padding: "6px 12px",
                            background: "#fef2f2",
                            color: "#dc2626",
                            border: "none",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "0.8rem",
                            fontWeight: "600",
                            transition: "opacity 0.2s",
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.8")}
                          onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredSchedules.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "16px 20px",
              borderTop: "1px solid #f1f5f9",
              background: "#fafafa",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ color: "#64748b", fontSize: "0.875rem" }}>Rows per page:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                style={{
                  padding: "6px 10px",
                  border: "1px solid #e2e8f0",
                  borderRadius: "6px",
                  fontSize: "0.875rem",
                  outline: "none",
                  cursor: "pointer",
                  background: "white",
                }}
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>

            <span style={{ color: "#64748b", fontSize: "0.875rem" }}>
              {startIndex + 1}–{Math.min(endIndex, filteredSchedules.length)} of {filteredSchedules.length}
            </span>

            <div style={{ display: "flex", gap: "6px" }}>
              <PaginationButton
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(1)}
              >
                ««
              </PaginationButton>
              <PaginationButton
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
              >
                ‹
              </PaginationButton>
              <PaginationButton
                disabled={currentPage === totalPages || totalPages === 0}
                onClick={() => setCurrentPage(currentPage + 1)}
              >
                ›
              </PaginationButton>
              <PaginationButton
                disabled={currentPage === totalPages || totalPages === 0}
                onClick={() => setCurrentPage(totalPages)}
              >
                »»
              </PaginationButton>
            </div>
          </div>
        )}
      </div>

      {/* Animations */}
      <style jsx global>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(100%); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

// Pagination Button Component
const PaginationButton = ({
  children,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) => (
  <button
    disabled={disabled}
    onClick={onClick}
    style={{
      padding: "6px 12px",
      border: "1px solid #e2e8f0",
      borderRadius: "6px",
      background: disabled ? "#f8fafc" : "white",
      color: disabled ? "#cbd5e1" : "#475569",
      cursor: disabled ? "not-allowed" : "pointer",
      fontSize: "0.875rem",
      fontWeight: "600",
      transition: "all 0.15s ease",
      minWidth: "36px",
    }}
    onMouseEnter={(e) => {
      if (!disabled) e.currentTarget.style.background = "#f1f5f9";
    }}
    onMouseLeave={(e) => {
      if (!disabled) e.currentTarget.style.background = "white";
    }}
  >
    {children}
  </button>
);

// Styles
const tableHeaderStyle: React.CSSProperties = {
  padding: "14px 16px",
  textAlign: "left",
  fontWeight: "600",
  fontSize: "0.75rem",
  color: "#64748b",
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  borderBottom: "1px solid #e2e8f0",
};

const tableCellStyle: React.CSSProperties = {
  padding: "14px 16px",
  fontSize: "0.875rem",
  color: "#334155",
};