import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const email = 'services@frinsotech.com'

  await prisma.user.upsert({
    where: {
      email_role: {
        email,
        role: 'SUPER_ADMIN',
      },
    },
    update: {},
    create: {
      email,
      password: await bcrypt.hash('dev@admin#2026', 10),
      role: 'SUPER_ADMIN',
    },
  })

  await prisma.user.upsert({
    where: {
      email_role: {
        email,
        role: 'ADMIN',
      },
    },
    update: {},
    create: {
      email,
      password: await bcrypt.hash('dev@admin#2025', 10),
      role: 'ADMIN',
    },
  })
}

main()
