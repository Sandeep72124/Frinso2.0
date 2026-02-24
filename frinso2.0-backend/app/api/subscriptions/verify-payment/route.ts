// app/api/subscriptions/verify-payment/route.ts
import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

async function sendEmailReceipt(subscription: any, user: any, transactionId: string) {
  try {
    console.log('📧 Sending email receipt to:', user.email)
    
    const emailContent = `
      🎉 Payment Successful - Frinso IoT
      
      Dear ${user.name},
      
      Your subscription payment has been successfully processed.
      
      Subscription Details:
      - Subscription Number: ${subscription.subscriptionNumber}
      - Plan: ${subscription.planName || subscription.plan?.name || 'N/A'}
      - Entity: ${subscription.entityName || 'N/A'}
      - Amount: ₹${Number(subscription.amount).toLocaleString('en-IN')}
      - Start Date: ${new Date(subscription.startDate).toLocaleDateString('en-IN')}
      - End Date: ${new Date(subscription.endDate).toLocaleDateString('en-IN')}
      ${subscription.isScheduled ? `- Activation Date: ${subscription.activationDate}\n- Status: Scheduled` : '- Status: Active'}
      - Transaction ID: ${transactionId}
      - Payment Date: ${new Date().toLocaleString('en-IN')}
      
      Thank you for choosing Frinso IoT!
    `
    
    // TODO: Integrate actual email service (Nodemailer, SendGrid, etc.)
    console.log('✅ Email receipt prepared for:', user.email)
    return true
  } catch (error) {
    console.error('❌ Email preparation failed:', error)
    return false
  }
}

async function sendSMSReceipt(user: any, subscription: any, transactionId: string) {
  try {
    if (!user.contactNumber) return false
    
    console.log('📱 Preparing SMS for:', user.contactNumber)
    
    const smsContent = subscription.isScheduled
      ? `Frinso IoT: Payment ₹${subscription.amount} successful. Subscription scheduled for ${subscription.activationDate}. Txn: ${transactionId}`
      : `Frinso IoT: Payment ₹${subscription.amount} successful for ${subscription.entityName || subscription.planName}. Txn: ${transactionId}`
    
    // TODO: Integrate actual SMS service
    console.log('✅ SMS prepared')
    return true
  } catch (error) {
    console.error('❌ SMS preparation failed:', error)
    return false
  }
}

