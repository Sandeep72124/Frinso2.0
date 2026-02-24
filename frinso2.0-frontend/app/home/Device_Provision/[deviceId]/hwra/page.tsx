'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { AlertCircle, CheckCircle2, Loader2, Save } from 'lucide-react'

type TargetType = 'CPCB' | 'MQTT' | 'HTTP'

interface HwraForm {
  // HWRA/CPCB Details
  nocNumber: string
  userKey: string
  companyName: string
  abstractionStructureNumber: string
  vendorFirmName: string
  
  // Control
  isActive: boolean
  
  // Target Configuration
  targetType: TargetType
  
  // MQTT Target
  targetMqttBroker: string
  targetMqttTopic: string
  targetMqttUsername: string
  targetMqttPassword: string
  
  // HTTP/CPCB Target
  targetHttpUrl: string
  targetHttpHeaders: string // JSON string
}

interface Toast {
  type: 'success' | 'error'
  message: string
}

export default function HwraPage() {
  const params = useParams()
  const router = useRouter()
  const deviceId = params.deviceId as string

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)

  const [form, setForm] = useState<HwraForm>({
    nocNumber: '',
    userKey: '',
    companyName: '',
    abstractionStructureNumber: '',
    vendorFirmName: '',
    isActive: false,
    targetType: 'CPCB',
    targetMqttBroker: '',
    targetMqttTopic: '',
    targetMqttUsername: '',
    targetMqttPassword: '',
    targetHttpUrl: 'https://cems.cpcb.gov.in/v1.0/industry/data',
    targetHttpHeaders: '',
  })

  /* ================= LOAD CONFIG ================= */
  useEffect(() => {
    fetch(`http://localhost:3000/api/device-provisions/${deviceId}/hwra`, {
      credentials: 'include',
    })
      .then(res => res.json())
      .then(res => {
        if (res?.data) {
          setForm({
            nocNumber: res.data.nocNumber || '',
            userKey: res.data.userKey || '',
            companyName: res.data.companyName || '',
            abstractionStructureNumber: res.data.abstractionStructureNumber || '',
            vendorFirmName: res.data.vendorFirmName || '',
            isActive: res.data.isActive || false,
            targetType: res.data.targetType || 'CPCB',
            targetMqttBroker: res.data.targetMqttBroker || '',
            targetMqttTopic: res.data.targetMqttTopic || '',
            targetMqttUsername: res.data.targetMqttUsername || '',
            targetMqttPassword: res.data.targetMqttPassword || '',
            targetHttpUrl: res.data.targetHttpUrl || 'https://cems.cpcb.gov.in/v1.0/industry/data',
            targetHttpHeaders: res.data.targetHttpHeaders 
              ? JSON.stringify(res.data.targetHttpHeaders, null, 2)
              : '',
          })
        }
      })
      .catch(err => showToast('error', `Failed to load config: ${err.message}`))
      .finally(() => setLoading(false))
  }, [deviceId])

  /* ================= SAVE ================= */
  async function handleSave() {
    // Validation
    if (!form.targetType) {
      showToast('error', 'Please select a target type')
      return
    }

    if (form.targetType === 'CPCB' && !form.userKey) {
      showToast('error', 'User Key (Token ID) is required for CPCB integration')
      return
    }

    if (form.targetType === 'HTTP' && !form.targetHttpUrl) {
      showToast('error', 'HTTP URL is required')
      return
    }

    if (form.targetType === 'MQTT' && (!form.targetMqttBroker || !form.targetMqttTopic)) {
      showToast('error', 'MQTT Broker and Topic are required')
      return
    }

    setSaving(true)

    try {
      // Parse HTTP headers if present
      let parsedHeaders = null
      if (form.targetHttpHeaders.trim()) {
        try {
          parsedHeaders = JSON.parse(form.targetHttpHeaders)
        } catch (err) {
          showToast('error', 'Invalid JSON in HTTP Headers')
          setSaving(false)
          return
        }
      }

      const payload = {
        ...form,
        targetHttpHeaders: parsedHeaders,
      }

      const res = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}/hwra`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (res.ok) {
        showToast('success', '✅ HWRA configuration saved successfully')
      } else {
        showToast('error', data.error || 'Failed to save configuration')
      }
    } catch (err: any) {
      showToast('error', `Error: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  function showToast(type: 'success' | 'error', message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 4000)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        
        .toast-enter {
          animation: slideIn 0.3s ease-out;
        }
      `}</style>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg toast-enter ${
            toast.type === 'success'
              ? 'bg-green-50 border border-green-200 text-green-800'
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5" />
          ) : (
            <AlertCircle className="w-5 h-5" />
          )}
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            HWRA / Third-Party Integration
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Configure data forwarding to CPCB, custom HTTP APIs, or external MQTT brokers
          </p>
        </div>
        <button
          onClick={() => router.back()}
          className="text-sm text-blue-600 hover:text-blue-700 font-medium"
        >
          ← Back to Device
        </button>
      </div>

      {/* ================= HWRA DETAILS ================= */}
      <Section title="HWRA / CPCB Details" description="Required for CPCB/ODAMS API integration">
        <Input
          label="NOC Number"
          value={form.nocNumber}
          onChange={v => setForm({ ...form, nocNumber: v })}
          placeholder="e.g., NOC123456"
        />
        <Input
          label="User Key / Token ID"
          value={form.userKey}
          onChange={v => setForm({ ...form, userKey: v })}
          placeholder="Your CPCB token ID"
          required={form.targetType === 'CPCB'}
        />
        <Input
          label="Company Name"
          value={form.companyName}
          onChange={v => setForm({ ...form, companyName: v })}
        />
        <Input
          label="Abstraction Structure Number"
          value={form.abstractionStructureNumber}
          onChange={v => setForm({ ...form, abstractionStructureNumber: v })}
          placeholder="Used as Station ID for CPCB"
        />
        <Input
          label="Vendor Firm Name"
          value={form.vendorFirmName}
          onChange={v => setForm({ ...form, vendorFirmName: v })}
        />
      </Section>

      {/* ================= CONTROL ================= */}
      <Section title="Forwarding Control" description="Enable or disable data forwarding">
        <label className="flex items-center gap-3 cursor-pointer">
          <div className="relative">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={e => setForm({ ...form, isActive: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </div>
          <span className="text-sm font-medium text-gray-900">
            {form.isActive ? '✅ Forwarding Enabled' : '⏸️ Forwarding Disabled'}
          </span>
        </label>
      </Section>

      {/* ================= TARGET TYPE ================= */}
      <Section title="Target Type" description="Choose where to forward your device data">
        <select
          value={form.targetType}
          onChange={e => setForm({ ...form, targetType: e.target.value as TargetType })}
          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="CPCB">CPCB / ODAMS (Encrypted API)</option>
          <option value="HTTP">Generic HTTP API</option>
          <option value="MQTT">External MQTT Broker</option>
        </select>

        {/* Info boxes */}
        <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-800">
          <strong className="font-semibold">Selected: {form.targetType}</strong>
          <ul className="mt-1 ml-4 list-disc space-y-1">
            {form.targetType === 'CPCB' && (
              <>
                <li>Uses RSA + AES encryption as per ODAMS API v1.0</li>
                <li>Requires User Key (Token ID) and optionally Public Key</li>
                <li>Default endpoint: https://cems.cpcb.gov.in/v1.0/industry/data</li>
              </>
            )}
            {form.targetType === 'HTTP' && (
              <>
                <li>Sends JSON payload to custom HTTP endpoint</li>
                <li>No encryption (use HTTPS for security)</li>
                <li>Supports custom headers for authentication</li>
              </>
            )}
            {form.targetType === 'MQTT' && (
              <>
                <li>Publishes data to external MQTT broker</li>
                <li>Supports authentication with username/password</li>
                <li>QoS 1 for reliable delivery</li>
              </>
            )}
          </ul>
        </div>
      </Section>

      {/* ================= HTTP/CPCB CONFIG ================= */}
      {(form.targetType === 'CPCB' || form.targetType === 'HTTP') && (
        <Section title="HTTP Configuration">
          <Input
            label="Target URL"
            value={form.targetHttpUrl}
            onChange={v => setForm({ ...form, targetHttpUrl: v })}
            placeholder="https://api.example.com/data"
            required
          />
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              HTTP Headers (Optional JSON)
            </label>
            <textarea
              value={form.targetHttpHeaders}
              onChange={e => setForm({ ...form, targetHttpHeaders: e.target.value })}
              placeholder={`{\n  "Authorization": "Bearer token",\n  "publicKey": "-----BEGIN PUBLIC KEY-----..."\n}`}
              rows={5}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              For CPCB: store your RSA public key here as "publicKey"
            </p>
          </div>
        </Section>
      )}

      {/* ================= MQTT CONFIG ================= */}
      {form.targetType === 'MQTT' && (
        <Section title="MQTT Configuration">
          <Input
            label="Broker URL"
            value={form.targetMqttBroker}
            onChange={v => setForm({ ...form, targetMqttBroker: v })}
            placeholder="mqtt://broker.example.com:1883"
            required
          />
          <Input
            label="Topic"
            value={form.targetMqttTopic}
            onChange={v => setForm({ ...form, targetMqttTopic: v })}
            placeholder="devices/data/forward"
            required
          />
          <Input
            label="Username"
            value={form.targetMqttUsername}
            onChange={v => setForm({ ...form, targetMqttUsername: v })}
            placeholder="Optional"
          />
          <Input
            label="Password"
            type="password"
            value={form.targetMqttPassword}
            onChange={v => setForm({ ...form, targetMqttPassword: v })}
            placeholder="Optional"
          />
        </Section>
      )}

      {/* ================= SAVE BUTTON ================= */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-6 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Configuration
            </>
          )}
        </button>
      </div>
    </div>
  )
}

/* ================= UI HELPERS ================= */

function Section({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4 shadow-sm">
      <div>
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        {description && (
          <p className="text-xs text-gray-600 mt-0.5">{description}</p>
        )}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  )
}

function Input({
  label,
  value,
  onChange,
  placeholder,
  required,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  required?: boolean
  type?: string
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
    </div>
  )
}