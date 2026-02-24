"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";

interface UserInfo {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface AlertStats {
  total: number;
  active: number;
}

export default function AlertsPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [alertCounts, setAlertCounts] = useState({
    realTime: { total: 0, active: 0 },
    consumption: { total: 0, active: 0 },
    dailyKLD: { total: 0, active: 0 },
  });
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const response = await fetch("http://localhost:3000/api/auth/me", { credentials: "include" });
      if (response.ok) {
        const data = await response.json();
        setCurrentUser(data.user);
      }
    } catch (error) {
      console.error("Error fetching user:", error);
    }
  }, []);

  const fetchAlertCounts = useCallback(async () => {
    try {
      const [realTimeRes, consumptionRes, dailyKLDRes] = await Promise.all([
        fetch("http://localhost:3000/api/alerts/real-time", { credentials: "include" }),
        fetch("http://localhost:3000/api/alerts/consumption", { credentials: "include" }),
        fetch("http://localhost:3000/api/alerts/daily-kld", { credentials: "include" }),
      ]);

      const [realTimeData, consumptionData, dailyKLDData] = await Promise.all([
        realTimeRes.json(),
        consumptionRes.json(),
        dailyKLDRes.json(),
      ]);

      setAlertCounts({
        realTime: {
          total: realTimeData.alerts?.length || 0,
          active: realTimeData.alerts?.filter((a: any) => a.alertStatus)?.length || 0,
        },
        consumption: {
          total: consumptionData.alerts?.length || 0,
          active: consumptionData.alerts?.filter((a: any) => a.alertStatus)?.length || 0,
        },
        dailyKLD: {
          total: dailyKLDData.alerts?.length || 0,
          active: dailyKLDData.alerts?.filter((a: any) => a.alertStatus)?.length || 0,
        },
      });
    } catch (error) {
      console.error("Error fetching alert counts:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
    fetchAlertCounts();
  }, [fetchCurrentUser, fetchAlertCounts]);

  const totalAlerts =
    alertCounts.realTime.total + alertCounts.consumption.total + alertCounts.dailyKLD.total;
  const totalActive =
    alertCounts.realTime.active + alertCounts.consumption.active + alertCounts.dailyKLD.active;

  const alertCards = [
    {
      id: "real-time",
      title: "Real-Time Alerts",
      description: "Monitor sensor values in real-time and get instant notifications",
      icon: "⚡",
      color: "#0891b2",
      lightColor: "#ecfeff",
      route: "/home/Alert/real-time",
      stats: alertCounts.realTime,
    },
    {
      id: "consumption",
      title: "Consumption Alerts",
      description: "Track daily and monthly consumption patterns",
      icon: "📊",
      color: "#f59e0b",
      lightColor: "#fffbeb",
      route: "/home/Alert/consumption",
      stats: alertCounts.consumption,
    },
    {
      id: "daily-kld",
      title: "Daily KLD Alerts",
      description: "Monitor kiloliters per day usage thresholds",
      icon: "💧",
      color: "#8b5cf6",
      lightColor: "#f5f3ff",
      route: "/home/Alert/daily-kld",
      stats: alertCounts.dailyKLD,
    },
  ];

  const getRoleBadgeColor = (role: string) => {
    const colors: Record<string, string> = {
      SUPER_ADMIN: "#7c3aed",
      ORGANIZATION: "#2563eb",
      SUB_ADMIN: "#0891b2",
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
              Alert Management
            </h1>
            <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "0.95rem" }}>
              Configure and monitor your device alerts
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
        {/* Summary Stats */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "20px",
            marginBottom: "32px",
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "12px",
              padding: "24px",
              border: "1px solid #e2e8f0",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "10px",
                  background: "#f1f5f9",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.5rem",
                }}
              >
                📋
              </div>
              <div>
                <p style={{ margin: 0, color: "#64748b", fontSize: "0.875rem" }}>Total Alerts</p>
                <p style={{ margin: 0, fontSize: "1.75rem", fontWeight: "700", color: "#0f172a" }}>
                  {loading ? "—" : totalAlerts}
                </p>
              </div>
            </div>
          </div>

          <div
            style={{
              background: "white",
              borderRadius: "12px",
              padding: "24px",
              border: "1px solid #e2e8f0",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "10px",
                  background: "#dcfce7",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.5rem",
                }}
              >
                ✅
              </div>
              <div>
                <p style={{ margin: 0, color: "#64748b", fontSize: "0.875rem" }}>Active Alerts</p>
                <p style={{ margin: 0, fontSize: "1.75rem", fontWeight: "700", color: "#16a34a" }}>
                  {loading ? "—" : totalActive}
                </p>
              </div>
            </div>
          </div>

          <div
            style={{
              background: "white",
              borderRadius: "12px",
              padding: "24px",
              border: "1px solid #e2e8f0",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "10px",
                  background: "#fef3c7",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.5rem",
                }}
              >
                ⏸️
              </div>
              <div>
                <p style={{ margin: 0, color: "#64748b", fontSize: "0.875rem" }}>Inactive Alerts</p>
                <p style={{ margin: 0, fontSize: "1.75rem", fontWeight: "700", color: "#d97706" }}>
                  {loading ? "—" : totalAlerts - totalActive}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Alert Type Cards */}
        <div style={{ marginBottom: "16px" }}>
          <h2 style={{ fontSize: "1.125rem", fontWeight: "600", color: "#0f172a", margin: "0 0 16px 0" }}>
            Alert Types
          </h2>
        </div>

        {loading ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "80px",
              background: "white",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
            }}
          >
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  width: "40px",
                  height: "40px",
                  border: "3px solid #e2e8f0",
                  borderTopColor: "#0891b2",
                  borderRadius: "50%",
                  animation: "spin 1s linear infinite",
                  margin: "0 auto 16px",
                }}
              />
              <p style={{ color: "#64748b", margin: 0 }}>Loading alerts...</p>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "20px",
            }}
          >
            {alertCards.map((card) => (
              <div
                key={card.id}
                onClick={() => router.push(card.route)}
                style={{
                  background: "white",
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  overflow: "hidden",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow = "0 12px 24px rgba(0,0,0,0.08)";
                  e.currentTarget.style.borderColor = card.color;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                  e.currentTarget.style.borderColor = "#e2e8f0";
                }}
              >
                {/* Card Header */}
                <div
                  style={{
                    padding: "24px 24px 20px",
                    borderBottom: "1px solid #f1f5f9",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                    <div
                      style={{
                        width: "52px",
                        height: "52px",
                        borderRadius: "12px",
                        background: card.lightColor,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "1.75rem",
                      }}
                    >
                      {card.icon}
                    </div>

                    {card.stats.active > 0 && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          background: "#dcfce7",
                          padding: "4px 10px",
                          borderRadius: "20px",
                        }}
                      >
                        <div
                          style={{
                            width: "8px",
                            height: "8px",
                            borderRadius: "50%",
                            background: "#16a34a",
                            animation: "pulse 2s infinite",
                          }}
                        />
                        <span style={{ fontSize: "0.8rem", fontWeight: "600", color: "#16a34a" }}>
                          {card.stats.active} Active
                        </span>
                      </div>
                    )}
                  </div>

                  <h3
                    style={{
                      fontSize: "1.125rem",
                      fontWeight: "600",
                      color: "#0f172a",
                      margin: "16px 0 6px",
                    }}
                  >
                    {card.title}
                  </h3>
                  <p
                    style={{
                      fontSize: "0.875rem",
                      color: "#64748b",
                      margin: 0,
                      lineHeight: "1.5",
                    }}
                  >
                    {card.description}
                  </p>
                </div>

                {/* Card Footer */}
                <div
                  style={{
                    padding: "16px 24px",
                    background: "#fafafa",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ display: "flex", gap: "24px" }}>
                    <div>
                      <p style={{ margin: 0, fontSize: "0.75rem", color: "#94a3b8", textTransform: "uppercase" }}>
                        Total
                      </p>
                      <p style={{ margin: 0, fontSize: "1.25rem", fontWeight: "700", color: "#0f172a" }}>
                        {card.stats.total}
                      </p>
                    </div>
                    <div>
                      <p style={{ margin: 0, fontSize: "0.75rem", color: "#94a3b8", textTransform: "uppercase" }}>
                        Active
                      </p>
                      <p style={{ margin: 0, fontSize: "1.25rem", fontWeight: "700", color: "#16a34a" }}>
                        {card.stats.active}
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      color: card.color,
                      fontWeight: "600",
                      fontSize: "0.875rem",
                    }}
                  >
                    Manage
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Quick Actions */}
        <div
          style={{
            marginTop: "32px",
            background: "white",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            padding: "24px",
          }}
        >
          <h2 style={{ fontSize: "1rem", fontWeight: "600", color: "#0f172a", margin: "0 0 16px 0" }}>
            Quick Actions
          </h2>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <button
              onClick={() => router.push("/home/Alert/real-time")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 16px",
                background: "#0891b2",
                color: "white",
                border: "none",
                borderRadius: "8px",
                fontSize: "0.875rem",
                fontWeight: "500",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#0e7490")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#0891b2")}
            >
              <span>⚡</span> New Real-Time Alert
            </button>
            <button
              onClick={() => router.push("/home/Alert/consumption")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 16px",
                background: "#f59e0b",
                color: "white",
                border: "none",
                borderRadius: "8px",
                fontSize: "0.875rem",
                fontWeight: "500",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#d97706")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#f59e0b")}
            >
              <span>📊</span> New Consumption Alert
            </button>
            <button
              onClick={() => router.push("/home/Alert/daily-kld")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 16px",
                background: "#8b5cf6",
                color: "white",
                border: "none",
                borderRadius: "8px",
                fontSize: "0.875rem",
                fontWeight: "500",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#7c3aed")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#8b5cf6")}
            >
              <span>💧</span> New Daily KLD Alert
            </button>
            <button
              onClick={fetchAlertCounts}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 16px",
                background: "#f1f5f9",
                color: "#475569",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                fontSize: "0.875rem",
                fontWeight: "500",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#e2e8f0")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#f1f5f9")}
            >
              <span>🔄</span> Refresh Data
            </button>
          </div>
        </div>
      </div>

      {/* Animations */}
      <style jsx global>{`
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        @keyframes pulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>
    </div>
  );
}