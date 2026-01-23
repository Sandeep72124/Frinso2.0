import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/* ================= CORS ================= */
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

/* ================= OPTIONS ================= */
export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= GET - Get subscriptions that need reminders ================= */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') // expiring_7, expiring_30, overdue, all

    const today = new Date()
    const sevenDaysLater = new Date(today)
    sevenDaysLater.setDate(sevenDaysLater.getDate() + 7)
    
    const thirtyDaysLater = new Date(today)
    thirtyDaysLater.setDate(thirtyDaysLater.getDate() + 30)

    let whereClause: any = {
      status: 'ACTIVE'
    }

    if (type === 'expiring_7') {
      whereClause.endDate = {
        gte: today,
        lte: sevenDaysLater
      }
    } else if (type === 'expiring_30') {
      whereClause.endDate = {
        gte: today,
        lte: thirtyDaysLater
      }
    } else if (type === 'overdue') {
      whereClause.OR = [
        { paymentStatus: 'OVERDUE' },
        { endDate: { lt: today } }
      ]
    }

    const subscriptions = await prisma.subscription.findMany({
      where: whereClause,
      include: {
        organization: { select: { name: true, email: true } },
        vendor: { select: { name: true, email: true } },
        device: { select: { deviceName: true } },
        plan: { select: { name: true } }
      },
      orderBy: { endDate: 'asc' }
    })

    // Calculate days remaining for each subscription
    const subscriptionsWithDays = subscriptions.map(sub => {
      const endDate = new Date(sub.endDate)
      const diffTime = endDate.getTime() - today.getTime()
      const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

      return {
        id: sub.id,
        subscriptionNumber: sub.subscriptionNumber,
        type: sub.subscriptionType,
        name: sub.organization?.name || sub.vendor?.name || sub.device?.deviceName || 'N/A',
        email: sub.organization?.email || sub.vendor?.email || null,
        planName: sub.plan?.name || 'Custom',
        startDate: sub.startDate.toLocaleDateString('en-IN'),
        endDate: sub.endDate.toLocaleDateString('en-IN'),
        daysRemaining,
        amount: sub.amount,
        paymentStatus: sub.paymentStatus,
        status: sub.status,
        autoRenewal: sub.autoRenewal
      }
    })

    // Stats
    const stats = {
      total: subscriptionsWithDays.length,
      expiring7Days: subscriptionsWithDays.filter(s => s.daysRemaining > 0 && s.daysRemaining <= 7).length,
      expiring30Days: subscriptionsWithDays.filter(s => s.daysRemaining > 0 && s.daysRemaining <= 30).length,
      overdue: subscriptionsWithDays.filter(s => s.daysRemaining < 0 || s.paymentStatus === 'OVERDUE').length
    }

    return NextResponse.json(
      {
        success: true,
        stats,
        subscriptions: subscriptionsWithDays
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error fetching reminder subscriptions:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch subscriptions' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= POST - Send reminders ================= */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { 
      subscriptionIds, 
      reminderType, // 'expiry' | 'payment' | 'renewal'
      senderId 
    } = body

    if (!subscriptionIds || !Array.isArray(subscriptionIds) || subscriptionIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Subscription IDs are required' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Fetch subscriptions with their related entities
    const subscriptions = await prisma.subscription.findMany({
      where: {
        id: { in: subscriptionIds }
      },
      include: {
        organization: { select: { name: true, email: true } },
        vendor: { select: { name: true, email: true } },
        device: { 
          select: { 
            deviceName: true,
            user: { select: { email: true, name: true } }
          } 
        },
        plan: { select: { name: true } }
      }
    })

    const results = {
      sent: [] as any[],
      failed: [] as any[],
      skipped: [] as any[]
    }

    for (const sub of subscriptions) {
      // Get email based on subscription type
      let email: string | null = null
      let recipientName: string | null = null

      if (sub.subscriptionType === 'ORGANIZATION' && sub.organization) {
        email = sub.organization.email
        recipientName = sub.organization.name
      } else if (sub.subscriptionType === 'VENDOR' && sub.vendor) {
        email = sub.vendor.email
        recipientName = sub.vendor.name
      } else if (sub.subscriptionType === 'DEVICE' && sub.device?.user) {
        email = sub.device.user.email
        recipientName = sub.device.user.name
      }

      if (!email) {
        results.skipped.push({
          id: sub.id,
          subscriptionNumber: sub.subscriptionNumber,
          reason: 'No email address found'
        })
        continue
      }

      try {
        // Calculate days remaining
        const endDate = new Date(sub.endDate)
        const today = new Date()
        const daysRemaining = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

        // Prepare email content based on reminder type
        let subject = ''
        let message = ''

        switch (reminderType) {
          case 'expiry':
            subject = `⚠️ Subscription Expiring Soon - ${sub.subscriptionNumber}`
            message = `
Dear ${recipientName},

Your subscription (${sub.subscriptionNumber}) is expiring ${daysRemaining > 0 ? `in ${daysRemaining} days` : 'today'}.

Subscription Details:
- Plan: ${sub.plan?.name || 'Custom Plan'}
- End Date: ${sub.endDate.toLocaleDateString('en-IN')}
- Amount: ₹${sub.amount.toLocaleString('en-IN')}

${sub.autoRenewal 
  ? 'Your subscription is set to auto-renew. Please ensure your payment method is up to date.'
  : 'Please renew your subscription to continue enjoying our services.'}

Thank you for your business!
            `.trim()
            break

          case 'payment':
            subject = `💳 Payment Reminder - ${sub.subscriptionNumber}`
            message = `
Dear ${recipientName},

This is a reminder that payment for your subscription (${sub.subscriptionNumber}) is ${sub.paymentStatus === 'OVERDUE' ? 'overdue' : 'pending'}.

Payment Details:
- Amount Due: ₹${sub.amount.toLocaleString('en-IN')}
- Due Date: ${sub.dueDate?.toLocaleDateString('en-IN') || sub.endDate.toLocaleDateString('en-IN')}
- Status: ${sub.paymentStatus}

Please complete the payment to avoid service interruption.

Thank you!
            `.trim()
            break

          case 'renewal':
            subject = `🔄 Renewal Notice - ${sub.subscriptionNumber}`
            message = `
Dear ${recipientName},

Your subscription (${sub.subscriptionNumber}) is due for renewal.

Current Subscription:
- Plan: ${sub.plan?.name || 'Custom Plan'}
- End Date: ${sub.endDate.toLocaleDateString('en-IN')}

Renew now to continue enjoying uninterrupted service!

Thank you for being a valued customer.
            `.trim()
            break
        }

        // In production, integrate with email service like:
        // - SendGrid
        // - AWS SES
        // - Nodemailer
        // - Resend
        
        // For now, we'll simulate email sending
        console.log(`📧 Sending ${reminderType} reminder to ${email}`)
        console.log(`Subject: ${subject}`)
        console.log(`Message: ${message}`)

        // Simulate API call to email service
        // const emailResponse = await sendEmail({ to: email, subject, message })

        // Record the reminder (if you have the SubscriptionReminder model)
        // await prisma.subscriptionReminder.create({
        //   data: {
        //     subscriptionId: sub.id,
        //     reminderType: reminderType.toUpperCase(),
        //     sentTo: email,
        //     sentBy: senderId || null,
        //     status: 'SENT'
        //   }
        // })

        // Update subscription's last reminder sent
        await prisma.subscription.update({
          where: { id: sub.id },
          data: {
            // lastReminderSent: new Date(), // Uncomment if field exists
            // reminderCount: { increment: 1 }, // Uncomment if field exists
            updatedAt: new Date()
          }
        })

        results.sent.push({
          id: sub.id,
          subscriptionNumber: sub.subscriptionNumber,
          email,
          recipientName
        })

      } catch (emailError) {
        console.error(`Failed to send reminder for ${sub.subscriptionNumber}:`, emailError)
        results.failed.push({
          id: sub.id,
          subscriptionNumber: sub.subscriptionNumber,
          reason: 'Email sending failed'
        })
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: `Reminders processed: ${results.sent.length} sent, ${results.failed.length} failed, ${results.skipped.length} skipped`,
        results
      },
      { headers: corsHeaders }
    )

  } catch (error) {
    console.error('Error sending reminders:', error)
    return NextResponse.json(
      { success: false, error: `Failed to send reminders: ${error}` },
      { status: 500, headers: corsHeaders }
    )
  }
}