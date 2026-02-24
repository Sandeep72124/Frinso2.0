"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

/* ================= TYPES ================= */

type ACState = "SUCCESS" | "ERROR" | "UNKNOWN";

interface DeviceRow {
  id: number;
  deviceName: string;
  rssi: string | null;
  acResponse: string;
  deviceStatus: "Active" | "Inactive";
  lastTime: string | null;
  emqStatus: string;
  emqConnected: boolean;
  acState: ACState;
}

type TabType = "ALL" | "SUCCESS" | "ERROR";

interface UserInfo {
  id: number;
  name: string;
  email: string;
  role: string;
}

/* ================= PAGE ================= */

export default function DeviceStatusReportPage() {
  const router = useRouter();

  const [devices, setDevices] = useState<DeviceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabType>("ALL");
  const [search, setSearch] = useState("");
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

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

  const fetchDevices = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:3000/api/report/all-device-stats", {
        credentials: "include",
      });
      const data = await res.json();

      if (data.success) {
        setDevices(data.devices || []);
      } else {
        setDevices([]);
      }
    } catch (err) {
      console.error("Failed to fetch device status", err);
      setDevices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
    fetchDevices();
  }, [fetchCurrentUser, fetchDevices]);

  /* ================= FILTERING ================= */

  const filteredDevices = useMemo(() => {
    let rows = [...devices];

    if (tab === "SUCCESS") {
      rows = rows.filter((d) => d.acState === "SUCCESS");
    } else if (tab === "ERROR") {
      rows = rows.filter((d) => d.acState === "ERROR");
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      rows = rows.filter((d) => d.deviceName.toLowerCase().includes(q));
    }

    return rows;
  }, [devices, tab, search]);

  const successCount = devices.filter((d) => d.acState === "SUCCESS").length;
  const errorCount = devices.filter((d) => d.acState === "ERROR").length;

  // Pagination
  const totalPages = Math.ceil(filteredDevices.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedDevices = filteredDevices.slice(startIndex, endIndex);

  /* ================= EXPORT CSV ================= */

  const handleExport = () => {
    const rows = filteredDevices.length ? filteredDevices : devices;

    if (rows.length === 0) {
      showToast("No data to export", "error");
      return;
    }

    const headers = [
      "S.NO",
      "Device Name",
      "RSSI",
      "AC Response",
      "AC State",
      "Device Status",
      "Last Time",
      "Emqx Status",
      "Emqx Connected",
    ];

    const csvRows = [
      headers.join(","),
      ...rows.map((d, index) =>
        [
          index + 1,
          `"${d.deviceName}"`,
          d.rssi ?? "N/A",
          `"${d.acResponse}"`,
          d.acState,
          d.deviceStatus,
          d.lastTime ?? "N/A",
          d.emqStatus,
          d.emqConnected ? "Yes" : "No",
        ].join(",")
      ),
    ];

    const csvContent = csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `device-status-report-${new Date().toISOString().slice(0, 10)}.csv`;

    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast("Report exported successfully!", "success");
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

  /* ================= UI ================= */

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
            maxWidth: "1400px",
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <button
              onClick={() => router.back()}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                background: "none",
                border: "none",
                color: "#64748b",
                fontSize: "0.875rem",
                fontWeight: "500",
                cursor: "pointer",
                padding: "0",
                marginBottom: "8px",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#0891b2")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#64748b")}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back to Reports
            </button>
            <h1
              style={{
                fontSize: "1.75rem",
                fontWeight: "700",
                color: "#0f172a",
                margin: 0,
              }}
            >
              Device Status Report
            </h1>
            <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "0.95rem" }}>
              AC response & connectivity status of all devices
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
      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "32px 40px" }}>
        {/* Stats Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "16px",
            marginBottom: "24px",
          }}
        >
          <StatCard
            icon="🖥️"
            label="Total Devices"
            value={devices.length}
            bgColor="#f1f5f9"
            textColor="#0f172a"
          />
          <StatCard
            icon="✅"
            label="AC Success"
            value={successCount}
            bgColor="#dcfce7"
            textColor="#16a34a"
          />
          <StatCard
            icon="❌"
            label="AC Error"
            value={errorCount}
            bgColor="#fee2e2"
            textColor="#dc2626"
          />
          <StatCard
            icon="📶"
            label="Connected"
            value={devices.filter((d) => d.emqConnected).length}
            bgColor="#dbeafe"
            textColor="#2563eb"
          />
        </div>

        {/* Tabs and Actions */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "20px",
          }}
        >
          {/* Tabs */}
          <div
            style={{
              display: "flex",
              gap: "8px",
              background: "#f1f5f9",
              padding: "6px",
              borderRadius: "10px",
            }}
          >
            <TabButton
              label="All"
              count={devices.length}
              active={tab === "ALL"}
              onClick={() => {
                setTab("ALL");
                setCurrentPage(1);
              }}
              color="#475569"
            />
            <TabButton
              label="Success"
              count={successCount}
              active={tab === "SUCCESS"}
              onClick={() => {
                setTab("SUCCESS");
                setCurrentPage(1);
              }}
              color="#16a34a"
            />
            <TabButton
              label="Error"
              count={errorCount}
              active={tab === "ERROR"}
              onClick={() => {
                setTab("ERROR");
                setCurrentPage(1);
              }}
              color="#dc2626"
            />
          </div>

          {/* Search and Export */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ position: "relative" }}>
              <input
                placeholder="Search device..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                style={{
                  padding: "10px 16px 10px 40px",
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
              <span
                style={{
                  position: "absolute",
                  left: "14px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#94a3b8",
                }}
              >
                🔍
              </span>
            </div>

            <button
              onClick={fetchDevices}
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

            <button
              onClick={handleExport}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "10px 20px",
                background: "#0891b2",
                color: "white",
                border: "none",
                borderRadius: "8px",
                fontSize: "0.875rem",
                fontWeight: "600",
                cursor: "pointer",
                transition: "background 0.2s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#0e7490")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#0891b2")}
            >
              📥 Export CSV
            </button>
          </div>
        </div>

        {/* Results count */}
        <div style={{ marginBottom: "12px" }}>
          <span style={{ color: "#64748b", fontSize: "0.875rem" }}>
            Showing {filteredDevices.length} device{filteredDevices.length !== 1 ? "s" : ""}
            {search && ` matching "${search}"`}
          </span>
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
                  <th style={tableHeaderStyle}>Device Name</th>
                  <th style={tableHeaderStyle}>RSSI</th>
                  <th style={tableHeaderStyle}>AC Response</th>
                  <th style={tableHeaderStyle}>Device Status</th>
                  <th style={tableHeaderStyle}>Last Time</th>
                  <th style={tableHeaderStyle}>EMQX Status</th>
                  <th style={tableHeaderStyle}>Connected</th>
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
                      <p style={{ color: "#64748b", margin: 0 }}>Loading device status...</p>
                    </td>
                  </tr>
                ) : paginatedDevices.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "60px" }}>
                      <div style={{ fontSize: "2.5rem", marginBottom: "12px" }}>📭</div>
                      <p style={{ color: "#64748b", margin: 0, fontWeight: "500" }}>
                        {search ? "No devices match your search" : "No devices found"}
                      </p>
                    </td>
                  </tr>
                ) : (
                  paginatedDevices.map((device, index) => (
                    <tr
                      key={device.id}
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
                        <span style={{ fontWeight: "600", color: "#0f172a" }}>
                          {device.deviceName}
                        </span>
                      </td>
                      <td style={tableCellStyle}>
                        <span style={{ color: "#64748b" }}>{device.rssi ?? "N/A"}</span>
                      </td>
                      <td style={tableCellStyle}>
                        <StatusBadge
                          text={device.acResponse}
                          type={
                            device.acState === "SUCCESS"
                              ? "success"
                              : device.acState === "ERROR"
                              ? "error"
                              : "neutral"
                          }
                        />
                      </td>
                      <td style={tableCellStyle}>
                        <StatusBadge
                          text={device.deviceStatus}
                          type={device.deviceStatus === "Active" ? "success" : "error"}
                        />
                      </td>
                      <td style={tableCellStyle}>
                        <span style={{ color: "#64748b", fontSize: "0.875rem" }}>
                          {device.lastTime ?? "N/A"}
                        </span>
                      </td>
                      <td style={tableCellStyle}>
                        <StatusBadge
                          text={device.emqStatus}
                          type={device.emqStatus === "Connected" ? "success" : "neutral"}
                        />
                      </td>
                      <td style={tableCellStyle}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            color: device.emqConnected ? "#16a34a" : "#64748b",
                            fontWeight: "500",
                          }}
                        >
                          <div
                            style={{
                              width: "8px",
                              height: "8px",
                              borderRadius: "50%",
                              background: device.emqConnected ? "#16a34a" : "#cbd5e1",
                            }}
                          />
                          {device.emqConnected ? "Yes" : "No"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {filteredDevices.length > 0 && (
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
                  <option value={100}>100</option>
                </select>
              </div>

              <span style={{ color: "#64748b", fontSize: "0.875rem" }}>
                {startIndex + 1}–{Math.min(endIndex, filteredDevices.length)} of{" "}
                {filteredDevices.length}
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
      `}</style>
    </div>
  );
}

/* ================= UI COMPONENTS ================= */

const StatCard = ({
  icon,
  label,
  value,
  bgColor,
  textColor,
}: {
  icon: string;
  label: string;
  value: number;
  bgColor: string;
  textColor: string;
}) => (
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
          background: bgColor,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "1.25rem",
        }}
      >
        {icon}
      </div>
      <div>
        <p style={{ margin: 0, color: "#64748b", fontSize: "0.8rem" }}>{label}</p>
        <p style={{ margin: 0, fontSize: "1.5rem", fontWeight: "700", color: textColor }}>
          {value}
        </p>
      </div>
    </div>
  </div>
);

const TabButton = ({
  label,
  count,
  active,
  onClick,
  color,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
  color: string;
}) => (
  <button
    onClick={onClick}
    style={{
      display: "flex",
      alignItems: "center",
      gap: "8px",
      padding: "10px 16px",
      background: active ? "white" : "transparent",
      color: active ? color : "#64748b",
      border: "none",
      borderRadius: "8px",
      fontWeight: "600",
      fontSize: "0.875rem",
      cursor: "pointer",
      transition: "all 0.2s ease",
      boxShadow: active ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
    }}
  >
    {label}
    <span
      style={{
        background: active ? color : "#cbd5e1",
        color: "white",
        padding: "2px 8px",
        borderRadius: "10px",
        fontSize: "0.75rem",
        fontWeight: "700",
      }}
    >
      {count}
    </span>
  </button>
);

const StatusBadge = ({
  text,
  type,
}: {
  text: string;
  type: "success" | "error" | "neutral";
}) => {
  const styles = {
    success: { bg: "#dcfce7", color: "#166534" },
    error: { bg: "#fee2e2", color: "#991b1b" },
    neutral: { bg: "#f1f5f9", color: "#64748b" },
  };

  const style = styles[type];

  return (
    <span
      style={{
        display: "inline-block",
        padding: "4px 10px",
        borderRadius: "6px",
        background: style.bg,
        color: style.color,
        fontSize: "0.8rem",
        fontWeight: "600",
      }}
    >
      {text}
    </span>
  );
};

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

/* ================= STYLES ================= */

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