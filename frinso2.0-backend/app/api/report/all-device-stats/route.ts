import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { UserRole, DeviceStatus } from "@prisma/client";

const corsHeaders = {
  "Access-Control-Allow-Origin": "http://localhost:3000",
  "Access-Control-Allow-Credentials": "true",
};

/* ======================================================
   GET – DEVICE STATUS REPORT (RBAC ENFORCED)
====================================================== */
export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401, headers: corsHeaders }
      );
    }

    /* ---------------- RBAC WHERE CLAUSE ---------------- */
    const where: any = {};

    const orgRoles: UserRole[] = [
      UserRole.SUB_ADMIN,
      UserRole.ORGANIZATION,
      UserRole.ROLE_SUB_ADMIN_ORG,
      UserRole.ROLE_CUSTOM_ORGANIZATION,
      UserRole.TEST_SUB_ADMIN_CUSTOM,
    ];

    if (user.role === UserRole.SUPER_ADMIN) {
      // no filter → all devices
    } else if (orgRoles.includes(user.role)) {
      where.organizationId = user.organizationId;
    } else if (user.role === UserRole.VENDOR) {
      where.vendorId = user.vendorId;
    } else if (user.role === UserRole.END_USER) {
      where.userId = user.id;
    } else {
      // fallback safety
      return NextResponse.json(
        { success: false, message: "Access denied" },
        { status: 403, headers: corsHeaders }
      );
    }

    /* ---------------- FETCH DEVICES ---------------- */
    const devices = await prisma.deviceProvision.findMany({
      where,
      select: {
        id: true,
        deviceName: true,
        isOnline: true,
        lastMqttDataAt: true,
        emoxStatus: true,
        status: true,
        deviceData: {
          orderBy: { timestamp: "desc" },
          take: 1,
          select: { rssi: true },
        },
      },
      orderBy: { deviceName: "asc" },
    });

    /* ---------------- TRANSFORM FOR UI ---------------- */
    const response = devices.map((d) => {
      const rssi =
        d.deviceData?.[0]?.rssi !== null && d.deviceData?.[0]?.rssi !== undefined
          ? String(d.deviceData[0].rssi)
          : "N/A";

      const emqConnected = d.isOnline === true;
      const emqStatus = emqConnected ? "Connected" : "Disconnected";

      // 🔥 AC LOGIC (you can tune this later)
      let acState: "SUCCESS" | "ERROR" | "UNKNOWN" = "UNKNOWN";
      let acResponse = "Unknown";

      if (d.isOnline) {
        acState = "SUCCESS";
        acResponse = "Success";
      } else {
        acState = "ERROR";
        acResponse = "Unknown";
      }

      return {
        id: d.id,
        deviceName: d.deviceName,
        rssi,
        acResponse,
        deviceStatus: d.status === DeviceStatus.ACTIVE ? "Active" : "Inactive",
        lastTime: d.lastMqttDataAt
          ? d.lastMqttDataAt.toISOString()
          : "N/A",
        emqStatus,
        emqConnected,
        acState,
      };
    });

    return NextResponse.json(
      { success: true, devices: response },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("DEVICE STATUS ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
}
