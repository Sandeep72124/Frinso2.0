'use client'

import { useEffect, useRef, useMemo, useState } from 'react'
import io from 'socket.io-client'

/* ================= TYPES ================= */

interface Template {
  id: number
  name: string
}

interface TemplateDashboard {
  id: number
  templateId: number
  dashboardUrl: string
  username: string
  password: string
  description?: string
  createdAt: string
  updatedAt: string
}

interface Toast {
  message: string
  type: 'success' | 'error'
}

/* ================= MAIN COMPONENT ================= */
export default function TemplateDashboardPage() {
  const [templates, setTemplates] = useState<Template[]>([])
  const [dashboards, setDashboards] = useState<TemplateDashboard[]>([])

  const [showModal, setShowModal] = useState(false)
  const [editingDashboard, setEditingDashboard] = useState<TemplateDashboard | null>(null)

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)

  const [pageSize, setPageSize] = useState(10)
  const [showPageSizeDropdown, setShowPageSizeDropdown] = useState(false)
  const pageSizeRef = useRef<HTMLDivElement>(null)
  const pageSizeOptions = [5, 10, 50, 100]

  const [showPassword, setShowPassword] = useState(false)
  const [testingConnection, setTestingConnection] = useState(false)

  const [form, setForm] = useState({
    templateId: '',
    dashboardUrl: '',
    username: '',
    password: '',
    description: '',
  })

  /* ================= TOAST FUNCTION ================= */
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  /* ================= CLICK OUTSIDE HANDLER ================= */
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (pageSizeRef.current && !pageSizeRef.current.contains(e.target as Node)) {
        setShowPageSizeDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  /* ================= SOCKET CONNECTION ================= */
  useEffect(() => {
    const socket = io('http://localhost:3000', {
      path: '/api/socket',
      transports: ['websocket'],
    })

    socket.on('connect', () => {
      console.log('🟢 Socket connected')
    })

    return () => {
      socket.disconnect()
    }
  }, [])

  /* ================= FETCH DATA ================= */

  useEffect(() => {
    fetchTemplates()
    fetchDashboards()
  }, [])

  async function fetchTemplates() {
    try {
      const res = await fetch('http://localhost:3000/api/templates',{credentials: 'include'})
      const data = await res.json()
      setTemplates(data.templates || [])
    } catch (error) {
      showToast('Failed to fetch templates', 'error')
    }
  }

  async function fetchDashboards() {
    try {
      const res = await fetch('http://localhost:3000/api/template-dashboards',{credentials: 'include'})
      const data = await res.json()
      setDashboards(data.dashboards || [])
    } catch (error) {
      showToast('Failed to fetch dashboards', 'error')
    }
  }

  /* ================= FILTERED DATA ================= */

  const searchedDashboards = useMemo(() => {
    if (!search.trim()) {
      return dashboards
    }
    
    const searchLower = search.toLowerCase().trim()
    return dashboards.filter((d) => {
      const template = templates.find((t) => t.id === d.templateId)
      return (
        template?.name.toLowerCase().includes(searchLower) ||
        d.dashboardUrl.toLowerCase().includes(searchLower) ||
        d.username.toLowerCase().includes(searchLower) ||
        d.description?.toLowerCase().includes(searchLower)
      )
    })
  }, [dashboards, search, templates])

  const totalPages = Math.ceil(searchedDashboards.length / pageSize)
  const paginatedDashboards = searchedDashboards.slice((page - 1) * pageSize, page * pageSize)

  /* ================= HANDLERS ================= */

  function openCreate() {
    setEditingDashboard(null)
    setForm({
      templateId: '',
      dashboardUrl: '',
      username: '',
      password: '',
      description: '',
    })
    setShowPassword(false)
    setShowModal(true)
  }

  function openEdit(dashboard: TemplateDashboard) {
    setEditingDashboard(dashboard)
    setForm({
      templateId: String(dashboard.templateId),
      dashboardUrl: dashboard.dashboardUrl,
      username: dashboard.username,
      password: dashboard.password,
      description: dashboard.description || '',
    })
    setShowPassword(false)
    setShowModal(true)
  }

  async function handleSubmit() {
    // Validation
    if (!form.templateId) {
      showToast('Please select a template', 'error')
      return
    }
    if (!form.dashboardUrl.trim()) {
      showToast('Dashboard URL is required', 'error')
      return
    }
    if (!form.username.trim()) {
      showToast('Username is required', 'error')
      return
    }
    if (!form.password.trim()) {
      showToast('Password is required', 'error')
      return
    }

    // Validate URL format
    try {
      new URL(form.dashboardUrl)
    } catch {
      showToast('Invalid dashboard URL format (must start with http:// or https://)', 'error')
      return
    }

    try {
      setLoading(true)

      const url = editingDashboard
        ? `http://localhost:3000/api/template-dashboards/${form.templateId}`
        : 'http://localhost:3000/api/template-dashboards'

      const method = editingDashboard ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId: Number(form.templateId),
          dashboardUrl: form.dashboardUrl.trim(),
          username: form.username.trim(),
          password: form.password,
          description: form.description.trim() || null,
        }),
      })

      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Failed to save dashboard')
      }

      const successMessage = editingDashboard
        ? '✅ Dashboard credentials updated successfully!'
        : '✅ Dashboard credentials added successfully!'

      showToast(successMessage, 'success')
      setShowModal(false)
      setForm({
        templateId: '',
        dashboardUrl: '',
        username: '',
        password: '',
        description: '',
      })
      fetchDashboards()
    } catch (error: any) {
      showToast(error.message || 'Failed to save dashboard', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(templateId: number) {
    if (!confirm('Are you sure you want to delete this dashboard configuration?')) return

    try {
      const res = await fetch(`http://localhost:3000/api/template-dashboards/${templateId}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      if (!res.ok) throw new Error('Failed to delete dashboard')

      showToast('✅ Dashboard configuration deleted successfully!', 'success')
      fetchDashboards()
    } catch (error) {
      showToast('Failed to delete dashboard', 'error')
    }
  }

  async function testConnection(dashboard: TemplateDashboard) {
    setTestingConnection(true)
    try {
      const response = await fetch(dashboard.dashboardUrl, {
        method: 'HEAD',
        mode: 'no-cors',
      })

      showToast('✅ Connection successful! Dashboard is accessible.', 'success')
    } catch (error) {
      showToast('⚠️ Cannot reach dashboard. Please check URL.', 'error')
    } finally {
      setTestingConnection(false)
    }
  }

  function getTemplateName(templateId: number): string {
    return templates.find((t) => t.id === templateId)?.name || 'Unknown Template'
  }

  // Get available templates (those without dashboard config)
  const availableTemplates = useMemo(() => {
    return templates.filter((t) => {
      const hasConfig = dashboards.some((d) => d.templateId === t.id)
      return !hasConfig || editingDashboard?.templateId === t.id
    })
  }, [templates, dashboards, editingDashboard])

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
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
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
          <span style={{ fontSize: '1.25rem' }}>{toast.type === 'success' ? '✓' : '✕'}</span>
          <span>{toast.message}</span>
        </div>
      )}

      <style>
        {`
          @keyframes slideInRight {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
          @keyframes fadeOut {
            from { opacity: 1; }
            to { opacity: 0; }
          }
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          @keyframes slideUp {
            from { transform: translateY(20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
          @keyframes dropdownSlideIn {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}
      </style>

      {/* Header */}
      <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: '700', color: '#111827', margin: 0 }}>
            📊 Template Dashboards
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '0.5rem' }}>
            Link deployed dashboards to your templates with auto-login credentials
          </p>
        </div>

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
          onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#0e7490')}
          onMouseOut={(e) => (e.currentTarget.style.backgroundColor = '#0891b2')}
        >
          <span style={{ fontSize: '1.125rem' }}>+</span> Add Dashboard
        </button>
      </div>

      {/* Search Bar */}
      <div style={{ marginBottom: '1.5rem' }}>
        <input
          type="text"
          placeholder="Search by template name, URL, or username..."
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
          }}
        />
      </div>

      {/* Table */}
      <div style={{ backgroundColor: 'white', borderRadius: '0.75rem', overflow: 'hidden', boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase' }}>
                  TEMPLATE
                </th>
                <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase' }}>
                  DASHBOARD URL
                </th>
                <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase' }}>
                  USERNAME
                </th>
                <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase' }}>
                  DESCRIPTION
                </th>
                <th style={{ padding: '1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase' }}>
                  TEST
                </th>
                <th style={{ padding: '1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase' }}>
                  ACTION
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedDashboards.length > 0 ? (
                paginatedDashboards.map((dashboard) => (
                  <tr
                    key={dashboard.id}
                    style={{ borderBottom: '1px solid #f3f4f6', transition: 'background-color 0.2s ease' }}
                    onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#f9fafb')}
                    onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'white')}
                  >
                    <td style={{ padding: '1rem', fontSize: '0.875rem', fontWeight: '600', color: '#111827' }}>
                      {getTemplateName(dashboard.templateId)}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem' }}>
                      <a
                        href={dashboard.dashboardUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#0891b2', textDecoration: 'none', fontWeight: '500' }}
                        title={dashboard.dashboardUrl}
                      >
                        {dashboard.dashboardUrl.length > 40
                          ? dashboard.dashboardUrl.substring(0, 40) + '...'
                          : dashboard.dashboardUrl}
                      </a>
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
                      {dashboard.username}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
                      {dashboard.description || '-'}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <button
                        onClick={() => testConnection(dashboard)}
                        disabled={testingConnection}
                        style={{
                          backgroundColor: '#3b82f6',
                          color: 'white',
                          padding: '0.375rem 0.75rem',
                          borderRadius: '0.375rem',
                          border: 'none',
                          cursor: testingConnection ? 'not-allowed' : 'pointer',
                          fontSize: '0.75rem',
                          fontWeight: '600',
                          opacity: testingConnection ? 0.7 : 1,
                          transition: 'all 0.2s ease',
                        }}
                      >
                        {testingConnection ? '⏳' : '🔗'}
                      </button>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                        <button
                          onClick={() => openEdit(dashboard)}
                          title="Edit"
                          style={{
                            padding: '0.5rem 0.625rem',
                            backgroundColor: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '0.375rem',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDelete(dashboard.templateId)}
                          title="Delete"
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
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} style={{ padding: '3rem', textAlign: 'center', color: '#9ca3af', fontSize: '0.875rem' }}>
                    {search ? 'No dashboards found' : 'No dashboards configured yet. Click "Add Dashboard" to get started.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {searchedDashboards.length > 0 && (
          <div style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #e5e7eb', backgroundColor: '#fafafa', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Items per page</span>
              <div ref={pageSizeRef} style={{ position: 'relative' }}>
                <button
                  onClick={() => setShowPageSizeDropdown(!showPageSizeDropdown)}
                  style={{
                    padding: '0.5rem 2.5rem 0.5rem 1rem',
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    position: 'relative',
                  }}
                >
                  {pageSize}
                  <span style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', fontSize: '0.75rem' }}>▼</span>
                </button>
                {showPageSizeDropdown && (
                  <div style={{ position: 'absolute', bottom: '100%', left: 0, marginBottom: '0.5rem', width: '100%', backgroundColor: 'white', border: '1px solid #e5e7eb', borderRadius: '0.5rem', boxShadow: '0 10px 25px rgba(0,0,0,0.15)', zIndex: 9999 }}>
                    {pageSizeOptions.map((option) => (
                      <div
                        key={option}
                        onClick={() => {
                          setPageSize(option)
                          setPage(1)
                          setShowPageSizeDropdown(false)
                        }}
                        style={{
                          padding: '0.75rem 1rem',
                          fontSize: '0.875rem',
                          cursor: 'pointer',
                          backgroundColor: pageSize === option ? '#f0f9ff' : 'white',
                          color: pageSize === option ? '#0891b2' : '#374151',
                          fontWeight: pageSize === option ? '600' : '400',
                        }}
                      >
                        {option}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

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
                }}
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL */}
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

            <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', marginBottom: '1.75rem', textAlign: 'center' }}>
              {editingDashboard ? '✏️ Edit Dashboard Credentials' : '➕ Add Dashboard Credentials'}
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Template Selection */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                  Select Template <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <select
                  value={form.templateId}
                  onChange={(e) => setForm({ ...form, templateId: e.target.value })}
                  disabled={!!editingDashboard}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    color: form.templateId ? '#111827' : '#9ca3af',
                    outline: 'none',
                    backgroundColor: editingDashboard ? '#f9fafb' : 'white',
                    cursor: editingDashboard ? 'not-allowed' : 'pointer',
                  }}
                  onFocus={(e) => {
                    if (!editingDashboard) {
                      e.currentTarget.style.borderColor = '#0891b2'
                      e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                    }
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <option value="">Choose a template...</option>
                  {availableTemplates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Dashboard URL */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                  Dashboard URL <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="url"
                  placeholder="e.g., http://localhost:8080/dashboard or https://client.com/dashboard"
                  value={form.dashboardUrl}
                  onChange={(e) => setForm({ ...form, dashboardUrl: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    outline: 'none',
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
                <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.5rem' }}>
                  💡 Tip: Make sure URL is accessible from your network
                </p>
              </div>

              {/* Username */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                  Username <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="text"
                  placeholder="Enter dashboard username"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    outline: 'none',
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

              {/* Password */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                  Password <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter dashboard password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 2.5rem 0.75rem 1rem',
                      borderRadius: '0.5rem',
                      border: '1px solid #e5e7eb',
                      fontSize: '0.875rem',
                      outline: 'none',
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
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '0.75rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '1.25rem',
                    }}
                  >
                    {showPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
                <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.5rem' }}>
                  🔒 Password is encrypted and only used for auto-login
                </p>
              </div>

              {/* Description */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                  Description <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>(Optional)</span>
                </label>
                <textarea
                  placeholder="e.g., Client ABC Dashboard, Production Environment"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    outline: 'none',
                    minHeight: '80px',
                    fontFamily: 'inherit',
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
                onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#f3f4f6')}
                onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'white')}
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
                {loading ? 'Saving...' : 'Save Credentials'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}