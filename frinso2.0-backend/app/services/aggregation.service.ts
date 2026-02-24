import { prisma } from '@/lib/prisma'
import { getHourBucket, getDayBucket } from '@/lib/timeBuckets'

export async function aggregateFromNormalized(
  deviceId: number,
  sensors: Record<string, number>,
  ts: Date
) {
  const hour = getHourBucket(ts)
  const day = getDayBucket(ts)

  for (const [sensor, value] of Object.entries(sensors)) {
    await prisma.hourlyAggregate.upsert({
      where: {
        deviceId_sensor_hour: { deviceId, sensor, hour }
      },
      update: {
        lastValue: value,
        minValue: value,
        maxValue: value
      },
      create: {
        deviceId,
        sensor,
        hour,
        avgValue: value,
        minValue: value,
        maxValue: value,
        lastValue: value
      }
    })
  }

  await aggregateDaily(deviceId, day)
  await computeDailyKLD(deviceId, day)
}

/* ---------- helpers ---------- */

async function aggregateDaily(deviceId: number, day: Date) {
  const rows = await prisma.hourlyAggregate.findMany({
    where: {
      deviceId,
      hour: {
        gte: day,
        lt: new Date(day.getTime() + 86400000)
      }
    }
  })

  const map: Record<string, number[]> = {}

  for (const r of rows) {
    if (r.lastValue === null) continue
    map[r.sensor] ??= []
    map[r.sensor].push(r.lastValue)
  }

  for (const [sensor, vals] of Object.entries(map)) {
    await prisma.dailyAggregate.upsert({
      where: {
        deviceId_sensor_day: { deviceId, sensor, day }
      },
      update: {
        avgValue: avg(vals),
        minValue: Math.min(...vals),
        maxValue: Math.max(...vals),
        lastValue: vals.at(-1)
      },
      create: {
        deviceId,
        sensor,
        day,
        avgValue: avg(vals),
        minValue: Math.min(...vals),
        maxValue: Math.max(...vals),
        lastValue: vals.at(-1)
      }
    })
  }
}

async function computeDailyKLD(deviceId: number, day: Date) {
  const rows = await prisma.hourlyAggregate.findMany({
    where: {
      deviceId,
      sensor: 'Totalizer',
      hour: {
        gte: day,
        lt: new Date(day.getTime() + 86400000)
      }
    },
    orderBy: { hour: 'asc' }
  })

  if (rows.length < 2) return

  const start = rows[0].lastValue ?? 0
  const end = rows.at(-1)?.lastValue ?? 0
  const kld = end - start
  if (kld < 0) return

  await prisma.dailyKLD.upsert({
    where: {
      deviceId_day: { deviceId, day }
    },
    update: { kld },
    create: { deviceId, day, kld }
  })
}

function avg(arr: number[]) {
  return arr.reduce((a, b) => a + b, 0) / arr.length
}
