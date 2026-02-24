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

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders });
}

/* ================= RBAC ================= */
async function canAccessAlert(user: any, alertId: number) {
  const alert = await prisma.consumptionAlert.findUnique({
    where: { id: alertId },
    include: {
      deviceProvision: {
        select: {
          organizationId: true,
          vendorId: true,
          userId: true,
          deviceName: true,
          deviceAlias: true,
        },
      },
    },
  });

  if (!alert) return { allowed: false, alert: null };

  let allowed = false;

  if (user.role === UserRole.SUPER_ADMIN) {
    allowed = true;
  } else if (
    [
      UserRole.SUB_ADMIN,
      UserRole.ORGANIZATION,
      UserRole.ROLE_SUB_ADMIN_ORG,
      UserRole.ROLE_CUSTOM_ORGANIZATION,
      UserRole.TEST_SUB_ADMIN_CUSTOM,
    ].includes(user.role)
  ) {
    allowed = alert.deviceProvision.organizationId === user.organizationId;
  } else if (user.role === UserRole.VENDOR) {
    allowed = alert.deviceProvision.vendorId === user.vendorId;
  } else if (user.role === UserRole.END_USER) {
    allowed = alert.deviceProvision.userId === user.id;
  }

  return { allowed, alert };
}

/* ================= GET ================= */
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

    const { id } = await params;
    const alertId = Number(id);

    console.log('📊 [GET Consumption Alert] ID:', alertId, 'User:', user.email);

    if (!alertId || isNaN(alertId)) {
      return NextResponse.json(
        { success: false, message: "Invalid alert ID" },
        { status: 400, headers: corsHeaders }
      );
    }

    const { allowed, alert } = await canAccessAlert(user, alertId);

    if (!alert) {
      return NextResponse.json(
        { success: false, message: "Alert not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    if (!allowed) {
      console.log('❌ Permission denied for user:', user.email);
      return NextResponse.json(
        { success: false, message: "Permission denied" },
        { status: 403, headers: corsHeaders }
      );
    }

    console.log('✅ Alert fetched successfully:', alertId);
    return NextResponse.json(
      { success: true, alert },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error('❌ GET alert error:', error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
}

/* ================= PATCH ================= */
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

    const { id } = await params;
    const alertId = Number(id);

    console.log('📝 [PATCH Consumption Alert] ID:', alertId, 'User:', user.email);

    if (!alertId || isNaN(alertId)) {
      return NextResponse.json(
        { success: false, message: "Invalid alert ID" },
        { status: 400, headers: corsHeaders }
      );
    }

    const { allowed, alert } = await canAccessAlert(user, alertId);
    
    if (!alert) {
      return NextResponse.json(
        { success: false, message: "Alert not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    if (!allowed) {
      console.log('❌ Permission denied for user:', user.email);
      return NextResponse.json(
        { success: false, message: "Permission denied" },
        { status: 403, headers: corsHeaders }
      );
    }

    let body: any = {};
    try {
      body = await req.json();
    } catch (e) {
      console.warn('⚠️ No body provided');
    }

    console.log('📦 Update data received:', body);

    const updateData: any = {};

    // Allow updating these fields
    if (typeof body.alertStatus === "boolean") {
      updateData.alertStatus = body.alertStatus;
    }

    if (typeof body.emailStatus === "boolean") {
      updateData.emailStatus = body.emailStatus;
    }

    if (typeof body.alertName === "string") {
      updateData.alertName = body.alertName.trim();
    }

    if (typeof body.sensorName === "string") {
      updateData.sensorName = body.sensorName.trim();
    }

    if (typeof body.sensorType === "string") {
      updateData.sensorType = body.sensorType.trim();
    }

    if (typeof body.operator === "string") {
      const validOperators = [">", ">=", "<", "<=", "==", "!="];
      if (validOperators.includes(body.operator)) {
        updateData.operator = body.operator;
      }
    }

    if (typeof body.periodicity === "string") {
      const validPeriodicities = ["MONTHLY", "DAILY"];
      if (validPeriodicities.includes(body.periodicity)) {
        updateData.periodicity = body.periodicity;
      }
    }

    if (typeof body.triggerValue === "number" || typeof body.triggerValue === "string") {
      updateData.triggerValue = Number(body.triggerValue);
    }

    if (typeof body.repeatNotification === "boolean") {
      updateData.repeatNotification = body.repeatNotification;
    }

    if (typeof body.email === "string") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (emailRegex.test(body.email)) {
        updateData.email = body.email.trim();
      }
    }

    if (typeof body.phoneNumber === "string") {
      updateData.phoneNumber = body.phoneNumber.trim();
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, message: "No valid fields to update" },
        { status: 400, headers: corsHeaders }
      );
    }

    console.log('💾 Updating alert with:', updateData);

    const updated = await prisma.consumptionAlert.update({
      where: { id: alertId },
      data: updateData,
    });

    console.log('✅ Alert updated successfully:', alertId);

    return NextResponse.json(
      { success: true, alert: updated, message: "Alert updated successfully" },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error('❌ PATCH alert error:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: "Failed to update alert",
        error: error instanceof Error ? error.message : "Unknown error"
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

    const { id } = await params;
    const alertId = Number(id);

    console.log('🗑️ [DELETE Consumption Alert] ID:', alertId, 'User:', user.email);

    if (!alertId || isNaN(alertId)) {
      return NextResponse.json(
        { success: false, message: "Invalid alert ID" },
        { status: 400, headers: corsHeaders }
      );
    }

    const { allowed, alert } = await canAccessAlert(user, alertId);
    
    if (!alert) {
      return NextResponse.json(
        { success: false, message: "Alert not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    if (!allowed) {
      console.log('❌ Permission denied for user:', user.email);
      return NextResponse.json(
        { success: false, message: "Permission denied" },
        { status: 403, headers: corsHeaders }
      );
    }

    await prisma.consumptionAlert.delete({ where: { id: alertId } });

    console.log('✅ Alert deleted successfully:', alertId);

    return NextResponse.json(
      { success: true, message: "Alert deleted successfully" },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error('❌ DELETE alert error:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: "Failed to delete alert",
        error: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500, headers: corsHeaders }
    );
  }
}