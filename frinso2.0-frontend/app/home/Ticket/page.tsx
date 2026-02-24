'use client'

import { useState, useEffect } from 'react'
import { X, Plus, Download, Search, Clock, CheckCircle, AlertCircle } from 'lucide-react'

interface Ticket {
  id: number
  ticketNumber: string
  deviceName: string
  category: string
  message: string
  contactPerson: string
  contactNumber: string
  onSiteAvailability: boolean
  attachments?: string
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed'
  createdBy: string
  createdById?: number
  organizationId?: number
  vendorId?: number
  createdAt: string
  resolvedBy?: string
  resolvedAt?: string
}

interface TicketFormData {
  deviceId: string
  category: string
  message: string
  contactPerson: string
  contactNumber: string
  onSiteAvailability: boolean
  attachments?: File | null
}

interface AuthUser {
  id: number
  name: string
  email: string
  role: 'SUPER_ADMIN' | 'ADMIN' | 'SUB_ADMIN' | 'ORGANIZATION' | 'VENDOR' | 'END_USER'
  organizationId?: number | null
  vendorId?: number | null
}

const TICKET_CATEGORIES = [
  'Device not working',
  'Network/SIM issue',
  'Data not showing',
  'Data mismatched',
  'Hardware issue',
  'Software issue',
  'Configuration issue',
  'Others'
]

