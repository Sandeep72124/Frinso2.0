"use client";

import { useState, useEffect } from "react";

interface Log {
  id: number;
  eventType: string;
  timestamp: string;
  user: string;
  deviceName: string;
  description: string;
  status: "success" | "failed" | "warning";
}

const EVENT_TYPES = [
  "Get",
  "Create",
  "Update",
  "Delete",
  "Login",
  "User Login Status",
  "Modbus Config",
];

export default function LogsPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [eventType, setEventType] = useState("");
  const [startDate, setStartDate] = useState(getCurrentDate());
  const [endDate, setEndDate] = useState(getCurrentDate());
  const [error, setError] = useState<string | null>(null);

  // Get current date in YYYY-MM-DD format for input[type="date"]
  function getCurrentDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  // Format date for display (DD-MM-YYYY)
  function formatDateForDisplay(dateString: string) {
    if (!dateString) return "";
    const [year, month, day] = dateString.split("-");
    return `${day}-${month}-${year}`;
  }

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);

    try {
      // Build query params
      const params = new URLSearchParams();
      if (eventType) params.append("eventType", eventType);
      if (startDate) params.append("startDate", formatDateForDisplay(startDate));
      if (endDate) params.append("endDate", formatDateForDisplay(endDate));
      if (searchQuery) params.append("search", searchQuery);

      const response = await fetch(`/api/logs?${params.toString()}`,{
        credentials: 'include',
      });
      const data = await response.json();

      if (data.success) {
        setLogs(data.logs);
      } else {
        setError(data.message || "Failed to load logs. Please try again later.");
      }
    } catch (err) {
      setError("Failed to load logs. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilters = () => {
    fetchLogs();
  };

  useEffect(() => {
    // Initial load
    fetchLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.deviceName.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesEventType = eventType === "" || log.eventType === eventType;
    
    return matchesSearch && matchesEventType;
  });

  return (
    <div style={{ minHeight: "100vh", background: "#f7fafc", padding: "40px 20px" }}>
      <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
        {/* Filters Section */}
        <div
          style={{
            background: "white",
            borderRadius: "16px",
            padding: "30px",
            marginBottom: "30px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
          }}
        >
          {/* Search Bar */}
          <div style={{ marginBottom: "20px" }}>
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                padding: "12px 20px",
                borderTop: "2px solid #e2e8f0",
                borderRight: "2px solid #e2e8f0",
                borderBottom: "2px solid #e2e8f0",
                borderLeft: "2px solid #e2e8f0",
                borderRadius: "10px",
                fontSize: "1rem",
                outline: "none",
                transition: "all 0.3s ease",
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderTop = "2px solid #0891b2";
                e.currentTarget.style.borderRight = "2px solid #0891b2";
                e.currentTarget.style.borderBottom = "2px solid #0891b2";
                e.currentTarget.style.borderLeft = "2px solid #0891b2";
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderTop = "2px solid #e2e8f0";
                e.currentTarget.style.borderRight = "2px solid #e2e8f0";
                e.currentTarget.style.borderBottom = "2px solid #e2e8f0";
                e.currentTarget.style.borderLeft = "2px solid #e2e8f0";
              }}
            />
          </div>

          {/* Filters Row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "20px",
              alignItems: "end",
            }}
          >
            {/* Event Type Dropdown */}
            <div>
              <label style={labelStyle}>Event Type</label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                style={selectStyle}
              >
                <option value="">Select...</option>
                {EVENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            {/* Start Date - Date Picker */}
            <div>
              <label style={labelStyle}>Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={{
                  ...inputStyle,
                  colorScheme: "light",
                }}
              />
            </div>

            {/* End Date - Date Picker */}
            <div>
              <label style={labelStyle}>End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                style={{
                  ...inputStyle,
                  colorScheme: "light",
                }}
              />
            </div>

            {/* Apply Filters Button */}
            <button
              onClick={handleApplyFilters}
              style={{
                padding: "12px 24px",
                background: "#0891b2",
                color: "white",
                borderTop: "none",
                borderRight: "none",
                borderBottom: "none",
                borderLeft: "none",
                borderRadius: "10px",
                fontWeight: "600",
                fontSize: "1rem",
                cursor: "pointer",
                transition: "all 0.3s ease",
                whiteSpace: "nowrap",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#0e7490";
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "#0891b2";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              Apply Filters
            </button>
          </div>
        </div>

        {/* Date Header - Shows selected start date */}
        <div
          style={{
            fontSize: "1.25rem",
            fontWeight: "600",
            color: "#1a202c",
            marginBottom: "20px",
          }}
        >
          {formatDateForDisplay(startDate)}
        </div>

        {/* Logs Display */}
        <div
          style={{
            background: "white",
            borderRadius: "16px",
            padding: "40px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
            minHeight: "400px",
          }}
        >
          {loading ? (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                height: "400px",
                color: "#718096",
                fontSize: "1rem",
              }}
            >
              Loading logs...
            </div>
          ) : error ? (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                height: "400px",
                color: "#ef4444",
                fontSize: "1rem",
              }}
            >
              {error}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                height: "400px",
                color: "#718096",
                fontSize: "1rem",
              }}
            >
              No logs found for the selected filters
            </div>
          ) : (
            <LogsTable logs={filteredLogs} />
          )}
        </div>
      </div>
    </div>
  );
}

