import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";

const corsHeaders = {
  "Access-Control-Allow-Origin": "http://localhost:3000",
  "Access-Control-Allow-Credentials": "true",
  "Access-Control-Allow-Methods": "GET,PATCH,DELETE,OPTIONS",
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

// Helper function to check user permission for an alert
async function checkAlertPermission(
  user: any,
  alert: any
): Promise<{ allowed: boolean; message?: string }> {
  if (user.role === UserRole.SUPER_ADMIN) {
    return { allowed: true };
  }

  // Get the device to check ownership
  const device = await prisma.deviceProvision.findUnique({
    where: { id: alert.deviceProvisionId },
  });

  if (!device) {
    return { allowed: false, message: "Associated device not found" };
  }

  if (user.role === UserRole.VENDOR) {
    if (device.vendorId !== user.vendorId) {
      return { allowed: false, message: "You can only manage alerts for your own devices" };
    }
    return { allowed: true };
  }

  if (user.role === UserRole.END_USER) {
    if (device.userId !== user.id) {
      return { allowed: false, message: "You can only manage alerts for your own devices" };
    }
    return { allowed: true };
  }

  if (orgRoles.includes(user.role)) {
    if (device.organizationId !== user.organizationId) {
      return { allowed: false, message: "You can only manage alerts for your organization's devices" };
    }
    return { allowed: true };
  }

  return { allowed: false, message: "Permission denied" };
}

// Helper to extract and validate ID from params
async function getAlertId(params: Promise<{ id: string }>): Promise<number | null> {
  const { id } = await params;
  const alertId = parseInt(id, 10);
  return isNaN(alertId) ? null : alertId;
}

/* ================= GET (Single Alert) ================= */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401, headers: corsHeaders }
      );
    }

    const alertId = await getAlertId(params);

    if (alertId === null) {
      return NextResponse.json(
        { success: false, message: "Invalid alert ID" },
        { status: 400, headers: corsHeaders }
      );
    }

    const alert = await prisma.dailyKLDAlert.findUnique({
      where: { id: alertId },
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

    if (!alert) {
      return NextResponse.json(
        { success: false, message: "Alert not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    // Check permission
    const permission = await checkAlertPermission(user, alert);
    if (!permission.allowed) {
      return NextResponse.json(
        { success: false, message: permission.message },
        { status: 403, headers: corsHeaders }
      );
    }

    const formattedAlert = {
      id: alert.id,
      alertName: alert.alertName,
      deviceProvisionId: alert.deviceProvisionId,
      deviceName: alert.deviceProvision.deviceName,
      deviceAlias: alert.deviceProvision.deviceAlias,
      deviceProvision: {
        imeiNumber: alert.deviceProvision.imeiNumber,
      },
      sensorName: alert.sensorName,
      sensorType: alert.sensorType,
      operator: alert.operator,
      periodicity: alert.periodicity,
      triggerValue: alert.triggerValue,
      repeatNotification: alert.repeatNotification,
      email: alert.email,
      alertStatus: alert.alertStatus,
      emailStatus: alert.emailStatus,
      createdAt: alert.createdAt,
      updatedAt: alert.updatedAt,
    };

    return NextResponse.json(
      { success: true, alert: formattedAlert },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("❌ GET alert error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch alert",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500, headers: corsHeaders }
    );
  }
}

/* ================= PATCH (Update Alert) ================= */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401, headers: corsHeaders }
      );
    }

    const alertId = await getAlertId(params);

    if (alertId === null) {
      return NextResponse.json(
        { success: false, message: "Invalid alert ID" },
        { status: 400, headers: corsHeaders }
      );
    }

    console.log("✏️ [PATCH Daily KLD Alert] User:", user.email, "Role:", user.role, "AlertID:", alertId);

    // Check if alert exists
    const existingAlert = await prisma.dailyKLDAlert.findUnique({
      where: { id: alertId },
    });

    if (!existingAlert) {
      return NextResponse.json(
        { success: false, message: "Alert not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    // Check permission
    const permission = await checkAlertPermission(user, existingAlert);
    if (!permission.allowed) {
      console.log("❌ Permission denied:", permission.message);
      return NextResponse.json(
        { success: false, message: permission.message },
        { status: 403, headers: corsHeaders }
      );
    }

    const body = await req.json();
    console.log("📦 Update body:", body);

    const {
      alertName,
      sensorName,
      sensorType,
      operator,
      periodicity,
      triggerValue,
      repeatNotification,
      email,
      alertStatus,
      emailStatus,
    } = body;

    // Build update data object (only include fields that are provided)
    const updateData: any = {};

    if (alertName !== undefined) updateData.alertName = alertName.trim();
    if (sensorName !== undefined) updateData.sensorName = sensorName.trim();
    if (sensorType !== undefined) updateData.sensorType = sensorType.trim();
    if (operator !== undefined) {
      const validOperators = [">", ">=", "<", "<=", "==", "!="];
      if (!validOperators.includes(operator)) {
        return NextResponse.json(
          { success: false, message: "Invalid operator" },
          { status: 400, headers: corsHeaders }
        );
      }
      updateData.operator = operator;
    }
    if (periodicity !== undefined) {
      const validPeriodicities = ["MONTHLY", "WEEKLY", "DAILY"];
      if (!validPeriodicities.includes(periodicity)) {
        return NextResponse.json(
          { success: false, message: "Invalid periodicity" },
          { status: 400, headers: corsHeaders }
        );
      }
      updateData.periodicity = periodicity;
    }
    if (triggerValue !== undefined) updateData.triggerValue = Number(triggerValue);
    if (repeatNotification !== undefined) updateData.repeatNotification = !!repeatNotification;
    if (email !== undefined) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return NextResponse.json(
          { success: false, message: "Invalid email format" },
          { status: 400, headers: corsHeaders }
        );
      }
      updateData.email = email.trim();
    }
    if (alertStatus !== undefined) updateData.alertStatus = !!alertStatus;
    if (emailStatus !== undefined) updateData.emailStatus = !!emailStatus;

    // Update the alert
    const updatedAlert = await prisma.dailyKLDAlert.update({
      where: { id: alertId },
      data: updateData,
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

    console.log("✅ Alert updated successfully:", updatedAlert.id);

    const formattedAlert = {
      id: updatedAlert.id,
      alertName: updatedAlert.alertName,
      deviceProvisionId: updatedAlert.deviceProvisionId,
      deviceName: updatedAlert.deviceProvision.deviceName,
      deviceAlias: updatedAlert.deviceProvision.deviceAlias,
      deviceProvision: {
        imeiNumber: updatedAlert.deviceProvision.imeiNumber,
      },
      sensorName: updatedAlert.sensorName,
      sensorType: updatedAlert.sensorType,
      operator: updatedAlert.operator,
      periodicity: updatedAlert.periodicity,
      triggerValue: updatedAlert.triggerValue,
      repeatNotification: updatedAlert.repeatNotification,
      email: updatedAlert.email,
      alertStatus: updatedAlert.alertStatus,
      emailStatus: updatedAlert.emailStatus,
      createdAt: updatedAlert.createdAt,
      updatedAt: updatedAlert.updatedAt,
    };

    return NextResponse.json(
      { success: true, alert: formattedAlert, message: "Alert updated successfully" },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("❌ PATCH alert error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to update alert",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500, headers: corsHeaders }
    );
  }
}

/* ================= DELETE ================= */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401, headers: corsHeaders }
      );
    }

    const alertId = await getAlertId(params);

    if (alertId === null) {
      return NextResponse.json(
        { success: false, message: "Invalid alert ID" },
        { status: 400, headers: corsHeaders }
      );
    }

    console.log("🗑️ [DELETE Daily KLD Alert] User:", user.email, "Role:", user.role, "AlertID:", alertId);

    // Check if alert exists
    const existingAlert = await prisma.dailyKLDAlert.findUnique({
      where: { id: alertId },
    });

    if (!existingAlert) {
      return NextResponse.json(
        { success: false, message: "Alert not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    // Check permission
    const permission = await checkAlertPermission(user, existingAlert);
    if (!permission.allowed) {
      console.log("❌ Permission denied:", permission.message);
      return NextResponse.json(
        { success: false, message: permission.message },
        { status: 403, headers: corsHeaders }
      );
    }

    // Delete the alert
    await prisma.dailyKLDAlert.delete({
      where: { id: alertId },
    });

    console.log("✅ Alert deleted successfully:", alertId);

    return NextResponse.json(
      { success: true, message: "Alert deleted successfully" },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("❌ DELETE alert error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete alert",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500, headers: corsHeaders }
    );
  }
}