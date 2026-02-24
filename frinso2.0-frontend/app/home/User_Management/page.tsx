'use client'

import { useEffect, useMemo, useState } from 'react'

/* ================= TYPES ================= */

interface Organization {
  id: number
  name: string
}

interface Vendor {
  id: number
  name: string
  organizationId: number
}

interface AppUser {
  id: number
  name: string
  email: string
  contactNumber: string
  role: string
  isActive: boolean
  organizationId: number | null
  organizationName: string | null
  vendorId?: number | null
  vendorName?: string | null
}

interface Toast {
  message: string
  type: 'success' | 'error'
}

/* ================= CONSTANT ROLES ================= */

const ROLES = [
  'SUPER_ADMIN',
  'SUB_ADMIN',
  'ORGANIZATION',
  'VENDOR',
  'END_USER',
  'TEST SUB ADMIN CUSTOM',
  'ROLE SUB ADMIN ORG',
  'ROLE CUSTOM ORGANIZATION',
]

export default function UserManagementPage() {
  const [users, setUsers] = useState<AppUser[]>([])
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [vendors, setVendors] = useState<Vendor[]>([])

  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState<AppUser | null>(null)

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)

  const pageSize = 10

  const [form, setForm] = useState({
    organizationId: '',
    vendorId: '',
    role: '',
    allowedToCreateRoles: [] as string[],
    name: '',
    email: '',
    contactNumber: '',
    password: '',
  })

  /* ================= TOAST FUNCTION ================= */

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  /* ================= FETCH DATA ================= */

  useEffect(() => {
    fetchUsers()
    fetchOrganizations()
    fetchVendors()
  }, [])

  async function fetchUsers() {
    try {
      const res = await fetch('http://localhost:3000/api/users', {
        credentials: 'include'  // ✅ FIXED
      })
      const data = await res.json()
      setUsers(data.users || [])
    } catch (error) {
      showToast('Failed to fetch users', 'error')
    }
  }

  async function fetchOrganizations() {
    try {
      const res = await fetch('http://localhost:3000/api/organizations', {
        credentials: 'include'  // ✅ FIXED
      })
      const data = await res.json()
      setOrganizations(data.data || [])
    } catch (error) {
      showToast('Failed to fetch organizations', 'error')
    }
  }

  async function fetchVendors() {
    try {
      const res = await fetch('http://localhost:3000/api/vendors', {
        credentials: 'include'  // ✅ FIXED
      })
      const data = await res.json()
      setVendors(data.vendors || [])
    } catch (error) {
      showToast('Failed to fetch vendors', 'error')
    }
  }

  /* ================= FILTERED VENDORS ================= */

  const filteredVendors = useMemo(() => {
    if (!form.organizationId) return []
    return vendors.filter(
      (v) => v.organizationId === Number(form.organizationId)
    )
  }, [form.organizationId, vendors])

  /* ================= PAGINATION ================= */

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.role.toLowerCase().includes(search.toLowerCase()) ||
      (u.organizationName && u.organizationName.toLowerCase().includes(search.toLowerCase()))
  )

  const totalPages = Math.ceil(filteredUsers.length / pageSize)
  const paginatedUsers = filteredUsers.slice(
    (page - 1) * pageSize,
    page * pageSize
  )

  /* ================= VALIDATION FUNCTIONS ================= */

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const validatePassword = (password: string) => {
    // Min 8 chars, at least 1 uppercase, 1 lowercase, 1 number
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/
    return passwordRegex.test(password)
  }

  const validateContactNumber = (contact: string) => {
    const contactRegex = /^[0-9]{10,}$/
    return contactRegex.test(contact)
  }

  /* ================= HANDLERS ================= */

  function openCreate() {
    setEditingUser(null)
    setForm({
      organizationId: '',
      vendorId: '',
      role: '',
      allowedToCreateRoles: [],
      name: '',
      email: '',
      contactNumber: '',
      password: '',
    })
    setShowModal(true)
  }

  function openEdit(user: AppUser) {
    setEditingUser(user)
    setForm({
      organizationId: user.organizationId ? String(user.organizationId) : '',
      vendorId: user.vendorId ? String(user.vendorId) : '',
      role: user.role,
      allowedToCreateRoles: [],
      name: user.name,
      email: user.email,
      contactNumber: user.contactNumber,
      password: '',
    })
    setShowModal(true)
  }

  async function handleSubmit() {
    // Validation - organization is now OPTIONAL
    if (!form.role || !form.name || !form.email || !form.contactNumber) {
      showToast('Please fill all required fields (name, email, role, contact)', 'error')
      return
    }

    // Email validation
    if (!validateEmail(form.email)) {
      showToast('Please enter a valid email address (e.g., user@example.com)', 'error')
      return
    }

    // Contact validation - numeric and at least 10 digits
    if (!validateContactNumber(form.contactNumber)) {
      showToast('Contact number must be numeric and at least 10 digits', 'error')
      return
    }

    // Password validation for new user
    if (!editingUser && !form.password) {
      showToast('Password is required for new user', 'error')
      return
    }

    if (!editingUser && !validatePassword(form.password)) {
      showToast(
        'Password must be at least 8 characters with uppercase, lowercase, and number',
        'error'
      )
      return
    }

    // Name validation
    if (form.name.length < 2) {
      showToast('User name must be at least 2 characters', 'error')
      return
    }

    try {
      setLoading(true)

      const url = editingUser
        ? `http://localhost:3000/api/users/${editingUser.id}`
        : `http://localhost:3000/api/users`

      const method = editingUser ? 'PUT' : 'POST'

      // Prepare payload
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        contactNumber: form.contactNumber.trim(),
        role: form.role,
        organizationId: form.organizationId ? Number(form.organizationId) : null,
        vendorId: form.vendorId ? Number(form.vendorId) : null,
        allowedToCreateRoles: form.allowedToCreateRoles,
      }

      // Add password only for new users
      if (!editingUser) {
        ;(payload as any).password = form.password
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',  // ✅ FIXED
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Failed to save user')
      }

      const successMessage = editingUser
        ? '🎉 User updated successfully!'
        : '🎉 User created successfully! Credentials are now active for login.'

      showToast(successMessage, 'success')
      setShowModal(false)
      setForm({
        organizationId: '',
        vendorId: '',
        role: '',
        allowedToCreateRoles: [],
        name: '',
        email: '',
        contactNumber: '',
        password: '',
      })
      fetchUsers()
    } catch (error: any) {
      showToast(error.message || 'Failed to save user', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Are you sure you want to delete this user?')) return

    try {
      const res = await fetch(`http://localhost:3000/api/users/${id}`, {
        method: 'DELETE',
        credentials: 'include'  // ✅ FIXED
      })

      if (!res.ok) throw new Error('Failed to delete user')

      showToast('🎉 User deleted successfully!', 'success')
      fetchUsers()
    } catch (error) {
      showToast('Failed to delete user', 'error')
    }
  }

  async function handleToggleStatus(user: AppUser) {
    try {
      const newStatus = !user.isActive
      
      const res = await fetch(`http://localhost:3000/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',  // ✅ FIXED
        body: JSON.stringify({ isActive: newStatus }),
      })

      if (!res.ok) throw new Error('Failed to update user status')

      const message = newStatus 
        ? '🎉 User activated successfully! Login access granted.' 
        : '⚠️ User deactivated! Login access denied.'
      
      showToast(message, 'success')
      fetchUsers()
    } catch (error) {
      showToast('Failed to update user status', 'error')
    }
  }

  function exportCSV() {
    if (users.length === 0) {
      showToast('No data to export', 'error')
      return
    }

    const headers = [
      'Name',
      'Email',
      'Contact',
      'Role',
      'Organization',
      'Vendor',
      'Status',
    ]

    const rows = users.map((u) => [
      u.name,
      u.email,
      u.contactNumber,
      u.role,
      u.organizationName || '-',
      u.vendorName || '-',
      u.isActive ? 'Active' : 'Inactive',
    ])

    const csv =
      headers.join(',') +
      '\n' +
      rows.map((r) => r.map((cell) => `"${cell}"`).join(',')).join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)

    const a = document.createElement('a')
    a.href = url
    a.download = `users_${new Date().toISOString().split('T')[0]}.csv`
    a.click()

    showToast('📥 Data exported successfully!', 'success')
  }

  /* ================= UI ================= */

  return (
    <div style={{ padding: '2rem', backgroundColor: '#f9fafb', minHeight: '100vh', position: 'relative' }}>
      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: '2rem',
            right: '2rem',
            backgroundColor: toast.type === 'success' ? '#10b981' : '#ef4444',
            color: 'white',
            padding: '1rem 1.5rem',
            borderRadius: '0.75rem',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            fontSize: '0.9375rem',
            fontWeight: '500',
            minWidth: '300px',
            animation: 'slideInRight 0.4s ease-out, fadeOut 0.3s ease-in 3.7s',
          }}
        >
          <span style={{ fontSize: '1.25rem' }}>
            {toast.type === 'success' ? '✓' : '✕'}
          </span>
          <span>{toast.message}</span>
        </div>
      )}

      <style>
        {`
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

          @keyframes fadeOut {
            from {
              opacity: 1;
            }
            to {
              opacity: 0;
            }
          }

          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }

          @keyframes slideUp {
            from {
              transform: translateY(20px);
              opacity: 0;
            }
            to {
              transform: translateY(0);
              opacity: 1;
            }
          }

          /* Toggle Switch Styles */
          .toggle-switch {
            position: relative;
            display: inline-block;
            width: 52px;
            height: 28px;
          }

          .toggle-switch input {
            opacity: 0;
            width: 0;
            height: 0;
          }

          .toggle-slider {
            position: absolute;
            cursor: pointer;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background-color: #e5e7eb;
            transition: 0.3s;
            border-radius: 28px;
          }

          .toggle-slider:before {
            position: absolute;
            content: "";
            height: 20px;
            width: 20px;
            left: 4px;
            bottom: 4px;
            background-color: white;
            transition: 0.3s;
            border-radius: 50%;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
          }

          input:checked + .toggle-slider {
            background-color: #10b981;
          }

          input:checked + .toggle-slider:before {
            transform: translateX(24px);
          }

          input:disabled + .toggle-slider {
            opacity: 0.5;
            cursor: not-allowed;
          }

          .toggle-slider:hover {
            box-shadow: 0 0 8px rgba(16, 185, 129, 0.3);
          }

          .password-hint {
            font-size: 0.75rem;
            color: #6b7280;
            margin-top: 0.5rem;
            padding: 0.5rem;
            background-color: #f3f4f6;
            border-radius: 0.375rem;
            border-left: 2px solid #0891b2;
          }

          .password-requirements {
            list-style: none;
            padding: 0;
            margin: 0.5rem 0 0 0;
          }

          .password-requirements li {
            font-size: 0.75rem;
            color: #6b7280;
            padding: 0.25rem 0;
          }

          .password-requirements li.met {
            color: #10b981;
          }
        `}
      </style>

      {/* Header */}
      <div
        style={{
          marginBottom: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <h1
          style={{
            fontSize: '1.875rem',
            fontWeight: '700',
            color: '#111827',
            margin: 0,
          }}
        >
          User Management
        </h1>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={exportCSV}
            style={{
              backgroundColor: '#0891b2',
              color: 'white',
              padding: '0.625rem 1.25rem',
              borderRadius: '0.5rem',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s ease',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.backgroundColor = '#0e7490'
              e.currentTarget.style.transform = 'translateY(-1px)'
              e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.backgroundColor = '#0891b2'
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = 'none'
            }}
          >
            <span>⬇</span> Export Data
          </button>

          <button
            onClick={openCreate}
            style={{
              backgroundColor: '#0891b2',
              color: 'white',
              padding: '0.625rem 1.25rem',
              borderRadius: '0.5rem',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s ease',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.backgroundColor = '#0e7490'
              e.currentTarget.style.transform = 'translateY(-1px)'
              e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.backgroundColor = '#0891b2'
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = 'none'
            }}
          >
            <span style={{ fontSize: '1.125rem' }}>+</span> Add New
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div style={{ marginBottom: '1.5rem' }}>
        <input
          type="text"
          placeholder="Search by name, email, role or organization..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%',
            maxWidth: '28rem',
            padding: '0.75rem 1rem',
            borderRadius: '0.5rem',
            border: '1px solid #e5e7eb',
            fontSize: '0.875rem',
            outline: 'none',
            transition: 'border-color 0.2s ease',
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = '#0891b2'
            e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = '#e5e7eb'
            e.currentTarget.style.boxShadow = 'none'
          }}
        />
      </div>

      {/* Table */}
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '0.75rem',
          overflow: 'hidden',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                <th
                  style={{
                    padding: '1rem',
                    textAlign: 'left',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: '#111827',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  S.NO
                </th>
                <th
                  style={{
                    padding: '1rem',
                    textAlign: 'left',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: '#111827',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  NAME
                </th>
                <th
                  style={{
                    padding: '1rem',
                    textAlign: 'left',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: '#111827',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  EMAIL
                </th>
                <th
                  style={{
                    padding: '1rem',
                    textAlign: 'left',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: '#111827',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  ROLE
                </th>
                <th
                  style={{
                    padding: '1rem',
                    textAlign: 'left',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: '#111827',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  ORGANIZATION
                </th>
                <th
                  style={{
                    padding: '1rem',
                    textAlign: 'left',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: '#111827',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  VENDOR
                </th>
                <th
                  style={{
                    padding: '1rem',
                    textAlign: 'center',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: '#111827',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  STATUS
                </th>
                <th
                  style={{
                    padding: '1rem',
                    textAlign: 'left',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: '#111827',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  ACTION
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedUsers.length > 0 ? (
                paginatedUsers.map((user, index) => (
                  <tr
                    key={user.id}
                    style={{
                      borderBottom: '1px solid #f3f4f6',
                      transition: 'background-color 0.2s ease',
                    }}
                    onMouseOver={(e) =>
                      (e.currentTarget.style.backgroundColor = '#f9fafb')
                    }
                    onMouseOut={(e) =>
                      (e.currentTarget.style.backgroundColor = 'white')
                    }
                  >
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#111827' }}>
                      {(page - 1) * pageSize + index + 1}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#111827', fontWeight: '500' }}>
                      {user.name}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
                      {user.email}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem' }}>
                      <span
                        style={{
                          backgroundColor: '#dbeafe',
                          color: '#1e40af',
                          padding: '0.25rem 0.625rem',
                          borderRadius: '0.375rem',
                          fontSize: '0.75rem',
                          fontWeight: '600',
                        }}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#111827' }}>
                      {user.organizationName || '-'}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
                      {user.vendorName || '-'}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem' }}>
                        <label className="toggle-switch">
                          <input
                            type="checkbox"
                            checked={user.isActive}
                            onChange={() => handleToggleStatus(user)}
                          />
                          <span className="toggle-slider"></span>
                        </label>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: '600',
                            color: user.isActive ? '#10b981' : '#6b7280',
                          }}
                        >
                          {user.isActive ? 'ON' : 'OFF'}
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          onClick={() => openEdit(user)}
                          title="Edit user"
                          style={{
                            padding: '0.5rem 0.625rem',
                            backgroundColor: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '0.375rem',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            transition: 'all 0.2s ease',
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.backgroundColor = '#eff6ff'
                            e.currentTarget.style.borderColor = '#3b82f6'
                            e.currentTarget.style.transform = 'scale(1.05)'
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.backgroundColor = 'white'
                            e.currentTarget.style.borderColor = '#e5e7eb'
                            e.currentTarget.style.transform = 'scale(1)'
                          }}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDelete(user.id)}
                          title="Delete user"
                          style={{
                            padding: '0.5rem 0.625rem',
                            backgroundColor: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '0.375rem',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            color: '#dc2626',
                            transition: 'all 0.2s ease',
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.backgroundColor = '#fef2f2'
                            e.currentTarget.style.borderColor = '#dc2626'
                            e.currentTarget.style.transform = 'scale(1.05)'
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.backgroundColor = 'white'
                            e.currentTarget.style.borderColor = '#e5e7eb'
                            e.currentTarget.style.transform = 'scale(1)'
                          }}
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={8}
                    style={{
                      padding: '3rem',
                      textAlign: 'center',
                      color: '#9ca3af',
                      fontSize: '0.875rem',
                    }}
                  >
                    {search ? 'No users found matching your search' : 'No users added yet. Click "Add New" to create one.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredUsers.length > 0 && (
          <div
            style={{
              padding: '1rem 1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid #e5e7eb',
              backgroundColor: '#fafafa',
            }}
          >
            <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: 0 }}>
              Showing {(page - 1) * pageSize + 1} to{' '}
              {Math.min(page * pageSize, filteredUsers.length)} of{' '}
              {filteredUsers.length} entries
            </p>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: page === 1 ? '#f3f4f6' : 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.375rem',
                  cursor: page === 1 ? 'not-allowed' : 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: page === 1 ? '#9ca3af' : '#374151',
                  transition: 'all 0.2s ease',
                }}
                onMouseOver={(e) => {
                  if (page !== 1) {
                    e.currentTarget.style.backgroundColor = '#0891b2'
                    e.currentTarget.style.color = 'white'
                    e.currentTarget.style.borderColor = '#0891b2'
                  }
                }}
                onMouseOut={(e) => {
                  if (page !== 1) {
                    e.currentTarget.style.backgroundColor = 'white'
                    e.currentTarget.style.color = '#374151'
                    e.currentTarget.style.borderColor = '#e5e7eb'
                  }
                }}
              >
                ← Previous
              </button>

              <button
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: page === totalPages ? '#f3f4f6' : 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.375rem',
                  cursor: page === totalPages ? 'not-allowed' : 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: page === totalPages ? '#9ca3af' : '#374151',
                  transition: 'all 0.2s ease',
                }}
                onMouseOver={(e) => {
                  if (page !== totalPages) {
                    e.currentTarget.style.backgroundColor = '#0891b2'
                    e.currentTarget.style.color = 'white'
                    e.currentTarget.style.borderColor = '#0891b2'
                  }
                }}
                onMouseOut={(e) => {
                  if (page !== totalPages) {
                    e.currentTarget.style.backgroundColor = 'white'
                    e.currentTarget.style.color = '#374151'
                    e.currentTarget.style.borderColor = '#e5e7eb'
                  }
                }}
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            animation: 'fadeIn 0.2s ease-out',
          }}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '1rem',
              width: '90%',
              maxWidth: '42rem',
              padding: '2rem',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              animation: 'slideUp 0.3s ease-out',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            {/* Close Button */}
            <button
              onClick={() => setShowModal(false)}
              style={{
                position: 'absolute',
                top: '1.25rem',
                right: '1.25rem',
                fontSize: '1.5rem',
                color: '#9ca3af',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '0.25rem',
                borderRadius: '0.375rem',
                transition: 'all 0.2s ease',
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.color = '#111827'
                e.currentTarget.style.backgroundColor = '#f3f4f6'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.color = '#9ca3af'
                e.currentTarget.style.backgroundColor = 'transparent'
              }}
            >
              ✕
            </button>

            {/* Title */}
            <h2
              style={{
                fontSize: '1.5rem',
                fontWeight: '700',
                color: '#111827',
                marginBottom: '1.75rem',
                textAlign: 'center',
              }}
            >
              {editingUser ? 'Edit User' : 'Add New User'}
            </h2>

            {/* Form */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Organization Dropdown - NOW OPTIONAL AGAIN */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '0.5rem',
                  }}
                >
                  Organization <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>(Optional)</span>
                </label>
                <select
                  value={form.organizationId}
                  onChange={(e) =>
                    setForm({ ...form, organizationId: e.target.value, vendorId: '' })
                  }
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    color: form.organizationId ? '#111827' : '#9ca3af',
                    outline: 'none',
                    backgroundColor: 'white',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#0891b2'
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <option value="">No Organization (Standalone User)</option>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Vendor Dropdown - FULLY OPTIONAL */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '0.5rem',
                  }}
                >
                  Vendor <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>(Optional)</span>
                </label>
                <select
                  value={form.vendorId}
                  onChange={(e) =>
                    setForm({ ...form, vendorId: e.target.value })
                  }
                  disabled={!form.organizationId}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    color: form.vendorId ? '#111827' : '#9ca3af',
                    outline: 'none',
                    backgroundColor: !form.organizationId ? '#f9fafb' : 'white',
                    cursor: !form.organizationId ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={(e) => {
                    if (form.organizationId) {
                      e.currentTarget.style.borderColor = '#0891b2'
                      e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                    }
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <option value="">No Vendor (Direct Organization User)</option>
                  {filteredVendors.map((vendor) => (
                    <option key={vendor.id} value={vendor.id}>
                      {vendor.name}
                    </option>
                  ))}
                </select>
                {!form.organizationId && (
                  <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                    💡 Tip: Select an organization to see available vendors, or leave blank for standalone user
                  </p>
                )}
              </div>

              {/* Role Dropdown */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '0.5rem',
                  }}
                >
                  Role <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    color: form.role ? '#111827' : '#9ca3af',
                    outline: 'none',
                    backgroundColor: 'white',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#0891b2'
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <option value="">Choose a role...</option>
                  {ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              {/* Allowed To Create Roles Multi-Select */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '0.5rem',
                  }}
                >
                  Allowed To Create Roles <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>(Optional)</span>
                </label>
                <div
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                    padding: '0.75rem',
                    backgroundColor: 'white',
                    maxHeight: '200px',
                    overflowY: 'auto',
                  }}
                >
                  {ROLES.map((role) => (
                    <label
                      key={role}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '0.5rem',
                        cursor: 'pointer',
                        borderRadius: '0.375rem',
                        transition: 'background-color 0.2s ease',
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.backgroundColor = '#f9fafb'
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={form.allowedToCreateRoles.includes(role)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setForm({
                              ...form,
                              allowedToCreateRoles: [...form.allowedToCreateRoles, role],
                            })
                          } else {
                            setForm({
                              ...form,
                              allowedToCreateRoles: form.allowedToCreateRoles.filter((r) => r !== role),
                            })
                          }
                        }}
                        style={{
                          marginRight: '0.75rem',
                          width: '1rem',
                          height: '1rem',
                          cursor: 'pointer',
                          accentColor: '#0891b2',
                        }}
                      />
                      <span
                        style={{
                          fontSize: '0.875rem',
                          color: '#111827',
                        }}
                      >
                        {role}
                      </span>
                    </label>
                  ))}
                </div>
                {form.allowedToCreateRoles.length > 0 && (
                  <div style={{ marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {form.allowedToCreateRoles.map((role) => (
                      <span
                        key={role}
                        style={{
                          backgroundColor: '#dbeafe',
                          color: '#1e40af',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '0.375rem',
                          fontSize: '0.75rem',
                          fontWeight: '600',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                        }}
                      >
                        {role}
                        <button
                          onClick={() => {
                            setForm({
                              ...form,
                              allowedToCreateRoles: form.allowedToCreateRoles.filter((r) => r !== role),
                            })
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#1e40af',
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                            padding: 0,
                            lineHeight: 1,
                          }}
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* User Name */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '0.5rem',
                  }}
                >
                  User Name <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="text"
                  placeholder="Enter user name (min 2 characters)"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#0891b2'
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                />
              </div>

              {/* Email */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '0.5rem',
                  }}
                >
                  Email Address <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="email"
                  placeholder="user@example.com"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#0891b2'
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                />
                <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                  📧 Valid email format required (e.g., user@domain.com)
                </p>
              </div>

              {/* Contact Number */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '0.5rem',
                  }}
                >
                  Contact Number <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="tel"
                  placeholder="1234567890"
                  value={form.contactNumber}
                  onChange={(e) =>
                    setForm({ ...form, contactNumber: e.target.value })
                  }
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#0891b2'
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                />
                <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                  📱 Numeric digits only, minimum 10 digits
                </p>
              </div>

              {/* Password (only for new users) */}
              {!editingUser && (
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      color: '#374151',
                      marginBottom: '0.5rem',
                    }}
                  >
                    Password <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="password"
                    placeholder="Enter strong password"
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      borderRadius: '0.5rem',
                      border: '1px solid #e5e7eb',
                      fontSize: '0.875rem',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = '#0891b2'
                      e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = '#e5e7eb'
                      e.currentTarget.style.boxShadow = 'none'
                    }}
                  />
                  <div className="password-hint">
                    <strong>Password Requirements:</strong>
                    <ul className="password-requirements">
                      <li className={form.password.length >= 8 ? 'met' : ''}>
                        ✓ At least 8 characters
                      </li>
                      <li className={/[a-z]/.test(form.password) ? 'met' : ''}>
                        ✓ At least 1 lowercase letter (a-z)
                      </li>
                      <li className={/[A-Z]/.test(form.password) ? 'met' : ''}>
                        ✓ At least 1 uppercase letter (A-Z)
                      </li>
                      <li className={/[0-9]/.test(form.password) ? 'met' : ''}>
                        ✓ At least 1 number (0-9)
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {editingUser && (
                <div
                  style={{
                    padding: '0.75rem 1rem',
                    backgroundColor: '#fef3c7',
                    borderRadius: '0.5rem',
                    borderLeft: '3px solid #f59e0b',
                    fontSize: '0.875rem',
                    color: '#78350f',
                  }}
                >
                  ℹ️ <strong>Note:</strong> To change password, delete and recreate the user or contact admin.
                </div>
              )}
            </div>

            {/* Buttons */}
            <div style={{ marginTop: '2rem', display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button
                onClick={() => setShowModal(false)}
                style={{
                  backgroundColor: 'white',
                  color: '#374151',
                  padding: '0.75rem 2rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #e5e7eb',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  transition: 'all 0.2s ease',
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.backgroundColor = '#f3f4f6'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.backgroundColor = 'white'
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleSubmit}
                disabled={loading}
                style={{
                  backgroundColor: '#0891b2',
                  color: 'white',
                  padding: '0.75rem 3rem',
                  borderRadius: '0.5rem',
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  opacity: loading ? 0.7 : 1,
                  transition: 'all 0.2s ease',
                }}
                onMouseOver={(e) => {
                  if (!loading) {
                    e.currentTarget.style.backgroundColor = '#0e7490'
                    e.currentTarget.style.transform = 'translateY(-1px)'
                    e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                  }
                }}
                onMouseOut={(e) => {
                  if (!loading) {
                    e.currentTarget.style.backgroundColor = '#0891b2'
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = 'none'
                  }
                }}
              >
                {loading ? 'Saving...' : editingUser ? 'Update User' : 'Save User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}