"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface ReportCard {
  id: string;
  title: string;
  icon: string;
  bgColor: string;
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
}

const reportCards: ReportCard[] = [
  {
    id: "meter-reading",
    title: "Meter Reading",
    icon: "📊",
    bgColor: "bg-purple-50",
    route: "/home/Report/meter-reading",
  },
  {
    id: "consumption-summary",
    title: "Consumption Summary",
    icon: "📈",
    bgColor: "bg-yellow-50",
    route: "/home/Report/consumption-summary",
  },
  {
    id: "consumption-summary-2",
    title: "Consumption Summary 2",
    icon: "📉",
    bgColor: "bg-yellow-50",
    route: "/home/Report/consumption-summary-2",
  },
  {
    id: "statistics-summary",
    title: "Statistics Summary",
    icon: "📊",
    bgColor: "bg-yellow-50",
    route: "/home/Report/statistics-summary",
  },
  {
    id: "all-device-stats",
    title: "All Device Stats",
    icon: "📊",
    bgColor: "bg-yellow-50",
    route: "/home/Report/all-device-stats",
  },
];

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<"generate" | "schedule">("generate");
  const router = useRouter();

  const handleCardClick = (route: string) => {
    router.push(route);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f7fafc", padding: "40px 20px" }}>
      <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
        {/* Tab Buttons */}
        <div style={{ display: "flex", gap: "0", marginBottom: "30px" }}>
          <button
            onClick={() => setActiveTab("generate")}
            style={{
              padding: "12px 32px",
              background: activeTab === "generate" ? "#0891b2" : "white",
              color: activeTab === "generate" ? "white" : "#0891b2",
              borderTop: activeTab === "generate" ? "none" : "2px solid #0891b2",
              borderRight: activeTab === "generate" ? "none" : "2px solid #0891b2",
              borderBottom: activeTab === "generate" ? "none" : "2px solid #0891b2",
              borderLeft: activeTab === "generate" ? "none" : "2px solid #0891b2",
              borderRadius: "8px 0 0 8px",
              fontWeight: "600",
              fontSize: "1rem",
              cursor: "pointer",
              transition: "all 0.3s ease",
            }}
          >
            Generate Report
          </button>
          <button
            onClick={() => setActiveTab("schedule")}
            style={{
              padding: "12px 32px",
              background: activeTab === "schedule" ? "#0891b2" : "white",
              color: activeTab === "schedule" ? "white" : "#0891b2",
              borderTop: activeTab === "schedule" ? "none" : "2px solid #0891b2",
              borderRight: activeTab === "schedule" ? "none" : "2px solid #0891b2",
              borderBottom: activeTab === "schedule" ? "none" : "2px solid #0891b2",
              borderLeft: activeTab === "schedule" ? "none" : "none",
              borderRadius: "0 8px 8px 0",
              fontWeight: "600",
              fontSize: "1rem",
              cursor: "pointer",
              transition: "all 0.3s ease",
            }}
          >
            Schedule Report List
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "generate" ? (
          <GenerateReportTab cards={reportCards} onCardClick={handleCardClick} />
        ) : (
          <ScheduleReportListTab />
        )}
      </div>
    </div>
  );
}

