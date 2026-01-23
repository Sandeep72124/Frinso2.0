import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

/* ================= CORS ================= */
const corsHeaders = {
  'Access-Control-Allow-Origin': '*', // dev only
  'Access-Control-Allow-Methods': 'PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

/* ================= OPTIONS ================= */
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

/* ================= UPDATE ================= */
export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params   // ✅ FIX
    const form = await req.formData()

    const org = await prisma.organization.update({
      where: { id: Number(id) },
      data: {
        name: form.get('name') as string,
        email: form.get('email') as string,
        contactNumber: form.get('contactNumber') as string,
        domainType: form.get('domainType') as string,
        domainName: form.get('domain') as string,
      },
    })

    return NextResponse.json(org, { headers: corsHeaders })
  } catch (error) {
    console.error('Update organization failed:', error)

    return NextResponse.json(
      { error: 'Failed to update organization' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= DELETE ================= */
export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params   // ✅ FIX

    await prisma.organization.delete({
      where: { id: Number(id) },
    })

    return NextResponse.json(
      { success: true },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Delete organization failed:', error)

    return NextResponse.json(
      { error: 'Failed to delete organization' },
      { status: 500, headers: corsHeaders }
    )
  }
}
