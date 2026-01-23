import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import crypto from 'crypto'
import { sendResetPasswordEmail } from '@/lib/mailer'

const ALLOWED_ORIGIN = 'http://localhost:3001'

/* ------------------ CORS PREFLIGHT ------------------ */
export async function OPTIONS() {
  return NextResponse.json(
    {},
    {
      headers: {
        'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Credentials': 'true',
      },
    }
  )
}

/* ------------------ FORGOT PASSWORD ------------------ */
export async function POST(req: Request) {
  try {
    const { email } = await req.json()

    if (!email) {
      return NextResponse.json(
        { message: 'Email is required' },
        { status: 400 }
      )
    }

    const users = await prisma.user.findMany({
      where: { email, isActive: true },
    })

    // SECURITY: Do not reveal whether email exists
    if (users.length === 0) {
      return successResponse()
    }

    const expiresAt = new Date(Date.now() + 1000 * 60 * 15) // 15 minutes

    for (const user of users) {
      const token = crypto.randomBytes(32).toString('hex')

      await prisma.passwordResetToken.create({
        data: {
          token,
          userId: user.id,
          expiresAt,
        },
      })

      const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`

      await sendResetPasswordEmail(
        user.email,
        resetLink,
        user.role
      )
    }

    return successResponse()
  } catch (error) {
    console.error('Forgot password error:', error)

    return NextResponse.json(
      { message: 'Something went wrong' },
      {
        status: 500,
        headers: {
          'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
          'Access-Control-Allow-Credentials': 'true',
        },
      }
    )
  }
}

/* ------------------ COMMON RESPONSE ------------------ */
function successResponse() {
  return NextResponse.json(
    { message: 'If the email exists, a reset link has been sent.' },
    {
      headers: {
        'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
        'Access-Control-Allow-Credentials': 'true',
      },
    }
  )
}
