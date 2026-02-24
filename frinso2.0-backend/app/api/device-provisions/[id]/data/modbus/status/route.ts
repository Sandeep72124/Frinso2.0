// ==========================================
// app/api/device-provisions/[id]/data/modbus/status/route.ts
// MODBUS CONFIGURATION STATUS - POLLING ENDPOINT
// ==========================================

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import mqtt from '@/lib/mqtt'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/**
 * GET /api/device-provisions/[id]/data/modbus/status
 * 
 * Returns the current Modbus configuration status including:
 * - Configuration step (MOD_CONFIG, SENSOR_CONFIG, etc.)
 * - Step status (SUCCESS, FAILED, PENDING)
 * - Overall status
 * - MQTT connection status
 * - Device online status
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const deviceId = Number(id)

    // Get device info
    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      select: {
        id: true,
        imeiNumber: true,
        deviceName: true,
        isOnline: true,
      },
    })

    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Get EMQX connection status
    let emqxConnected = false
    let lastSeen = null

    try {
      const deviceStatus = await prisma.device.findUnique({
        where: { deviceId: device.imeiNumber },
        select: { isOnline: true, lastSeen: true },
      })
      if (deviceStatus) {
        emqxConnected = deviceStatus.isOnline
        lastSeen = deviceStatus.lastSeen
      }
    } catch (err) {
      // Device not in status table
    }

    // Get Modbus config status
    const modbusConfig = await prisma.modbusConfig.findUnique({
      where: { deviceId },
      select: {
        id: true,
        status: true,
        modbusStep: true,
        modbusStepStatus: true,
        mqttSentAt: true,
        lastAppliedAt: true,
        failureReason: true,
        sensors: true,
        updatedAt: true,
      },
    })

    if (!modbusConfig) {
      return NextResponse.json(
        {
          success: true,
          device: {
            id: device.id,
            imeiNumber: device.imeiNumber,
            deviceName: device.deviceName,
            emqxConnected,
            lastSeen,
          },
          config: null,
          progress: null,
          mqtt: {
            connected: mqtt.isConnected(),
          },
        },
        { headers: corsHeaders }
      )
    }

    // Build progress steps based on current state
    const progressSteps = buildProgressSteps(modbusConfig)

    return NextResponse.json(
      {
        success: true,
        device: {
          id: device.id,
          imeiNumber: device.imeiNumber,
          deviceName: device.deviceName,
          emqxConnected,
          lastSeen,
        },
        config: {
          id: modbusConfig.id,
          status: modbusConfig.status,
          modbusStep: modbusConfig.modbusStep,
          modbusStepStatus: modbusConfig.modbusStepStatus,
          mqttSentAt: modbusConfig.mqttSentAt,
          lastAppliedAt: modbusConfig.lastAppliedAt,
          failureReason: modbusConfig.failureReason,
          sensorsCount: (modbusConfig.sensors as any[])?.length || 0,
          parameters: (modbusConfig.sensors as any[])?.map((s: any) => s.parameterName) || [],
          updatedAt: modbusConfig.updatedAt,
        },
        progress: progressSteps,
        mqtt: {
          connected: mqtt.isConnected(),
        },
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('❌ GET /modbus/status error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch status' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/**
 * Build progress steps based on Modbus config state
 */
function buildProgressSteps(config: {
  status: string | null
  modbusStep: string | null
  modbusStepStatus: string | null
  mqttSentAt: Date | null
  lastAppliedAt: Date | null
  failureReason: string | null
}) {
  const steps = [
    {
      id: 1,
      name: 'Configuration Sent',
      description: 'Modbus configuration sent to device via MQTT',
      status: 'pending' as 'pending' | 'success' | 'failed',
      timestamp: null as Date | null,
    },
    {
      id: 2,
      name: 'Mod Configuration',
      description: 'Modbus Configuration Details updated',
      status: 'pending' as 'pending' | 'success' | 'failed',
      timestamp: null as Date | null,
    },
    {
      id: 3,
      name: 'Sensor Configuration',
      description: 'Sensor Configuration Details updated',
      status: 'pending' as 'pending' | 'success' | 'failed',
      timestamp: null as Date | null,
    },
    {
      id: 4,
      name: 'Version Configuration',
      description: 'Version Configuration Details updated',
      status: 'pending' as 'pending' | 'success' | 'failed',
      timestamp: null as Date | null,
    },
    {
      id: 5,
      name: 'Configuration Complete',
      description: 'Modbus configuration done successfully',
      status: 'pending' as 'pending' | 'success' | 'failed',
      timestamp: null as Date | null,
    },
    {
      id: 6,
      name: 'Device Restart',
      description: 'Restarting device to apply configuration',
      status: 'pending' as 'pending' | 'success' | 'failed',
      timestamp: null as Date | null,
    },
  ]

  // Step 1: Config sent
  if (config.mqttSentAt) {
    steps[0].status = 'success'
    steps[0].timestamp = config.mqttSentAt
  } else if (config.status === 'MQTT_PUBLISH_FAILED') {
    steps[0].status = 'failed'
  }

  // Map firmware steps to our progress array
  const stepMapping: Record<string, number> = {
    MOD_CONFIG: 1,
    SENSOR_CONFIG: 2,
    VERSION_CONFIG: 3,
    DONE: 4,
    RESTART: 5,
  }

  if (config.modbusStep && config.modbusStepStatus) {
    const stepIndex = stepMapping[config.modbusStep]
    if (stepIndex !== undefined) {
      // Mark all previous steps as success
      for (let i = 0; i <= stepIndex; i++) {
        if (i < stepIndex) {
          steps[i].status = 'success'
        } else {
          steps[i].status = config.modbusStepStatus === 'SUCCESS' ? 'success' : 'failed'
        }
      }
    }
  }

  // If lastAppliedAt exists, configuration was successful
  if (config.lastAppliedAt && config.status === 'ACTIVE') {
    steps.forEach((step) => {
      step.status = 'success'
    })
    steps[4].timestamp = config.lastAppliedAt
  }

  // Calculate overall progress
  const completedSteps = steps.filter((s) => s.status === 'success').length
  const failedSteps = steps.filter((s) => s.status === 'failed').length
  const totalSteps = steps.length

  return {
    steps,
    completedSteps,
    failedSteps,
    totalSteps,
    overallStatus:
      failedSteps > 0
        ? 'failed'
        : completedSteps === totalSteps
        ? 'success'
        : config.mqttSentAt
        ? 'in_progress'
        : 'pending',
    failureReason: config.failureReason,
  }
}