export async function POST(request: NextRequest) {
  console.log('🔐 VERIFY PAYMENT API HIT')

  try {
    const body = await request.json()
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      subscriptionId
    } = body

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !subscriptionId) {
      return NextResponse.json(
        { success: false, error: 'Missing payment parameters' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Fetch subscription with all relations
    const subscription = await prisma.subscription.findUnique({
      where: { id: Number(subscriptionId) },
      include: { 
        plan: true,
        createdBy: true,
        organization: true,
        vendor: true,
        parent: true
      }
    })

    if (!subscription) {
      return NextResponse.json(
        { success: false, error: 'Subscription not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Already paid check
    if (subscription.paymentStatus === 'PAID') {
      return NextResponse.json({
        success: true,
        message: 'Payment already verified',
        subscription: {
          id: subscription.id,
          subscriptionNumber: subscription.subscriptionNumber,
          status: subscription.status,
          paymentStatus: subscription.paymentStatus,
          isScheduled: subscription.isScheduled,
          activationDate: subscription.activationDate,
          entityName: subscription.entityName,
          planCategory: subscription.planCategory,
        },
        receipt: {
          transactionId: subscription.transactionId,
          orderId: razorpay_order_id,
          amount: subscription.amount,
          paymentDate: subscription.paymentDate?.toISOString(),
          customerName: subscription.createdBy?.name,
          customerEmail: subscription.createdBy?.email,
        }
      }, { headers: corsHeaders })
    }

    // Verify Razorpay signature
    if (!process.env.RAZORPAY_KEY_SECRET) {
      return NextResponse.json(
        { success: false, error: 'Razorpay configuration missing' },
        { status: 500, headers: corsHeaders }
      )
    }

    const payload = `${razorpay_order_id}|${razorpay_payment_id}`
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(payload)
      .digest('hex')

    if (expectedSignature !== razorpay_signature) {
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          paymentStatus: 'CANCELLED',
          status: 'CANCELLED',
          notes: `Payment verification failed. Order: ${razorpay_order_id}`
        }
      })

      return NextResponse.json(
        { success: false, error: 'Payment verification failed - signature mismatch' },
        { status: 400, headers: corsHeaders }
      )
    }

    /* ========== SMART STATUS UPDATE ========== */
    let finalStatus = 'ACTIVE'  // 🔥 DEFAULT: Set to ACTIVE after payment
    
    if (subscription.isScheduled && subscription.parentId) {
      console.log('🔜 This is a SCHEDULED subscription')
      
      if (subscription.parent && subscription.parent.status === 'ACTIVE') {
        const parentEndDate = new Date(subscription.parent.endDate)
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const daysRemaining = Math.ceil((parentEndDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        
        if (daysRemaining > 0) {
          finalStatus = 'SCHEDULED'
          console.log('✅ Keeping as SCHEDULED, parent active for', daysRemaining, 'days')
        } else {
          finalStatus = 'ACTIVE'
          console.log('✅ Parent expired, activating immediately')
        }
      } else {
        finalStatus = 'ACTIVE'
        console.log('✅ No active parent, activating immediately')
      }
    }

    console.log('🔥 Setting subscription status to:', finalStatus)

    // ✅ Update subscription - PAID + proper status
    const updatedSubscription = await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        paymentStatus: 'PAID',
        status: finalStatus,
        paymentDate: new Date(),
        transactionId: razorpay_payment_id,
        razorpayOrderId: razorpay_order_id,
        notes: `✅ PAID - Payment: ${razorpay_payment_id}, Order: ${razorpay_order_id}${finalStatus === 'SCHEDULED' ? ' (Scheduled)' : ''}`
      },
      include: {
        plan: true,
        createdBy: true,
        organization: true,
        vendor: true
      }
    })

    console.log('✅ Subscription updated:', {
      id: updatedSubscription.id,
      status: updatedSubscription.status,
      paymentStatus: updatedSubscription.paymentStatus,
      entityName: updatedSubscription.entityName,
      planCategory: updatedSubscription.planCategory,
      isScheduled: updatedSubscription.isScheduled,
    })

    // Send notifications
    if (updatedSubscription.createdBy) {
      await sendEmailReceipt(updatedSubscription, updatedSubscription.createdBy, razorpay_payment_id)
      if (updatedSubscription.createdBy.contactNumber) {
        await sendSMSReceipt(updatedSubscription.createdBy, updatedSubscription, razorpay_payment_id)
      }
    }

    // Build entity name for response
    const responseEntityName = updatedSubscription.entityName || 
      updatedSubscription.organization?.name || 
      updatedSubscription.vendor?.name || 
      updatedSubscription.planName || 
      updatedSubscription.plan?.name || 
      ''

    const statusMessage = finalStatus === 'SCHEDULED' 
      ? `🎉 Payment successful! Subscription scheduled to activate on ${subscription.activationDate}`
      : '🎉 Payment successful! Subscription activated.'

    return NextResponse.json({
      success: true,
      message: statusMessage,
      subscription: {
        id: updatedSubscription.id,
        subscriptionNumber: updatedSubscription.subscriptionNumber,
        status: updatedSubscription.status,
        paymentStatus: updatedSubscription.paymentStatus,
        paymentDate: updatedSubscription.paymentDate,
        transactionId: updatedSubscription.transactionId,
        amount: updatedSubscription.amount,
        startDate: updatedSubscription.startDate,
        endDate: updatedSubscription.endDate,
        planName: updatedSubscription.planName || updatedSubscription.plan?.name,
        planCategory: updatedSubscription.planCategory,
        entityName: responseEntityName,
        isScheduled: updatedSubscription.isScheduled,
        activationDate: updatedSubscription.activationDate,
        organizationId: updatedSubscription.organizationId,
        vendorId: updatedSubscription.vendorId,
        createdById: updatedSubscription.createdById,
      },
      receipt: {
        transactionId: razorpay_payment_id,
        orderId: razorpay_order_id,
        amount: updatedSubscription.amount,
        paymentDate: new Date().toISOString(),
        customerName: updatedSubscription.createdBy?.name || '',
        customerEmail: updatedSubscription.createdBy?.email || '',
        subscriptionNumber: updatedSubscription.subscriptionNumber,
        planName: updatedSubscription.planName || updatedSubscription.plan?.name,
        entityName: responseEntityName,
        isScheduled: updatedSubscription.isScheduled,
        activationDate: updatedSubscription.activationDate
      }
    }, { headers: corsHeaders })

  } catch (error: any) {
    console.error('❌ PAYMENT VERIFICATION FAILED:', error)
    
    return NextResponse.json({
      success: false,
      error: error.message || 'Payment verification failed'
    }, { status: 500, headers: corsHeaders })
  }
}