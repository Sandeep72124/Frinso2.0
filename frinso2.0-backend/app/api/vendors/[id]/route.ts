import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/* ================= CORS ================= */
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

/* ================= OPTIONS ================= */
export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= PUT (UPDATE VENDOR) ================= */
export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const vendorId = Number(id)

    const body = await req.json()
    const { organizationId, name, email, contact } = body

    // 🔴 Email uniqueness check (ignore same vendor)
    const emailOwner = await prisma.vendor.findUnique({
      where: { email },
    })

    if (emailOwner && emailOwner.id !== vendorId) {
      return NextResponse.json(
        { error: 'Email already used by another vendor' },
        { status: 409, headers: corsHeaders }
      )
    }

    const vendor = await prisma.vendor.update({
      where: { id: vendorId },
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
    console.error('Vendor update error:', error)
    return NextResponse.json(
      { error: 'Failed to update vendor' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= DELETE ================= */
export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const vendorId = Number(id)

    await prisma.vendor.delete({
      where: { id: vendorId },
    })

    return NextResponse.json(
      { success: true },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Vendor delete error:', error)
    return NextResponse.json(
      { error: 'Failed to delete vendor' },
      { status: 500, headers: corsHeaders }
    )
  }
}
