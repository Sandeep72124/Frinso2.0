import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// GET - Fetch all daily KLD alerts
export async function GET(req: NextRequest) {
  try {
    const alerts = await prisma.dailyKLDAlert.findMany({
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
      orderBy: {
        createdAt: "desc",
      },
    });

    const formattedAlerts = alerts.map((alert) => ({
      id: alert.id,
      alertName: alert.alertName,
      deviceName: alert.deviceProvision.deviceName,
      deviceAlias: alert.deviceProvision.deviceAlias,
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
    }));

    return NextResponse.json(
      {
        success: true,
        alerts: formattedAlerts,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching daily KLD alerts:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch alerts",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// POST - Create new daily KLD alert
export async function POST(req: NextRequest) {
  try {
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
    } = body;

    // Validation
    if (!alertName || !deviceProvisionId || !sensorName || !sensorType || !operator || !periodicity || !triggerValue || !email) {
      return NextResponse.json(
        {
          success: false,
          message: "Missing required fields",
        },
        { status: 400 }
      );
    }

    // Validate operator
    const validOperators = [">", ">=", "<", "<=", "==", "!="];
    if (!validOperators.includes(operator)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid operator",
        },
        { status: 400 }
      );
    }

    // Validate periodicity
    const validPeriodicities = ["MONTHLY", "WEEKLY", "DAILY"];
    if (!validPeriodicities.includes(periodicity)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid periodicity. Must be MONTHLY, WEEKLY, or DAILY",
        },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email format",
        },
        { status: 400 }
      );
    }

    // Check if device provision exists
    const deviceExists = await prisma.deviceProvision.findUnique({
      where: { id: parseInt(deviceProvisionId) },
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

    // Create alert
    const newAlert = await prisma.dailyKLDAlert.create({
      data: {
        alertName,
        deviceProvisionId: parseInt(deviceProvisionId),
        sensorName,
        sensorType,
        operator,
        periodicity,
        triggerValue: parseFloat(triggerValue),
        repeatNotification: repeatNotification || false,
        email,
        alertStatus: true,
        emailStatus: true,
      },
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
        message: "Daily KLD alert created successfully",
        alert: {
          id: newAlert.id,
          alertName: newAlert.alertName,
          deviceName: newAlert.deviceProvision.deviceName,
          deviceAlias: newAlert.deviceProvision.deviceAlias,
          sensorName: newAlert.sensorName,
          sensorType: newAlert.sensorType,
          operator: newAlert.operator,
          periodicity: newAlert.periodicity,
          triggerValue: newAlert.triggerValue,
          repeatNotification: newAlert.repeatNotification,
          email: newAlert.email,
          alertStatus: newAlert.alertStatus,
          emailStatus: newAlert.emailStatus,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating daily KLD alert:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to create alert",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}