// Generate Report Tab Component
const GenerateReportTab = ({
  cards,
  onCardClick,
}: {
  cards: ReportCard[];
  onCardClick: (route: string) => void;
}) => {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
        gap: "20px",
      }}
    >
      {cards.map((card) => (
        <div
          key={card.id}
          onClick={() => onCardClick(card.route)}
          style={{
            background: "white",
            borderRadius: "16px",
            padding: "30px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
            cursor: "pointer",
            transition: "all 0.3s ease",
            borderTop: "2px solid transparent",
            borderRight: "2px solid transparent",
            borderBottom: "2px solid transparent",
            borderLeft: "2px solid transparent",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-8px)";
            e.currentTarget.style.boxShadow = "0 12px 24px rgba(0,0,0,0.15)";
            e.currentTarget.style.borderTop = "2px solid #0891b2";
            e.currentTarget.style.borderRight = "2px solid #0891b2";
            e.currentTarget.style.borderBottom = "2px solid #0891b2";
            e.currentTarget.style.borderLeft = "2px solid #0891b2";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.08)";
            e.currentTarget.style.borderTop = "2px solid transparent";
            e.currentTarget.style.borderRight = "2px solid transparent";
            e.currentTarget.style.borderBottom = "2px solid transparent";
            e.currentTarget.style.borderLeft = "2px solid transparent";
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <h3
              style={{
                fontSize: "1.25rem",
                fontWeight: "600",
                color: "#1a202c",
                margin: 0,
              }}
            >
              {card.title}
            </h3>
            <div
              style={{
                width: "60px",
                height: "60px",
                borderRadius: "12px",
                background: card.bgColor,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "2rem",
              }}
            >
              {card.icon}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// Schedule Report List Tab Component
const ScheduleReportListTab = () => {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    fetchSchedules();
  }, []);

  const fetchSchedules = async () => {
    try {
      setLoading(true);
      const res = await fetch('http://localhost:3000/api/report');
      const data = await res.json();
      setSchedules(data.schedules || []);
    } catch (error) {
      console.error('Failed to fetch schedules:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (id: number, currentStatus: boolean) => {
    try {
      const res = await fetch('http://localhost:3000/api/report', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isActive: !currentStatus }),
      });

      if (res.ok) {
        fetchSchedules(); // Refresh list
      }
    } catch (error) {
      console.error('Failed to toggle status:', error);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this schedule?')) return;

    try {
      const res = await fetch(`http://localhost:3000/api/report?id=${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        fetchSchedules(); // Refresh list
      }
    } catch (error) {
      console.error('Failed to delete schedule:', error);
    }
  };

  // Pagination
  const totalPages = Math.ceil(schedules.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedSchedules = schedules.slice(startIndex, endIndex);

  return (
    <div
      style={{
        background: "white",
        borderRadius: "16px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
        overflow: "hidden",
      }}
    >
      {/* Table */}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f8f9fa", borderBottom: "2px solid #e2e8f0" }}>
              <th style={tableHeaderStyle}>S.NO</th>
              <th style={tableHeaderStyle}>Report Type</th>
              <th style={tableHeaderStyle}>Report Format</th>
              <th style={tableHeaderStyle}>Report Day</th>
              <th style={tableHeaderStyle}>Received Time</th>
              <th style={tableHeaderStyle}>Email</th>
              <th style={tableHeaderStyle}>Last Sent</th>
              <th style={tableHeaderStyle}>Status</th>
              <th style={tableHeaderStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={9}
                  style={{
                    textAlign: "center",
                    padding: "60px 20px",
                    color: "#718096",
                    fontSize: "1rem",
                  }}
                >
                  Loading...
                </td>
              </tr>
            ) : paginatedSchedules.length > 0 ? (
              paginatedSchedules.map((schedule, index) => (
                <tr
                  key={schedule.id}
                  style={{
                    borderBottom: "1px solid #e2e8f0",
                    transition: "background-color 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "#f7fafc";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "white";
                  }}
                >
                  <td style={tableCellStyle}>{startIndex + index + 1}</td>
                  <td style={tableCellStyle}>{schedule.reportType}</td>
                  <td style={tableCellStyle}>
                    <span
                      style={{
                        padding: "4px 12px",
                        borderRadius: "12px",
                        background: schedule.reportFormat === "Excel" ? "#dcfce7" : "#fee2e2",
                        color: schedule.reportFormat === "Excel" ? "#166534" : "#991b1b",
                        fontSize: "0.75rem",
                        fontWeight: "600",
                      }}
                    >
                      {schedule.reportFormat}
                    </span>
                  </td>
                  <td style={tableCellStyle}>{schedule.reportDay}</td>
                  <td style={tableCellStyle}>{schedule.reportTime}</td>
                  <td style={tableCellStyle}>{schedule.email}</td>
                  <td style={tableCellStyle}>
                    {schedule.lastSent
                      ? new Date(schedule.lastSent).toLocaleString()
                      : "Not sent yet"}
                  </td>
                  <td style={tableCellStyle}>
                    <span
                      style={{
                        padding: "4px 12px",
                        borderRadius: "12px",
                        background: schedule.isActive ? "#dcfce7" : "#fee2e2",
                        color: schedule.isActive ? "#166534" : "#991b1b",
                        fontSize: "0.75rem",
                        fontWeight: "600",
                      }}
                    >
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
                          fontSize: "0.75rem",
                          fontWeight: "600",
                        }}
                      >
                        {schedule.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        onClick={() => handleDelete(schedule.id)}
                        style={{
                          padding: "6px 12px",
                          background: "#fee2e2",
                          color: "#991b1b",
                          border: "none",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "0.75rem",
                          fontWeight: "600",
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={9}
                  style={{
                    textAlign: "center",
                    padding: "60px 20px",
                    color: "#718096",
                    fontSize: "1rem",
                  }}
                >
                  No scheduled reports found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px",
          borderTop: "1px solid #e2e8f0",
          gap: "20px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ color: "#4a5568", fontSize: "0.9rem" }}>Items per page</span>
          <select
            value={itemsPerPage}
            onChange={(e) => {
              setItemsPerPage(Number(e.target.value));
              setCurrentPage(1);
            }}
            style={{
              padding: "6px 12px",
              border: "1px solid #e2e8f0",
              borderRadius: "6px",
              fontSize: "0.9rem",
              outline: "none",
              cursor: "pointer",
            }}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>

        <span style={{ color: "#718096", fontSize: "0.9rem" }}>
          {startIndex + 1}–{Math.min(endIndex, schedules.length)} of {schedules.length}
        </span>

        <div style={{ display: "flex", gap: "8px" }}>
          <PaginationButton
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(1)}
          >
            ⏮
          </PaginationButton>
          <PaginationButton
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(currentPage - 1)}
          >
            ◀
          </PaginationButton>
          <PaginationButton
            disabled={currentPage === totalPages || totalPages === 0}
            onClick={() => setCurrentPage(currentPage + 1)}
          >
            ▶
          </PaginationButton>
          <PaginationButton
            disabled={currentPage === totalPages || totalPages === 0}
            onClick={() => setCurrentPage(totalPages)}
          >
            ⏭
          </PaginationButton>
        </div>
      </div>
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
      padding: "8px 12px",
      border: "1px solid #e2e8f0",
      borderRadius: "6px",
      background: disabled ? "#f7fafc" : "white",
      color: disabled ? "#cbd5e0" : "#4a5568",
      cursor: disabled ? "not-allowed" : "pointer",
      fontSize: "0.9rem",
      transition: "all 0.2s ease",
    }}
  >
    {children}
  </button>
);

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
  fontSize: "0.875rem",
  color: "#2d3748",
};