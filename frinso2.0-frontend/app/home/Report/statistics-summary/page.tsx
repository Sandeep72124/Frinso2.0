"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";

interface Device {
  id: number;
  imeiNumber: string;
  deviceName: string;
  deviceAlias: string;
}

interface Sensor {
  tagName: string;
  unit: string;
  label?: string;
}

interface ReportRow {
  id: number;
  deviceIds: number[];
  sensorNames: string[];
  operator: string;
  periodicity: string;
}

interface UserInfo {
  id: number;
  name: string;
  email: string;
  role: string;
}

export default function StatisticsSummaryReportPage() {
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [reportHeader, setReportHeader] = useState("");
  const [reportFormat, setReportFormat] = useState("");
  const [method, setMethod] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reportDay, setReportDay] = useState("");
  const [reportTime, setReportTime] = useState("");
  const [email, setEmail] = useState("");

  // Row-level fields
  const [periodicity, setPeriodicity] = useState("");
  const [operator, setOperator] = useState("");
  const [selectedDevices, setSelectedDevices] = useState<number[]>([]);
  const [selectedSensors, setSelectedSensors] = useState<string[]>([]);

  const [devices, setDevices] = useState<Device[]>([]);
  const [availableSensors, setAvailableSensors] = useState<Sensor[]>([]);
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [editingRowId, setEditingRowId] = useState<number | null>(null);

  const [searchDevice, setSearchDevice] = useState("");
  const [searchSensor, setSearchSensor] = useState("");
  const [showDeviceDropdown, setShowDeviceDropdown] = useState(false);
  const [showSensorDropdown, setShowSensorDropdown] = useState(false);
  const [loadingSensors, setLoadingSensors] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const deviceDropdownRef = useRef<HTMLDivElement>(null);
  const sensorDropdownRef = useRef<HTMLDivElement>(null);

  const periodicityOptions = ["Hourly", "Daily", "Weekly", "Monthly"];
  const operatorOptions = [
    { value: "Addition", label: "Addition", symbol: "+" },
    { value: "Subtraction", label: "Subtraction", symbol: "−" },
    { value: "Multiplication", label: "Multiplication", symbol: "×" },
    { value: "Division", label: "Division", symbol: "÷" },
  ];
  const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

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
      const res = await fetch("http://localhost:3000/api/device-provisions", { credentials: "include" });
      const data = await res.json();
      setDevices(data.devices || []);
    } catch (error) {
      console.error("Failed to fetch devices:", error);
    }
  }, []);

  const fetchSensorsForDevices = useCallback(async () => {
    if (selectedDevices.length === 0) {
      setAvailableSensors([]);
      return;
    }

    setLoadingSensors(true);
    try {
      const allDeviceSensors = new Map<string, Sensor>();

      for (const deviceId of selectedDevices) {
        try {
          const res = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}/data?limit=100`, {
            credentials: "include",
          });

          if (!res.ok) continue;

          const result = await res.json();

          result.deviceSummary?.sensors?.forEach((sensor: any) => {
            if (!allDeviceSensors.has(sensor.tagName)) {
              allDeviceSensors.set(sensor.tagName, {
                tagName: sensor.tagName,
                label: sensor.label || sensor.tagName,
                unit: sensor.unit || "",
              });
            }
          });

          result.data?.forEach((record: any) => {
            if (record.intVal) {
              Object.keys(record.intVal).forEach((key) => {
                if (!allDeviceSensors.has(key)) {
                  const sensorMeta = result.deviceSummary?.sensors?.find((s: any) => s.tagName === key);
                  allDeviceSensors.set(key, {
                    tagName: key,
                    label: sensorMeta?.label || key,
                    unit: sensorMeta?.unit || "",
                  });
                }
              });
            }
          });
        } catch (err) {
          console.error(`Failed to fetch sensors for device ${deviceId}:`, err);
        }
      }

      const sensors = Array.from(allDeviceSensors.values()).sort((a, b) =>
        a.tagName.localeCompare(b.tagName)
      );

      setAvailableSensors(sensors);

      if (sensors.length === 0) {
        showToast("No MQTT parameters detected for selected devices", "error");
      }
    } catch (error) {
      console.error("Failed to auto-detect parameters:", error);
      setAvailableSensors([]);
    } finally {
      setLoadingSensors(false);
    }
  }, [selectedDevices]);

  useEffect(() => {
    fetchCurrentUser();
    fetchDevices();
  }, [fetchCurrentUser, fetchDevices]);

  useEffect(() => {
    fetchSensorsForDevices();
  }, [fetchSensorsForDevices]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (deviceDropdownRef.current && !deviceDropdownRef.current.contains(e.target as Node)) {
        setShowDeviceDropdown(false);
      }
      if (sensorDropdownRef.current && !sensorDropdownRef.current.contains(e.target as Node)) {
        setShowSensorDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const filteredDevices = devices.filter(
    (d) =>
      d.deviceName.toLowerCase().includes(searchDevice.toLowerCase()) ||
      d.imeiNumber.toLowerCase().includes(searchDevice.toLowerCase())
  );

  const filteredSensors = availableSensors.filter(
    (s) =>
      s.tagName.toLowerCase().includes(searchSensor.toLowerCase()) ||
      (s.label && s.label.toLowerCase().includes(searchSensor.toLowerCase()))
  );

  const handleDeviceToggle = (deviceId: number) => {
    setSelectedDevices((prev) =>
      prev.includes(deviceId) ? prev.filter((id) => id !== deviceId) : [...prev, deviceId]
    );
  };

  const handleSelectAllDevices = () => {
    if (selectedDevices.length === devices.length) {
      setSelectedDevices([]);
    } else {
      setSelectedDevices(devices.map((d) => d.id));
    }
  };

  const handleSensorToggle = (sensorName: string) => {
    setSelectedSensors((prev) =>
      prev.includes(sensorName) ? prev.filter((s) => s !== sensorName) : [...prev, sensorName]
    );
  };

  const handleSelectAllSensors = () => {
    if (selectedSensors.length === availableSensors.length) {
      setSelectedSensors([]);
    } else {
      setSelectedSensors(availableSensors.map((s) => s.tagName));
    }
  };

  const handleAddRow = () => {
    if (!periodicity) {
      showToast("Please select periodicity", "error");
      return;
    }
    if (!operator) {
      showToast("Please select operator", "error");
      return;
    }
    if (selectedDevices.length === 0) {
      showToast("Please select at least one device", "error");
      return;
    }
    if (selectedSensors.length === 0) {
      showToast("Please select at least one sensor", "error");
      return;
    }

    if (editingRowId !== null) {
      setRows((prev) =>
        prev.map((r) =>
          r.id === editingRowId
            ? { ...r, deviceIds: selectedDevices, sensorNames: selectedSensors, periodicity, operator }
            : r
        )
      );
      setEditingRowId(null);
      showToast("Row updated successfully");
    } else {
      setRows((prev) => [
        ...prev,
        {
          id: Date.now(),
          deviceIds: [...selectedDevices],
          sensorNames: [...selectedSensors],
          periodicity,
          operator,
        },
      ]);
      showToast("Row added successfully");
    }

    setSelectedDevices([]);
    setSelectedSensors([]);
    setPeriodicity("");
    setOperator("");
    setAvailableSensors([]);
  };

  const handleEditRow = (row: ReportRow) => {
    setSelectedDevices(row.deviceIds);
    setSelectedSensors(row.sensorNames);
    setPeriodicity(row.periodicity);
    setOperator(row.operator);
    setEditingRowId(row.id);
  };

  const handleDeleteRow = (id: number) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
    showToast("Row deleted");
  };

  const handleCancelEdit = () => {
    setEditingRowId(null);
    setSelectedDevices([]);
    setSelectedSensors([]);
    setPeriodicity("");
    setOperator("");
  };

  const handleReset = () => {
    setReportHeader("");
    setReportFormat("");
    setMethod("");
    setStartDate("");
    setEndDate("");
    setPeriodicity("");
    setOperator("");
    setReportDay("");
    setReportTime("");
    setEmail("");
    setSelectedDevices([]);
    setSelectedSensors([]);
    setRows([]);
    setEditingRowId(null);
  };

  const handleSubmit = async () => {
    if (!reportHeader.trim()) {
      showToast("Please enter report header", "error");
      return;
    }
    if (!reportFormat) {
      showToast("Please select report format", "error");
      return;
    }
    if (!method) {
      showToast("Please select method", "error");
      return;
    }
    if (method === "Manual" && (!startDate || !endDate)) {
      showToast("Please select start and end dates", "error");
      return;
    }
    if (method === "Auto-Generated") {
      if (!reportDay) {
        showToast("Please select report day", "error");
        return;
      }
      if (!reportTime) {
        showToast("Please select report time", "error");
        return;
      }
      if (!email) {
        showToast("Please enter email address", "error");
        return;
      }
    }
    if (rows.length === 0) {
      showToast("Please add at least one row", "error");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        reportHeader: reportHeader.trim(),
        reportFormat,
        method,
        ...(method === "Manual" ? { startDate, endDate } : { reportDay, reportTime, email }),
        rows,
      };

      console.log("📤 Submitting statistics report:", payload);

      const res = await fetch("http://localhost:3000/api/report/statistics-summary", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to process report");
      }

      if (method === "Manual") {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${reportHeader}_${new Date().toISOString().split("T")[0]}.${
          reportFormat === "PDF" ? "pdf" : "xlsx"
        }`;
        a.click();
        URL.revokeObjectURL(url);
        showToast("Report downloaded successfully!", "success");
      } else {
        showToast(`Report scheduled for ${reportDay} at ${reportTime}!`, "success");
      }
    } catch (error: any) {
      showToast(error.message || "Failed to process request", "error");
    } finally {
      setLoading(false);
    }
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

  const getDeviceName = (id: number) => {
    const device = devices.find((d) => d.id === id);
    return device?.deviceAlias || device?.deviceName || `Device ${id}`;
  };

  const getOperatorSymbol = (op: string) => {
    const found = operatorOptions.find((o) => o.value === op);
    return found?.symbol || op;
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc" }}>
      {/* Toast */}
      {toast && (
        <div
          style={{
            position: "fixed",
            top: "20px",
            right: "20px",
            background: toast.type === "success" ? "#10b981" : "#ef4444",
            color: "white",
            padding: "14px 24px",
            borderRadius: "10px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
            zIndex: 10000,
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontWeight: "500",
            maxWidth: "90vw",
          }}
        >
          <span>{toast.type === "success" ? "✓" : "✕"}</span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div
        style={{
          background: "white",
          borderBottom: "1px solid #e2e8f0",
          padding: "16px 20px",
        }}
      >
        <div
          style={{
            maxWidth: "1400px",
            margin: "0 auto",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div style={{ minWidth: "200px" }}>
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
                padding: 0,
                marginBottom: "8px",
              }}
            >
              ← Back to Reports
            </button>
            <h1 style={{ fontSize: "clamp(1.25rem, 4vw, 1.75rem)", fontWeight: "700", color: "#0f172a", margin: 0 }}>
              Statistics Summary Report
            </h1>
          </div>

          {currentUser && (
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  background: getRoleBadgeColor(currentUser.role),
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: "600",
                  color: "white",
                  fontSize: "0.9rem",
                }}
              >
                {currentUser.name?.charAt(0).toUpperCase()}
              </div>
              <span
                style={{
                  fontSize: "0.75rem",
                  background: getRoleBadgeColor(currentUser.role),
                  color: "white",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  fontWeight: "600",
                }}
              >
                {currentUser.role.replace(/_/g, " ")}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "20px" }}>
        <div
          style={{
            background: "white",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            overflow: "hidden",
          }}
        >
          {/* Section 1: Report Configuration */}
          <div style={{ padding: "20px", borderBottom: "1px solid #f1f5f9" }}>
            <h2 style={{ fontSize: "1rem", fontWeight: "600", color: "#0f172a", margin: "0 0 16px 0" }}>
              📋 Report Configuration
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "16px",
              }}
            >
              <div>
                <label style={labelStyle}>Report Header *</label>
                <input
                  type="text"
                  placeholder="Enter report name"
                  value={reportHeader}
                  onChange={(e) => setReportHeader(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Report Format *</label>
                <select
                  value={reportFormat}
                  onChange={(e) => setReportFormat(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">Select Format</option>
                  <option value="Excel">Excel (.xlsx)</option>
                  <option value="PDF">PDF (.pdf)</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>Method *</label>
                <select value={method} onChange={(e) => setMethod(e.target.value)} style={inputStyle}>
                  <option value="">Select Method</option>
                  <option value="Manual">Manual (Download Now)</option>
                  <option value="Auto-Generated">Auto-Generated (Schedule)</option>
                </select>
              </div>
            </div>

            {/* Manual: Date Range */}
            {method === "Manual" && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "16px",
                  marginTop: "16px",
                  padding: "16px",
                  background: "#f0f9ff",
                  borderRadius: "10px",
                  border: "1px solid #bae6fd",
                }}
              >
                <div>
                  <label style={labelStyle}>Start Date *</label>
                  <input
                    type="datetime-local"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>End Date *</label>
                  <input
                    type="datetime-local"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>
            )}

            {/* Auto-Generated: Schedule */}
            {method === "Auto-Generated" && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "16px",
                  marginTop: "16px",
                  padding: "16px",
                  background: "#fffbeb",
                  borderRadius: "10px",
                  border: "1px solid #fde68a",
                }}
              >
                <div>
                  <label style={labelStyle}>Report Day *</label>
                  <select value={reportDay} onChange={(e) => setReportDay(e.target.value)} style={inputStyle}>
                    <option value="">Select Day</option>
                    {daysOfWeek.map((day) => (
                      <option key={day} value={day}>{day}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Report Time *</label>
                  <input
                    type="time"
                    value={reportTime}
                    onChange={(e) => setReportTime(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Email *</label>
                  <input
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Section 2: Add Data Rows */}
          <div style={{ padding: "20px", borderBottom: "1px solid #f1f5f9" }}>
            <h2 style={{ fontSize: "1rem", fontWeight: "600", color: "#0f172a", margin: "0 0 16px 0" }}>
              ➕ Add Data Configuration
              {editingRowId && (
                <span style={{ marginLeft: "12px", fontSize: "0.8rem", color: "#f59e0b", fontWeight: "500" }}>
                  (Editing Row)
                </span>
              )}
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "16px",
              }}
            >
              {/* Device Selection */}
              <div ref={deviceDropdownRef} style={{ position: "relative" }}>
                <label style={labelStyle}>
                  Select Devices *
                  {selectedDevices.length > 0 && (
                    <span style={{ color: "#0891b2", marginLeft: "8px" }}>({selectedDevices.length})</span>
                  )}
                </label>
                <button
                  onClick={() => setShowDeviceDropdown(!showDeviceDropdown)}
                  style={{
                    ...inputStyle,
                    width: "100%",
                    textAlign: "left",
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ color: selectedDevices.length > 0 ? "#0f172a" : "#9ca3af", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {selectedDevices.length > 0
                      ? selectedDevices.length <= 2
                        ? selectedDevices.map(id => getDeviceName(id)).join(", ")
                        : `${selectedDevices.length} devices selected`
                      : "Select Devices"}
                  </span>
                  <span style={{ transform: showDeviceDropdown ? "rotate(180deg)" : "rotate(0)", transition: "0.2s", flexShrink: 0 }}>▼</span>
                </button>

                {showDeviceDropdown && (
                  <div style={dropdownStyle}>
                    <div style={{ padding: "12px", borderBottom: "1px solid #f1f5f9", position: "sticky", top: 0, background: "white", zIndex: 10 }}>
                      <input
                        type="text"
                        placeholder="🔍 Search devices..."
                        value={searchDevice}
                        onChange={(e) => setSearchDevice(e.target.value)}
                        style={{ ...inputStyle, marginBottom: 0 }}
                      />
                    </div>
                    <label style={selectAllStyle}>
                      <input
                        type="checkbox"
                        checked={selectedDevices.length === devices.length && devices.length > 0}
                        onChange={handleSelectAllDevices}
                        style={{ width: "18px", height: "18px", accentColor: "#0891b2" }}
                      />
                      <span>Select All ({devices.length})</span>
                    </label>
                    <div style={{ maxHeight: "250px", overflowY: "auto" }}>
                      {filteredDevices.map((device) => (
                        <label key={device.id} style={dropdownItemStyle}>
                          <input
                            type="checkbox"
                            checked={selectedDevices.includes(device.id)}
                            onChange={() => handleDeviceToggle(device.id)}
                            style={{ width: "18px", height: "18px", accentColor: "#0891b2", flexShrink: 0 }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: "500", color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {device.deviceAlias || device.deviceName}
                            </div>
                            <div style={{ fontSize: "0.75rem", color: "#64748b" }}>{device.imeiNumber}</div>
                          </div>
                        </label>
                      ))}
                      {filteredDevices.length === 0 && (
                        <div style={{ padding: "20px", textAlign: "center", color: "#9ca3af" }}>No devices found</div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Sensor Selection */}
              <div ref={sensorDropdownRef} style={{ position: "relative" }}>
                <label style={labelStyle}>
                  Select Sensors *
                  {loadingSensors && <span style={{ marginLeft: "8px", color: "#0891b2", fontSize: "0.75rem" }}>Loading...</span>}
                  {selectedSensors.length > 0 && (
                    <span style={{ color: "#10b981", marginLeft: "8px" }}>({selectedSensors.length})</span>
                  )}
                </label>
                <button
                  onClick={() => availableSensors.length > 0 && setShowSensorDropdown(!showSensorDropdown)}
                  disabled={availableSensors.length === 0}
                  style={{
                    ...inputStyle,
                    width: "100%",
                    textAlign: "left",
                    cursor: availableSensors.length === 0 ? "not-allowed" : "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    opacity: availableSensors.length === 0 ? 0.6 : 1,
                  }}
                >
                  <span style={{ color: selectedSensors.length > 0 ? "#0f172a" : "#9ca3af", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {loadingSensors
                      ? "Loading..."
                      : selectedSensors.length > 0
                      ? selectedSensors.length <= 2
                        ? selectedSensors.join(", ")
                        : `${selectedSensors.length} sensors selected`
                      : availableSensors.length === 0
                      ? "Select device first"
                      : "Select Sensors"}
                  </span>
                  <span style={{ transform: showSensorDropdown ? "rotate(180deg)" : "rotate(0)", transition: "0.2s", flexShrink: 0 }}>▼</span>
                </button>

                {showSensorDropdown && availableSensors.length > 0 && (
                  <div style={dropdownStyle}>
                    <div style={{ padding: "10px 12px", background: "#dbeafe", borderBottom: "1px solid #93c5fd", fontSize: "0.75rem", color: "#1e40af", fontWeight: "600" }}>
                      📡 Live MQTT Sensors ({availableSensors.length})
                    </div>
                    <div style={{ padding: "12px", borderBottom: "1px solid #f1f5f9", position: "sticky", top: 0, background: "white", zIndex: 10 }}>
                      <input
                        type="text"
                        placeholder="🔍 Search sensors..."
                        value={searchSensor}
                        onChange={(e) => setSearchSensor(e.target.value)}
                        style={{ ...inputStyle, marginBottom: 0 }}
                      />
                    </div>
                    <label style={selectAllStyle}>
                      <input
                        type="checkbox"
                        checked={selectedSensors.length === availableSensors.length && availableSensors.length > 0}
                        onChange={handleSelectAllSensors}
                        style={{ width: "18px", height: "18px", accentColor: "#10b981" }}
                      />
                      <span>Select All ({availableSensors.length})</span>
                    </label>
                    <div style={{ maxHeight: "250px", overflowY: "auto" }}>
                      {filteredSensors.map((sensor) => (
                        <label key={sensor.tagName} style={dropdownItemStyle}>
                          <input
                            type="checkbox"
                            checked={selectedSensors.includes(sensor.tagName)}
                            onChange={() => handleSensorToggle(sensor.tagName)}
                            style={{ width: "18px", height: "18px", accentColor: "#10b981", flexShrink: 0 }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: "500", color: "#0f172a" }}>{sensor.label || sensor.tagName}</div>
                            <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                              {sensor.tagName} {sensor.unit && `(${sensor.unit})`}
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Operator Selection */}
              <div>
                <label style={labelStyle}>Select Operator *</label>
                <select value={operator} onChange={(e) => setOperator(e.target.value)} style={inputStyle}>
                  <option value="">Select Operator</option>
                  {operatorOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({opt.symbol})
                    </option>
                  ))}
                </select>
              </div>

              {/* Periodicity */}
              <div>
                <label style={labelStyle}>Periodicity *</label>
                <select value={periodicity} onChange={(e) => setPeriodicity(e.target.value)} style={inputStyle}>
                  <option value="">Select Periodicity</option>
                  {periodicityOptions.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Add/Update Button */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "16px" }}>
              <button onClick={handleAddRow} style={addButtonStyle}>
                {editingRowId ? "✓ Update Row" : "+ Add New"}
              </button>
              {editingRowId && (
                <button onClick={handleCancelEdit} style={cancelButtonStyle}>
                  Cancel
                </button>
              )}
            </div>
          </div>

          {/* Section 3: Added Rows Table */}
          {rows.length > 0 && (
            <div style={{ padding: "20px", borderBottom: "1px solid #f1f5f9" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: "600", color: "#0f172a", margin: "0 0 16px 0" }}>
                📊 Added Configurations ({rows.length})
              </h2>

              {/* Desktop Table */}
              <div style={{ overflowX: "auto", display: "block" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "700px" }}>
                  <thead>
                    <tr style={{ background: "#f8fafc" }}>
                      <th style={tableHeaderStyle}>S.NO</th>
                      <th style={tableHeaderStyle}>DEVICE NAME</th>
                      <th style={tableHeaderStyle}>SENSORS</th>
                      <th style={tableHeaderStyle}>OPERATOR</th>
                      <th style={tableHeaderStyle}>PERIODICITY</th>
                      <th style={tableHeaderStyle}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr
                        key={row.id}
                        style={{
                          borderBottom: "1px solid #f1f5f9",
                          background: editingRowId === row.id ? "#fffbeb" : "white",
                        }}
                      >
                        <td style={tableCellStyle}>{index + 1}</td>
                        <td style={tableCellStyle}>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                            {row.deviceIds.slice(0, 2).map((id) => (
                              <span key={id} style={chipStyle}>
                                {getDeviceName(id)}
                              </span>
                            ))}
                            {row.deviceIds.length > 2 && (
                              <span style={{ ...chipStyle, background: "#f1f5f9", color: "#64748b" }}>
                                +{row.deviceIds.length - 2}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={tableCellStyle}>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                            {row.sensorNames.slice(0, 2).map((name) => (
                              <span key={name} style={{ ...chipStyle, background: "#dcfce7", color: "#166534" }}>
                                {name}
                              </span>
                            ))}
                            {row.sensorNames.length > 2 && (
                              <span style={{ ...chipStyle, background: "#f1f5f9", color: "#64748b" }}>
                                +{row.sensorNames.length - 2}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={tableCellStyle}>
                          <span
                            style={{
                              padding: "4px 12px",
                              background: "#fef3c7",
                              color: "#92400e",
                              borderRadius: "6px",
                              fontSize: "0.85rem",
                              fontWeight: "700",
                            }}
                          >
                            {getOperatorSymbol(row.operator)} {row.operator}
                          </span>
                        </td>
                        <td style={tableCellStyle}>
                          <span
                            style={{
                              padding: "4px 10px",
                              background: "#dbeafe",
                              color: "#1e40af",
                              borderRadius: "6px",
                              fontSize: "0.8rem",
                              fontWeight: "600",
                            }}
                          >
                            {row.periodicity}
                          </span>
                        </td>
                        <td style={tableCellStyle}>
                          <div style={{ display: "flex", gap: "8px" }}>
                            <button onClick={() => handleEditRow(row)} style={smallButtonStyle}>
                              ✏️ Edit
                            </button>
                            <button onClick={() => handleDeleteRow(row.id)} style={{ ...smallButtonStyle, background: "#fef2f2", color: "#dc2626" }}>
                              🗑️ Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Section 4: Action Buttons */}
          <div style={{ padding: "20px", display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "12px" }}>
            <button onClick={handleReset} style={resetButtonStyle}>
              🔄 Reset All
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading || rows.length === 0}
              style={{
                padding: "12px 24px",
                background: loading || rows.length === 0 ? "#94a3b8" : method === "Auto-Generated" ? "#f59e0b" : "#10b981",
                color: "white",
                border: "none",
                borderRadius: "8px",
                fontSize: "0.9rem",
                fontWeight: "600",
                cursor: loading || rows.length === 0 ? "not-allowed" : "pointer",
                opacity: loading || rows.length === 0 ? 0.7 : 1,
                minWidth: "160px",
              }}
            >
              {loading
                ? "⏳ Processing..."
                : method === "Auto-Generated"
                ? "📅 Schedule Report"
                : "📥 Download Report"}
            </button>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

// Styles
const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.875rem",
  fontWeight: "600",
  color: "#374151",
  marginBottom: "6px",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: "8px",
  border: "1px solid #e2e8f0",
  fontSize: "0.9rem",
  outline: "none",
  transition: "border-color 0.2s",
  background: "white",
  boxSizing: "border-box",
};

const dropdownStyle: React.CSSProperties = {
  position: "absolute",
  top: "100%",
  left: 0,
  right: 0,
  marginTop: "4px",
  background: "white",
  border: "1px solid #e2e8f0",
  borderRadius: "10px",
  boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
  zIndex: 100,
  overflow: "hidden",
};

const selectAllStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "12px 14px",
  background: "#f8fafc",
  borderBottom: "1px solid #f1f5f9",
  fontWeight: "600",
  fontSize: "0.875rem",
  color: "#0f172a",
  cursor: "pointer",
};

const dropdownItemStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "10px 14px",
  cursor: "pointer",
  transition: "background 0.15s",
  borderBottom: "1px solid #fafafa",
};

const chipStyle: React.CSSProperties = {
  padding: "4px 10px",
  background: "#dbeafe",
  color: "#1e40af",
  borderRadius: "6px",
  fontSize: "0.8rem",
  fontWeight: "500",
};

const addButtonStyle: React.CSSProperties = {
  padding: "10px 20px",
  background: "#0891b2",
  color: "white",
  border: "none",
  borderRadius: "8px",
  fontSize: "0.9rem",
  fontWeight: "600",
  cursor: "pointer",
};

const cancelButtonStyle: React.CSSProperties = {
  padding: "10px 20px",
  background: "#f1f5f9",
  color: "#475569",
  border: "none",
  borderRadius: "8px",
  fontSize: "0.9rem",
  fontWeight: "600",
  cursor: "pointer",
};

const resetButtonStyle: React.CSSProperties = {
  padding: "12px 20px",
  background: "white",
  color: "#475569",
  border: "1px solid #e2e8f0",
  borderRadius: "8px",
  fontSize: "0.9rem",
  fontWeight: "600",
  cursor: "pointer",
};

const smallButtonStyle: React.CSSProperties = {
  padding: "6px 12px",
  background: "#eff6ff",
  color: "#2563eb",
  border: "none",
  borderRadius: "6px",
  fontSize: "0.8rem",
  fontWeight: "600",
  cursor: "pointer",
};

const tableHeaderStyle: React.CSSProperties = {
  padding: "12px 14px",
  textAlign: "left",
  fontWeight: "600",
  fontSize: "0.75rem",
  color: "#64748b",
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  borderBottom: "1px solid #e2e8f0",
};

const tableCellStyle: React.CSSProperties = {
  padding: "14px",
  fontSize: "0.875rem",
  color: "#334155",
  verticalAlign: "middle",
};