'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'

interface DeviceSummary {
  id: number
  imei: string
  name: string
  alias: string
  template: string
}

interface Toast {
  message: string
  type: 'success' | 'error'
}

export default function TemplateDataPage() {
  const params = useParams()
  const deviceId = params?.deviceId as string

  const [deviceSummary, setDeviceSummary] = useState<DeviceSummary | null>(null)
  const [jsonData, setJsonData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [regenerating, setRegenerating] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)

  useEffect(() => {
    fetchTemplateData()
  }, [deviceId])

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  const fetchTemplateData = async () => {
    try {
      setLoading(true)
      
      const res = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}/data/template`,{
        credentials: 'include'
      })
      
      if (!res.ok) throw new Error('Failed to fetch template data')

      const result = await res.json()
      
      if (result.success) {
        setDeviceSummary({
          id: result.device.id,
          imei: result.device.imeiNumber,
          name: result.device.deviceName,
          alias: result.device.deviceAlias,
          template: result.device.template?.name || 'No Template',
        })
        
        setJsonData(result.templateData)
      }
    } catch (error: any) {
      console.error('❌ Fetch error:', error)
      showToast(error.message || 'Failed to fetch template data', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleCopyToClipboard = () => {
    if (!jsonData) {
      showToast('No data to copy', 'error')
      return
    }

    const jsonString = JSON.stringify(jsonData, null, 2)
    
    navigator.clipboard.writeText(jsonString).then(() => {
      showToast('✅ JSON copied to clipboard!', 'success')
    }).catch(() => {
      showToast('Failed to copy to clipboard', 'error')
    })
  }

  const handleRegenerateData = async () => {
    setRegenerating(true)
    
    try {
      const res = await fetch(
        `http://localhost:3000/api/device-provisions/${deviceId}/data/template`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )
      
      if (!res.ok) throw new Error('Failed to regenerate data')

      const result = await res.json()
      
      if (result.success) {
        setJsonData(result.templateData)
        showToast('✅ Template data regenerated successfully!', 'success')
      } else {
        throw new Error(result.error || 'Regeneration failed')
      }
    } catch (error: any) {
      console.error('❌ Regenerate error:', error)
      showToast(error.message || 'Failed to regenerate data', 'error')
    } finally {
      setRegenerating(false)
    }
  }

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        backgroundColor: '#f9fafb' 
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⏳</div>
          <div style={{ fontSize: '1.125rem', color: '#6b7280', fontWeight: '500' }}>
            Loading template data...
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#f3f4f6',
      padding: '2rem',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center'
    }}>
      {/* Toast */}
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
            animation: 'slideInRight 0.4s ease-out',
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

          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }

          .json-container {
            background: #1e293b;
            color: #e2e8f0;
            font-family: 'Courier New', monospace;
            padding: 2rem;
            border-radius: 0.75rem;
            overflow-x: auto;
            white-space: pre-wrap;
            word-wrap: break-word;
            line-height: 1.6;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
          }
        `}
      </style>

      <div style={{ 
        width: '100%', 
        maxWidth: '1000px',
        margin: '0 auto'
      }}>
        {/* Header */}
        <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
          <h1 style={{ 
            fontSize: '2rem', 
            fontWeight: '700', 
            color: '#111827',
            marginBottom: '0.5rem'
          }}>
            Device Payload Viewer
          </h1>
          {deviceSummary && (
            <div style={{ 
              fontSize: '0.875rem', 
              color: '#6b7280',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '0.75rem',
              flexWrap: 'wrap'
            }}>
              <span><strong>Device:</strong> {deviceSummary.name}</span>
              <span>•</span>
              <span><strong>IMEI:</strong> {deviceSummary.imei}</span>
              <span>•</span>
              <span><strong>Template:</strong> {deviceSummary.template}</span>
            </div>
          )}
        </div>

        {/* Main Card */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '1rem',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          overflow: 'hidden'
        }}>
          {/* JSON Display */}
          <div className="json-container">
            <pre style={{ margin: 0, fontSize: '0.9375rem' }}>
              {jsonData ? JSON.stringify(jsonData, null, 2) : '{}'}
            </pre>
          </div>

          {/* Buttons */}
          <div style={{
            padding: '1.5rem',
            backgroundColor: '#fafafa',
            display: 'flex',
            gap: '1rem',
            justifyContent: 'center',
            borderTop: '1px solid #e5e7eb',
            flexWrap: 'wrap'
          }}>
            <button
              onClick={handleCopyToClipboard}
              disabled={!jsonData}
              style={{
                padding: '0.75rem 2rem',
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '0.5rem',
                fontSize: '0.9375rem',
                fontWeight: '600',
                cursor: jsonData ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease',
                boxShadow: '0 4px 6px -1px rgba(59, 130, 246, 0.4)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                opacity: jsonData ? 1 : 0.5
              }}
              onMouseEnter={(e) => {
                if (jsonData) {
                  e.currentTarget.style.backgroundColor = '#2563eb'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = '0 6px 8px -1px rgba(59, 130, 246, 0.5)'
                }
              }}
              onMouseLeave={(e) => {
                if (jsonData) {
                  e.currentTarget.style.backgroundColor = '#3b82f6'
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(59, 130, 246, 0.4)'
                }
              }}
            >
              <span style={{ fontSize: '1.125rem' }}>📋</span>
              Copy to Clipboard
            </button>

            <button
              onClick={handleRegenerateData}
              disabled={regenerating}
              style={{
                padding: '0.75rem 2rem',
                backgroundColor: regenerating ? '#9ca3af' : '#10b981',
                color: 'white',
                border: 'none',
                borderRadius: '0.5rem',
                fontSize: '0.9375rem',
                fontWeight: '600',
                cursor: regenerating ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: regenerating ? 'none' : '0 4px 6px -1px rgba(16, 185, 129, 0.4)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
              onMouseEnter={(e) => {
                if (!regenerating) {
                  e.currentTarget.style.backgroundColor = '#059669'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = '0 6px 8px -1px rgba(16, 185, 129, 0.5)'
                }
              }}
              onMouseLeave={(e) => {
                if (!regenerating) {
                  e.currentTarget.style.backgroundColor = '#10b981'
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(16, 185, 129, 0.4)'
                }
              }}
            >
              <span 
                style={{ 
                  fontSize: '1.125rem',
                  animation: regenerating ? 'pulse 1.5s ease-in-out infinite' : 'none'
                }}
              >
                {regenerating ? '⏳' : '🔄'}
              </span>
              {regenerating ? 'Regenerating...' : 'Regenerate Data'}
            </button>
          </div>
        </div>

        {/* Info Cards */}
        <div style={{
          marginTop: '2rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1rem'
        }}>
          {/* Info Card 1 */}
          <div style={{
            backgroundColor: '#ecfeff',
            border: '1px solid #06b6d4',
            borderRadius: '0.75rem',
            padding: '1.25rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '1rem'
          }}>
            <span style={{ fontSize: '1.5rem' }}>📡</span>
            <div>
              <div style={{ 
                fontSize: '0.875rem', 
                fontWeight: '700', 
                color: '#0e7490',
                marginBottom: '0.25rem'
              }}>
                Live Device Payload
              </div>
              <div style={{ fontSize: '0.8125rem', color: '#155e75', lineHeight: '1.5' }}>
                Shows the latest MQTT payload received from this device
              </div>
            </div>
          </div>

          {/* Info Card 2 */}
          <div style={{
            backgroundColor: '#fef3c7',
            border: '1px solid #fbbf24',
            borderRadius: '0.75rem',
            padding: '1.25rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '1rem'
          }}>
            <span style={{ fontSize: '1.5rem' }}>🔄</span>
            <div>
              <div style={{ 
                fontSize: '0.875rem', 
                fontWeight: '700', 
                color: '#92400e',
                marginBottom: '0.25rem'
              }}>
                Regenerate
              </div>
              <div style={{ fontSize: '0.8125rem', color: '#78350f', lineHeight: '1.5' }}>
                Click to fetch the next available data or generate new sample values
              </div>
            </div>
          </div>
        </div>

        {/* JSON Structure Info */}
        <div style={{
          marginTop: '1.5rem',
          backgroundColor: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '0.75rem',
          padding: '1.5rem'
        }}>
          <h3 style={{ 
            fontSize: '1rem', 
            fontWeight: '700', 
            color: '#111827',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <span>ℹ️</span>
            Payload Structure
          </h3>
          <div style={{ 
            fontSize: '0.875rem', 
            color: '#4b5563',
            lineHeight: '1.8',
            display: 'grid',
            gap: '0.5rem'
          }}>
            <div><strong>Device Id:</strong> Unique device identifier (IMEI)</div>
            <div><strong>RSSI:</strong> Signal strength indicator (dBm)</div>
            <div><strong>Time Stamp:</strong> Last data update timestamp</div>
            <div><strong>Firmware Version Id:</strong> Current firmware version</div>
            <div><strong>Int_val:</strong> Contains sensor values based on device template</div>
          </div>
        </div>
      </div>
    </div>
  )
}