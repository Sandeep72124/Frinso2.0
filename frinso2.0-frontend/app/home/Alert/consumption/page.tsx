"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
const user =
  typeof window !== "undefined"
    ? JSON.parse(localStorage.getItem("user") || "{}")
    : null;

// Predefined sensor options
const SENSOR_OPTIONS = [
  { name: "Flow Meter", type: "flow" },
  { name: "Temperature Sensor", type: "temperature" },
  { name: "Pressure Sensor", type: "pressure" },
  { name: "KLD Meter", type: "kld" },
  { name: "Volume Meter", type: "volume" },
  { name: "Water Meter", type: "water" },
  { name: "Energy Meter", type: "energy" },
  { name: "Gas Meter", type: "gas" },
];

export default function ConsumptionAlertPage() {
  const router = useRouter();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingAlert, setEditingAlert] = useState<any>(null);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      const response = await fetch("http://localhost:3000/api/alerts/consumption");
      const data = await response.json();
      setAlerts(data.alerts || []);
    } catch (error) {
      console.error("Error fetching alerts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (id: number, field: string) => {
    try {
      const alertItem = alerts.find((a) => a.id === id);
      if (!alertItem) return;

      const response = await fetch(`http://localhost:3000/api/alerts/consumption/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          [field]: !alertItem[field],
        }),
      });

      if (response.ok) {
        fetchAlerts();
      } else {
        const errorData = await response.json();
        console.error("Toggle error:", errorData);
        showToast("Failed to update status! ❌");
      }
    } catch (error) {
      console.error("Error updating alert:", error);
      showToast("Failed to update status! ❌");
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
      });

      if (response.ok) {
        fetchAlerts();
        showToast("Alert deleted successfully! 🎉");
      } else {
        const errorData = await response.json();
        console.error("Delete error:", errorData);
        showToast("Failed to delete alert! ❌");
      }
    } catch (error) {
      console.error("Error deleting alert:", error);
      showToast("Failed to delete alert! ❌");
    }
  };

  const handleEdit = (alertItem: any) => {
    setEditingAlert(alertItem);
    setShowModal(true);
  };

  const handleExport = async () => {
    try {
      const response = await fetch("http://localhost:3000/api/alerts/consumption/export");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `consumption-alerts-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      showToast("Data exported successfully! 🎉");
    } catch (error) {
      console.error("Error exporting data:", error);
    }
  };

  const showToast = (message: string) => {
    const toast = document.createElement("div");
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: linear-gradient(135deg, #f59e0b 0%, #f97316 100%);
      color: white;
      padding: 16px 24px;
      border-radius: 12px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.3);
      z-index: 10000;
      animation: slideIn 0.3s ease-out;
      font-weight: 600;
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = "slideOut 0.3s ease-in";
      setTimeout(() => document.body.removeChild(toast), 300);
    }, 3000);
  };

  const filteredAlerts = alerts.filter(
    (alertItem) =>
      alertItem.alertName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alertItem.deviceName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ minHeight: "100vh", background: "#f7fafc", padding: "40px 20px" }}>
      <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
        {/* Header */}
        <div style={{ marginBottom: "30px" }}>
          <h1
            style={{
              fontSize: "2rem",
              fontWeight: "bold",
              color: "#1a202c",
              marginBottom: "10px",
            }}
          >
            Alert &gt; Consumption Alert
          </h1>
          <p style={{ color: "#718096" }}>Monitor and manage consumption alerts</p>
        </div>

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
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              padding: "12px 20px",
              borderRadius: "12px",
              border: "2px solid #e2e8f0",
              width: "300px",
              fontSize: "1rem",
              outline: "none",
              transition: "all 0.3s ease",
            }}
            onFocus={(e) => (e.target.style.borderColor = "#f59e0b")}
            onBlur={(e) => (e.target.style.borderColor = "#e2e8f0")}
          />

          <div style={{ display: "flex", gap: "15px" }}>
            <button
              onClick={handleExport}
              style={{
                padding: "12px 24px",
                background: "#0891b2",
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
              onMouseEnter={(e) => (e.currentTarget.style.background = "#0e7490")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#0891b2")}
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
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.transform = "translateY(-2px)")
              }
              onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
            >
              ➕ Add New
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
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#f8f9fa" }}>
                <th style={tableHeaderStyle}>S.NO</th>
                <th style={tableHeaderStyle}>ALERT NAME</th>
                <th style={tableHeaderStyle}>DEVICE NAME</th>
                <th style={tableHeaderStyle}>SENSOR NAME</th>
                <th style={tableHeaderStyle}>ALERT STATUS</th>
                <th style={tableHeaderStyle}>EMAIL STATUS</th>
                <th style={tableHeaderStyle}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "40px" }}>
                    Loading...
                  </td>
                </tr>
              ) : filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "40px", color: "#718096" }}>
                    No alerts found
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
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "#f7fafc")
                    }
                    onMouseLeave={(e) => (e.currentTarget.style.background = "white")}
                  >
                    <td style={tableCellStyle}>{index + 1}</td>
                    <td style={tableCellStyle}>{alertItem.alertName}</td>
                    <td style={tableCellStyle}>{alertItem.deviceName}</td>
                    <td style={tableCellStyle}>{alertItem.sensorName}</td>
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
                      <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
                        <button
                          onClick={() => handleEdit(alertItem)}
                          style={actionButtonStyle}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDelete(alertItem.id)}
                          style={{ ...actionButtonStyle, color: "#ef4444" }}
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

      {showModal && (
        <ConsumptionModal
          alertData={editingAlert}
          onClose={() => {
            setShowModal(false);
            setEditingAlert(null);
          }}
          onSuccess={() => {
            fetchAlerts();
            setShowModal(false);
            setEditingAlert(null);
            showToast(
              editingAlert
                ? "Alert updated successfully! 🎉"
                : "Alert created successfully! 🎉"
            );
          }}
        />
      )}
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
      background: checked ? "#10b981" : "#cbd5e0",
      borderRadius: "13px",
      position: "relative",
      cursor: "pointer",
      transition: "all 0.3s ease",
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
  onClose,
  onSuccess,
}: {
  alertData: any;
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
    triggerValue: alertData?.triggerValue || "",
    repeatNotification: alertData?.repeatNotification || false,
    email: alertData?.email || "",
    phoneNumber: alertData?.phoneNumber || "",
  });

  const [devices, setDevices] = useState<any[]>([]);
  const [loadingDevices, setLoadingDevices] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchDevices();
  }, []);

  const fetchDevices = async () => {
    try {
      const response = await fetch(
  "http://localhost:3000/api/device-provisions",
  {
    credentials: "include", // 🔐 IMPORTANT
  }
);

      const data = await response.json();
      setDevices(data.devices || []);
    } catch (error) {
      console.error("❌ FETCH DEVICES ERROR:", error);
    } finally {
      setLoadingDevices(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const url = alertData
        ? `http://localhost:3000/api/alerts/consumption/${alertData.id}`
        : "http://localhost:3000/api/alerts/consumption";

      const method = alertData ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alertName: formData.alertName,
          deviceProvisionId: parseInt(formData.deviceProvisionId),
          sensorName: formData.sensorName,
          sensorType: formData.sensorType,
          operator: formData.operator,
          periodicity: formData.periodicity,
          triggerValue: formData.triggerValue,
          repeatNotification: formData.repeatNotification,
          email: formData.email,
          phoneNumber: formData.phoneNumber,
        }),
      });

      if (response.ok) {
        onSuccess();
      } else {
        const responseData = await response.json();
        console.error("Error response:", responseData);
        window.alert(responseData.message || "Failed to save alert");
      }
    } catch (error) {
      console.error("Error saving alert:", error);
      window.alert("Failed to save alert");
    } finally {
      setSubmitting(false);
    }
  };

  const operators = [
    { value: ">", label: "Greater than >" },
    { value: ">=", label: "Greater than equal >=" },
    { value: "<", label: "Less than <" },
    { value: "<=", label: "Less than equal <=" },
    { value: "==", label: "Equal ==" },
    { value: "!=", label: "Not equal !=" },
  ];

  const periodicities = [
    { value: "MONTHLY", label: "MONTHLY" },
    { value: "DAILY", label: "DAILY" },
  ];

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        animation: "fadeIn 0.3s ease-out",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "white",
          borderRadius: "20px",
          padding: "30px",
          maxWidth: "600px",
          width: "90%",
          maxHeight: "90vh",
          overflow: "auto",
          animation: "slideUp 0.3s ease-out",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "25px",
          }}
        >
          <h2 style={{ fontSize: "1.5rem", fontWeight: "bold" }}>
            {alertData ? "Edit Alert" : "Alert Creation"}
          </h2>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: "1.5rem",
              cursor: "pointer",
              color: "#718096",
            }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Alert Name"
            value={formData.alertName}
            onChange={(e) => setFormData({ ...formData, alertName: e.target.value })}
            style={inputStyle}
            required
          />

          <select
            value={formData.deviceProvisionId}
            onChange={(e) => setFormData({ ...formData, deviceProvisionId: e.target.value })}
            style={inputStyle}
            required
            disabled={loadingDevices}
          >
            <option value="">
              {loadingDevices ? "Loading devices..." : "Select Device"}
            </option>
            {devices.map((device) => (
              <option key={device.id} value={device.id}>
                {device.deviceAlias} — {device.imeiNumber}
              </option>
            ))}
          </select>

          <select
            value={formData.sensorName}
            onChange={(e) => {
              const selectedSensor = SENSOR_OPTIONS.find(s => s.name === e.target.value);
              setFormData({ 
                ...formData, 
                sensorName: e.target.value,
                sensorType: selectedSensor?.type || ""
              });
            }}
            style={inputStyle}
            required
          >
            <option value="">Select Sensor</option>
            {SENSOR_OPTIONS.map((sensor) => (
              <option key={sensor.name} value={sensor.name}>
                {sensor.name}
              </option>
            ))}
          </select>

          <select
            value={formData.operator}
            onChange={(e) => setFormData({ ...formData, operator: e.target.value })}
            style={inputStyle}
            required
          >
            <option value="">Select Operator</option>
            {operators.map((op) => (
              <option key={op.value} value={op.value}>
                {op.label}
              </option>
            ))}
          </select>

          <select
            value={formData.periodicity}
            onChange={(e) => setFormData({ ...formData, periodicity: e.target.value })}
            style={inputStyle}
            required
          >
            <option value="">Select Periodicity</option>
            {periodicities.map((period) => (
              <option key={period.value} value={period.value}>
                {period.label}
              </option>
            ))}
          </select>

          <input
            type="number"
            placeholder="Trigger Value"
            value={formData.triggerValue}
            onChange={(e) => setFormData({ ...formData, triggerValue: e.target.value })}
            style={inputStyle}
            required
          />

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "20px",
            }}
          >
            <label style={{ fontSize: "1rem", color: "#4a5568" }}>
              Repeat Alert Notification
            </label>
            <input
              type="checkbox"
              checked={formData.repeatNotification}
              onChange={(e) =>
                setFormData({ ...formData, repeatNotification: e.target.checked })
              }
              style={{ width: "20px", height: "20px", cursor: "pointer" }}
            />
          </div>

          <input
            type="email"
            placeholder="Email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            style={inputStyle}
            required
          />

          <input
            type="tel"
            placeholder="Phone Number (Optional)"
            value={formData.phoneNumber}
            onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
            style={inputStyle}
          />

          <button
            type="submit"
            disabled={submitting}
            style={{
              width: "100%",
              padding: "14px",
              background: submitting 
                ? "#94a3b8" 
                : "linear-gradient(135deg, #0891b2 0%, #0e7490 100%)",
              color: "white",
              border: "none",
              borderRadius: "12px",
              fontSize: "1.1rem",
              fontWeight: "600",
              cursor: submitting ? "not-allowed" : "pointer",
              marginTop: "20px",
              transition: "all 0.3s ease",
            }}
            onMouseEnter={(e) => {
              if (!submitting) {
                e.currentTarget.style.transform = "translateY(-2px)";
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
            }}
          >
            {submitting ? "Saving..." : (alertData ? "Update Alert" : "Create Alert")}
          </button>
        </form>
      </div>
    </div>
  );
};

// Styles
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
  textAlign: "center" as const,
  color: "#1a202c",
};

const actionButtonStyle = {
  background: "none",
  border: "none",
  fontSize: "1.2rem",
  cursor: "pointer",
  padding: "8px",
  borderRadius: "8px",
  transition: "all 0.2s ease",
};

const inputStyle = {
  width: "100%",
  padding: "12px 16px",
  borderRadius: "10px",
  border: "2px solid #e2e8f0",
  marginBottom: "16px",
  fontSize: "1rem",
  outline: "none",
  transition: "all 0.3s ease",
};

// Add keyframe animations
if (typeof document !== "undefined") {
  const style = document.createElement("style");
  style.textContent = `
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
      from { opacity: 0; }
      to { opacity: 1; }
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
  `;
  document.head.appendChild(style);
}