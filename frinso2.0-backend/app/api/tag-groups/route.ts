import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= GET ALL TAG GROUPS ================= */
export async function GET() {
  try {
    const tagGroups = await prisma.tagGroup.findMany({
      orderBy: { name: 'asc' },
    })

    return NextResponse.json(
      { tagGroups },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error fetching tag groups:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tag groups' },
      { status: 500, headers: corsHeaders }
    )
  }
}