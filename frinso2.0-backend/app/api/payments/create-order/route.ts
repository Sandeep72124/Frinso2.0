import Razorpay from 'razorpay'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!
})

function calculateAmount(plan: any, duration: number): number {
  const baseDurationMonths = plan.duration / 30
  const pricePerMonth = plan.totalPrice / baseDurationMonths
  const newDurationMonths = duration / 30

  let amount = pricePerMonth * newDurationMonths
  return Math.round(amount)
}

export async function POST(req: Request) {
  const { planId, duration } = await req.json()

  if (!planId || !duration) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const plan = await prisma.subscriptionPlan.findUnique({
    where: { id: planId }
  })

  if (!plan) {
    return NextResponse.json({ error: 'Plan not found' }, { status: 404 })
  }

  const amount = calculateAmount(plan, duration)

  const order = await razorpay.orders.create({
    amount: amount * 100,
    currency: 'INR',
    receipt: `sub_${Date.now()}`,
    notes: {
      planId: plan.id.toString(),
    }
  })

  return NextResponse.json({
    orderId: order.id,
    amount,
    currency: 'INR',
    key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
  })
}
