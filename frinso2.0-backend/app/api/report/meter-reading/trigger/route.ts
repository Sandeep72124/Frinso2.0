// ==========================================
// REPORT TRIGGER - MANUAL EXECUTION
// File: app/api/report/meter-reading/trigger/route.ts
// ==========================================

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendEmail } from '../route'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

// ==========================================
// GET - TRIGGER SCHEDULED REPORTS MANUALLY
// ==========================================
export async function GET() {
  try {
    console.log('🔔 Manual trigger initiated')

    const now = new Date()
    const day = now.toLocaleDateString('en-US', { weekday: 'long' })
    const hour = now.getHours()
    const minute = now.getMinutes()

    console.log(`⏰ Current time: ${day} ${hour}:${String(minute).padStart(2, '0')}`)

    // Find all active schedules for current day and time
    const schedules = await prisma.reportSchedule.findMany({
      where: {
        isActive: true,
        reportDay: day,
      },
    })

    console.log(`📋 Found ${schedules.length} active schedules for ${day}`)

    let sentCount = 0
    const results = []

    for (const schedule of schedules) {
      const [h, m] = schedule.reportTime.split(':').map(Number)
      
      // Check if schedule matches current time
      if (h === hour && m === minute) {
        console.log(`🎯 Matched schedule: ${schedule.reportHeader} (ID: ${schedule.id})`)
        
        try {
          await sendEmail(schedule)
          sentCount++
          results.push({
            scheduleId: schedule.id,
            reportHeader: schedule.reportHeader,
            status: 'sent',
            email: schedule.email,
          })
        } catch (error) {
          console.error(`❌ Failed to send report ${schedule.id}:`, error)
          results.push({
            scheduleId: schedule.id,
            reportHeader: schedule.reportHeader,
            status: 'failed',
            error: error instanceof Error ? error.message : 'Unknown error',
          })
        }
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: `Processed ${sentCount} report(s)`,
        currentTime: `${day} ${hour}:${String(minute).padStart(2, '0')}`,
        totalSchedules: schedules.length,
        sentCount,
        results,
      },
      { headers: corsHeaders }
    )
  } catch (err) {
    console.error('❌ Trigger error:', err)
    return NextResponse.json(
      {
        error: 'Failed to trigger reports',
        details: err instanceof Error ? err.message : 'Unknown error',
      },
      { status: 500, headers: corsHeaders }
    )
  }
}