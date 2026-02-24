// app/api/subscriptions/subscription-reminders/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import nodemailer from 'nodemailer'

/* ================= CORS ================= */
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= EMAIL CONFIGURATION ================= */
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_PORT === '465', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
})

/* ================= HELPER: Parse Date ================= */
function parseIndianDate(dateStr: string): Date {
  // Handle both formats: "DD/MM/YYYY" and ISO dates
  if (dateStr.includes('/')) {
    const [day, month, year] = dateStr.split('/')
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
  }
  return new Date(dateStr)
}

/* ================= HELPER: Format Date for Display ================= */
function formatDate(date: Date): string {
  return date.toLocaleDateString('en-IN', { 
    day: '2-digit', 
    month: 'short', 
    year: 'numeric' 
  })
}

/* ================= EMAIL TEMPLATES ================= */
function getEmailTemplate(type: string, data: {
  name: string
  subscriptionNumber: string
  planName: string
  endDate: string
  amount: number
  daysRemaining?: number
  autoRenewal?: boolean
}) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const daysText = data.daysRemaining !== undefined 
    ? (data.daysRemaining > 0 
        ? `${data.daysRemaining} days remaining` 
        : `${Math.abs(data.daysRemaining)} days overdue`)
    : ''
  
  const templates: Record<string, { subject: string; html: string }> = {
    expiry_7days: {
      subject: `⚠️ Subscription Expiring in ${data.daysRemaining} Days - ${data.subscriptionNumber}`,
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f8fafc; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: linear-gradient(135deg, #f59e0b, #d97706); padding: 30px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 28px; font-weight: 800; }
    .header p { color: white; margin: 10px 0 0; font-size: 14px; opacity: 0.95; }
    .content { padding: 40px 30px; }
    .alert-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
    .alert-box h2 { margin: 0 0 8px; color: #92400e; font-size: 20px; }
    .alert-box p { margin: 0; color: #78350f; font-size: 15px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 30px 0; }
    .info-item { background: #f8fafc; padding: 15px; border-radius: 8px; border: 2px solid #e2e8f0; }
    .info-label { font-size: 12px; color: #64748b; font-weight: 600; margin-bottom: 4px; }
    .info-value { font-size: 16px; color: #0f172a; font-weight: 700; }
    .cta-button { display: inline-block; background: linear-gradient(135deg, #6366f1, #4f46e5); color: white !important; padding: 16px 40px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 15px; margin: 20px 0; }
    .footer { background: #f8fafc; padding: 25px; text-align: center; border-top: 2px solid #e2e8f0; }
    .footer p { margin: 5px 0; font-size: 13px; color: #64748b; }
    @media only screen and (max-width: 600px) {
      .info-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚠️ Subscription Expiring Soon</h1>
      <p>Action required to continue services</p>
    </div>
    
    <div class="content">
      <p style="font-size: 16px; color: #0f172a;">Dear <strong>${data.name}</strong>,</p>
      
      <div class="alert-box">
        <h2>⏰ ${daysText}</h2>
        <p>Your subscription will expire on <strong>${data.endDate}</strong></p>
      </div>

      <h3 style="color: #0f172a; margin-bottom: 20px;">Subscription Details</h3>
      
      <div class="info-grid">
        <div class="info-item">
          <div class="info-label">Subscription ID</div>
          <div class="info-value">${data.subscriptionNumber}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Plan</div>
          <div class="info-value">${data.planName}</div>
        </div>
        <div class="info-item">
          <div class="info-label">End Date</div>
          <div class="info-value">${data.endDate}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Amount</div>
          <div class="info-value">₹${data.amount.toLocaleString('en-IN')}</div>
        </div>
      </div>

      ${data.autoRenewal 
        ? `<div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; color: #065f46; font-size: 14px;">
              ✅ <strong>Auto-Renewal Enabled:</strong> Your subscription will renew automatically.
            </p>
           </div>`
        : `<div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; color: #991b1b; font-size: 14px;">
              ⚠️ <strong>Action Required:</strong> Please renew your subscription to continue services.
            </p>
           </div>`
      }
      
      <p style="color: #475569; font-size: 15px; line-height: 1.6;">
        To ensure uninterrupted service, please renew your subscription before it expires.
      </p>

      <center>
        <a href="${baseUrl}/home/my-subscriptions" class="cta-button">
          🔄 Renew Now
        </a>
      </center>
    </div>

    <div class="footer">
      <p><strong>Frinso IoT Platform</strong></p>
      <p>Thank you for choosing Frinso IoT! 🚀</p>
      <p style="color: #94a3b8; margin-top: 15px; font-size: 12px;">
        This is an automated reminder. Please do not reply to this email.<br/>
        Need help? Contact <a href="mailto:support@frinso.com" style="color: #6366f1;">support@frinso.com</a>
      </p>
    </div>
  </div>
</body>
</html>
      `
    },
    
    expiry_3days: {
      subject: `🚨 URGENT: Subscription Expiring in ${data.daysRemaining} Days - ${data.subscriptionNumber}`,
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #fef2f2; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: linear-gradient(135deg, #ef4444, #dc2626); padding: 30px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 28px; font-weight: 800; }
    .content { padding: 40px 30px; }
    .alert-box { background: #fee2e2; border: 3px solid #ef4444; padding: 20px; border-radius: 12px; text-align: center; margin-bottom: 30px; }
    .alert-box h2 { margin: 0 0 10px; color: #991b1b; font-size: 24px; }
    .alert-box p { margin: 0; color: #7f1d1d; font-size: 18px; font-weight: 600; }
    .amount-box { background: linear-gradient(135deg, #fee2e2, #fecaca); padding: 25px; border-radius: 12px; text-align: center; margin: 25px 0; border: 2px solid #ef4444; }
    .amount-box h3 { margin: 0 0 8px; color: #991b1b; font-size: 14px; }
    .amount-box p { margin: 0; font-size: 36px; font-weight: 800; color: #991b1b; }
    .cta-button { display: inline-block; background: linear-gradient(135deg, #ef4444, #dc2626); color: white !important; padding: 18px 50px; border-radius: 10px; text-decoration: none; font-weight: 800; font-size: 16px; margin: 20px 0; box-shadow: 0 10px 30px rgba(239, 68, 68, 0.3); }
    .footer { background: #f8fafc; padding: 25px; text-align: center; border-top: 2px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🚨 URGENT: Expiring Soon</h1>
    </div>
    
    <div class="content">
      <p style="font-size: 18px; color: #991b1b; font-weight: 600;">Dear <strong>${data.name}</strong>,</p>
      
      <div class="alert-box">
        <h2>⏰ ${daysText.toUpperCase()}</h2>
        <p>Expires: ${data.endDate}</p>
      </div>

      <div class="amount-box">
        <h3>RENEWAL AMOUNT</h3>
        <p>₹${data.amount.toLocaleString('en-IN')}</p>
      </div>

      <p style="color: #991b1b; font-size: 16px; line-height: 1.6; font-weight: 600; text-align: center;">
        ⚠️ IMMEDIATE ACTION REQUIRED ⚠️<br/>
        Renew now to avoid service interruption!
      </p>

      <center>
        <a href="${baseUrl}/home/my-subscriptions" class="cta-button">
          RENEW IMMEDIATELY
        </a>
      </center>
      
      <p style="color: #64748b; font-size: 13px; text-align: center; margin-top: 20px;">
        Subscription: ${data.subscriptionNumber}<br/>
        Plan: ${data.planName}
      </p>
    </div>

    <div class="footer">
      <p><strong>Frinso IoT Platform</strong></p>
      <p style="color: #94a3b8; font-size: 12px; margin-top: 15px;">
        Need immediate assistance? Contact <a href="mailto:support@frinso.com" style="color: #ef4444;">support@frinso.com</a>
      </p>
    </div>
  </div>
</body>
</html>
      `
    },
    
    payment_overdue: {
      subject: `❌ OVERDUE: Payment Required - ${data.subscriptionNumber}`,
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #fef2f2; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: #991b1b; padding: 30px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 28px; font-weight: 800; }
    .content { padding: 40px 30px; }
    .overdue-box { background: white; border: 4px solid #991b1b; padding: 30px; border-radius: 12px; text-align: center; margin: 25px 0; }
    .overdue-box h2 { margin: 0 0 15px; color: #991b1b; font-size: 16px; }
    .overdue-box .amount { font-size: 42px; font-weight: 800; color: #991b1b; margin: 0; }
    .overdue-box .days { margin: 10px 0 0; color: #7f1d1d; font-size: 18px; font-weight: 600; }
    .cta-button { display: inline-block; background: #991b1b; color: white !important; padding: 20px 60px; border-radius: 10px; text-decoration: none; font-weight: 800; font-size: 18px; margin: 30px 0; box-shadow: 0 10px 40px rgba(153, 27, 27, 0.4); }
    .footer { background: #f8fafc; padding: 25px; text-align: center; border-top: 2px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>❌ PAYMENT OVERDUE</h1>
    </div>
    
    <div class="content">
      <p style="font-size: 18px; color: #991b1b; font-weight: 600;">Dear <strong>${data.name}</strong>,</p>
      
      <div style="background: #fee2e2; border-left: 4px solid #991b1b; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <p style="margin: 0; color: #7f1d1d; font-size: 16px; font-weight: 600;">
          Your payment is overdue. Please clear your dues immediately to avoid service suspension.
        </p>
      </div>

      <div class="overdue-box">
        <h2>OUTSTANDING AMOUNT</h2>
        <p class="amount">₹${data.amount.toLocaleString('en-IN')}</p>
        ${data.daysRemaining !== undefined && data.daysRemaining < 0 
          ? `<p class="days">${Math.abs(data.daysRemaining)} Days Overdue</p>` 
          : ''}
      </div>

      <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <p style="margin: 0; font-size: 13px; color: #7f1d1d;">
          <strong>Subscription:</strong> ${data.subscriptionNumber}<br/>
          <strong>Plan:</strong> ${data.planName}<br/>
          <strong>Expired On:</strong> ${data.endDate}
        </p>
      </div>

      <center>
        <a href="${baseUrl}/home/my-subscriptions" class="cta-button">
          PAY NOW
        </a>
      </center>
      
      <p style="color: #991b1b; font-size: 14px; text-align: center; font-weight: 600;">
        ⚠️ Service will be suspended if payment is not received
      </p>
    </div>

    <div class="footer">
      <p><strong>Frinso IoT Platform</strong></p>
      <p style="color: #94a3b8; font-size: 12px; margin-top: 15px;">
        For payment assistance: <a href="mailto:billing@frinso.com" style="color: #991b1b;">billing@frinso.com</a>
      </p>
    </div>
  </div>
</body>
</html>
      `
    },
    
    renewal: {
      subject: `🔄 Renewal Reminder - ${data.subscriptionNumber}`,
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f8fafc; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: linear-gradient(135deg, #8b5cf6, #7c3aed); padding: 30px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 28px; font-weight: 800; }
    .content { padding: 40px 30px; }
    .info-box { background: #f5f3ff; border-left: 4px solid #8b5cf6; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .amount { font-size: 28px; font-weight: 800; color: #7c3aed; margin: 10px 0; }
    .cta-button { display: inline-block; background: linear-gradient(135deg, #8b5cf6, #7c3aed); color: white !important; padding: 16px 40px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 15px; margin: 20px 0; }
    .footer { background: #f8fafc; padding: 25px; text-align: center; border-top: 2px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🔄 Time to Renew</h1>
    </div>
    
    <div class="content">
      <p style="font-size: 16px; color: #0f172a;">Dear <strong>${data.name}</strong>,</p>
      
      <p style="color: #475569; font-size: 15px; line-height: 1.6;">
        Your subscription is ready for renewal. Continue enjoying uninterrupted services with Frinso IoT.
      </p>

      <div class="info-box">
        <p style="margin: 0; font-size: 14px; color: #5b21b6;">
          <strong>Subscription:</strong> ${data.subscriptionNumber}<br/>
          <strong>Plan:</strong> ${data.planName}
        </p>
        <p class="amount">₹${data.amount.toLocaleString('en-IN')}</p>
      </div>

      <center>
        <a href="${baseUrl}/home/my-subscriptions" class="cta-button">
          Renew Now
        </a>
      </center>
    </div>

    <div class="footer">
      <p><strong>Frinso IoT Platform</strong></p>
      <p style="color: #94a3b8; font-size: 12px; margin-top: 15px;">
        Questions? Contact <a href="mailto:support@frinso.com" style="color: #8b5cf6;">support@frinso.com</a>
      </p>
    </div>
  </div>
</body>
</html>
      `
    }
  }
  
  return templates[type] || templates.expiry_7days
}

/* ================= SMS TEMPLATES ================= */
function getSMSTemplate(type: string, data: { 
  name: string
  subscriptionNumber: string
  amount: number
  daysRemaining?: number 
}): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  
  const templates: Record<string, string> = {
    expiry_7days: `Hi ${data.name}, Your Frinso subscription ${data.subscriptionNumber} expires in ${data.daysRemaining} days. Renew for ₹${data.amount}: ${baseUrl}/home/my-subscriptions`,
    expiry_3days: `URGENT: ${data.name}, Your subscription ${data.subscriptionNumber} expires in ${data.daysRemaining} DAYS! Pay ₹${data.amount} now: ${baseUrl}/home/my-subscriptions`,
    payment_overdue: `OVERDUE: ${data.name}, Payment of ₹${data.amount} for ${data.subscriptionNumber} is ${data.daysRemaining ? Math.abs(data.daysRemaining) : 0} days overdue. Pay now: ${baseUrl}/home/my-subscriptions`,
    renewal: `Hi ${data.name}, Time to renew ${data.subscriptionNumber}! Amount: ₹${data.amount}. Renew: ${baseUrl}/home/my-subscriptions`
  }
  
  return templates[type] || templates.expiry_7days
}

/* ================= SEND EMAIL ================= */
async function sendEmail(to: string, template: { subject: string; html: string }) {
  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Frinso IoT" <${process.env.SMTP_USER}>`,
      to,
      subject: template.subject,
      html: template.html
    })
    console.log(`✅ Email sent to ${to}: ${info.messageId}`)
    return { success: true, messageId: info.messageId }
  } catch (error: any) {
    console.error(`❌ Email failed for ${to}:`, error)
    return { success: false, error: error.message }
  }
}

/* ================= SEND SMS ================= */
async function sendSMS(to: string, message: string) {
  try {
    // TODO: Integrate your SMS provider here
    // Example for MSG91, Twilio, etc.
    console.log(`📱 SMS to ${to}: ${message}`)
    
    // Uncomment and configure when you have SMS service
    /*
    const response = await fetch('YOUR_SMS_GATEWAY_URL', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: to,
        message: message,
        apiKey: process.env.SMS_API_KEY
      })
    })
    */
    
    return { success: true }
  } catch (error: any) {
    console.error(`❌ SMS failed for ${to}:`, error)
    return { success: false, error: error.message }
  }
}

/* ================= GET - Fetch subscriptions needing reminders ================= */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // Fetch all active subscriptions
    const subscriptions = await prisma.subscription.findMany({
      where: {
        status: { in: ['ACTIVE', 'SCHEDULED'] }
      },
      include: {
        organization: {
          select: { 
            name: true, 
            email: true, 
            contactNumber: true 
          }
        },
        vendor: {
          select: { 
            name: true, 
            email: true, 
            contactNumber: true 
          }
        },
        device: {
          include: {
            user: {
              select: {
                name: true,
                email: true,
                contactNumber: true
              }
            }
          }
        },
        plan: {
          select: { name: true }
        }
      },
      orderBy: { endDate: 'asc' }
    })

    // Process subscriptions
    const subscriptionsWithDays = subscriptions
      .map((sub) => {
        // Parse end date properly
        const endDate = parseIndianDate(sub.endDate.toISOString())
        const daysRemaining = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

        // Get entity details
        let name = 'N/A'
        let email: string | null = null
        let phone: string | null = null

        if (sub.subscriptionType === 'ORGANIZATION' && sub.organization) {
          name = sub.organization.name
          email = sub.organization.email
          phone = sub.organization.contactNumber
        } else if (sub.subscriptionType === 'VENDOR' && sub.vendor) {
          name = sub.vendor.name
          email = sub.vendor.email
          phone = sub.vendor.contactNumber
        } else if (sub.subscriptionType === 'DEVICE' && sub.device?.user) {
          name = sub.device.user.name
          email = sub.device.user.email
          phone = sub.device.user.contactNumber
        }

        return {
          id: sub.id,
          subscriptionNumber: sub.subscriptionNumber,
          type: sub.subscriptionType,
          name,
          email,
          phone,
          planName: sub.plan?.name || sub.planName || 'Custom',
          startDate: formatDate(parseIndianDate(sub.startDate.toISOString())),
          endDate: formatDate(endDate),
          daysRemaining,
          amount: Number(sub.amount),
          paymentStatus: sub.paymentStatus,
          status: sub.status,
          autoRenewal: sub.autoRenewal,
          lastReminderSent: sub.lastReminderSent?.toISOString() || null,
          reminderCount: sub.reminderCount || 0
        }
      })
      .filter(sub => {
        // Filter based on type
        if (type === 'expiring_7') return sub.daysRemaining > 0 && sub.daysRemaining <= 7
        if (type === 'expiring_30') return sub.daysRemaining > 0 && sub.daysRemaining <= 30
        if (type === 'overdue') return sub.daysRemaining < 0 || sub.paymentStatus === 'OVERDUE'
        return true
      })

    // Calculate stats
    const stats = {
      total: subscriptionsWithDays.length,
      expiring7Days: subscriptionsWithDays.filter(s => s.daysRemaining > 0 && s.daysRemaining <= 7).length,
      expiring30Days: subscriptionsWithDays.filter(s => s.daysRemaining > 0 && s.daysRemaining <= 30).length,
      overdue: subscriptionsWithDays.filter(s => s.daysRemaining < 0 || s.paymentStatus === 'OVERDUE').length
    }

    return NextResponse.json(
      { success: true, stats, subscriptions: subscriptionsWithDays }, 
      { headers: corsHeaders }
    )
  } catch (error: any) {
    console.error('GET Error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch subscriptions' }, 
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= POST - Send reminders ================= */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { subscriptionIds, reminderType, channel = 'both' } = body

    // Validate input
    if (!subscriptionIds || !Array.isArray(subscriptionIds) || subscriptionIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Subscription IDs are required' }, 
        { status: 400, headers: corsHeaders }
      )
    }

    if (!reminderType) {
      return NextResponse.json(
        { success: false, error: 'Reminder type is required' }, 
        { status: 400, headers: corsHeaders }
      )
    }

    // Fetch subscriptions
    const subscriptions = await prisma.subscription.findMany({
      where: { id: { in: subscriptionIds } },
      include: {
        organization: {
          select: { 
            name: true, 
            email: true, 
            contactNumber: true 
          }
        },
        vendor: {
          select: { 
            name: true, 
            email: true, 
            contactNumber: true 
          }
        },
        device: {
          include: {
            user: {
              select: {
                name: true,
                email: true,
                contactNumber: true
              }
            }
          }
        },
        plan: {
          select: { name: true }
        }
      }
    })

    const results: {
      sent: Array<{ 
        id: number
        subscriptionNumber: string
        emailSent: boolean
        smsSent: boolean
        sentTo: string
      }>
      failed: Array<{ id: number; subscriptionNumber: string; reason: string }>
      skipped: Array<{ id: number; subscriptionNumber: string; reason: string }>
    } = {
      sent: [],
      failed: [],
      skipped: []
    }

    const today = new Date()

    // Process each subscription
    for (const sub of subscriptions) {
      try {
        // Get entity details
        let name = 'Customer'
        let email: string | null = null
        let phone: string | null = null

        if (sub.subscriptionType === 'ORGANIZATION' && sub.organization) {
          name = sub.organization.name
          email = sub.organization.email
          phone = sub.organization.contactNumber
        } else if (sub.subscriptionType === 'VENDOR' && sub.vendor) {
          name = sub.vendor.name
          email = sub.vendor.email
          phone = sub.vendor.contactNumber
        } else if (sub.subscriptionType === 'DEVICE' && sub.device?.user) {
          name = sub.device.user.name
          email = sub.device.user.email
          phone = sub.device.user.contactNumber
        }

        // Check if contact info available
        if (!email && !phone) {
          results.skipped.push({ 
            id: sub.id,
            subscriptionNumber: sub.subscriptionNumber,
            reason: 'No contact information available' 
          })
          continue
        }

        // Calculate days remaining
        const endDate = parseIndianDate(sub.endDate.toISOString())
        const daysRemaining = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

        // Prepare template data
        const templateData = {
          name,
          subscriptionNumber: sub.subscriptionNumber,
          planName: sub.plan?.name || sub.planName || 'Custom Plan',
          endDate: formatDate(endDate),
          amount: Number(sub.amount),
          daysRemaining,
          autoRenewal: sub.autoRenewal
        }

        let emailSent = false
        let smsSent = false

        // Send Email
        if ((channel === 'email' || channel === 'both') && email) {
          const template = getEmailTemplate(reminderType, templateData)
          const result = await sendEmail(email, template)
          emailSent = result.success
        }

        // Send SMS
        if ((channel === 'sms' || channel === 'both') && phone) {
          const message = getSMSTemplate(reminderType, templateData)
          const result = await sendSMS(phone, message)
          smsSent = result.success
        }

        // Log reminder in database
        if (emailSent || smsSent) {
          await prisma.subscriptionReminder.create({
            data: {
              subscriptionId: sub.id,
              reminderType: reminderType.toUpperCase(),
              sentTo: email || phone || '',
              status: 'SENT'
            }
          })

          // Update subscription
          await prisma.subscription.update({
            where: { id: sub.id },
            data: { 
              lastReminderSent: new Date(),
              reminderCount: { increment: 1 },
              updatedAt: new Date() 
            }
          })

          results.sent.push({
            id: sub.id,
            subscriptionNumber: sub.subscriptionNumber,
            emailSent,
            smsSent,
            sentTo: email || phone || ''
          })
        } else {
          results.failed.push({
            id: sub.id,
            subscriptionNumber: sub.subscriptionNumber,
            reason: 'Failed to send email and SMS'
          })
        }

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 300))

      } catch (error: any) {
        console.error(`Error processing subscription ${sub.id}:`, error)
        results.failed.push({ 
          id: sub.id,
          subscriptionNumber: sub.subscriptionNumber,
          reason: error.message || 'Unknown error' 
        })
      }
    }

    return NextResponse.json({
      success: true,
      message: `Sent: ${results.sent.length}, Failed: ${results.failed.length}, Skipped: ${results.skipped.length}`,
      results
    }, { headers: corsHeaders })

  } catch (error: any) {
    console.error('POST Error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to send reminders' }, 
      { status: 500, headers: corsHeaders }
    )
  }
}