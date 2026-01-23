import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

export async function GET() {
  const organizations = await prisma.organization.findMany({
    include: {
      deviceProvisions: {
        select: {
          status: true,    // 👈 ACTIVE / INACTIVE
          isOnline: true,  // optional future use
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  const data = organizations.map((org) => {
    const totalDevices = org.deviceProvisions.length

    // ✅ ACTIVE DEVICES = status === ACTIVE
    const activeDevices = org.deviceProvisions.filter(
      (d) => d.status === 'ACTIVE'
    ).length

    // Optional: org status derived from devices
    let status = 'N/A'
    if (totalDevices > 0) {
      status = activeDevices > 0 ? 'ACTIVE' : 'INACTIVE'
    }

    return {
      id: org.id,
      name: org.name,
      domain: org.domainName,
      siteCount: 0,

      // 👇 MAIN REQUIREMENT
      activeDevices,   // from status
      totalDevices,

      status,
    }
  })

  return NextResponse.json({ data })
}

/* ================= POST ================= */
export async function POST(req: Request) {
  const formData = await req.formData()

  const name = formData.get('name') as string
  const email = formData.get('email') as string
  const contactNumber = formData.get('contactNumber') as string
  const domainType = formData.get('domainType') as string
  const domain = formData.get('domain') as string

  if (!name || !email || !contactNumber) {
    return NextResponse.json(
      { error: 'Missing required fields' },
      { status: 400, headers: corsHeaders }
    )
  }

  const organization = await prisma.organization.create({
    data: {
      name,
      email,
      contactNumber,
      domainType,
      domainName: domain,
    },
  })

  return NextResponse.json(
    { success: true, organization },
    { headers: corsHeaders }
  )
}
