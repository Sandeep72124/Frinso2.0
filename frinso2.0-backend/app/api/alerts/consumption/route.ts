import { NextRequest, NextResponse } from "next/server";
import { PrismaClient, UserRole } from "@prisma/client";
import { requirePermission } from "@/lib/rbac/guard";
import { alertOwnershipWhere } from "@/lib/rbac/alertOwnership";

const prisma = new PrismaClient();

/* ===========================
   Helper: Get Auth User
=========================== */
function getAuthUser(req: NextRequest) {
  const user = (req as any).user;

  if (!user) {
    throw new Error("UNAUTHORIZED");
  }

  return {
    id: user.id,
    role: user.role as UserRole,
    organizationId: user.organizationId ?? null,
    vendorId: user.vendorId ?? null,
  };
}

/* ===========================
   Helper: Device Ownership Where
=========================== */
function deviceOwnershipWhere(user: ReturnType<typeof getAuthUser>) {
  if (["SUPER_ADMIN", "ADMIN", "SUB_ADMIN"].includes(user.role)) {
    return {};
  }

  if (user.role === "ORGANIZATION") {
    return { organizationId: user.organizationId };
  }

  if (user.role === "VENDOR") {
    return { vendorId: user.vendorId };
  }

  if (user.role === "END_USER") {
    return {userId: user.id };
  }

  return { userId: user.id };
}

/* ===========================
   GET – Fetch Consumption Alerts
=========================== */
export async function GET(req: NextRequest) {
  try {
    const user = getAuthUser(req);

    requirePermission(user.role, ["alerts.view"]);

    const alerts = await prisma.consumptionAlert.findMany({
      where: alertOwnershipWhere(user),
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

    return NextResponse.json(
      { success: true, alerts },
      { status: 200 }
    );
  } catch (error: any) {
    const status =
      error.message === "FORBIDDEN" ? 403 :
      error.message === "UNAUTHORIZED" ? 401 : 500;

    return NextResponse.json(
      { success: false, message: error.message },
      { status }
    );
  }
}

/* ===========================
   POST – Create Consumption Alert
=========================== */
export async function POST(req: NextRequest) {
  try {
    const user = getAuthUser(req);

    requirePermission(user.role, ["alerts.create"]);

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

    if (
      !alertName ||
      !deviceProvisionId ||
      !sensorName ||
      !sensorType ||
      !operator ||
      !periodicity ||
      !triggerValue ||
      !email
    ) {
      return NextResponse.json(
        { success: false, message: "Missing required fields" },
        { status: 400 }
      );
    }

    /* ---------- DEVICE OWNERSHIP ENFORCEMENT (CRITICAL) ---------- */
    const allowedDevice = await prisma.deviceProvision.findFirst({
      where: {
        id: Number(deviceProvisionId),
        ...deviceOwnershipWhere(user),
      },
    });

    if (!allowedDevice) {
      return NextResponse.json(
        { success: false, message: "You are not allowed to use this device" },
        { status: 403 }
      );
    }

    /* ---------- CREATE ALERT ---------- */
    const newAlert = await prisma.consumptionAlert.create({
      data: {
        alertName,
        deviceProvisionId: Number(deviceProvisionId),
        sensorName,
        sensorType,
        operator,
        periodicity,
        triggerValue: Number(triggerValue),
        repeatNotification: !!repeatNotification,
        email,
        phoneNumber: phoneNumber || null,

        alertStatus: true,
        emailStatus: true,

        // 🔐 CONSISTENT OWNERSHIP
        createdById: user.id,
        organizationId:
          user.role === "ORGANIZATION" ? user.organizationId : null,
        vendorId:
          user.role === "VENDOR" ? user.vendorId : null,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Consumption alert created successfully",
        alert: newAlert,
      },
      { status: 201 }
    );
  } catch (error: any) {
    const status =
      error.message === "FORBIDDEN" ? 403 :
      error.message === "UNAUTHORIZED" ? 401 : 500;

    return NextResponse.json(
      { success: false, message: error.message },
      { status }
    );
  }
}
