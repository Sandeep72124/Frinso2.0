import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new Response(null, { headers: corsHeaders })
}

export async function GET() {
  const users = await prisma.appUser.findMany({
    include: {
      organization: { select: { name: true } },
      vendor: { select: { name: true } },
    },
  })

  let csv = 'Name,Email,Role,Organization,Vendor,Active\n'

  users.forEach((u) => {
    csv += `"${u.name}","${u.email}","${u.role}","${u.organization.name}","${u.vendor?.name ?? ''}","${u.isActive}"\n`
  })

  return new Response(csv, {
    headers: {
      ...corsHeaders,
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename="users_export.csv"',
    },
  })
}
