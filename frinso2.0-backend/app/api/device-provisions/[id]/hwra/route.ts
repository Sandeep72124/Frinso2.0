import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * GET /api/devices/:deviceId/hwra
 * Fetch HWRA config for a device
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { deviceId: string } }
) {
  try {
    const deviceId = Number(params.deviceId)
    if (isNaN(deviceId)) {
      return NextResponse.json(
        { error: 'Invalid deviceId' },
        { status: 400 }
      )
    }

    // Optional: validate device exists
    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      select: { id: true }
    })

    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      )
    }

    const config = await prisma.deviceHwraConfig.findUnique({
      where: { deviceId }
    })

    return NextResponse.json({
      success: true,
      data: config
    })
  } catch (error) {
    console.error('GET HWRA error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/devices/:deviceId/hwra
 * Create or Update (UPSERT) HWRA config
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { deviceId: string } }
) {
  try {
    const deviceId = Number(params.deviceId)
    if (isNaN(deviceId)) {
      return NextResponse.json(
        { error: 'Invalid deviceId' },
        { status: 400 }
      )
    }

    const body = await req.json()

    const {
      nocNumber,
      userKey,
      companyName,
      abstractionStructureNumber,
      vendorFirmName,
      isActive,
      targetType,
      targetMqttBroker,
      targetMqttTopic,
      targetMqttUsername,
      targetMqttPassword,
      targetHttpUrl,
      targetHttpHeaders
    } = body

    // 🔐 Basic validation
    if (!targetType) {
      return NextResponse.json(
        { error: 'targetType is required' },
        { status: 400 }
      )
    }

    // Ensure device exists
    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      select: { id: true }
    })

    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      )
    }

    const hwraConfig = await prisma.deviceHwraConfig.upsert({
      where: { deviceId },
      update: {
        nocNumber,
        userKey,
        companyName,
        abstractionStructureNumber,
        vendorFirmName,
        isActive,
        targetType,
        targetMqttBroker,
        targetMqttTopic,
        targetMqttUsername,
        targetMqttPassword,
        targetHttpUrl,
        targetHttpHeaders
      },
      create: {
        deviceId,
        nocNumber,
        userKey,
        companyName,
        abstractionStructureNumber,
        vendorFirmName,
        isActive,
        targetType,
        targetMqttBroker,
        targetMqttTopic,
        targetMqttUsername,
        targetMqttPassword,
        targetHttpUrl,
        targetHttpHeaders
      }
    })

    return NextResponse.json({
      success: true,
      message: 'HWRA configuration saved successfully',
      data: hwraConfig
    })
  } catch (error) {
    console.error('POST HWRA error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}