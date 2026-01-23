import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/* ================= CORS ================= */
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

/* ================= OPTIONS ================= */
export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= GET - Fetch All Tickets ================= */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const statsOnly = searchParams.get('stats')

    // If stats parameter is present, return only statistics
    if (statsOnly === 'true') {
      const totalTickets = await prisma.ticket.count()
      const openTickets = await prisma.ticket.count({ where: { status: 'Open' } })
      const inProgressTickets = await prisma.ticket.count({ where: { status: 'In Progress' } })
      const resolvedTickets = await prisma.ticket.count({ where: { status: 'Resolved' } })
      const closedTickets = await prisma.ticket.count({ where: { status: 'Closed' } })

      return NextResponse.json(
        {
          success: true,
          total: totalTickets,
          open: openTickets,
          inProgress: inProgressTickets,
          resolved: resolvedTickets,
          closed: closedTickets
        },
        { headers: corsHeaders }
      )
    }

    // Otherwise, return full ticket list
    const tickets = await prisma.ticket.findMany({
      include: {
        device: {
          select: {
            deviceName: true
          }
        },
        createdByUser: {
          select: {
            name: true
          }
        },
        resolvedByUser: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    const formattedTickets = tickets.map(ticket => ({
      id: ticket.id,
      ticketNumber: ticket.ticketNumber,
      deviceName: ticket.device?.deviceName || 'N/A',
      category: ticket.category,
      message: ticket.message,
      contactPerson: ticket.contactPerson,
      contactNumber: ticket.contactNumber,
      onSiteAvailability: ticket.onSiteAvailability,
      attachments: ticket.attachments,
      status: ticket.status,
      createdBy: ticket.createdByUser?.name || 'N/A',
      createdAt: ticket.createdAt ? new Date(ticket.createdAt).toLocaleString('en-IN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }) : 'N/A',
      resolvedBy: ticket.resolvedByUser?.name || null,
      resolvedAt: ticket.resolvedAt ? new Date(ticket.resolvedAt).toLocaleString('en-IN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }) : null
    }))

    return NextResponse.json(
      {
        success: true,
        count: formattedTickets.length,
        tickets: formattedTickets
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error fetching tickets:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch tickets', tickets: [] },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= POST - Create New Ticket ================= */
export async function POST(request: NextRequest) {
  try {
    // Parse JSON body
    const body = await request.json()
    const {
      deviceId,
      category,
      message,
      contactPerson,
      contactNumber,
      onSiteAvailability,
      createdBy,
      attachments
    } = body

    console.log('Received ticket data:', body)

    // Validate required fields
    if (!deviceId || !category || !message) {
      return NextResponse.json(
        { success: false, error: 'Device, category, and message are required' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Generate ticket number (e.g., TKT-20260106-0001)
    const today = new Date()
    const dateStr = today.toISOString().split('T')[0].replace(/-/g, '')
    
    // Get count of today's tickets to generate sequential number
    const todayStart = new Date(today.setHours(0, 0, 0, 0))
    const todayEnd = new Date(today.setHours(23, 59, 59, 999))
    
    const todayTicketsCount = await prisma.ticket.count({
      where: {
        createdAt: {
          gte: todayStart,
          lte: todayEnd
        }
      }
    })

    const ticketNumber = `TKT-${dateStr}-${String(todayTicketsCount + 1).padStart(4, '0')}`

    // Create ticket
    const ticket = await prisma.ticket.create({
      data: {
        ticketNumber,
        deviceId: parseInt(deviceId),
        category,
        message,
        contactPerson: contactPerson || null,
        contactNumber: contactNumber || null,
        onSiteAvailability: onSiteAvailability === true || onSiteAvailability === 'true',
        attachments: attachments || null,
        status: 'Open',
        createdById: createdBy || 1, // Default to user ID 1 if not provided
      },
      include: {
        device: {
          select: {
            deviceName: true
          }
        }
      }
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Ticket created successfully',
        ticket: {
          id: ticket.id,
          ticketNumber: ticket.ticketNumber,
          deviceName: ticket.device?.deviceName,
          category: ticket.category,
          status: ticket.status
        }
      },
      { status: 201, headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error creating ticket:', error)
    return NextResponse.json(
      { success: false, error: `Failed to create ticket: ${error}` },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= PUT - Update Ticket Status ================= */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { ticketId, status, resolvedBy } = body

    if (!ticketId || !status) {
      return NextResponse.json(
        { success: false, error: 'Ticket ID and status are required' },
        { status: 400, headers: corsHeaders }
      )
    }

    const updateData: any = {
      status
    }

    // If status is Resolved or Closed, set resolvedAt and resolvedBy
    if (status === 'Resolved' || status === 'Closed') {
      updateData.resolvedAt = new Date()
      if (resolvedBy) {
        updateData.resolvedById = resolvedBy
      }
    }

    const ticket = await prisma.ticket.update({
      where: { id: ticketId },
      data: updateData
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Ticket updated successfully',
        ticket
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error updating ticket:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update ticket' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= DELETE - Delete Ticket ================= */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const ticketId = searchParams.get('id')

    if (!ticketId) {
      return NextResponse.json(
        { success: false, error: 'Ticket ID is required' },
        { status: 400, headers: corsHeaders }
      )
    }

    await prisma.ticket.delete({
      where: { id: parseInt(ticketId) }
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Ticket deleted successfully'
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error deleting ticket:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete ticket' },
      { status: 500, headers: corsHeaders }
    )
  }
}