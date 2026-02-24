import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";

const corsHeaders = {
  "Access-Control-Allow-Origin": "http://localhost:3000",
  "Access-Control-Allow-Credentials": "true",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

// Organization-level roles
const orgRoles: UserRole[] = [
  UserRole.SUB_ADMIN,
  UserRole.ORGANIZATION,
  UserRole.ROLE_SUB_ADMIN_ORG,
  UserRole.ROLE_CUSTOM_ORGANIZATION,
  UserRole.TEST_SUB_ADMIN_CUSTOM,
];

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders });
}

/* ================= GET ================= */
export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401, headers: corsHeaders }
      );
    }

    console.log("📋 [GET Consumption Alerts] User:", user.email, "Role:", user.role);

    const where: any = {};

    // RBAC: Filter alerts based on user role
    if (user.role === UserRole.SUPER_ADMIN) {
      console.log("✅ Super Admin - fetching all alerts");
    } else if (orgRoles.includes(user.role)) {
      where.organizationId = user.organizationId;
      console.log("✅ Organization role - filtering by organizationId:", user.organizationId);
    } else if (user.role === UserRole.VENDOR) {
      where.vendorId = user.vendorId;
      console.log("✅ Vendor role - filtering by vendorId:", user.vendorId);
    } else if (user.role === UserRole.END_USER) {
      where.deviceProvision = { userId: user.id };
      console.log("✅ End User role - filtering by userId:", user.id);
    }

    const alerts = await prisma.consumptionAlert.findMany({
      where,
      include: {
        deviceProvision: {
          select: {
            deviceName: true,
            deviceAlias: true,
            imeiNumber: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Format alerts with device details included
    const formattedAlerts = alerts.map((alert) => ({
      id: alert.id,
      alertName: alert.alertName,
      deviceProvisionId: alert.deviceProvisionId,
      deviceName: alert.deviceProvision?.deviceName || "Unknown",
      deviceAlias: alert.deviceProvision?.deviceAlias || "N/A",
      imeiNumber: alert.deviceProvision?.imeiNumber || "N/A",
      sensorName: alert.sensorName,
      sensorType: alert.sensorType,
      operator: alert.operator,
      periodicity: alert.periodicity,
      triggerValue: alert.triggerValue,
      repeatNotification: alert.repeatNotification,
      email: alert.email,
      phoneNumber: alert.phoneNumber,
      alertStatus: alert.alertStatus,
      emailStatus: alert.emailStatus,
      createdAt: alert.createdAt,
      updatedAt: alert.updatedAt,
    }));

    console.log(`✅ Found ${formattedAlerts.length} consumption alerts`);

    return NextResponse.json(
      { success: true, alerts: formattedAlerts },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("❌ GET consumption alerts error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch alerts",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500, headers: corsHeaders }
    );
  }
}

/* ================= POST ================= */
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401, headers: corsHeaders }
      );
    }

    console.log("➕ [POST Consumption Alert] User:", user.email, "Role:", user.role);

    const body = await req.json();
    const {
      alertName,
      deviceProvisionId,
      sensorName,
      sensorType,
      operator,
      periodicity,
      triggerValue,
      repeatNotification,
      email,
      phoneNumber,
    } = body;

    console.log("📦 Request body:", body);

    // Validation
    if (
      !alertName ||
      !deviceProvisionId ||
      !sensorName ||
      !sensorType ||
      !operator ||
      !periodicity ||
      triggerValue === undefined ||
      !email
    ) {
      console.log("❌ Missing required fields");
      return NextResponse.json(
        { success: false, message: "Missing required fields" },
        { status: 400, headers: corsHeaders }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { success: false, message: "Invalid email format" },
        { status: 400, headers: corsHeaders }
      );
    }

    // Validate operator
    const validOperators = [">", ">=", "<", "<=", "==", "!="];
    if (!validOperators.includes(operator)) {
      return NextResponse.json(
        { success: false, message: "Invalid operator" },
        { status: 400, headers: corsHeaders }
      );
    }

    // Validate periodicity
    const validPeriodicities = ["MONTHLY", "DAILY"];
    if (!validPeriodicities.includes(periodicity)) {
      return NextResponse.json(
        { success: false, message: "Invalid periodicity" },
        { status: 400, headers: corsHeaders }
      );
    }

    // Check if device exists
    const device = await prisma.deviceProvision.findUnique({
      where: { id: Number(deviceProvisionId) },
    });

    if (!device) {
      console.log("❌ Device not found:", deviceProvisionId);
      return NextResponse.json(
        { success: false, message: "Device not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    console.log("✅ Device found:", device.deviceAlias, "IMEI:", device.imeiNumber);

    // RBAC: Check if user has permission to create alert for this device
    let allowed = false;

    if (user.role === UserRole.SUPER_ADMIN) {
      allowed = true;
      console.log("✅ Super Admin - allowed");
    } else if (user.role === UserRole.VENDOR) {
      allowed = device.vendorId === user.vendorId;
      console.log(
        `${allowed ? "✅" : "❌"} Vendor - device.vendorId: ${device.vendorId}, user.vendorId: ${user.vendorId}`
      );
    } else if (user.role === UserRole.END_USER) {
      allowed = device.userId === user.id;
      console.log(
        `${allowed ? "✅" : "❌"} End User - device.userId: ${device.userId}, user.id: ${user.id}`
      );
    } else if (orgRoles.includes(user.role)) {
      allowed = device.organizationId === user.organizationId;
      console.log(
        `${allowed ? "✅" : "❌"} Organization - device.orgId: ${device.organizationId}, user.orgId: ${user.organizationId}`
      );
    }

    if (!allowed) {
      console.log("❌ Permission denied for user:", user.email);
      return NextResponse.json(
        {
          success: false,
          message: "Permission denied: You can only create alerts for your own devices",
        },
        { status: 403, headers: corsHeaders }
      );
    }

    // Create alert with device details included in response
    const alert = await prisma.consumptionAlert.create({
      data: {
        alertName: alertName.trim(),
        deviceProvisionId: Number(deviceProvisionId),
        sensorName: sensorName.trim(),
        sensorType: sensorType.trim(),
        operator,
        periodicity,
        triggerValue: Number(triggerValue),
        repeatNotification: !!repeatNotification,
        email: email.trim(),
        phoneNumber: phoneNumber?.trim() || null,
        alertStatus: true,
        emailStatus: true,
        createdById: user.id,
        organizationId: device.organizationId,
        vendorId: device.vendorId,
      },
      include: {
        deviceProvision: {
          select: {
            deviceName: true,
            deviceAlias: true,
            imeiNumber: true,
          },
        },
      },
    });

    console.log("✅ Consumption alert created successfully:", alert.id);

    // Format response with device details
    const formattedAlert = {
      id: alert.id,
      alertName: alert.alertName,
      deviceProvisionId: alert.deviceProvisionId,
      deviceName: alert.deviceProvision.deviceName,
      deviceAlias: alert.deviceProvision.deviceAlias,
      imeiNumber: alert.deviceProvision.imeiNumber,
      sensorName: alert.sensorName,
      sensorType: alert.sensorType,
      operator: alert.operator,
      periodicity: alert.periodicity,
      triggerValue: alert.triggerValue,
      repeatNotification: alert.repeatNotification,
      email: alert.email,
      phoneNumber: alert.phoneNumber,
      alertStatus: alert.alertStatus,
      emailStatus: alert.emailStatus,
      createdAt: alert.createdAt,
      updatedAt: alert.updatedAt,
    };

    return NextResponse.json(
      { success: true, alert: formattedAlert, message: "Alert created successfully" },
      { status: 201, headers: corsHeaders }
    );
  } catch (error) {
    console.error("❌ POST consumption alert error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to create alert",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500, headers: corsHeaders }
    );
  }
}