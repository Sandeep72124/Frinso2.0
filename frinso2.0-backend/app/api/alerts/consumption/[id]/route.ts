import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// GET - Fetch single consumption alert by ID
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const alertId = parseInt(id);

    if (isNaN(alertId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid alert ID",
        },
        { status: 400 }
      );
    }

    const alert = await prisma.consumptionAlert.findUnique({
      where: { id: alertId },
      include: {
        deviceProvision: {
          select: {
            id: true,
            deviceName: true,
            deviceAlias: true,
            imeiNumber: true,
          },
        },
      },
    });

    if (!alert) {
      return NextResponse.json(
        {
          success: false,
          message: "Alert not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        alert: {
          id: alert.id,
          alertName: alert.alertName,
          deviceProvisionId: alert.deviceProvisionId,
          deviceName: alert.deviceProvision.deviceName,
          deviceAlias: alert.deviceProvision.deviceAlias,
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
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching alert:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch alert",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// PATCH - Update consumption alert
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const alertId = parseInt(id);

    if (isNaN(alertId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid alert ID",
        },
        { status: 400 }
      );
    }

    const body = await req.json();

    // Check if alert exists
    const existingAlert = await prisma.consumptionAlert.findUnique({
      where: { id: alertId },
    });

    if (!existingAlert) {
      return NextResponse.json(
        {
          success: false,
          message: "Alert not found",
        },
        { status: 404 }
      );
    }

    // Validate operator if provided
    if (body.operator) {
      const validOperators = [">", ">=", "<", "<=", "==", "!="];
      if (!validOperators.includes(body.operator)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid operator",
          },
          { status: 400 }
        );
      }
    }

    // Validate periodicity if provided
    if (body.periodicity) {
      const validPeriodicities = ["MONTHLY", "DAILY"];
      if (!validPeriodicities.includes(body.periodicity)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid periodicity. Must be MONTHLY or DAILY",
          },
          { status: 400 }
        );
      }
    }

    // Validate email if provided
    if (body.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(body.email)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid email format",
          },
          { status: 400 }
        );
      }
    }

    // Validate phone number if provided
    if (body.phoneNumber) {
      const phoneRegex = /^[+]?[0-9]{10,15}$/;
      if (!phoneRegex.test(body.phoneNumber.replace(/[\s-]/g, ""))) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid phone number format",
          },
          { status: 400 }
        );
      }
    }

    // Prepare update data
    const updateData: any = {};
    if (body.alertName !== undefined) updateData.alertName = body.alertName;
    if (body.sensorName !== undefined) updateData.sensorName = body.sensorName;
    if (body.sensorType !== undefined) updateData.sensorType = body.sensorType;
    if (body.operator !== undefined) updateData.operator = body.operator;
    if (body.periodicity !== undefined) updateData.periodicity = body.periodicity;
    if (body.triggerValue !== undefined) updateData.triggerValue = parseFloat(body.triggerValue);
    if (body.repeatNotification !== undefined) updateData.repeatNotification = body.repeatNotification;
    if (body.email !== undefined) updateData.email = body.email;
    if (body.phoneNumber !== undefined) updateData.phoneNumber = body.phoneNumber;
    if (body.alertStatus !== undefined) updateData.alertStatus = body.alertStatus;
    if (body.emailStatus !== undefined) updateData.emailStatus = body.emailStatus;

    // Validate deviceProvisionId if provided
    if (body.deviceProvisionId !== undefined) {
      const deviceExists = await prisma.deviceProvision.findUnique({
        where: { id: parseInt(body.deviceProvisionId) },
      });
      if (!deviceExists) {
        return NextResponse.json(
          {
            success: false,
            message: "Device not found in Device Provision",
          },
          { status: 404 }
        );
      }
      updateData.deviceProvisionId = parseInt(body.deviceProvisionId);
    }

    const updatedAlert = await prisma.consumptionAlert.update({
      where: { id: alertId },
      data: updateData,
      include: {
        deviceProvision: {
          select: {
            deviceName: true,
            deviceAlias: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Alert updated successfully",
        alert: {
          id: updatedAlert.id,
          alertName: updatedAlert.alertName,
          deviceName: updatedAlert.deviceProvision.deviceName,
          deviceAlias: updatedAlert.deviceProvision.deviceAlias,
          sensorName: updatedAlert.sensorName,
          sensorType: updatedAlert.sensorType,
          operator: updatedAlert.operator,
          periodicity: updatedAlert.periodicity,
          triggerValue: updatedAlert.triggerValue,
          repeatNotification: updatedAlert.repeatNotification,
          email: updatedAlert.email,
          phoneNumber: updatedAlert.phoneNumber,
          alertStatus: updatedAlert.alertStatus,
          emailStatus: updatedAlert.emailStatus,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating alert:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to update alert",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// DELETE - Delete consumption alert
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const alertId = parseInt(id);

    if (isNaN(alertId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid alert ID",
        },
        { status: 400 }
      );
    }

    // Check if alert exists
    const alertExists = await prisma.consumptionAlert.findUnique({
      where: { id: alertId },
    });

    if (!alertExists) {
      return NextResponse.json(
        {
          success: false,
          message: "Alert not found",
        },
        { status: 404 }
      );
    }

    await prisma.consumptionAlert.delete({
      where: { id: alertId },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Alert deleted successfully",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting alert:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete alert",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}