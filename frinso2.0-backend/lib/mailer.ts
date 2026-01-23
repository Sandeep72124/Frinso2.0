import nodemailer from 'nodemailer'

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export async function sendResetPasswordEmail(
  to: string,
  resetLink: string,
  role: string
) {
  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: `Reset your Frinso ${role.replace('_', ' ')} password`,
    html: `
      <div style="font-family:Arial, sans-serif; line-height:1.6">
        <h2>Reset Your Password</h2>
        <p>You requested a password reset for your <b>${role}</b> account.</p>

        <p>
          <a href="${resetLink}"
             style="background:#10b981;color:#fff;padding:12px 18px;
             text-decoration:none;border-radius:6px;display:inline-block">
            Reset Password
          </a>
        </p>

        <p>This link will expire in <b>15 minutes</b>.</p>
        <p>If you didn’t request this, please ignore this email.</p>

        <hr />
        <p style="font-size:12px;color:#777">
          © Frinso Technologies Pvt Ltd
        </p>
      </div>
    `,
  })
}
