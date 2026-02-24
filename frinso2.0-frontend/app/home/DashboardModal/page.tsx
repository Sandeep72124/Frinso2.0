'use client'

import { useState, useEffect } from 'react'

interface DashboardModalProps {
  deviceId: number
  templateId: number | undefined
  templateName: string | undefined
  isOpen: boolean
  onClose: () => void
}

export function DashboardModal({
  deviceId,
  templateId,
  templateName,
  isOpen,
  onClose,
}: DashboardModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dashboardUrl, setDashboardUrl] = useState<string | null>(null)
  const [dashboardKey, setDashboardKey] = useState(0) // Force reload

  useEffect(() => {
    if (isOpen && templateId) {
      loadDashboard()
    }
  }, [isOpen, templateId])

  async function loadDashboard() {
    try {
      setLoading(true)
      setError(null)
      setDashboardUrl(null)

      // Fetch dashboard URL for this template
      const res = await fetch(
        `http://localhost:3000/api/template-dashboards?templateId=${templateId}`
        
      )

      if (!res.ok) {
        if (res.status === 404) {
          setError(
            `Dashboard not configured for template "${templateName}". Please configure it in admin settings.`
          )
        } else {
          setError('Failed to load dashboard configuration')
        }
        return
      }

      const data = await res.json()
      const dashboard = data.dashboard

      if (!dashboard) {
        setError(`No dashboard found for template "${templateName}"`)
        return
      }

      // Build iframe src with encoded credentials
      // Format: baseUrl?username=xxx&password=yyy
      const encodedUsername = encodeURIComponent(dashboard.username)
      const encodedPassword = encodeURIComponent(dashboard.password)

      const iframeUrl = `${dashboard.dashboardUrl}?username=${encodedUsername}&password=${encodedPassword}&auto_login=true`

      setDashboardUrl(iframeUrl)
      setDashboardKey((prev) => prev + 1) // Trigger re-render of iframe
    } catch (err) {
      console.error('❌ Error loading dashboard:', err)
      setError('Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(4px)',
        animation: 'fadeIn 0.2s ease-out',
      }}
      onClick={onClose}
    >
      {/* Close Button Background */}
      <style>
        {`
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
        `}
      </style>

      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '1rem',
          width: '95%',
          maxWidth: '1400px',
          height: '90vh',
          position: 'relative',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          animation: 'slideUp 0.3s ease-out',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1.5rem',
            borderBottom: '1px solid #e5e7eb',
            backgroundColor: '#f9fafb',
            borderRadius: '1rem 1rem 0 0',
          }}
        >
          <div>
            <h2
              style={{
                fontSize: '1.25rem',
                fontWeight: '700',
                color: '#111827',
                margin: 0,
                marginBottom: '0.25rem',
              }}
            >
              📊 {templateName} Dashboard
            </h2>
            <p
              style={{
                fontSize: '0.875rem',
                color: '#6b7280',
                margin: 0,
              }}
            >
              Device ID: {deviceId}
            </p>
          </div>

          <button
            onClick={onClose}
            style={{
              fontSize: '1.5rem',
              color: '#9ca3af',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '0.5rem',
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
        </div>

        {/* Content */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
            overflow: 'hidden',
          }}
        >
          {loading ? (
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: '2rem',
                  marginBottom: '1rem',
                  animation: 'spin 1s linear infinite',
                }}
              >
                ⏳
              </div>
              <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
                Loading dashboard...
              </p>
              <style>
                {`
                  @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                  }
                `}
              </style>
            </div>
          ) : error ? (
            <div
              style={{
                textAlign: 'center',
                padding: '2rem',
                backgroundColor: '#fee2e2',
                borderRadius: '0.75rem',
                border: '1px solid #fca5a5',
                maxWidth: '500px',
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⚠️</div>
              <h3
                style={{
                  fontSize: '1rem',
                  fontWeight: '700',
                  color: '#991b1b',
                  margin: '0 0 0.5rem 0',
                }}
              >
                Dashboard Not Available
              </h3>
              <p
                style={{
                  fontSize: '0.875rem',
                  color: '#7f1d1d',
                  margin: '0 0 1.5rem 0',
                  lineHeight: '1.5',
                }}
              >
                {error}
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                <button
                  onClick={() => loadDashboard()}
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.backgroundColor = '#2563eb'
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.backgroundColor = '#3b82f6'
                  }}
                >
                  🔄 Retry
                </button>
                <button
                  onClick={onClose}
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: '#e5e7eb',
                    color: '#374151',
                    border: 'none',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          ) : dashboardUrl ? (
            <iframe
              key={dashboardKey}
              src={dashboardUrl}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                borderRadius: '0.5rem',
              }}
              title={`${templateName} Dashboard`}
              allowFullScreen
              sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-pointer-lock"
            />
          ) : null}
        </div>
      </div>
    </div>
  )
}