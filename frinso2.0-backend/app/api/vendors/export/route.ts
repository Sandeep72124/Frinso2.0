import { prisma } from '@/lib/prisma'

/* ================= CORS HEADERS ================= */
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

/* ================= OPTIONS ================= */
export async function OPTIONS() {
  return new Response(null, { headers: corsHeaders })
}

/* ================= GET (EXPORT CSV) ================= */
export async function GET() {
  try {
    const vendors = await prisma.vendor.findMany({
      include: {
        organization: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    /* ===== CSV HEADER ===== */
    let csv = 'Vendor Name,Email,Contact,Organization\n'

    /* ===== CSV ROWS ===== */
    vendors.forEach((v) => {
      csv += `"${v.name}","${v.email}","${v.contactNumber}","${v.organization.name}"\n`
    })

    return new Response(csv, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="vendors_export.csv"',
      },
    })
  } catch (error) {
    console.error('Vendor export error:', error)
    return new Response(
      JSON.stringify({ error: 'Failed to export vendors' }),
      {
        status: 500,
        headers: corsHeaders,
      }
    )
  }
}
