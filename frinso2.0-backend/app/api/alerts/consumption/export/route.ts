import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// GET - Export all consumption alerts as CSV
export async function GET(req: NextRequest) {
  try {
    const alerts = await prisma.consumptionAlert.findMany({
      include: {
        deviceProvision: {
          select: {
            deviceName: true,
            deviceAlias: true,
            imeiNumber: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Generate CSV
    const headers = [
      "Alert ID",
      "Alert Name",
      "Device Name",
      "Device Alias",
      "IMEI Number",
      "Sensor Name",
      "Sensor Type",
      "Operator",
      "Periodicity",
      "Trigger Value",
      "Repeat Notification",
      "Email",
      "Phone Number",
      "Alert Status",
      "Email Status",
      "Created At",
      "Updated At",
    ];

    const rows = alerts.map((alert) => [
      alert.id.toString(),
      alert.alertName,
      alert.deviceProvision.deviceName,
      alert.deviceProvision.deviceAlias,
      alert.deviceProvision.imeiNumber,
      alert.sensorName,
      alert.sensorType,
      alert.operator,
      alert.periodicity,
      alert.triggerValue.toString(),
      alert.repeatNotification ? "Yes" : "No",
      alert.email,
      alert.phoneNumber || "N/A",
      alert.alertStatus ? "Active" : "Inactive",
      alert.emailStatus ? "Enabled" : "Disabled",
      new Date(alert.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      new Date(alert.updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) =>
        row.map((cell) => `"${cell.toString().replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="consumption-alerts-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  } catch (error) {
    console.error("Error exporting alerts:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to export alerts",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}