import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/* ================= CORS HEADERS ================= */
const corsHeaders = {
  'Access-Control-Allow-Origin': '*', // dev only
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

/* ================= OPTIONS ================= */
export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= GET (FETCH VENDORS) ================= */
export async function GET() {
  try {
    const vendors = await prisma.vendor.findMany({
      include: {
        organization: {
          select: { name: true },
        },
        deviceProvisions: {
          select: {
            status: true, // 👈 ACTIVE / INACTIVE
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const data = vendors.map((v) => {
      const totalDevices = v.deviceProvisions.length

      // ✅ ACTIVE devices = status === ACTIVE
      const activeDevices = v.deviceProvisions.filter(
        (d) => d.status === 'ACTIVE'
      ).length

      // Optional vendor status
      let status = 'N/A'
      if (totalDevices > 0) {
        status = activeDevices > 0 ? 'ACTIVE' : 'INACTIVE'
      }

      return {
        id: v.id,
        name: v.name,
        email: v.email,
        contact: v.contactNumber,
        organizationId: v.organizationId,
        organizationName: v.organization.name,

        // 👇 MAIN REQUIREMENT
        activeDevices,
        totalDevices,

        status,
      }
    })

    return NextResponse.json(
      { vendors: data },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error fetching vendors:', error)
    return NextResponse.json(
      { error: 'Failed to fetch vendors' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= POST (CREATE VENDOR) ================= */
export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { organizationId, name, email, contact } = body

    if (!organizationId || !name || !email || !contact) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400, headers: corsHeaders }
      )
    }

    const existing = await prisma.vendor.findUnique({
      where: { email },
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Vendor with this email already exists' },
        { status: 409, headers: corsHeaders }
      )
    }

    const vendor = await prisma.vendor.create({
      data: {
        name,
        email,
        contactNumber: contact,
        organizationId: Number(organizationId),
      },
    })

    return NextResponse.json(
      { success: true, vendor },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Vendor create error:', error)
    return NextResponse.json(
      { error: 'Failed to create vendor' },
      { status: 500, headers: corsHeaders }
    )
  }
}
