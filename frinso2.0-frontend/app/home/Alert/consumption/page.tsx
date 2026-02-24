"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface Device {
  id: number;
  deviceName: string;
  deviceAlias: string;
  imeiNumber: string;
}

interface Sensor {
  tagName: string;
  label: string;
  unit: string;
}

interface Alert {
  id: number;
  alertName: string;
  deviceProvisionId: number;
  deviceName: string;
  deviceAlias: string;
  imeiNumber: string;
  sensorName: string;
  sensorType: string;
  operator: string;
  periodicity: string;
  triggerValue: number;
  repeatNotification: boolean;
  email: string;
  phoneNumber?: string;
  alertStatus: boolean;
  emailStatus: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UserInfo {
  id: number;
  name: string;
  email: string;
  role: string;
  organizationId?: number;
  vendorId?: number;
}

export default function ConsumptionAlertPage() {
  const router = useRouter();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingAlert, setEditingAlert] = useState<Alert | null>(null);
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch current user info
  const fetchCurrentUser = useCallback(async () => {
    try {
      const response = await fetch("http://localhost:3000/api/auth/me", {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setCurrentUser(data.user);
        console.log("✅ Current user:", data.user);
      }
    } catch (error) {
      console.error("Error fetching current user:", error);
    }
  }, []);

  // Fetch alerts - backend already filters by RBAC
  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("http://localhost:3000/api/alerts/consumption", {
        credentials: "include",
      });

      if (!response.ok) {
        if (response.status === 401) {
          router.push("/login");
          return;
        }
        throw new Error("Failed to fetch alerts");
      }

      const data = await response.json();

      if (data.success) {
        setAlerts(data.alerts || []);
        console.log(`✅ Fetched ${data.alerts?.length || 0} consumption alerts`);
      } else {
        setError(data.message || "Failed to fetch alerts");
        setAlerts([]);
      }
    } catch (error) {
      console.error("Error fetching alerts:", error);
      setError("Failed to load alerts. Please try again.");
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchCurrentUser();
    fetchAlerts();
  }, [fetchCurrentUser, fetchAlerts]);

  const handleToggle = async (id: number, field: "alertStatus" | "emailStatus") => {
    try {
      const alertItem = alerts.find((a) => a.id === id);
      if (!alertItem) return;

      // Optimistic update
      setAlerts((prev) =>
        prev.map((a) => (a.id === id ? { ...a, [field]: !a[field] } : a))
      );

      const response = await fetch(`http://localhost:3000/api/alerts/consumption/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          [field]: !alertItem[field],
        }),
      });

      if (response.ok) {
        showToast(`${field === "alertStatus" ? "Alert" : "Email"} status updated! ✅`, "success");
      } else {
        // Revert on failure
        setAlerts((prev) =>
          prev.map((a) => (a.id === id ? { ...a, [field]: alertItem[field] } : a))
        );
        const errorData = await response.json();
        showToast(errorData.message || "Failed to update status! ❌", "error");
      }
    } catch (error) {
      console.error("Error updating alert:", error);
      fetchAlerts();
      showToast("Failed to update status! ❌", "error");
    }
  };

  const handleDelete = async (id: number) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this alert? This action cannot be undone."
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(`http://localhost:3000/api/alerts/consumption/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const responseData = await response.json();

      if (response.ok) {
        setAlerts((prev) => prev.filter((a) => a.id !== id));
        showToast("Alert deleted successfully! 🎉", "success");
      } else {
        showToast(responseData.message || "Failed to delete alert! ❌", "error");
      }
    } catch (error) {
      console.error("Error deleting alert:", error);
      showToast("Failed to delete alert! ❌", "error");
    }
  };

  const handleEdit = (alertItem: Alert) => {
    setEditingAlert(alertItem);
    setShowModal(true);
  };

  const handleExport = async () => {
    try {
      const response = await fetch("http://localhost:3000/api/alerts/consumption/export", {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Export failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `consumption-alerts-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      showToast("Data exported successfully! 🎉", "success");
    } catch (error) {
      console.error("Error exporting data:", error);
      showToast("Failed to export data! ❌", "error");
    }
  };

  const showToast = (message: string, type: "success" | "error" = "success") => {
    const toast = document.createElement("div");
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${
        type === "success"
          ? "linear-gradient(135deg, #10b981 0%, #059669 100%)"
          : "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)"
      };
      color: white;
      padding: 16px 24px;
      border-radius: 12px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.3);
      z-index: 10000;
      animation: slideIn 0.3s ease-out;
      font-weight: 600;
      font-size: 14px;
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = "slideOut 0.3s ease-in";
      setTimeout(() => {
        if (document.body.contains(toast)) {
          document.body.removeChild(toast);
        }
      }, 300);
    }, 3000);
  };

  const filteredAlerts = alerts.filter(
    (alertItem) =>
      alertItem.alertName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alertItem.deviceName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alertItem.deviceAlias?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alertItem.sensorName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRoleBadge = (role: string) => {
    const roleColors: Record<string, string> = {
      SUPER_ADMIN: "#7c3aed",
      ORGANIZATION: "#2563eb",
      SUB_ADMIN: "#0891b2",
      VENDOR: "#ea580c",
      END_USER: "#16a34a",
    };
    return roleColors[role] || "#6b7280";
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f7fafc", padding: "40px 20px" }}>
      <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
        {/* Header with User Info */}
        <div style={{ marginBottom: "30px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: "15px",
            }}
          >
            <div>
              <h1
                style={{
                  fontSize: "2rem",
                  fontWeight: "bold",
                  background: "linear-gradient(135deg, #f59e0b 0%, #f97316 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  marginBottom: "10px",
                }}
              >
                Alert &gt; Consumption Alert
              </h1>
              <p style={{ color: "#718096" }}>
                Monitor and manage consumption alerts with live MQTT sensor detection
              </p>
            </div>

            {currentUser && (
              <div
                style={{
                  background: "white",
                  padding: "12px 20px",
                  borderRadius: "12px",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #f59e0b 0%, #f97316 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "white",
                    fontWeight: "bold",
                    fontSize: "1.1rem",
                  }}
                >
                  {currentUser.name?.charAt(0).toUpperCase() || "U"}
                </div>
                <div>
                  <p style={{ fontWeight: "600", color: "#1a202c", margin: 0 }}>
                    {currentUser.name}
                  </p>
                  <span
                    style={{
                      fontSize: "0.75rem",
                      background: getRoleBadge(currentUser.role),
                      color: "white",
                      padding: "2px 8px",
                      borderRadius: "4px",
                      fontWeight: "500",
                    }}
                  >
                    {currentUser.role.replace(/_/g, " ")}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div
            style={{
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#dc2626",
              padding: "16px 20px",
              borderRadius: "12px",
              marginBottom: "20px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <span>⚠️</span>
            <span>{error}</span>
            <button
              onClick={fetchAlerts}
              style={{
                marginLeft: "auto",
                background: "#dc2626",
                color: "white",
                border: "none",
                padding: "6px 12px",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "0.875rem",
              }}
            >
              Retry
            </button>
          </div>
        )}

        {/* Search and Actions */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "30px",
            flexWrap: "wrap",
            gap: "15px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
            <input
              type="text"
              placeholder="🔍 Search by alert name, device, or sensor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                padding: "12px 20px",
                borderRadius: "12px",
                border: "2px solid #e2e8f0",
                width: "350px",
                fontSize: "1rem",
                outline: "none",
                transition: "all 0.3s ease",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#f59e0b")}
              onBlur={(e) => (e.target.style.borderColor = "#e2e8f0")}
            />
            <span style={{ color: "#718096", fontSize: "0.9rem" }}>
              {filteredAlerts.length} of {alerts.length} alerts
            </span>
          </div>

          <div style={{ display: "flex", gap: "15px" }}>
            <button
              onClick={fetchAlerts}
              style={{
                padding: "12px 20px",
                background: "#f1f5f9",
                color: "#475569",
                borderRadius: "12px",
                border: "none",
                fontWeight: "600",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                transition: "all 0.3s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#e2e8f0")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#f1f5f9")}
            >
              🔄 Refresh
            </button>
            <button
              onClick={handleExport}
              style={{
                padding: "12px 24px",
                background: "#10b981",
                color: "white",
                borderRadius: "12px",
                border: "none",
                fontWeight: "600",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                transition: "all 0.3s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#059669")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#10b981")}
            >
              📥 Export Data
            </button>
            <button
              onClick={() => {
                setEditingAlert(null);
                setShowModal(true);
              }}
              style={{
                padding: "12px 24px",
                background: "linear-gradient(135deg, #f59e0b 0%, #f97316 100%)",
                color: "white",
                borderRadius: "12px",
                border: "none",
                fontWeight: "600",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                transition: "all 0.3s ease",
                boxShadow: "0 4px 15px rgba(245, 158, 11, 0.4)",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-2px)")}
              onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
            >
              ➕ Add New Alert
            </button>
          </div>
        </div>

        {/* Table */}
        <div
          style={{
            background: "white",
            borderRadius: "20px",
            boxShadow: "0 5px 20px rgba(0,0,0,0.1)",
            overflow: "hidden",
          }}
        >
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "1100px" }}>
              <thead>
                <tr style={{ background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)" }}>
                  <th style={tableHeaderStyle}>S.NO</th>
                  <th style={tableHeaderStyle}>ALERT NAME</th>
                  <th style={tableHeaderStyle}>DEVICE</th>
                  <th style={tableHeaderStyle}>SENSOR</th>
                  <th style={tableHeaderStyle}>PERIODICITY</th>
                  <th style={tableHeaderStyle}>CONDITION</th>
                  <th style={tableHeaderStyle}>EMAIL</th>
                  <th style={tableHeaderStyle}>ALERT</th>
                  <th style={tableHeaderStyle}>EMAIL</th>
                  <th style={tableHeaderStyle}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: "center", padding: "60px" }}>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "15px",
                        }}
                      >
                        <div
                          style={{
                            width: "40px",
                            height: "40px",
                            border: "4px solid #e2e8f0",
                            borderTopColor: "#f59e0b",
                            borderRadius: "50%",
                            animation: "spin 1s linear infinite",
                          }}
                        />
                        <span style={{ color: "#718096" }}>Loading alerts...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredAlerts.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: "center", padding: "60px" }}>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "15px",
                        }}
                      >
                        <span style={{ fontSize: "3rem" }}>📭</span>
                        <p style={{ color: "#718096", margin: 0 }}>
                          {searchQuery ? "No alerts match your search" : "No consumption alerts found"}
                        </p>
                        {!searchQuery && (
                          <button
                            onClick={() => setShowModal(true)}
                            style={{
                              padding: "10px 20px",
                              background: "linear-gradient(135deg, #f59e0b 0%, #f97316 100%)",
                              color: "white",
                              border: "none",
                              borderRadius: "8px",
                              fontWeight: "600",
                              cursor: "pointer",
                            }}
                          >
                            Create Your First Alert
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredAlerts.map((alertItem, index) => (
                    <tr
                      key={alertItem.id}
                      style={{
                        borderBottom: "1px solid #e2e8f0",
                        transition: "all 0.2s ease",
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
                            fontSize: "0.875rem",
                          }}
                        >
                          {index + 1}
                        </span>
                      </td>
                      <td style={{ ...tableCellStyle, textAlign: "left" }}>
                        <span style={{ fontWeight: "600", color: "#1a202c" }}>
                          {alertItem.alertName}
                        </span>
                      </td>
                      <td style={{ ...tableCellStyle, textAlign: "left" }}>
                        <div>
                          <p style={{ fontWeight: "500", margin: 0, color: "#1a202c" }}>
                            {alertItem.deviceAlias || alertItem.deviceName || "Unknown Device"}
                          </p>
                          <p style={{ fontSize: "0.75rem", color: "#718096", margin: 0 }}>
                            IMEI: {alertItem.imeiNumber || "N/A"}
                          </p>
                        </div>
                      </td>
                      <td style={tableCellStyle}>
                        <span
                          style={{
                            background: "#fef3c7",
                            color: "#92400e",
                            padding: "4px 10px",
                            borderRadius: "6px",
                            fontSize: "0.875rem",
                            fontWeight: "600",
                          }}
                        >
                          {alertItem.sensorName}
                        </span>
                      </td>
                      <td style={tableCellStyle}>
                        <span
                          style={{
                            background: "#dbeafe",
                            color: "#1e40af",
                            padding: "4px 10px",
                            borderRadius: "6px",
                            fontSize: "0.75rem",
                            fontWeight: "600",
                          }}
                        >
                          {alertItem.periodicity}
                        </span>
                      </td>
                      <td style={tableCellStyle}>
                        <span
                          style={{
                            fontFamily: "monospace",
                            fontSize: "0.9rem",
                            color: "#f59e0b",
                            fontWeight: "600",
                            background: "#fffbeb",
                            padding: "4px 10px",
                            borderRadius: "6px",
                          }}
                        >
                          {alertItem.operator} {alertItem.triggerValue}
                        </span>
                      </td>
                      <td style={tableCellStyle}>
                        <div
                          style={{
                            fontSize: "0.8rem",
                            color: "#4a5568",
                            maxWidth: "150px",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                          title={alertItem.email}
                        >
                          {alertItem.email}
                        </div>
                      </td>
                      <td style={tableCellStyle}>
                        <ToggleSwitch
                          checked={alertItem.alertStatus}
                          onChange={() => handleToggle(alertItem.id, "alertStatus")}
                        />
                      </td>
                      <td style={tableCellStyle}>
                        <ToggleSwitch
                          checked={alertItem.emailStatus}
                          onChange={() => handleToggle(alertItem.id, "emailStatus")}
                        />
                      </td>
                      <td style={tableCellStyle}>
                        <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
                          <button
                            onClick={() => handleEdit(alertItem)}
                            style={{
                              ...actionButtonStyle,
                              background: "#eff6ff",
                            }}
                            title="Edit Alert"
                            onMouseEnter={(e) => (e.currentTarget.style.background = "#dbeafe")}
                            onMouseLeave={(e) => (e.currentTarget.style.background = "#eff6ff")}
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => handleDelete(alertItem.id)}
                            style={{
                              ...actionButtonStyle,
                              background: "#fef2f2",
                            }}
                            title="Delete Alert"
                            onMouseEnter={(e) => (e.currentTarget.style.background = "#fecaca")}
                            onMouseLeave={(e) => (e.currentTarget.style.background = "#fef2f2")}
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary Stats */}
        {!loading && alerts.length > 0 && (
          <div
            style={{
              marginTop: "20px",
              display: "flex",
              gap: "15px",
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                padding: "15px 25px",
                background: "white",
                borderRadius: "12px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
              }}
            >
              <div style={{ fontSize: "0.875rem", color: "#718096" }}>Total Alerts</div>
              <div style={{ fontSize: "1.5rem", fontWeight: "700", color: "#1a202c" }}>
                {alerts.length}
              </div>
            </div>
            <div
              style={{
                padding: "15px 25px",
                background: "white",
                borderRadius: "12px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
              }}
            >
              <div style={{ fontSize: "0.875rem", color: "#718096" }}>Active Alerts</div>
              <div style={{ fontSize: "1.5rem", fontWeight: "700", color: "#10b981" }}>
                {alerts.filter((a) => a.alertStatus).length}
              </div>
            </div>
            <div
              style={{
                padding: "15px 25px",
                background: "white",
                borderRadius: "12px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
              }}
            >
              <div style={{ fontSize: "0.875rem", color: "#718096" }}>Email Enabled</div>
              <div style={{ fontSize: "1.5rem", fontWeight: "700", color: "#f59e0b" }}>
                {alerts.filter((a) => a.emailStatus).length}
              </div>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <ConsumptionModal
          alertData={editingAlert}
          currentUser={currentUser}
          onClose={() => {
            setShowModal(false);
            setEditingAlert(null);
          }}
          onSuccess={() => {
            fetchAlerts();
            setShowModal(false);
            setEditingAlert(null);
            showToast(
              editingAlert ? "Alert updated successfully! 🎉" : "Alert created successfully! 🎉",
              "success"
            );
          }}
        />
      )}

      {/* Keyframe animations */}
      <style jsx global>{`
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
        @keyframes slideOut {
          from {
            transform: translateX(0);
            opacity: 1;
          }
          to {
            transform: translateX(100%);
            opacity: 0;
          }
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes slideUp {
          from {
            transform: translateY(30px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}

// Toggle Switch Component
const ToggleSwitch = ({ checked, onChange }: { checked: boolean; onChange: () => void }) => (
  <div
    onClick={onChange}
    style={{
      width: "50px",
      height: "26px",
      background: checked ? "linear-gradient(135deg, #10b981 0%, #059669 100%)" : "#cbd5e0",
      borderRadius: "13px",
      position: "relative",
      cursor: "pointer",
      transition: "all 0.3s ease",
      boxShadow: checked ? "0 2px 8px rgba(16, 185, 129, 0.4)" : "none",
    }}
  >
    <div
      style={{
        width: "22px",
        height: "22px",
        background: "white",
        borderRadius: "50%",
        position: "absolute",
        top: "2px",
        left: checked ? "26px" : "2px",
        transition: "all 0.3s ease",
        boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
      }}
    />
  </div>
);

// Consumption Alert Modal Component
const ConsumptionModal = ({
  alertData,
  currentUser,
  onClose,
  onSuccess,
}: {
  alertData: Alert | null;
  currentUser: UserInfo | null;
  onClose: () => void;
  onSuccess: () => void;
}) => {
  const [formData, setFormData] = useState({
    alertName: alertData?.alertName || "",
    deviceProvisionId: alertData?.deviceProvisionId?.toString() || "",
    sensorName: alertData?.sensorName || "",
    sensorType: alertData?.sensorType || "",
    operator: alertData?.operator || "",
    periodicity: alertData?.periodicity || "",
    triggerValue: alertData?.triggerValue?.toString() || "",
    repeatNotification: alertData?.repeatNotification || false,
    email: alertData?.email || "",
    phoneNumber: alertData?.phoneNumber || "",
  });

  const [devices, setDevices] = useState<Device[]>([]);
  const [availableSensors, setAvailableSensors] = useState<Sensor[]>([]);
  const [loadingDevices, setLoadingDevices] = useState(true);
  const [loadingSensors, setLoadingSensors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchDevices();
  }, []);

  useEffect(() => {
    if (formData.deviceProvisionId) {
      fetchSensorsForDevice(parseInt(formData.deviceProvisionId));
    } else {
      setAvailableSensors([]);
    }
  }, [formData.deviceProvisionId]);

  // Fetch devices - backend returns only devices the user has access to
  const fetchDevices = async () => {
    setLoadingDevices(true);
    try {
      const response = await fetch("http://localhost:3000/api/device-provisions", {
        credentials: "include",
      });

      const data = await response.json();

      if (data.success) {
        setDevices(data.devices || []);
        console.log(`✅ Fetched ${data.devices?.length || 0} accessible devices`);
      } else {
        console.error("❌ Failed to fetch devices:", data.message);
        setDevices([]);
      }
    } catch (error) {
      console.error("❌ Error fetching devices:", error);
      setDevices([]);
    } finally {
      setLoadingDevices(false);
    }
  };

  // Fetch MQTT sensors for device
  const fetchSensorsForDevice = async (deviceId: number) => {
    setLoadingSensors(true);
    try {
      const res = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}/data?limit=100`, {
        credentials: "include",
      });

      if (!res.ok) {
        setAvailableSensors([]);
        return;
      }

      const result = await res.json();
      const sensorsMap = new Map<string, Sensor>();

      // Extract sensors from deviceSummary
      result.deviceSummary?.sensors?.forEach((sensor: any) => {
        if (!sensorsMap.has(sensor.tagName)) {
          sensorsMap.set(sensor.tagName, {
            tagName: sensor.tagName,
            label: sensor.label || sensor.tagName,
            unit: sensor.unit || "",
          });
        }
      });

      // Extract from data records' intVal
      result.data?.forEach((record: any) => {
        if (record.intVal) {
          Object.keys(record.intVal).forEach((key) => {
            if (!sensorsMap.has(key)) {
              sensorsMap.set(key, {
                tagName: key,
                label: key,
                unit: "",
              });
            }
          });
        }
      });

      const sensors = Array.from(sensorsMap.values()).sort((a, b) =>
        a.tagName.localeCompare(b.tagName)
      );

      setAvailableSensors(sensors);
      console.log(`✅ Auto-detected ${sensors.length} MQTT sensors`);
    } catch (error) {
      console.error("Failed to fetch sensors:", error);
      setAvailableSensors([]);
    } finally {
      setLoadingSensors(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.alertName.trim()) {
      newErrors.alertName = "Alert name is required";
    }
    if (!alertData && !formData.deviceProvisionId) {
      newErrors.deviceProvisionId = "Please select a device";
    }
    if (!formData.sensorName) {
      newErrors.sensorName = "Please select a sensor";
    }
    if (!formData.operator) {
      newErrors.operator = "Please select an operator";
    }
    if (!formData.periodicity) {
      newErrors.periodicity = "Please select periodicity";
    }
    if (!formData.triggerValue) {
      newErrors.triggerValue = "Trigger value is required";
    }
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Invalid email format";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);

    try {
      const url = alertData
        ? `http://localhost:3000/api/alerts/consumption/${alertData.id}`
        : "http://localhost:3000/api/alerts/consumption";

      const method = alertData ? "PATCH" : "POST";

      const selectedSensor = availableSensors.find((s) => s.tagName === formData.sensorName);

      const payload: any = {
        alertName: formData.alertName.trim(),
        sensorName: formData.sensorName,
        sensorType: selectedSensor?.tagName || formData.sensorName,
        operator: formData.operator,
        periodicity: formData.periodicity,
        triggerValue: parseFloat(formData.triggerValue),
        repeatNotification: formData.repeatNotification,
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber?.trim() || null,
      };

      // Only include deviceProvisionId for POST requests
      if (method === "POST") {
        payload.deviceProvisionId = parseInt(formData.deviceProvisionId);
      }

      console.log("📤 Submitting:", method, url, payload);

      const response = await fetch(url, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const responseData = await response.json();
      console.log("📥 Response:", responseData);

      if (response.ok && responseData.success) {
        onSuccess();
      } else {
        setErrors({ submit: responseData.message || "Failed to save alert" });
      }
    } catch (error) {
      console.error("Error saving alert:", error);
      setErrors({ submit: "Failed to save alert. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  const operators = [
    { value: ">", label: "Greater than (>)" },
    { value: ">=", label: "Greater than or equal (≥)" },
    { value: "<", label: "Less than (<)" },
    { value: "<=", label: "Less than or equal (≤)" },
    { value: "==", label: "Equal to (=)" },
    { value: "!=", label: "Not equal to (≠)" },
  ];

  const periodicities = [
    { value: "DAILY", label: "Daily" },
    { value: "MONTHLY", label: "Monthly" },
  ];

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0,0,0,0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        animation: "fadeIn 0.3s ease-out",
        backdropFilter: "blur(4px)",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "white",
          borderRadius: "24px",
          padding: "32px",
          maxWidth: "550px",
          width: "95%",
          maxHeight: "90vh",
          overflow: "auto",
          animation: "slideUp 0.3s ease-out",
          boxShadow: "0 25px 50px rgba(0,0,0,0.25)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "28px",
            paddingBottom: "20px",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "1.5rem",
                fontWeight: "bold",
                margin: 0,
                background: "linear-gradient(135deg, #f59e0b 0%, #f97316 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              {alertData ? "✏️ Edit Alert" : "➕ Create New Alert"}
            </h2>
            <p style={{ fontSize: "0.875rem", color: "#718096", margin: "4px 0 0 0" }}>
              {alertData ? "Update alert configuration" : "Set up a new consumption alert"}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "#f1f5f9",
              border: "none",
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              fontSize: "1.2rem",
              cursor: "pointer",
              color: "#64748b",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#e2e8f0")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "#f1f5f9")}
          >
            ✕
          </button>
        </div>

        {/* Error Banner */}
        {errors.submit && (
          <div
            style={{
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#dc2626",
              padding: "12px 16px",
              borderRadius: "10px",
              marginBottom: "20px",
              fontSize: "0.875rem",
            }}
          >
            ⚠️ {errors.submit}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Alert Name */}
          <div style={{ marginBottom: "20px" }}>
            <label style={labelStyle}>Alert Name *</label>
            <input
              type="text"
              placeholder="e.g., Monthly Water Consumption Alert"
              value={formData.alertName}
              onChange={(e) => {
                setFormData({ ...formData, alertName: e.target.value });
                if (errors.alertName) setErrors({ ...errors, alertName: "" });
              }}
              style={{
                ...inputStyle,
                borderColor: errors.alertName ? "#ef4444" : "#e2e8f0",
              }}
            />
            {errors.alertName && <span style={errorStyle}>{errors.alertName}</span>}
          </div>

          {/* Device Selection */}
          <div style={{ marginBottom: "20px" }}>
            <label style={labelStyle}>
              Device *
              {devices.length > 0 && (
                <span style={{ fontWeight: "normal", color: "#718096", marginLeft: "8px" }}>
                  ({devices.length} available)
                </span>
              )}
            </label>
            <select
              value={formData.deviceProvisionId}
              onChange={(e) => {
                setFormData({
                  ...formData,
                  deviceProvisionId: e.target.value,
                  sensorName: "",
                  sensorType: "",
                });
                if (errors.deviceProvisionId) setErrors({ ...errors, deviceProvisionId: "" });
              }}
              style={{
                ...inputStyle,
                borderColor: errors.deviceProvisionId ? "#ef4444" : "#e2e8f0",
                cursor: loadingDevices || !!alertData ? "not-allowed" : "pointer",
                background: loadingDevices || !!alertData ? "#f8fafc" : "white",
              }}
              disabled={loadingDevices || !!alertData}
            >
              <option value="">
                {loadingDevices
                  ? "Loading your devices..."
                  : devices.length === 0
                  ? "No devices available"
                  : "Select a device"}
              </option>
              {devices.map((device) => (
                <option key={device.id} value={device.id}>
                  {device.deviceAlias || device.deviceName} — {device.imeiNumber}
                </option>
              ))}
            </select>
            {alertData && (
              <p style={{ fontSize: "0.8rem", color: "#f59e0b", margin: "6px 0 0 0" }}>
                ⚠️ Device cannot be changed when editing
              </p>
            )}
            {errors.deviceProvisionId && <span style={errorStyle}>{errors.deviceProvisionId}</span>}
          </div>

          {/* Sensor Selection */}
          <div style={{ marginBottom: "20px" }}>
            <label style={labelStyle}>Sensor (MQTT Live) *</label>
            <select
              value={formData.sensorName}
              onChange={(e) => {
                const selectedSensor = availableSensors.find((s) => s.tagName === e.target.value);
                setFormData({
                  ...formData,
                  sensorName: e.target.value,
                  sensorType: selectedSensor?.tagName || "",
                });
                if (errors.sensorName) setErrors({ ...errors, sensorName: "" });
              }}
              style={{
                ...inputStyle,
                borderColor: errors.sensorName ? "#ef4444" : "#e2e8f0",
                cursor: loadingSensors || !formData.deviceProvisionId ? "not-allowed" : "pointer",
                background: loadingSensors || !formData.deviceProvisionId ? "#f8fafc" : "white",
              }}
              disabled={loadingSensors || !formData.deviceProvisionId}
            >
              <option value="">
                {!formData.deviceProvisionId
                  ? "Select device first"
                  : loadingSensors
                  ? "🔄 Loading MQTT sensors..."
                  : availableSensors.length === 0
                  ? "⚠️ No MQTT data available yet"
                  : "Select a sensor"}
              </option>
              {availableSensors.map((sensor) => (
                <option key={sensor.tagName} value={sensor.tagName}>
                  {sensor.label} ({sensor.tagName}) {sensor.unit && `- ${sensor.unit}`}
                </option>
              ))}
            </select>
            {errors.sensorName && <span style={errorStyle}>{errors.sensorName}</span>}
          </div>

          {/* Operator & Trigger Value Row */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" }}>
            <div>
              <label style={labelStyle}>Operator *</label>
              <select
                value={formData.operator}
                onChange={(e) => {
                  setFormData({ ...formData, operator: e.target.value });
                  if (errors.operator) setErrors({ ...errors, operator: "" });
                }}
                style={{
                  ...inputStyle,
                  marginBottom: 0,
                  borderColor: errors.operator ? "#ef4444" : "#e2e8f0",
                }}
              >
                <option value="">Select</option>
                {operators.map((op) => (
                  <option key={op.value} value={op.value}>
                    {op.label}
                  </option>
                ))}
              </select>
              {errors.operator && <span style={errorStyle}>{errors.operator}</span>}
            </div>

            <div>
              <label style={labelStyle}>Trigger Value *</label>
              <input
                type="number"
                placeholder="e.g., 1000"
                value={formData.triggerValue}
                onChange={(e) => {
                  setFormData({ ...formData, triggerValue: e.target.value });
                  if (errors.triggerValue) setErrors({ ...errors, triggerValue: "" });
                }}
                style={{
                  ...inputStyle,
                  marginBottom: 0,
                  borderColor: errors.triggerValue ? "#ef4444" : "#e2e8f0",
                }}
                step="any"
              />
              {errors.triggerValue && <span style={errorStyle}>{errors.triggerValue}</span>}
            </div>
          </div>

          {/* Periodicity */}
          <div style={{ marginBottom: "20px" }}>
            <label style={labelStyle}>Periodicity *</label>
            <select
              value={formData.periodicity}
              onChange={(e) => {
                setFormData({ ...formData, periodicity: e.target.value });
                if (errors.periodicity) setErrors({ ...errors, periodicity: "" });
              }}
              style={{
                ...inputStyle,
                borderColor: errors.periodicity ? "#ef4444" : "#e2e8f0",
              }}
            >
              <option value="">Select frequency</option>
              {periodicities.map((period) => (
                <option key={period.value} value={period.value}>
                  {period.label}
                </option>
              ))}
            </select>
            {errors.periodicity && <span style={errorStyle}>{errors.periodicity}</span>}
          </div>

          {/* Condition Preview */}
          {formData.sensorName && formData.operator && formData.triggerValue && formData.periodicity && (
            <div
              style={{
                padding: "12px 16px",
                background: "#fffbeb",
                border: "1px solid #fde68a",
                borderRadius: "10px",
                marginBottom: "20px",
                fontSize: "0.875rem",
                color: "#92400e",
              }}
            >
              📊 Alert triggers when: <strong>{formData.periodicity}</strong> consumption of{" "}
              <strong>{formData.sensorName}</strong> is{" "}
              <strong>
                {formData.operator} {formData.triggerValue}
              </strong>
            </div>
          )}

          {/* Email */}
          <div style={{ marginBottom: "20px" }}>
            <label style={labelStyle}>Notification Email *</label>
            <input
              type="email"
              placeholder="email@example.com"
              value={formData.email}
              onChange={(e) => {
                setFormData({ ...formData, email: e.target.value });
                if (errors.email) setErrors({ ...errors, email: "" });
              }}
              style={{
                ...inputStyle,
                borderColor: errors.email ? "#ef4444" : "#e2e8f0",
              }}
            />
            {errors.email && <span style={errorStyle}>{errors.email}</span>}
          </div>

          {/* Phone Number (Optional) */}
          <div style={{ marginBottom: "20px" }}>
            <label style={labelStyle}>Phone Number (Optional)</label>
            <input
              type="tel"
              placeholder="+91 1234567890"
              value={formData.phoneNumber}
              onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
              style={inputStyle}
            />
          </div>

          {/* Repeat Notification Toggle */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "16px",
              background: "#f8fafc",
              borderRadius: "12px",
              marginBottom: "24px",
            }}
          >
            <div>
              <label style={{ fontSize: "1rem", color: "#1a202c", fontWeight: "500" }}>
                Repeat Alert Notification
              </label>
              <p style={{ fontSize: "0.8rem", color: "#718096", margin: "4px 0 0 0" }}>
                Send notification every time condition is met
              </p>
            </div>
            <ToggleSwitch
              checked={formData.repeatNotification}
              onChange={() =>
                setFormData({ ...formData, repeatNotification: !formData.repeatNotification })
              }
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            style={{
              width: "100%",
              padding: "16px",
              background: submitting
                ? "#94a3b8"
                : "linear-gradient(135deg, #f59e0b 0%, #f97316 100%)",
              color: "white",
              border: "none",
              borderRadius: "14px",
              fontSize: "1.1rem",
              fontWeight: "700",
              cursor: submitting ? "not-allowed" : "pointer",
              transition: "all 0.3s ease",
              boxShadow: submitting ? "none" : "0 4px 15px rgba(245, 158, 11, 0.4)",
            }}
            onMouseEnter={(e) => {
              if (!submitting) {
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 8px 25px rgba(245, 158, 11, 0.5)";
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = submitting
                ? "none"
                : "0 4px 15px rgba(245, 158, 11, 0.4)";
            }}
          >
            {submitting ? (
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}>
                <span
                  style={{
                    width: "20px",
                    height: "20px",
                    border: "2px solid rgba(255,255,255,0.3)",
                    borderTopColor: "white",
                    borderRadius: "50%",
                    animation: "spin 1s linear infinite",
                  }}
                />
                Saving...
              </span>
            ) : alertData ? (
              "✅ Update Alert"
            ) : (
              "➕ Create Alert"
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

// Styles
const tableHeaderStyle: React.CSSProperties = {
  padding: "16px 12px",
  textAlign: "center",
  fontWeight: "700",
  fontSize: "0.75rem",
  color: "#64748b",
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  whiteSpace: "nowrap",
};

const tableCellStyle: React.CSSProperties = {
  padding: "16px 12px",
  textAlign: "center",
  color: "#1a202c",
  fontSize: "0.9rem",
};

const actionButtonStyle: React.CSSProperties = {
  border: "none",
  fontSize: "1rem",
  cursor: "pointer",
  padding: "8px 10px",
  borderRadius: "8px",
  transition: "all 0.2s ease",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "14px 16px",
  borderRadius: "12px",
  border: "2px solid #e2e8f0",
  marginBottom: "0",
  fontSize: "1rem",
  outline: "none",
  transition: "all 0.2s ease",
  boxSizing: "border-box",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.9rem",
  fontWeight: "600",
  color: "#374151",
  marginBottom: "8px",
};

const errorStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.8rem",
  color: "#ef4444",
  marginTop: "6px",
};