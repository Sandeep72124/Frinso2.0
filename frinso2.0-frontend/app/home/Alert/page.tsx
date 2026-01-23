"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

export default function AlertsPage() {
  const router = useRouter();
  const [alertCounts, setAlertCounts] = useState({
    realTime: 0,
    consumption: 0,
    dailyKLD: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlertCounts();
  }, []);

  const fetchAlertCounts = async () => {
    try {
      // Fetch Real-Time Alerts
      const realTimeRes = await fetch("http://localhost:3000/api/alerts/real-time");
      const realTimeData = await realTimeRes.json();

      // Fetch Consumption Alerts
      const consumptionRes = await fetch("http://localhost:3000/api/alerts/consumption");
      const consumptionData = await consumptionRes.json();

      // Fetch Daily KLD Alerts
      const dailyKLDRes = await fetch("http://localhost:3000/api/alerts/daily-kld");
      const dailyKLDData = await dailyKLDRes.json();

      setAlertCounts({
        realTime: realTimeData.alerts?.length || 0,
        consumption: consumptionData.alerts?.length || 0,
        dailyKLD: dailyKLDData.alerts?.length || 0,
      });
    } catch (error) {
      console.error("Error fetching alert counts:", error);
    } finally {
      setLoading(false);
    }
  };

  const alertCards = [
    {
      id: 1,
      title: "Real-Time Alert",
      icon: "🚀",
      gradient: "from-purple-400 to-blue-500",
      route: "/home/Alert/real-time",
      count: alertCounts.realTime,
    },
    {
      id: 2,
      title: "Consumption Alert",
      icon: "📊",
      gradient: "from-yellow-400 to-orange-500",
      route: "/home/Alert/consumption",
      count: alertCounts.consumption,
    },
    {
      id: 3,
      title: "Daily KLD Alert",
      icon: "📅",
      gradient: "from-yellow-300 to-yellow-500",
      route: "/home/Alert/daily-kld",
      count: alertCounts.dailyKLD,
    },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        padding: "40px 20px",
      }}
    >
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <h1
          style={{
            fontSize: "2.5rem",
            fontWeight: "bold",
            color: "white",
            marginBottom: "40px",
            textAlign: "center",
          }}
        >
          Alert Management
        </h1>

        {loading ? (
          <div
            style={{
              textAlign: "center",
              color: "white",
              fontSize: "1.2rem",
              padding: "50px",
            }}
          >
            Loading alerts...
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "30px",
              padding: "20px",
            }}
          >
            {alertCards.map((card) => (
              <div
                key={card.id}
                onClick={() => router.push(card.route)}
                style={{
                  background: "white",
                  borderRadius: "20px",
                  padding: "30px",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
                  cursor: "pointer",
                  transition: "all 0.3s ease",
                  position: "relative",
                  overflow: "hidden",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-10px)";
                  e.currentTarget.style.boxShadow =
                    "0 15px 40px rgba(0,0,0,0.3)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow =
                    "0 10px 30px rgba(0,0,0,0.2)";
                }}
              >
                {/* Background Circle Decoration */}
                <div
                  style={{
                    position: "absolute",
                    top: "-50px",
                    right: "-50px",
                    width: "150px",
                    height: "150px",
                    background: `linear-gradient(135deg, ${card.gradient})`,
                    borderRadius: "50%",
                    opacity: "0.1",
                  }}
                />

                {/* Alert Count Badge */}
                {card.count > 0 && (
                  <div
                    style={{
                      position: "absolute",
                      top: "20px",
                      right: "20px",
                      background: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
                      color: "white",
                      borderRadius: "50%",
                      width: "50px",
                      height: "50px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: "bold",
                      fontSize: "1.2rem",
                      boxShadow: "0 4px 15px rgba(239, 68, 68, 0.4)",
                      animation: "pulse 2s infinite",
                    }}
                  >
                    {card.count}
                  </div>
                )}

                {/* Icon */}
                <div
                  style={{
                    width: "80px",
                    height: "80px",
                    borderRadius: "20px",
                    background: `linear-gradient(135deg, ${card.gradient})`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "2.5rem",
                    marginBottom: "20px",
                    boxShadow: "0 5px 15px rgba(0,0,0,0.2)",
                  }}
                >
                  {card.icon}
                </div>

                {/* Title */}
                <h2
                  style={{
                    fontSize: "1.5rem",
                    fontWeight: "bold",
                    color: "#1a202c",
                    marginBottom: "10px",
                  }}
                >
                  {card.title}
                </h2>

                {/* Description with Count */}
                <p
                  style={{
                    color: "#718096",
                    fontSize: "0.95rem",
                    marginBottom: "10px",
                  }}
                >
                  {card.count > 0
                    ? `${card.count} active alert${card.count > 1 ? "s" : ""}`
                    : "No active alerts"}
                </p>

                {/* Status Indicator */}
                {card.count > 0 && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      marginBottom: "15px",
                    }}
                  >
                    <div
                      style={{
                        width: "10px",
                        height: "10px",
                        borderRadius: "50%",
                        background: "#ef4444",
                        animation: "blink 1.5s infinite",
                      }}
                    />
                    <span
                      style={{
                        color: "#ef4444",
                        fontSize: "0.85rem",
                        fontWeight: "600",
                      }}
                    >
                      Alerts Active
                    </span>
                  </div>
                )}

                {/* View Button */}
                <div
                  style={{
                    marginTop: "20px",
                    padding: "10px 20px",
                    background: `linear-gradient(135deg, ${card.gradient})`,
                    borderRadius: "10px",
                    color: "white",
                    fontWeight: "600",
                    textAlign: "center",
                    fontSize: "0.9rem",
                  }}
                >
                  View Alerts →
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Animations */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.1);
            opacity: 0.9;
          }
        }

        @keyframes blink {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.3;
          }
        }
      `}</style>
    </div>
  );
}