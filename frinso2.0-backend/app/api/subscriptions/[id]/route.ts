import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/* ================= GET - Get single subscription by ID ================= */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // ✅ FIXED: Await params first
    const { id } = await params
    const subscriptionId = parseInt(id)

    if (isNaN(subscriptionId)) {
      return NextResponse.json(
        { error: 'Invalid subscription ID' },
        { status: 400 }
      )
    }

    const subscription = await prisma.subscription.findUnique({
      where: { id: subscriptionId },
      include: {
        organization: true,
        vendor: true,
        device: true,
        plan: true,
        createdBy: true
      }
    })

    if (!subscription) {
      return NextResponse.json(
        { error: 'Subscription not found' },
        { status: 404 }
      )
    }

    // Format response
    const formatted = {
      id: subscription.id,
      subscriptionNumber: subscription.subscriptionNumber,
      type: subscription.subscriptionType,
      name: subscription.organization?.name || 
            subscription.vendor?.name || 
            subscription.device?.deviceName || 
            'Unknown',
      planName: subscription.plan?.name || 'Custom Plan',
      startDate: subscription.startDate.toISOString().split('T')[0],
      endDate: subscription.endDate.toISOString().split('T')[0],
      dueDate: subscription.dueDate?.toISOString().split('T')[0] || null,
      duration: subscription.customDuration || subscription.plan?.duration || 0,
      amount: subscription.amount,
      paymentStatus: subscription.paymentStatus,
      paymentDate: subscription.paymentDate?.toISOString().split('T')[0] || null,
      status: subscription.status,
      autoRenewal: subscription.autoRenewal,
      shippingDate: subscription.shippingDate?.toISOString().split('T')[0] || null,
      deviceLevel: subscription.deviceLevel,
      notes: subscription.notes,
      createdBy: subscription.createdBy?.name || 'Unknown',
      createdAt: subscription.createdAt.toISOString()
    }

    return NextResponse.json({ success: true, subscription: formatted })

  } catch (error) {
    console.error('Get subscription error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch subscription' },
      { status: 500 }
    )
  }
}

/* ================= PUT - Update subscription ================= */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // ✅ FIXED: Await params first
    const { id } = await params
    const subscriptionId = parseInt(id)

    if (isNaN(subscriptionId)) {
      return NextResponse.json(
        { error: 'Invalid subscription ID' },
        { status: 400 }
      )
    }

    const body = await request.json()
    const {
      startDate,
      customDuration,
      amount,
      paymentStatus,
      paymentDate,
      shippingDate,
      deviceLevel,
      autoRenewal,
      notes
    } = body

    // Validate required fields
    if (!startDate || !customDuration || !amount || !paymentStatus) {
      return NextResponse.json(
        { error: 'Missing required fields: startDate, customDuration, amount, paymentStatus' },
        { status: 400 }
      )
    }

    // Check if subscription exists
    const existing = await prisma.subscription.findUnique({
      where: { id: subscriptionId }
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Subscription not found' },
        { status: 404 }
      )
    }

    // Calculate new end date
    const start = new Date(startDate)
    const end = new Date(start)
    end.setDate(end.getDate() + parseInt(customDuration))

    // Calculate due date (7 days before end)
    const due = new Date(end)
    due.setDate(due.getDate() - 7)

    // Build update data object
    const updateData: any = {
      startDate: new Date(startDate),
      endDate: end,
      dueDate: due,
      customDuration: parseInt(customDuration),
      amount: parseFloat(amount),
      paymentStatus,
      autoRenewal: autoRenewal || false,
      updatedAt: new Date()
    }

    // Add optional fields only if provided
    if (paymentStatus === 'PAID' && paymentDate) {
      updateData.paymentDate = new Date(paymentDate)
    } else if (paymentStatus !== 'PAID') {
      updateData.paymentDate = null
    }
    
    if (shippingDate) {
      updateData.shippingDate = new Date(shippingDate)
    }
    
    if (deviceLevel) {
      updateData.deviceLevel = deviceLevel
    }
    
    if (notes !== undefined) {
      updateData.notes = notes || null
    }

    // Update subscription
    const updated = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: updateData,
      include: {
        organization: true,
        vendor: true,
        device: true,
        plan: true
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Subscription updated successfully',
      subscription: {
        id: updated.id,
        subscriptionNumber: updated.subscriptionNumber,
        type: updated.subscriptionType,
        startDate: updated.startDate.toISOString().split('T')[0],
        endDate: updated.endDate.toISOString().split('T')[0],
        amount: updated.amount,
        paymentStatus: updated.paymentStatus,
        status: updated.status
      }
    })

  } catch (error: any) {
    console.error('Update subscription error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update subscription' },
      { status: 500 }
    )
  }
}

/* ================= DELETE - Delete subscription ================= */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // ✅ FIXED: Await params first
    const { id } = await params
    const subscriptionId = parseInt(id)

    if (isNaN(subscriptionId)) {
      return NextResponse.json(
        { error: 'Invalid subscription ID' },
        { status: 400 }
      )
    }

    // Check if subscription exists
    const existing = await prisma.subscription.findUnique({
      where: { id: subscriptionId }
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Subscription not found' },
        { status: 404 }
      )
    }

    // Delete subscription
    await prisma.subscription.delete({
      where: { id: subscriptionId }
    })

    return NextResponse.json({
      success: true,
      message: 'Subscription deleted successfully'
    })

  } catch (error: any) {
    console.error('Delete subscription error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete subscription' },
      { status: 500 }
    )
  }
}