// Logs Table Component
const LogsTable = ({ logs }: { logs: Log[] }) => {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: "#f8f9fa", borderBottom: "2px solid #e2e8f0" }}>
            <th style={tableHeaderStyle}>Timestamp</th>
            <th style={tableHeaderStyle}>Event Type</th>
            <th style={tableHeaderStyle}>User</th>
            <th style={tableHeaderStyle}>Device</th>
            <th style={tableHeaderStyle}>Description</th>
            <th style={tableHeaderStyle}>Status</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr
              key={log.id}
              style={{
                borderBottom: "1px solid #e2e8f0",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "#f7fafc")
              }
              onMouseLeave={(e) => (e.currentTarget.style.background = "white")}
            >
              <td style={tableCellStyle}>{log.timestamp}</td>
              <td style={tableCellStyle}>
                <span
                  style={{
                    padding: "4px 12px",
                    borderRadius: "12px",
                    background: "#e0f2fe",
                    color: "#0369a1",
                    fontSize: "0.85rem",
                    fontWeight: "600",
                  }}
                >
                  {log.eventType}
                </span>
              </td>
              <td style={tableCellStyle}>{log.user}</td>
              <td style={tableCellStyle}>{log.deviceName}</td>
              <td style={tableCellStyle}>{log.description}</td>
              <td style={tableCellStyle}>
                <StatusBadge status={log.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// Status Badge Component
const StatusBadge = ({ status }: { status: "success" | "failed" | "warning" }) => {
  const styles = {
    success: { bg: "#d1fae5", color: "#065f46" },
    failed: { bg: "#fee2e2", color: "#991b1b" },
    warning: { bg: "#fef3c7", color: "#92400e" },
  };

  return (
    <span
      style={{
        padding: "4px 12px",
        borderRadius: "12px",
        background: styles[status].bg,
        color: styles[status].color,
        fontSize: "0.85rem",
        fontWeight: "600",
        textTransform: "capitalize",
      }}
    >
      {status}
    </span>
  );
};

// Styles
const labelStyle = {
  display: "block",
  fontSize: "0.9rem",
  fontWeight: "600",
  color: "#4a5568",
  marginBottom: "8px",
};

const selectStyle = {
  width: "100%",
  padding: "12px 16px",
  borderTop: "2px solid #e2e8f0",
  borderRight: "2px solid #e2e8f0",
  borderBottom: "2px solid #e2e8f0",
  borderLeft: "2px solid #e2e8f0",
  borderRadius: "10px",
  fontSize: "1rem",
  outline: "none",
  cursor: "pointer",
  background: "white",
  transition: "all 0.3s ease",
};

const inputStyle = {
  width: "100%",
  padding: "12px 16px",
  borderTop: "2px solid #e2e8f0",
  borderRight: "2px solid #e2e8f0",
  borderBottom: "2px solid #e2e8f0",
  borderLeft: "2px solid #e2e8f0",
  borderRadius: "10px",
  fontSize: "1rem",
  outline: "none",
  transition: "all 0.3s ease",
  cursor: "pointer",
};

const tableHeaderStyle = {
  padding: "16px",
  textAlign: "left" as const,
  fontWeight: "700",
  fontSize: "0.875rem",
  color: "#4a5568",
  textTransform: "uppercase" as const,
  letterSpacing: "0.05em",
};

const tableCellStyle = {
  padding: "16px",
  color: "#1a202c",
  fontSize: "0.95rem",
};