import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendEmail } from '../route' // export sendEmail

export async function GET() {
  try {
    const now = new Date()
    const day = now.toLocaleDateString('en-US', { weekday: 'long' })
    const hour = now.getHours()
    const minute = now.getMinutes()

    const schedules = await prisma.reportSchedule.findMany({
      where: {
        isActive: true,
        reportDay: day,
      },
    })

    for (const schedule of schedules) {
      const [h, m] = schedule.reportTime.split(':').map(Number)
      if (h === hour && m === minute) {
        await sendEmail(schedule)
      }
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Trigger failed' }, { status: 500 })
  }
}