function isAdminRole(role: string) {
  return ['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(role)
}

export default function TicketManagementPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [devices, setDevices] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  const [formData, setFormData] = useState<TicketFormData>({
    deviceId: '',
    category: '',
    message: '',
    contactPerson: '',
    contactNumber: '',
    onSiteAvailability: false,
    attachments: null
  })

  const [deviceSearch, setDeviceSearch] = useState('')
  const [showDeviceDropdown, setShowDeviceDropdown] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null)

  const [toast, setToast] = useState({ show: false, message: '', type: 'success' as 'success' | 'error' })

  // 🔥 Fetch current user first
  useEffect(() => {
    fetchCurrentUser()
  }, [])

  // 🔥 Fetch tickets and devices after user is loaded
  useEffect(() => {
    if (currentUser) {
      fetchTickets()
      fetchDevices()
    }
  }, [currentUser])

  // 🔥 NEW: Fetch current user
  async function fetchCurrentUser() {
    try {
      const res = await fetch('http://localhost:3000/api/auth/me', {
        credentials: 'include',
      })
      const data = await res.json()

      if (data?.success && data.user) {
        setCurrentUser(data.user)
        localStorage.setItem('user', JSON.stringify(data.user))
      } else {
        const cached = localStorage.getItem('user')
        if (cached) setCurrentUser(JSON.parse(cached))
      }
    } catch {
      const cached = localStorage.getItem('user')
      if (cached) setCurrentUser(JSON.parse(cached))
    }
  }

  // 🔥 FIXED: Fetch tickets with RBAC filtering
  const fetchTickets = async () => {
    if (!currentUser) return
    
    try {
      const params = new URLSearchParams()
      params.append('userId', currentUser.id.toString())
      params.append('userRole', currentUser.role)
      if (currentUser.organizationId) params.append('organizationId', currentUser.organizationId.toString())
      if (currentUser.vendorId) params.append('vendorId', currentUser.vendorId.toString())

      const res = await fetch(`http://localhost:3000/api/tickets?${params.toString()}`, { credentials: 'include' })
      const data = await res.json()
      
      let allTickets = data.tickets || []
      
      // 🔥 RBAC: Filter tickets based on user role
      // Admin roles see all tickets, others see only their own
      if (!isAdminRole(currentUser.role)) {
        allTickets = allTickets.filter((ticket: Ticket) => {
          // Check if ticket was created by current user
          const isCreator = ticket.createdById === currentUser.id || 
                           ticket.createdBy === currentUser.name ||
                           ticket.createdBy === currentUser.email
          
          // For Organization users - also show tickets from their org's devices
          if (currentUser.role === 'ORGANIZATION' && currentUser.organizationId) {
            return isCreator || ticket.organizationId === currentUser.organizationId
          }
          
          // For Vendor users - also show tickets from their vendor's devices
          if (currentUser.role === 'VENDOR' && currentUser.vendorId) {
            return isCreator || ticket.vendorId === currentUser.vendorId
          }
          
          // END_USER - only their own tickets
          return isCreator
        })
      }

      console.log('🎫 Tickets (RBAC Filtered):', {
        role: currentUser.role,
        userId: currentUser.id,
        totalTickets: allTickets.length,
        originalCount: (data.tickets || []).length
      })

      setTickets(allTickets)
    } catch (error) {
      console.error('Failed to fetch tickets:', error)
    } finally {
      setLoading(false)
    }
  }

  // 🔥 FIXED: Fetch devices with RBAC filtering
  const fetchDevices = async () => {
    if (!currentUser) return
    
    try {
      const params = new URLSearchParams()
      params.append('userId', currentUser.id.toString())
      params.append('userRole', currentUser.role)
      if (currentUser.organizationId) params.append('organizationId', currentUser.organizationId.toString())
      if (currentUser.vendorId) params.append('vendorId', currentUser.vendorId.toString())

      const res = await fetch(`http://localhost:3000/api/device-provisions?${params.toString()}`, { credentials: 'include' })
      const data = await res.json()
      setDevices(data.devices || [])
    } catch (error) {
      console.error('Failed to fetch devices:', error)
    }
  }

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.deviceId || !formData.category || !formData.message) {
      showToast('Please fill all required fields', 'error')
      return
    }

    try {
      const res = await fetch('http://localhost:3000/api/tickets', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          deviceId: formData.deviceId,
          category: formData.category,
          message: formData.message,
          contactPerson: formData.contactPerson,
          contactNumber: formData.contactNumber,
          onSiteAvailability: formData.onSiteAvailability,
          createdBy: currentUser?.id || 1, // 🔥 Use current user ID
          attachments: formData.attachments?.name || null
        })
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create ticket')
      }

      showToast('Ticket created successfully!', 'success')
      setShowForm(false)
      resetForm()
      fetchTickets()
    } catch (error: any) {
      console.error('Error creating ticket:', error)
      showToast(error.message || 'Failed to create ticket', 'error')
    }
  }

  const resetForm = () => {
    setFormData({
      deviceId: '',
      category: '',
      message: '',
      contactPerson: '',
      contactNumber: '',
      onSiteAvailability: false,
      attachments: null
    })
    setDeviceSearch('')
    setShowDeviceDropdown(false)
  }

  const handleStatusUpdate = async (ticketId: number, newStatus: string) => {
    try {
      const res = await fetch('http://localhost:3000/api/tickets', {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ticketId,
          status: newStatus,
          resolvedBy: currentUser?.id || 1 // 🔥 Use current user ID
        })
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to update ticket')
      }

      showToast('Ticket status updated successfully!', 'success')
      setShowViewModal(false)
      setSelectedTicket(null)
      fetchTickets()
    } catch (error: any) {
      console.error('Error updating ticket:', error)
      showToast(error.message || 'Failed to update ticket', 'error')
    }
  }

  const handleViewTicket = (ticket: Ticket) => {
    setSelectedTicket(ticket)
    setShowViewModal(true)
  }

  const handleExport = () => {
    const csvContent = [
      ['Ticket Number', 'Created By', 'Resolved By', 'Category', 'Device Name', 'Status', 'Created At', 'Resolved At'],
      ...filteredTickets.map(ticket => [
        ticket.ticketNumber,
        ticket.createdBy,
        ticket.resolvedBy || '',
        ticket.category,
        ticket.deviceName,
        ticket.status,
        ticket.createdAt,
        ticket.resolvedAt || ''
      ])
    ]
      .map(row => row.join(','))
      .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tickets-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  const filteredTickets = tickets.filter(ticket =>
    ticket.ticketNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ticket.deviceName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ticket.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ticket.createdBy?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const totalPages = Math.ceil(filteredTickets.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedTickets = filteredTickets.slice(startIndex, startIndex + itemsPerPage)

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Open': return 'bg-blue-100 text-blue-700'
      case 'In Progress': return 'bg-yellow-100 text-yellow-700'
      case 'Resolved': return 'bg-green-100 text-green-700'
      case 'Closed': return 'bg-gray-100 text-gray-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Open': return <Clock className="w-4 h-4" />
      case 'In Progress': return <AlertCircle className="w-4 h-4" />
      case 'Resolved': return <CheckCircle className="w-4 h-4" />
      case 'Closed': return <CheckCircle className="w-4 h-4" />
      default: return <Clock className="w-4 h-4" />
    }
  }

  // 🔥 Calculate stats for current user's tickets only
  const ticketStats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === 'Open').length,
    inProgress: tickets.filter(t => t.status === 'In Progress').length,
    resolved: tickets.filter(t => t.status === 'Resolved').length,
    closed: tickets.filter(t => t.status === 'Closed').length
  }

  return (
    <div style={{
      minHeight: '50vh',
      padding: '30px'
    }}>
      {/* Toast */}
      {toast.show && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          background: toast.type === 'success'
            ? 'linear-gradient(135deg, #00b09b, #96c93d)'
            : 'linear-gradient(135deg, #ff416c, #ff4b2b)',
          color: 'white',
          padding: '15px 25px',
          borderRadius: '10px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
          zIndex: 1000,
          animation: 'slideInRight 0.5s ease-out',
          fontWeight: '500'
        }}>
          {toast.message}
        </div>
      )}

      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          background: 'white',
          borderRadius: '15px',
          padding: '25px 30px',
          marginBottom: '25px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <div>
              <h1 style={{
                fontSize: '28px',
                fontWeight: '700',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                marginBottom: '5px'
              }}>
                {/* 🔥 Dynamic title based on user role */}
                🎫 {isAdminRole(currentUser?.role || '') ? 'Ticket Management' : 'My Tickets'}
              </h1>
              <p style={{ fontSize: '14px', color: '#666' }}>
                {isAdminRole(currentUser?.role || '') 
                  ? 'Manage and track all support tickets' 
                  : 'View and track your support requests'}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '15px' }}>
              {/* Search */}
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value)
                    setCurrentPage(1)
                  }}
                  style={{
                    width: '300px',
                    padding: '12px 40px 12px 15px',
                    border: '2px solid #e0e0e0',
                    borderRadius: '10px',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'all 0.3s ease'
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
                  onBlur={(e) => e.currentTarget.style.borderColor = '#e0e0e0'}
                />
                <Search style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '20px',
                  height: '20px',
                  color: '#999'
                }} />
              </div>

              {/* Export Button */}
              <button
                onClick={handleExport}
                style={{
                  padding: '12px 25px',
                  background: 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 5px 15px rgba(8, 145, 178, 0.3)',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
              >
                <Download style={{ width: '18px', height: '18px' }} />
                Export Data
              </button>

              {/* Add New Button */}
              <button
                onClick={() => setShowForm(true)}
                style={{
                  padding: '12px 25px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 5px 15px rgba(102, 126, 234, 0.4)',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
              >
                <Plus style={{ width: '18px', height: '18px' }} />
                Raise Ticket
              </button>
            </div>
          </div>

          {/* 🔥 NEW: Quick Stats Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '15px' }}>
            <div style={{ padding: '15px', background: 'linear-gradient(135deg, #eff6ff, #dbeafe)', borderRadius: '10px', textAlign: 'center', border: '2px solid #3b82f6' }}>
              <p style={{ fontSize: '24px', fontWeight: '800', color: '#1e40af' }}>{ticketStats.total}</p>
              <p style={{ fontSize: '12px', color: '#3b82f6', fontWeight: '600' }}>Total</p>
            </div>
            <div style={{ padding: '15px', background: 'linear-gradient(135deg, #eff6ff, #dbeafe)', borderRadius: '10px', textAlign: 'center', border: '2px solid #3b82f6' }}>
              <p style={{ fontSize: '24px', fontWeight: '800', color: '#1e40af' }}>{ticketStats.open}</p>
              <p style={{ fontSize: '12px', color: '#3b82f6', fontWeight: '600' }}>Open</p>
            </div>
            <div style={{ padding: '15px', background: 'linear-gradient(135deg, #fef9c3, #fef08a)', borderRadius: '10px', textAlign: 'center', border: '2px solid #eab308' }}>
              <p style={{ fontSize: '24px', fontWeight: '800', color: '#a16207' }}>{ticketStats.inProgress}</p>
              <p style={{ fontSize: '12px', color: '#ca8a04', fontWeight: '600' }}>In Progress</p>
            </div>
            <div style={{ padding: '15px', background: 'linear-gradient(135deg, #dcfce7, #bbf7d0)', borderRadius: '10px', textAlign: 'center', border: '2px solid #22c55e' }}>
              <p style={{ fontSize: '24px', fontWeight: '800', color: '#166534' }}>{ticketStats.resolved}</p>
              <p style={{ fontSize: '12px', color: '#16a34a', fontWeight: '600' }}>Resolved</p>
            </div>
            <div style={{ padding: '15px', background: 'linear-gradient(135deg, #f3f4f6, #e5e7eb)', borderRadius: '10px', textAlign: 'center', border: '2px solid #6b7280' }}>
              <p style={{ fontSize: '24px', fontWeight: '800', color: '#374151' }}>{ticketStats.closed}</p>
              <p style={{ fontSize: '12px', color: '#6b7280', fontWeight: '600' }}>Closed</p>
            </div>
          </div>
        </div>

        {/* Table */}
        <div style={{
          background: 'white',
          borderRadius: '15px',
          overflow: 'hidden',
          boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
        }}>
          {loading ? (
            <div style={{ padding: '60px', textAlign: 'center' }}>
              <div style={{
                width: '50px',
                height: '50px',
                border: '4px solid #f3f4f6',
                borderTop: '4px solid #667eea',
                borderRadius: '50%',
                margin: '0 auto 20px',
                animation: 'spin 1s linear infinite'
              }} />
              <p style={{ color: '#999', fontSize: '16px' }}>Loading tickets...</p>
            </div>
          ) : (
            <>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#1f2937', color: 'white' }}>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>S.NO</th>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>TICKET CREATEDBY</th>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>TICKET RESOLVEDBY</th>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>TICKET CATEGORY</th>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>TICKET NUMBER</th>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>DEVICE NAME</th>
                      <th style={{ padding: '18px', textAlign: 'center', fontSize: '14px', fontWeight: '600' }}>STATUS</th>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Ticket created</th>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Ticket Resolved</th>
                      <th style={{ padding: '18px', textAlign: 'center', fontSize: '14px', fontWeight: '600' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedTickets.length === 0 ? (
                      <tr>
                        <td colSpan={10} style={{ padding: '60px', textAlign: 'center', color: '#999', fontSize: '16px' }}>
                          {searchTerm ? 'No matching tickets found' : 'No tickets found. Raise your first ticket!'}
                        </td>
                      </tr>
                    ) : (
                      paginatedTickets.map((ticket, index) => (
                        <tr
                          key={ticket.id}
                          style={{
                            borderBottom: '1px solid #f0f0f0',
                            transition: 'background 0.2s ease'
                          }}
                          onMouseOver={(e) => e.currentTarget.style.background = '#f8f9ff'}
                          onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          <td style={{ padding: '18px', fontSize: '14px', fontWeight: '500' }}>{startIndex + index + 1}</td>
                          <td style={{ padding: '18px', fontSize: '14px' }}>{ticket.createdBy}</td>
                          <td style={{ padding: '18px', fontSize: '14px' }}>{ticket.resolvedBy || '-'}</td>
                          <td style={{ padding: '18px', fontSize: '14px' }}>{ticket.category}</td>
                          <td style={{ padding: '18px', fontSize: '14px', fontWeight: '600', color: '#667eea' }}>{ticket.ticketNumber}</td>
                          <td style={{ padding: '18px', fontSize: '14px' }}>{ticket.deviceName}</td>
                          <td style={{ padding: '18px', textAlign: 'center' }}>
                            <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(ticket.status)}`}>
                              {getStatusIcon(ticket.status)}
                              {ticket.status}
                            </span>
                          </td>
                          <td style={{ padding: '18px', fontSize: '14px' }}>{ticket.createdAt}</td>
                          <td style={{ padding: '18px', fontSize: '14px' }}>{ticket.resolvedAt || '-'}</td>
                          <td style={{ padding: '18px', textAlign: 'center' }}>
                            <button
                              onClick={() => handleViewTicket(ticket)}
                              style={{
                                padding: '6px 12px',
                                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '12px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease'
                              }}
                              onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                              onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {filteredTickets.length > 0 && (
                <div style={{
                  padding: '20px 30px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderTop: '1px solid #f0f0f0'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '14px', color: '#666' }}>Items per page:</span>
                    <select
                      value={itemsPerPage}
                      onChange={(e) => {
                        setItemsPerPage(Number(e.target.value))
                        setCurrentPage(1)
                      }}
                      style={{
                        padding: '6px 12px',
                        border: '2px solid #e0e0e0',
                        borderRadius: '6px',
                        fontSize: '14px',
                        cursor: 'pointer'
                      }}
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                  </div>

                  <p style={{ fontSize: '14px', color: '#666' }}>
                    {startIndex + 1}–{Math.min(startIndex + itemsPerPage, filteredTickets.length)} of {filteredTickets.length}
                  </p>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      onClick={() => setCurrentPage(1)}
                      disabled={currentPage === 1}
                      style={{
                        padding: '8px 12px',
                        background: currentPage === 1 ? '#f3f4f6' : 'white',
                        color: currentPage === 1 ? '#9ca3af' : '#374151',
                        border: '2px solid #e5e7eb',
                        borderRadius: '6px',
                        fontSize: '14px',
                        cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
                      }}
                    >
                      ‹‹
                    </button>

                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      style={{
                        padding: '8px 16px',
                        background: currentPage === 1 ? '#f3f4f6' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: currentPage === 1 ? '#9ca3af' : 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
                      }}
                    >
                      ‹
                    </button>

                    <button
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages || totalPages === 0}
                      style={{
                        padding: '8px 16px',
                        background: currentPage === totalPages || totalPages === 0 ? '#f3f4f6' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: currentPage === totalPages || totalPages === 0 ? '#9ca3af' : 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: currentPage === totalPages || totalPages === 0 ? 'not-allowed' : 'pointer'
                      }}
                    >
                      ›
                    </button>

                    <button
                      onClick={() => setCurrentPage(totalPages)}
                      disabled={currentPage === totalPages || totalPages === 0}
                      style={{
                        padding: '8px 12px',
                        background: currentPage === totalPages || totalPages === 0 ? '#f3f4f6' : 'white',
                        color: currentPage === totalPages || totalPages === 0 ? '#9ca3af' : '#374151',
                        border: '2px solid #e5e7eb',
                        borderRadius: '6px',
                        fontSize: '14px',
                        cursor: currentPage === totalPages || totalPages === 0 ? 'not-allowed' : 'pointer'
                      }}
                    >
                      ››
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Add Ticket Modal */}
      {showForm && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '15px',
            width: '100%',
            maxWidth: '600px',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '25px 30px',
              borderBottom: '2px solid #f0f0f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              position: 'sticky',
              top: 0,
              background: 'white',
              zIndex: 10
            }}>
              <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#333' }}>
                Raise New Ticket
              </h2>
              <button
                onClick={() => {
                  setShowForm(false)
                  resetForm()
                }}
                style={{
                  padding: '8px',
                  background: '#f3f4f6',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#e5e7eb'}
                onMouseOut={(e) => e.currentTarget.style.background = '#f3f4f6'}
              >
                <X style={{ width: '20px', height: '20px', color: '#666' }} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} style={{ padding: '30px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Device Selection with Search */}
                <div>
                  <label style={{ fontSize: '14px', fontWeight: '600', color: '#333', marginBottom: '8px', display: 'block' }}>
                    Select Device <span style={{ color: 'red' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      value={deviceSearch}
                      onChange={(e) => {
                        setDeviceSearch(e.target.value)
                        setShowDeviceDropdown(true)
                      }}
                      onFocus={() => setShowDeviceDropdown(true)}
                      placeholder="Search device name or IMEI..."
                      required={!formData.deviceId}
                      style={{
                        width: '100%',
                        padding: '12px',
                        border: '2px solid #e0e0e0',
                        borderRadius: '8px',
                        fontSize: '14px',
                        outline: 'none',
                        transition: 'all 0.3s ease'
                      }}
                      onFocusCapture={(e) => e.currentTarget.style.borderColor = '#667eea'}
                      onBlur={(e) => {
                        setTimeout(() => setShowDeviceDropdown(false), 200)
                        e.currentTarget.style.borderColor = '#e0e0e0'
                      }}
                    />
                    
                    {/* Selected Device Display */}
                    {formData.deviceId && !showDeviceDropdown && (
                      <div style={{
                        marginTop: '8px',
                        padding: '10px',
                        background: '#f0f9ff',
                        border: '2px solid #0891b2',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}>
                        <span style={{ fontSize: '14px', color: '#0891b2', fontWeight: '500' }}>
                          {devices.find(d => d.id.toString() === formData.deviceId)?.deviceName || 'Selected Device'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, deviceId: '' })
                            setDeviceSearch('')
                          }}
                          style={{
                            padding: '4px 8px',
                            background: '#ef4444',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            fontSize: '12px',
                            cursor: 'pointer'
                          }}
                        >
                          Clear
                        </button>
                      </div>
                    )}

                    {/* Dropdown */}
                    {showDeviceDropdown && (
                      <div style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        marginTop: '4px',
                        background: 'white',
                        border: '2px solid #e0e0e0',
                        borderRadius: '8px',
                        maxHeight: '300px',
                        overflowY: 'auto',
                        boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                        zIndex: 1000
                      }}>
                        {devices
                          .filter(device =>
                            device.deviceName?.toLowerCase().includes(deviceSearch.toLowerCase()) ||
                            device.imei?.toLowerCase().includes(deviceSearch.toLowerCase()) ||
                            device.imeiNumber?.toLowerCase().includes(deviceSearch.toLowerCase())
                          )
                          .map(device => (
                            <div
                              key={device.id}
                              onClick={() => {
                                setFormData({ ...formData, deviceId: device.id.toString() })
                                setDeviceSearch(device.deviceName)
                                setShowDeviceDropdown(false)
                              }}
                              style={{
                                padding: '12px',
                                cursor: 'pointer',
                                borderBottom: '1px solid #f0f0f0',
                                transition: 'background 0.2s ease'
                              }}
                              onMouseOver={(e) => e.currentTarget.style.background = '#f8f9ff'}
                              onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                            >
                              <div style={{ fontSize: '14px', fontWeight: '600', color: '#333', marginBottom: '4px' }}>
                                {device.deviceName}
                              </div>
                              <div style={{ fontSize: '12px', color: '#666' }}>
                                IMEI: {device.imei || device.imeiNumber}
                              </div>
                            </div>
                          ))
                        }
                        {devices.filter(device =>
                          device.deviceName?.toLowerCase().includes(deviceSearch.toLowerCase()) ||
                          device.imei?.toLowerCase().includes(deviceSearch.toLowerCase()) ||
                          device.imeiNumber?.toLowerCase().includes(deviceSearch.toLowerCase())
                        ).length === 0 && (
                          <div style={{ padding: '20px', textAlign: 'center', color: '#999', fontSize: '14px' }}>
                            No devices found
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Ticket Category */}
                <div>
                  <label style={{ fontSize: '14px', fontWeight: '600', color: '#333', marginBottom: '8px', display: 'block' }}>
                    Ticket Category <span style={{ color: 'red' }}>*</span>
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '2px solid #e0e0e0',
                      borderRadius: '8px',
                      fontSize: '14px',
                      outline: 'none',
                      transition: 'all 0.3s ease',
                      cursor: 'pointer'
                    }}
                    onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
                    onBlur={(e) => e.currentTarget.style.borderColor = '#e0e0e0'}
                  >
                    <option value="">Ticket Category</option>
                    {TICKET_CATEGORIES.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>

                {/* Message */}
                <div>
                  <label style={{ fontSize: '14px', fontWeight: '600', color: '#333', marginBottom: '8px', display: 'block' }}>
                    Enter Message <span style={{ color: 'red' }}>*</span>
                  </label>
                  <textarea
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    required
                    placeholder="Describe the issue..."
                    rows={4}
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '2px solid #e0e0e0',
                      borderRadius: '8px',
                      fontSize: '14px',
                      outline: 'none',
                      transition: 'all 0.3s ease',
                      resize: 'vertical'
                    }}
                    onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
                    onBlur={(e) => e.currentTarget.style.borderColor = '#e0e0e0'}
                  />
                </div>

                {/* Contact Person */}
                <div>
                  <label style={{ fontSize: '14px', fontWeight: '600', color: '#333', marginBottom: '8px', display: 'block' }}>
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    value={formData.contactPerson}
                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                    placeholder="Enter contact person name"
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '2px solid #e0e0e0',
                      borderRadius: '8px',
                      fontSize: '14px',
                      outline: 'none',
                      transition: 'all 0.3s ease'
                    }}
                    onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
                    onBlur={(e) => e.currentTarget.style.borderColor = '#e0e0e0'}
                  />
                </div>

                {/* Contact Number */}
                <div>
                  <label style={{ fontSize: '14px', fontWeight: '600', color: '#333', marginBottom: '8px', display: 'block' }}>
                    Contact Number
                  </label>
                  <input
                    type="tel"
                    value={formData.contactNumber}
                    onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                    placeholder="Enter contact number"
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '2px solid #e0e0e0',
                      borderRadius: '8px',
                      fontSize: '14px',
                      outline: 'none',
                      transition: 'all 0.3s ease'
                    }}
                    onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
                    onBlur={(e) => e.currentTarget.style.borderColor = '#e0e0e0'}
                  />
                </div>

                {/* On-Site Availability */}
                <div>
                  <label style={{ fontSize: '14px', fontWeight: '600', color: '#333', marginBottom: '12px', display: 'block' }}>
                    On-Site Availability
                  </label>
                  <div style={{ display: 'flex', gap: '20px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="onSiteAvailability"
                        checked={formData.onSiteAvailability === true}
                        onChange={() => setFormData({ ...formData, onSiteAvailability: true })}
                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                      <span style={{ fontSize: '14px', color: '#333' }}>Yes</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="onSiteAvailability"
                        checked={formData.onSiteAvailability === false}
                        onChange={() => setFormData({ ...formData, onSiteAvailability: false })}
                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                      <span style={{ fontSize: '14px', color: '#333' }}>No</span>
                    </label>
                  </div>
                </div>

                {/* File Upload */}
                <div>
                  <label style={{ fontSize: '14px', fontWeight: '600', color: '#333', marginBottom: '8px', display: 'block' }}>
                    Attachments
                  </label>
                  <input
                    type="file"
                    onChange={(e) => setFormData({ ...formData, attachments: e.target.files?.[0] || null })}
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '2px solid #e0e0e0',
                      borderRadius: '8px',
                      fontSize: '14px',
                      cursor: 'pointer'
                    }}
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  style={{
                    width: '100%',
                    padding: '14px',
                    background: 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '16px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    marginTop: '10px',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                  onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View/Resolve Ticket Modal */}
      {showViewModal && selectedTicket && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '15px',
            width: '100%',
            maxWidth: '700px',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '25px 30px',
              borderBottom: '2px solid #f0f0f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              position: 'sticky',
              top: 0,
              background: 'white',
              zIndex: 10
            }}>
              <div>
                <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#333', marginBottom: '5px' }}>
                  Ticket Details
                </h2>
                <p style={{ fontSize: '14px', color: '#667eea', fontWeight: '600' }}>
                  {selectedTicket.ticketNumber}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowViewModal(false)
                  setSelectedTicket(null)
                }}
                style={{
                  padding: '8px',
                  background: '#f3f4f6',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#e5e7eb'}
                onMouseOut={(e) => e.currentTarget.style.background = '#f3f4f6'}
              >
                <X style={{ width: '20px', height: '20px', color: '#666' }} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '30px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
                {/* Status Badge */}
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold ${getStatusColor(selectedTicket.status)}`}>
                    {getStatusIcon(selectedTicket.status)}
                    {selectedTicket.status}
                  </span>
                </div>

                {/* Device Info */}
                <div style={{
                  padding: '20px',
                  background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
                  borderRadius: '10px',
                  border: '2px solid #0891b2'
                }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#0891b2', marginBottom: '10px' }}>
                    Device Information
                  </h3>
                  <p style={{ fontSize: '18px', fontWeight: '700', color: '#333' }}>
                    {selectedTicket.deviceName}
                  </p>
                </div>

                {/* Category */}
                <div>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: '#666', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                    Category
                  </label>
                  <p style={{ fontSize: '16px', fontWeight: '600', color: '#333', padding: '12px', background: '#f9fafb', borderRadius: '8px' }}>
                    {selectedTicket.category}
                  </p>
                </div>

                {/* Message */}
                <div>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: '#666', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                    Issue Description
                  </label>
                  <div style={{
                    padding: '15px',
                    background: '#f9fafb',
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    fontSize: '14px',
                    color: '#333',
                    lineHeight: '1.6',
                    whiteSpace: 'pre-wrap'
                  }}>
                    {selectedTicket.message}
                  </div>
                </div>

                {/* Contact Details */}
                {(selectedTicket.contactPerson || selectedTicket.contactNumber) && (
                  <div style={{
                    padding: '15px',
                    background: '#fffbeb',
                    borderRadius: '10px',
                    border: '1px solid #fbbf24'
                  }}>
                    <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#92400e', marginBottom: '10px' }}>
                      Contact Details
                    </h3>
                    {selectedTicket.contactPerson && (
                      <p style={{ fontSize: '14px', color: '#78350f', marginBottom: '5px' }}>
                        <strong>Person:</strong> {selectedTicket.contactPerson}
                      </p>
                    )}
                    {selectedTicket.contactNumber && (
                      <p style={{ fontSize: '14px', color: '#78350f' }}>
                        <strong>Number:</strong> {selectedTicket.contactNumber}
                      </p>
                    )}
                  </div>
                )}

                {/* On-Site Availability */}
                <div style={{
                  padding: '15px',
                  background: selectedTicket.onSiteAvailability ? '#dcfce7' : '#fee2e2',
                  borderRadius: '10px',
                  border: `1px solid ${selectedTicket.onSiteAvailability ? '#22c55e' : '#ef4444'}`
                }}>
                  <p style={{ fontSize: '14px', fontWeight: '600', color: selectedTicket.onSiteAvailability ? '#166534' : '#991b1b' }}>
                    On-Site Availability: {selectedTicket.onSiteAvailability ? '✓ Yes' : '✗ No'}
                  </p>
                </div>

                {/* Timeline */}
                <div style={{
                  padding: '20px',
                  background: '#f9fafb',
                  borderRadius: '10px',
                  border: '1px solid #e5e7eb'
                }}>
                  <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '15px' }}>
                    Timeline
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Created By</p>
                      <p style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>{selectedTicket.createdBy}</p>
                      <p style={{ fontSize: '12px', color: '#9ca3af' }}>{selectedTicket.createdAt}</p>
                    </div>
                    {selectedTicket.resolvedBy && (
                      <div>
                        <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Resolved By</p>
                        <p style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>{selectedTicket.resolvedBy}</p>
                        <p style={{ fontSize: '12px', color: '#9ca3af' }}>{selectedTicket.resolvedAt}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Update Section - Only for Admins or ticket creator */}
                {selectedTicket.status !== 'Resolved' && selectedTicket.status !== 'Closed' && 
                 (isAdminRole(currentUser?.role || '') || selectedTicket.createdById === currentUser?.id) && (
                  <div style={{
                    padding: '20px',
                    background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
                    borderRadius: '10px',
                    border: '2px solid #f59e0b'
                  }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#92400e', marginBottom: '15px' }}>
                      Update Status
                    </h3>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      {selectedTicket.status === 'Open' && (
                        <button
                          onClick={() => handleStatusUpdate(selectedTicket.id, 'In Progress')}
                          style={{
                            padding: '10px 20px',
                            background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease'
                          }}
                          onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                          onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                        >
                          Mark as In Progress
                        </button>
                      )}
                      <button
                        onClick={() => handleStatusUpdate(selectedTicket.id, 'Resolved')}
                        style={{
                          padding: '10px 20px',
                          background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '14px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          transition: 'all 0.3s ease'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                        onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                      >
                        Mark as Resolved
                      </button>
                      <button
                        onClick={() => handleStatusUpdate(selectedTicket.id, 'Closed')}
                        style={{
                          padding: '10px 20px',
                          background: 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '14px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          transition: 'all 0.3s ease'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                        onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                      >
                        Close Ticket
                      </button>
                    </div>
                  </div>
                )}

                {/* Resolved/Closed Message */}
                {(selectedTicket.status === 'Resolved' || selectedTicket.status === 'Closed') && (
                  <div style={{
                    padding: '20px',
                    background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)',
                    borderRadius: '10px',
                    border: '2px solid #22c55e',
                    textAlign: 'center'
                  }}>
                    <CheckCircle style={{ width: '48px', height: '48px', color: '#16a34a', margin: '0 auto 10px' }} />
                    <p style={{ fontSize: '16px', fontWeight: '600', color: '#166534' }}>
                      This ticket has been {selectedTicket.status.toLowerCase()}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  )
}