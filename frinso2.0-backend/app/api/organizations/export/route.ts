import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*', // dev only
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

export async function GET() {
  try {
    const organizations = await prisma.organization.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        contactNumber: true,
        domainName: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    /* ================= CONVERT TO CSV ================= */
    const headers = [
      'ID',
      'Organization Name',
      'Email',
      'Contact Number',
      'Domain Name',
      'Created At',
    ]

    const rows = organizations.map((org) => [
      org.id,
      `"${org.name}"`,
      `"${org.email}"`,
      `"${org.contactNumber}"`,
      `"${org.domainName ?? ''}"`,
      org.createdAt.toISOString(),
    ])

    const csvContent =
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')

    return new NextResponse(csvContent, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="organizations.csv"',
      },
    })
  } catch (error) {
    console.error('CSV export error:', error)

    return NextResponse.json(
      { error: 'Failed to export data' },
      { status: 500, headers: corsHeaders }
    )
  }
}
