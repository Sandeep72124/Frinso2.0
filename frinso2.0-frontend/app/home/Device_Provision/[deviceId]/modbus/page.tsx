'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

type TabType = 'rtu' | 'tcp'

interface DeviceInfo {
  id: number
  imeiNumber: string
  deviceName: string
  deviceAlias?: string
  lastDataAt?: string
  firmwareVersion?: string
  isOnline?: boolean
  emqxConnected?: boolean
  parameters?: string[]
  parameterDetails?: ParameterDetail[]
  templateName?: string
  solutionName?: string
}

interface ParameterDetail {
  id: number
  name: string
  unit: string
  dataType: string
  scaling: number
}

interface SensorRow {
  id: string
  parameterName: string
  registerType: string
  registerAddress: string
  slaveId: string
  scalingFactor: string
  modbusDataType: string
  dataType: string
  dataSize: string
}

interface Toast {
  show: boolean
  message: string
  type: 'success' | 'error' | 'info'
}

// RTU Configuration
interface RTUConfig {
  baudRate: string
  stopBits: string
  parity: string
  wordLength: string
  sleepTime: string
  firmwareVersion: string
}

// TCP Configuration - All Fields
interface TCPConfig {
  ipAddress: string
  port: string
  unitId: string
  pollingTimeout: string
  publishFrequency: string
  sleepTime: string
  connectionTimeout: string
  retryCount: string
  retryDelay: string
  logLevel: string
  gitUpdates: boolean
}

interface ProgressStep {
  step: number
  name: string
  status: 'pending' | 'in-progress' | 'completed' | 'failed'
}

export const MODBUS_DATA_TYPES = [
  { label: 'INT16 (Signed AB)', value: 'int16SignedAB' },
  { label: 'INT16 (Signed BA)', value: 'int16SignedBA' },
  { label: 'UINT16 (Unsigned AB)', value: 'int16UnsignedAB' },
  { label: 'UINT16 (Unsigned BA)', value: 'int16UnsignedBA' },
  { label: 'BOOL / BIT', value: 'bitBoolean' },
  { label: 'INT32 (ABCD)', value: 'int32SignedABCD' },
  { label: 'INT32 (DCBA)', value: 'int32SignedDCBA' },
  { label: 'INT32 (BADC)', value: 'int32SignedBADC' },
  { label: 'INT32 (CDAB)', value: 'int32SignedCDAB' },
  { label: 'UINT32 (ABCD)', value: 'int32UnsignedABCD' },
  { label: 'UINT32 (CDAB)', value: 'int32UnsignedCDAB' },
  { label: 'FLOAT32 (ABCD)', value: 'ieeeFloat32ABCD' },
  { label: 'FLOAT32 (DCBA)', value: 'ieeeFloat32DCBA' },
  { label: 'FLOAT32 (BADC)', value: 'ieeeFloat32BADC' },
  { label: 'FLOAT32 (CDAB)', value: 'ieeeFloat32CDAB' },
]

// Step names
const STEP_NAMES = [
  'Mod Configuration Details updated',
  'Sensor Configuration Details updated',
  'Version Configuration Details updated',
  'Mod configuration done successfully.',
  'Restarting Device',
]

export default function ModbusConfigurationPage() {
  const pathname = usePathname()
  const pathParts = pathname.split('/').filter(Boolean)
  const deviceId = pathParts[2]

  const [activeTab, setActiveTab] = useState<TabType>('rtu')
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [retrieving, setRetrieving] = useState(false)
  const [checkingEmqx, setCheckingEmqx] = useState(false)
  const [toast, setToast] = useState<Toast>({ show: false, message: '', type: 'success' })
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  
  // Progress Modal State
  const [showProgress, setShowProgress] = useState(false)
  const [progressSteps, setProgressSteps] = useState<ProgressStep[]>([])
  const [progressComplete, setProgressComplete] = useState(false)
  const [progressSuccess, setProgressSuccess] = useState(false)
  const [progressError, setProgressError] = useState<string | null>(null)

  // RTU Config
  const [rtuConfig, setRtuConfig] = useState<RTUConfig>({
    baudRate: '9600',
    stopBits: '1',
    parity: 'None',
    wordLength: '8',
    sleepTime: '3',
    firmwareVersion: '',
  })
  const [rtuSensors, setRtuSensors] = useState<SensorRow[]>([])

  // TCP Config - All Fields
  const [tcpConfig, setTcpConfig] = useState<TCPConfig>({
    ipAddress: '',
    port: '502',
    unitId: '1',
    pollingTimeout: '1000',
    publishFrequency: '10',
    sleepTime: '3',
    connectionTimeout: '5000',
    retryCount: '3',
    retryDelay: '1000',
    logLevel: 'INFO',
    gitUpdates: false,
  })
  const [tcpSensors, setTcpSensors] = useState<SensorRow[]>([])

  const [editingSensorId, setEditingSensorId] = useState<string | null>(null)
  const [editingSensor, setEditingSensor] = useState<Partial<SensorRow> | null>(null)

  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000)
  }

  useEffect(() => {
    if (!deviceId || deviceId === 'Device_Provision') return
    fetchDeviceData()
  }, [deviceId])

  const fetchDeviceData = async () => {
    try {
      setLoading(true)
      const res = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}/data/modbus`, { credentials: 'include' })
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json()

      setDeviceInfo({
        id: data.device?.id,
        imeiNumber: data.device?.imeiNumber,
        deviceName: data.device?.deviceName,
        deviceAlias: data.device?.deviceAlias,
        isOnline: data.device?.isOnline,
        emqxConnected: data.device?.emqxConnected ?? data.device?.isOnline,
        lastDataAt: data.device?.lastDataAt || '--/--/---- --:--',
        firmwareVersion: data.device?.firmwareVersion || 'N/A',
        parameters: data.device?.parameters || [],
        parameterDetails: data.device?.parameterDetails || [],
        templateName: data.device?.templateName,
        solutionName: data.device?.solutionName,
      })

      setRtuConfig((prev) => ({ ...prev, firmwareVersion: data.device?.firmwareVersion || 'N/A' }))
      if (data.config) loadExistingConfig(data.config)
    } catch (err) {
      showToast('Failed to load device data', 'error')
    } finally {
      setLoading(false)
    }
  }

  const checkEmqxStatus = async (): Promise<boolean> => {
    try {
      setCheckingEmqx(true)
      const res = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}`, { credentials: 'include' })
      if (!res.ok) return false
      const data = await res.json()
      setDeviceInfo((prev) => (prev ? { ...prev, isOnline: data.isOnline, emqxConnected: data.isOnline } : null))
      return data.isOnline === true
    } catch (err) {
      return false
    } finally {
      setCheckingEmqx(false)
    }
  }

  const loadExistingConfig = (config: any) => {
    if (config.type === 'rtu') {
      setActiveTab('rtu')
      const cfg = config.config || {}
      setRtuConfig({
        baudRate: cfg.baudRate?.toString() || '9600',
        stopBits: cfg.stopBits?.toString() || '1',
        parity: cfg.parity === 0 ? 'None' : cfg.parity === 1 ? 'Odd' : cfg.parity === 2 ? 'Even' : 'None',
        wordLength: cfg.wordLength?.toString() || '8',
        sleepTime: cfg.sleepTime?.toString() || '3',
        firmwareVersion: cfg.firmwareVersion || '',
      })
      if (config.sensors?.length) {
        setRtuSensors(config.sensors.map((s: any, i: number) => ({
          id: s.id || `s-${i}-${Date.now()}`,
          parameterName: s.parameterName || s.templateName || '',
          registerType: s.registerType || 'Holding Register',
          registerAddress: s.registerAddress?.toString() || '0',
          slaveId: s.slaveId?.toString() || '1',
          scalingFactor: s.scalingFactor?.toString() || '1',
          modbusDataType: s.modbusDataType || 'ieeeFloat32CDAB',
          dataType: 'PARAM_TYPE_FLOAT',
          dataSize: 'PARAM_TYPE_U32_OR_FLOAT',
        })))
      }
    } else if (config.type === 'tcp') {
      setActiveTab('tcp')
      const cfg = config.config || {}
      setTcpConfig({
        ipAddress: cfg.ipAddress || '',
        port: cfg.port?.toString() || '502',
        unitId: cfg.unitId?.toString() || '1',
        pollingTimeout: cfg.pollingTimeout?.toString() || '1000',
        publishFrequency: cfg.publishFrequency?.toString() || '10',
        sleepTime: cfg.sleepTime?.toString() || '3',
        connectionTimeout: cfg.connectionTimeout?.toString() || '5000',
        retryCount: cfg.retryCount?.toString() || '3',
        retryDelay: cfg.retryDelay?.toString() || '1000',
        logLevel: cfg.logLevel || 'INFO',
        gitUpdates: cfg.gitUpdates || false,
      })
      if (config.sensors?.length) {
        setTcpSensors(config.sensors.map((s: any, i: number) => ({
          id: s.id || `s-${i}-${Date.now()}`,
          parameterName: s.parameterName || s.templateName || '',
          registerType: s.registerType || 'Holding Register',
          registerAddress: s.registerAddress?.toString() || '0',
          slaveId: s.slaveId?.toString() || '1',
          scalingFactor: s.scalingFactor?.toString() || '1',
          modbusDataType: s.modbusDataType || 'ieeeFloat32CDAB',
          dataType: 'PARAM_TYPE_FLOAT',
          dataSize: 'PARAM_TYPE_U32_OR_FLOAT',
        })))
      }
    }
    showToast('✅ Existing config loaded', 'success')
  }

  const handleRetrieveConfig = async () => {
    setRetrieving(true)
    await fetchDeviceData()
    setRetrieving(false)
  }

  const validateConfig = () => {
    const sensors = activeTab === 'rtu' ? rtuSensors : tcpSensors
    if (sensors.length === 0) return { valid: false, message: 'Add at least one parameter' }
    for (const sensor of sensors) {
      if (!sensor.parameterName) return { valid: false, message: 'Parameter name required' }
      if (!sensor.registerAddress) return { valid: false, message: `Register address required for ${sensor.parameterName}` }
    }
    if (activeTab === 'tcp' && !tcpConfig.ipAddress) return { valid: false, message: 'IP Address is required for TCP mode' }
    return { valid: true, message: '' }
  }

  const handleSubmitClick = async () => {
    const validation = validateConfig()
    if (!validation.valid) {
      showToast(validation.message, 'error')
      return
    }
    const isConnected = await checkEmqxStatus()
    if (!isConnected) {
      showToast('Device is not connected to EMQX', 'error')
      return
    }
    setShowConfirmModal(true)
  }

  // SSE Streaming Submit
  const handleConfirmSubmit = async () => {
    setShowConfirmModal(false)
    const sensors = activeTab === 'rtu' ? rtuSensors : tcpSensors

    // Initialize progress
    const initialSteps: ProgressStep[] = STEP_NAMES.map((name, i) => ({
      step: i + 1,
      name,
      status: 'pending',
    }))
    
    setProgressSteps(initialSteps)
    setShowProgress(true)
    setProgressComplete(false)
    setProgressSuccess(false)
    setProgressError(null)
    setSubmitting(true)

    // Build payload based on active tab
    const payload = {
      type: activeTab,
      config: activeTab === 'rtu' 
        ? {
            baudRate: parseInt(rtuConfig.baudRate),
            stopBits: parseInt(rtuConfig.stopBits),
            parity: rtuConfig.parity,
            wordLength: parseInt(rtuConfig.wordLength),
            sleepTime: parseInt(rtuConfig.sleepTime),
          }
        : {
            // TCP Config - All Fields
            ipAddress: tcpConfig.ipAddress,
            port: parseInt(tcpConfig.port),
            unitId: parseInt(tcpConfig.unitId),
            pollingTimeout: parseInt(tcpConfig.pollingTimeout),
            publishFrequency: parseInt(tcpConfig.publishFrequency),
            sleepTime: parseInt(tcpConfig.sleepTime),
            connectionTimeout: parseInt(tcpConfig.connectionTimeout),
            retryCount: parseInt(tcpConfig.retryCount),
            retryDelay: parseInt(tcpConfig.retryDelay),
            logLevel: tcpConfig.logLevel,
            gitUpdates: tcpConfig.gitUpdates,
          },
      sensors: sensors.map((s) => ({
        parameterName: s.parameterName,
        registerType: s.registerType,
        registerAddress: s.registerAddress,
        slaveId: s.slaveId,
        scalingFactor: s.scalingFactor,
        modbusDataType: s.modbusDataType,
      })),
    }

    try {
      const response = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}/data/modbus`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream',
        },
        body: JSON.stringify(payload),
        credentials: 'include',
      })

      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) throw new Error('No response body')

      // Read SSE Stream
      let buffer = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const event = JSON.parse(line.replace('data: ', ''))

              if (event.complete) {
                setProgressComplete(true)
                setProgressSuccess(event.success)
                if (!event.success) setProgressError(event.message)

                setTimeout(() => {
                  setShowProgress(false)
                  setSubmitting(false)
                  if (event.success) {
                    showToast('✅ Configuration sent successfully!', 'success')
                    fetchDeviceData()
                  } else {
                    showToast(`❌ ${event.message}`, 'error')
                  }
                }, 2000)
              } else {
                // Live step update
                setProgressSteps((prev) =>
                  prev.map((s) => (s.step === event.step ? { ...s, status: event.status } : s))
                )
              }
            } catch (e) {
              console.error('SSE parse error:', e)
            }
          }
        }
      }
    } catch (error: any) {
      console.error('SSE Error:', error)
      setProgressSteps((prev) =>
        prev.map((s) => (s.status === 'pending' || s.status === 'in-progress' ? { ...s, status: 'failed' } : s))
      )
      setProgressComplete(true)
      setProgressSuccess(false)
      setProgressError(error.message)

      setTimeout(() => {
        setShowProgress(false)
        setSubmitting(false)
        showToast(`❌ ${error.message}`, 'error')
      }, 2000)
    }
  }

  if (!deviceId || deviceId === 'Device_Provision') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f3f4f6' }}>
        <div style={{ background: 'white', padding: '40px', borderRadius: '12px', textAlign: 'center' }}>
          <h2 style={{ color: '#dc2626' }}>Invalid Device ID</h2>
          <button onClick={() => window.history.back()} style={{ marginTop: '20px', padding: '10px 20px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>Go Back</button>
        </div>
      </div>
    )
  }

  const emqxConnected = deviceInfo?.emqxConnected ?? false

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', padding: '24px' }}>
      
      {/* Progress Modal */}
      {showProgress && (
        <ModbusProgressModal
          steps={progressSteps}
          complete={progressComplete}
          success={progressSuccess}
          error={progressError}
          modbusType={activeTab}
          deviceName={deviceInfo?.deviceName || ''}
        />
      )}

      {/* Confirm Modal */}
      {showConfirmModal && (
        <ConfirmModal
          onClose={() => setShowConfirmModal(false)}
          onConfirm={handleConfirmSubmit}
          sensors={activeTab === 'rtu' ? rtuSensors : tcpSensors}
          deviceName={deviceInfo?.deviceName || ''}
          modbusType={activeTab}
        />
      )}
      
      {toast.show && <ToastNotification message={toast.message} type={toast.type} />}

      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Header Card */}
        <div style={{ background: 'white', borderRadius: '16px', padding: '28px', marginBottom: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h1 style={{ fontSize: '26px', fontWeight: '700', color: '#0f172a', margin: '0 0 4px 0' }}>
                ⚙️ Modbus Configuration
              </h1>
              <p style={{ fontSize: '14px', color: '#64748b', margin: 0 }}>Configure RTU or TCP Modbus settings for remote device</p>
            </div>
            <div style={{ 
              padding: '8px 16px', 
              borderRadius: '24px', 
              fontSize: '14px', 
              fontWeight: '600', 
              background: emqxConnected ? 'linear-gradient(135deg, #dcfce7, #bbf7d0)' : 'linear-gradient(135deg, #fee2e2, #fecaca)', 
              color: emqxConnected ? '#166534' : '#991b1b',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              border: `2px solid ${emqxConnected ? '#86efac' : '#fca5a5'}`
            }}>
              <span style={{ 
                width: '10px', 
                height: '10px', 
                borderRadius: '50%', 
                background: emqxConnected ? '#22c55e' : '#ef4444',
                boxShadow: emqxConnected ? '0 0 8px #22c55e' : '0 0 8px #ef4444'
              }} />
              EMQX {emqxConnected ? 'Online' : 'Offline'}
            </div>
          </div>

          {/* Device Info Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
            <InfoCard icon="📱" label="IMEI Number" value={loading ? '...' : deviceInfo?.imeiNumber || 'N/A'} />
            <InfoCard icon="🔧" label="Device Name" value={loading ? '...' : deviceInfo?.deviceName || 'N/A'} />
            <InfoCard icon="📋" label="Template" value={loading ? '...' : deviceInfo?.templateName || 'N/A'} color="#3b82f6" />
            <InfoCard icon="🎯" label="Solution" value={loading ? '...' : deviceInfo?.solutionName || 'N/A'} color="#8b5cf6" />
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>
              📅 Last Data: <strong style={{ color: '#0f172a' }}>{deviceInfo?.lastDataAt || 'N/A'}</strong>
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button 
                onClick={handleRetrieveConfig} 
                disabled={retrieving || loading}
                style={{ 
                  padding: '12px 24px', 
                  background: 'white', 
                  color: '#374151', 
                  border: '2px solid #e5e7eb', 
                  borderRadius: '10px', 
                  fontSize: '14px', 
                  fontWeight: '600', 
                  cursor: retrieving ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.2s'
                }}
              >
                {retrieving ? '⏳' : '📥'} {retrieving ? 'Loading...' : 'Retrieve Config'}
              </button>
              <button 
                onClick={handleSubmitClick} 
                disabled={submitting || loading || !emqxConnected}
                style={{ 
                  padding: '12px 24px', 
                  background: submitting || !emqxConnected ? '#94a3b8' : 'linear-gradient(135deg, #3b82f6, #1d4ed8)', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '10px', 
                  fontSize: '14px', 
                  fontWeight: '600', 
                  cursor: submitting || !emqxConnected ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: submitting || !emqxConnected ? 'none' : '0 4px 12px rgba(59, 130, 246, 0.4)',
                  transition: 'all 0.2s'
                }}
              >
                🚀 {submitting ? 'Processing...' : 'Submit & Send'}
              </button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ background: 'white', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <div style={{ display: 'flex', borderBottom: '2px solid #f1f5f9' }}>
            <TabButton 
              active={activeTab === 'rtu'} 
              onClick={() => setActiveTab('rtu')} 
              icon="📡" 
              text="Modbus RTU" 
              subtitle="Serial Communication"
            />
            <TabButton 
              active={activeTab === 'tcp'} 
              onClick={() => setActiveTab('tcp')} 
              icon="🌐" 
              text="Modbus TCP" 
              subtitle="Network Communication"
            />
          </div>
          <div style={{ padding: '28px' }}>
            {activeTab === 'rtu' ? (
              <RTUConfigTab 
                showToast={showToast} 
                deviceInfo={deviceInfo} 
                config={rtuConfig} 
                setConfig={setRtuConfig} 
                sensors={rtuSensors} 
                setSensors={setRtuSensors} 
                editingSensorId={editingSensorId}
                editingSensor={editingSensor}
                setEditingSensorId={setEditingSensorId}
                setEditingSensor={setEditingSensor}
              />
            ) : (
              <TCPConfigTab 
                showToast={showToast} 
                deviceInfo={deviceInfo} 
                config={tcpConfig} 
                setConfig={setTcpConfig} 
                sensors={tcpSensors} 
                setSensors={setTcpSensors}
                editingSensorId={editingSensorId}
                editingSensor={editingSensor}
                setEditingSensorId={setEditingSensorId}
                setEditingSensor={setEditingSensor}
              />
            )}
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
        @keyframes progressLine {
          from { width: 0%; }
          to { width: 100%; }
        }
      `}</style>
    </div>
  )
}

// ==========================================
// MODBUS PROGRESS MODAL - Professional UI
// ==========================================
function ModbusProgressModal({ steps, complete, success, error, modbusType, deviceName }: {
  steps: ProgressStep[]
  complete: boolean
  success: boolean
  error: string | null
  modbusType: string
  deviceName: string
}) {
  const completedCount = steps.filter(s => s.status === 'completed').length
  const progress = (completedCount / steps.length) * 100

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 23, 42, 0.6)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      animation: 'fadeIn 0.3s ease'
    }}>
      <div style={{
        background: 'white',
        borderRadius: '20px',
        padding: '0',
        width: '440px',
        maxWidth: '95%',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        animation: 'slideUp 0.4s ease',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          background: complete 
            ? (success ? 'linear-gradient(135deg, #22c55e, #16a34a)' : 'linear-gradient(135deg, #ef4444, #dc2626)')
            : 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
          padding: '24px 28px',
          color: 'white'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <span style={{ fontSize: '28px' }}>
              {complete ? (success ? '✅' : '❌') : '📡'}
            </span>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>
                {complete 
                  ? (success ? 'Configuration Complete!' : 'Configuration Failed')
                  : 'Modbus Config in Progress'
                }
              </h2>
              <p style={{ fontSize: '13px', opacity: 0.9, margin: '4px 0 0 0' }}>
                {modbusType.toUpperCase()} • {deviceName}
              </p>
            </div>
          </div>
          
          {/* Progress Bar */}
          {!complete && (
            <div style={{ marginTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px', opacity: 0.9 }}>
                <span>Progress</span>
                <span>{completedCount} of {steps.length} steps</span>
              </div>
              <div style={{ height: '6px', background: 'rgba(255,255,255,0.3)', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ 
                  height: '100%', 
                  background: 'white', 
                  borderRadius: '3px',
                  width: `${progress}%`,
                  transition: 'width 0.4s ease'
                }} />
              </div>
            </div>
          )}
        </div>

        {/* Steps */}
        <div style={{ padding: '24px 28px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {steps.map((step, index) => (
              <div 
                key={step.step}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '16px',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  background: step.status === 'in-progress' ? '#eff6ff' 
                    : step.status === 'completed' ? '#f0fdf4'
                    : step.status === 'failed' ? '#fef2f2'
                    : '#f8fafc',
                  border: step.status === 'in-progress' ? '2px solid #3b82f6'
                    : step.status === 'completed' ? '2px solid #22c55e'
                    : step.status === 'failed' ? '2px solid #ef4444'
                    : '2px solid transparent',
                  transition: 'all 0.3s ease'
                }}
              >
                {/* Step Number / Icon */}
                <div style={{ 
                  width: '36px', 
                  height: '36px', 
                  borderRadius: '50%', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  fontWeight: '700',
                  fontSize: '14px',
                  flexShrink: 0,
                  background: step.status === 'completed' ? '#22c55e'
                    : step.status === 'in-progress' ? '#3b82f6'
                    : step.status === 'failed' ? '#ef4444'
                    : '#e2e8f0',
                  color: step.status === 'pending' ? '#64748b' : 'white',
                  position: 'relative'
                }}>
                  {step.status === 'completed' && (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path d="M5 13L9 17L19 7" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                  {step.status === 'failed' && (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M6 6L18 18M18 6L6 18" stroke="white" strokeWidth="3" strokeLinecap="round"/>
                    </svg>
                  )}
                  {step.status === 'in-progress' && (
                    <div style={{
                      width: '18px',
                      height: '18px',
                      border: '3px solid rgba(255,255,255,0.3)',
                      borderTopColor: 'white',
                      borderRadius: '50%',
                      animation: 'spin 0.8s linear infinite'
                    }} />
                  )}
                  {step.status === 'pending' && step.step}
                </div>

                {/* Step Text */}
                <div style={{ flex: 1 }}>
                  <p style={{
                    fontSize: '14px',
                    fontWeight: step.status === 'in-progress' ? '600' : '500',
                    color: step.status === 'completed' ? '#166534'
                      : step.status === 'in-progress' ? '#1d4ed8'
                      : step.status === 'failed' ? '#dc2626'
                      : '#64748b',
                    margin: 0
                  }}>
                    {step.name}
                  </p>
                  {step.status === 'in-progress' && (
                    <p style={{ fontSize: '12px', color: '#3b82f6', margin: '4px 0 0 0', animation: 'pulse 1.5s infinite' }}>
                      Processing...
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Error Message */}
          {complete && !success && error && (
            <div style={{
              marginTop: '20px',
              padding: '14px 18px',
              background: '#fef2f2',
              borderRadius: '10px',
              border: '1px solid #fecaca'
            }}>
              <p style={{ fontSize: '13px', color: '#dc2626', margin: 0, fontWeight: '500' }}>
                ⚠️ {error}
              </p>
            </div>
          )}

          {/* Success Message */}
          {complete && success && (
            <div style={{
              marginTop: '20px',
              padding: '16px',
              background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)',
              borderRadius: '12px',
              textAlign: 'center',
              border: '2px solid #86efac'
            }}>
              <p style={{ fontSize: '14px', color: '#166534', margin: 0, fontWeight: '600' }}>
                🎉 Device will restart and apply new configuration
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ==========================================
// RTU CONFIG TAB
// ==========================================
function RTUConfigTab({ showToast, deviceInfo, config, setConfig, sensors, setSensors, editingSensorId, editingSensor, setEditingSensorId, setEditingSensor }: any) {
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '24px', marginBottom: '28px' }}>
        {/* RTU Settings */}
        <div style={{ background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#0f172a', margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>📡</span> RTU Serial Settings
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
            <FormSelect label="⚡ Baud Rate" value={config.baudRate} onChange={(v: string) => setConfig({ ...config, baudRate: v })} options={['9600', '19200', '38400', '57600', '115200']} />
            <FormSelect label="⏹️ Stop Bits" value={config.stopBits} onChange={(v: string) => setConfig({ ...config, stopBits: v })} options={['1', '2']} />
            <FormSelect label="🔒 Parity" value={config.parity} onChange={(v: string) => setConfig({ ...config, parity: v })} options={['None', 'Even', 'Odd']} />
            <FormSelect label="📏 Word Length" value={config.wordLength} onChange={(v: string) => setConfig({ ...config, wordLength: v })} options={['8', '7']} />
            <FormInput label="⏱️ Sleep Time (min)" value={config.sleepTime} onChange={(v: string) => setConfig({ ...config, sleepTime: v })} placeholder="3" />
            <FormInput label="📦 Firmware Version" value={config.firmwareVersion} disabled />
          </div>
        </div>

        {/* Add Parameter */}
        <AddParameterCard 
          showToast={showToast}
          deviceInfo={deviceInfo}
          sensors={sensors}
          setSensors={setSensors}
          editingSensorId={editingSensorId}
          editingSensor={editingSensor}
          setEditingSensorId={setEditingSensorId}
          setEditingSensor={setEditingSensor}
        />
      </div>

      {/* Sensors Table */}
      <SensorsTable 
        sensors={sensors}
        setSensors={setSensors}
        showToast={showToast}
        setEditingSensorId={setEditingSensorId}
        setEditingSensor={setEditingSensor}
      />
    </>
  )
}

// ==========================================
// TCP CONFIG TAB - All Fields
// ==========================================
function TCPConfigTab({ showToast, deviceInfo, config, setConfig, sensors, setSensors, editingSensorId, editingSensor, setEditingSensorId, setEditingSensor }: any) {
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '24px', marginBottom: '28px' }}>
        {/* TCP Settings - All Fields */}
        <div style={{ background: 'linear-gradient(135deg, #f0f9ff, #e0f2fe)', padding: '24px', borderRadius: '16px', border: '1px solid #7dd3fc' }}>
          <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#0c4a6e', margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>🌐</span> TCP Network Settings
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
            {/* Connection Settings */}
            <div style={{ gridColumn: 'span 2' }}>
              <p style={{ fontSize: '12px', fontWeight: '700', color: '#0369a1', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>🔌 Connection</p>
            </div>
            <FormInput label="🌐 IP Address *" value={config.ipAddress} onChange={(v: string) => setConfig({ ...config, ipAddress: v })} placeholder="192.168.1.100" required />
            <FormInput label="🔌 Port" value={config.port} onChange={(v: string) => setConfig({ ...config, port: v })} placeholder="502" />
            <FormInput label="🆔 Unit ID (Slave)" value={config.unitId} onChange={(v: string) => setConfig({ ...config, unitId: v })} placeholder="1" />
            <FormInput label="⏱️ Connection Timeout (ms)" value={config.connectionTimeout} onChange={(v: string) => setConfig({ ...config, connectionTimeout: v })} placeholder="5000" />
            
            {/* Timing Settings */}
            <div style={{ gridColumn: 'span 2', marginTop: '8px' }}>
              <p style={{ fontSize: '12px', fontWeight: '700', color: '#0369a1', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>⏱️ Timing</p>
            </div>
            <FormInput label="📊 Polling Timeout (ms)" value={config.pollingTimeout} onChange={(v: string) => setConfig({ ...config, pollingTimeout: v })} placeholder="1000" />
            <FormInput label="📤 Publish Frequency (sec)" value={config.publishFrequency} onChange={(v: string) => setConfig({ ...config, publishFrequency: v })} placeholder="10" />
            <FormInput label="😴 Sleep Time (min)" value={config.sleepTime} onChange={(v: string) => setConfig({ ...config, sleepTime: v })} placeholder="3" />
            
            {/* Retry Settings */}
            <div style={{ gridColumn: 'span 2', marginTop: '8px' }}>
              <p style={{ fontSize: '12px', fontWeight: '700', color: '#0369a1', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>🔄 Retry</p>
            </div>
            <FormInput label="🔁 Retry Count" value={config.retryCount} onChange={(v: string) => setConfig({ ...config, retryCount: v })} placeholder="3" />
            <FormInput label="⏳ Retry Delay (ms)" value={config.retryDelay} onChange={(v: string) => setConfig({ ...config, retryDelay: v })} placeholder="1000" />
            
            {/* Advanced Settings */}
            <div style={{ gridColumn: 'span 2', marginTop: '8px' }}>
              <p style={{ fontSize: '12px', fontWeight: '700', color: '#0369a1', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>⚙️ Advanced</p>
            </div>
            <FormSelect label="📋 Log Level" value={config.logLevel} onChange={(v: string) => setConfig({ ...config, logLevel: v })} options={['DEBUG', 'INFO', 'WARN', 'ERROR']} />
            <div>
              <label style={{ fontSize: '13px', color: '#374151', fontWeight: '600', display: 'block', marginBottom: '8px' }}>🔄 Git Updates</label>
              <div 
                onClick={() => setConfig({ ...config, gitUpdates: !config.gitUpdates })}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '10px',
                  padding: '10px 14px',
                  background: config.gitUpdates ? '#dcfce7' : '#f3f4f6',
                  border: `2px solid ${config.gitUpdates ? '#22c55e' : '#d1d5db'}`,
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '4px',
                  background: config.gitUpdates ? '#22c55e' : 'white',
                  border: `2px solid ${config.gitUpdates ? '#22c55e' : '#d1d5db'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {config.gitUpdates && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                      <path d="M5 13L9 17L19 7" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
                <span style={{ fontSize: '14px', fontWeight: '500', color: config.gitUpdates ? '#166534' : '#6b7280' }}>
                  {config.gitUpdates ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Add Parameter */}
        <AddParameterCard 
          showToast={showToast}
          deviceInfo={deviceInfo}
          sensors={sensors}
          setSensors={setSensors}
          editingSensorId={editingSensorId}
          editingSensor={editingSensor}
          setEditingSensorId={setEditingSensorId}
          setEditingSensor={setEditingSensor}
        />
      </div>

      {/* Sensors Table */}
      <SensorsTable 
        sensors={sensors}
        setSensors={setSensors}
        showToast={showToast}
        setEditingSensorId={setEditingSensorId}
        setEditingSensor={setEditingSensor}
      />
    </>
  )
}

// ==========================================
// ADD PARAMETER CARD (Shared)
// ==========================================
function AddParameterCard({ showToast, deviceInfo, sensors, setSensors, editingSensorId, editingSensor, setEditingSensorId, setEditingSensor }: any) {
  const [currentSensor, setCurrentSensor] = useState<Partial<SensorRow>>({
    registerType: 'Holding Register',
    registerAddress: '',
    slaveId: '1',
    scalingFactor: '1',
    modbusDataType: 'ieeeFloat32CDAB',
  })

  const handleParameterSelect = (name: string) => {
    const detail = deviceInfo?.parameterDetails?.find((p: ParameterDetail) => p.name === name)
    setCurrentSensor({ ...currentSensor, parameterName: name, scalingFactor: detail?.scaling?.toString() || '1' })
  }

  const addSensor = () => {
    if (!currentSensor.parameterName) { showToast('Select a parameter', 'error'); return }
    if (!currentSensor.registerAddress) { showToast('Enter register address', 'error'); return }
    if (sensors.find((s: SensorRow) => s.parameterName === currentSensor.parameterName)) { 
      showToast(`${currentSensor.parameterName} already added`, 'error'); return 
    }
    
    setSensors([...sensors, {
      id: `sensor-${Date.now()}`,
      parameterName: currentSensor.parameterName,
      registerType: currentSensor.registerType || 'Holding Register',
      registerAddress: currentSensor.registerAddress || '0',
      slaveId: currentSensor.slaveId || '1',
      scalingFactor: currentSensor.scalingFactor || '1',
      modbusDataType: currentSensor.modbusDataType || 'ieeeFloat32CDAB',
      dataType: 'PARAM_TYPE_FLOAT',
      dataSize: 'PARAM_TYPE_U32_OR_FLOAT',
    }])
    
    setCurrentSensor({ registerType: 'Holding Register', registerAddress: '', slaveId: '1', scalingFactor: '1', modbusDataType: 'ieeeFloat32CDAB' })
    showToast(`✅ Added: ${currentSensor.parameterName}`, 'success')
  }

  const saveEdit = () => {
    if (!editingSensor?.parameterName) { showToast('Parameter required', 'error'); return }
    setSensors(sensors.map((s: SensorRow) => s.id === editingSensorId ? { ...s, ...editingSensor } : s))
    setEditingSensorId(null)
    setEditingSensor(null)
    showToast('✅ Updated', 'success')
  }

  return (
    <div style={{ background: 'linear-gradient(135deg, #fffbeb, #fef3c7)', padding: '24px', borderRadius: '16px', border: '1px solid #fcd34d' }}>
      <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#92400e', margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span style={{ fontSize: '24px' }}>{editingSensorId ? '✏️' : '➕'}</span> 
        {editingSensorId ? 'Edit Parameter' : 'Add Parameter'}
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
        <div style={{ gridColumn: 'span 2' }}>
          <label style={{ fontSize: '13px', color: '#166534', fontWeight: '700', display: 'block', marginBottom: '8px' }}>🎯 Template Parameter *</label>
          <select
            value={editingSensorId ? editingSensor?.parameterName : currentSensor.parameterName}
            onChange={(e) => editingSensorId ? setEditingSensor({ ...editingSensor, parameterName: e.target.value }) : handleParameterSelect(e.target.value)}
            style={{ width: '100%', padding: '12px 14px', border: '2px solid #22c55e', borderRadius: '10px', background: '#f0fdf4', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}
          >
            <option value="">-- Select Parameter --</option>
            {(deviceInfo?.parameters || []).map((p: string) => {
              const detail = deviceInfo?.parameterDetails?.find((d: ParameterDetail) => d.name === p)
              return <option key={p} value={p}>{p} {detail?.unit ? `(${detail.unit})` : ''}</option>
            })}
          </select>
        </div>
        <FormSelect label="📋 Register Type" value={editingSensorId ? editingSensor?.registerType : currentSensor.registerType} onChange={(v: string) => editingSensorId ? setEditingSensor({ ...editingSensor, registerType: v }) : setCurrentSensor({ ...currentSensor, registerType: v })} options={['Holding Register', 'Input Register', 'Coil Status', 'Discrete Input']} />
        <FormInput label="📍 Register Address *" value={editingSensorId ? editingSensor?.registerAddress : currentSensor.registerAddress} onChange={(v: string) => editingSensorId ? setEditingSensor({ ...editingSensor, registerAddress: v }) : setCurrentSensor({ ...currentSensor, registerAddress: v })} placeholder="775" />
        <FormInput label="🆔 Slave ID" value={editingSensorId ? editingSensor?.slaveId : currentSensor.slaveId} onChange={(v: string) => editingSensorId ? setEditingSensor({ ...editingSensor, slaveId: v }) : setCurrentSensor({ ...currentSensor, slaveId: v })} placeholder="1" />
        <FormInput label="⚖️ Scaling Factor" value={editingSensorId ? editingSensor?.scalingFactor : currentSensor.scalingFactor} onChange={(v: string) => editingSensorId ? setEditingSensor({ ...editingSensor, scalingFactor: v }) : setCurrentSensor({ ...currentSensor, scalingFactor: v })} placeholder="0.001" />
        <div style={{ gridColumn: 'span 2' }}>
          <FormSelect label="🔢 Modbus Data Type" value={editingSensorId ? editingSensor?.modbusDataType : currentSensor.modbusDataType} onChange={(v: string) => editingSensorId ? setEditingSensor({ ...editingSensor, modbusDataType: v }) : setCurrentSensor({ ...currentSensor, modbusDataType: v })} options={MODBUS_DATA_TYPES.map(t => t.value)} labels={MODBUS_DATA_TYPES.map(t => t.label)} />
        </div>
        <div style={{ gridColumn: 'span 2', marginTop: '8px' }}>
          {editingSensorId ? (
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={saveEdit} style={{ flex: 1, padding: '14px', background: 'linear-gradient(135deg, #22c55e, #16a34a)', color: 'white', border: 'none', borderRadius: '10px', fontWeight: '600', cursor: 'pointer', fontSize: '15px' }}>✅ Save Changes</button>
              <button onClick={() => { setEditingSensorId(null); setEditingSensor(null) }} style={{ flex: 1, padding: '14px', background: '#e5e7eb', color: '#374151', border: 'none', borderRadius: '10px', fontWeight: '600', cursor: 'pointer', fontSize: '15px' }}>Cancel</button>
            </div>
          ) : (
            <button onClick={addSensor} style={{ width: '100%', padding: '14px', background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: 'white', border: 'none', borderRadius: '10px', fontWeight: '700', cursor: 'pointer', fontSize: '15px', boxShadow: '0 4px 12px rgba(245, 158, 11, 0.4)' }}>➕ Add Parameter</button>
          )}
        </div>
      </div>
    </div>
  )
}

// ==========================================
// SENSORS TABLE
// ==========================================
function SensorsTable({ sensors, setSensors, showToast, setEditingSensorId, setEditingSensor }: any) {
  const deleteSensor = (id: string) => {
    setSensors(sensors.filter((s: SensorRow) => s.id !== id))
    showToast('🗑️ Removed', 'info')
  }

  const startEdit = (sensor: SensorRow) => {
    setEditingSensorId(sensor.id)
    setEditingSensor({ ...sensor })
  }

  return (
    <div style={{ background: 'white', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
      <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#0f172a', margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span style={{ fontSize: '24px' }}>📊</span> Configured Parameters 
        <span style={{ background: '#3b82f6', color: 'white', padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: '700' }}>{sensors.length}</span>
      </h3>
      {sensors.length === 0 ? (
        <div style={{ padding: '50px', textAlign: 'center', background: '#f8fafc', borderRadius: '12px', border: '2px dashed #cbd5e1' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
          <p style={{ fontSize: '16px', fontWeight: '600', color: '#64748b', margin: 0 }}>No parameters configured</p>
          <p style={{ fontSize: '14px', color: '#94a3b8', margin: '8px 0 0 0' }}>Select parameters from the template above</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: 'linear-gradient(135deg, #1e293b, #334155)' }}>
                {['#', 'Parameter', 'Register Type', 'Address', 'Slave ID', 'Scale', 'Data Type', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '14px 16px', textAlign: 'left', fontWeight: '600', color: 'white', fontSize: '13px' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sensors.map((s: SensorRow, i: number) => (
                <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9', background: i % 2 === 0 ? 'white' : '#f8fafc', transition: 'background 0.2s' }}>
                  <td style={{ padding: '14px 16px', color: '#64748b', fontWeight: '600' }}>{i + 1}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ padding: '6px 14px', background: 'linear-gradient(135deg, #dcfce7, #bbf7d0)', color: '#166534', borderRadius: '8px', fontWeight: '700', fontSize: '13px', border: '1px solid #86efac' }}>{s.parameterName}</span>
                  </td>
                  <td style={{ padding: '14px 16px', color: '#475569', fontSize: '13px' }}>{s.registerType}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ padding: '4px 10px', background: '#eff6ff', color: '#1d4ed8', borderRadius: '6px', fontWeight: '700', fontSize: '13px' }}>{s.registerAddress}</span>
                  </td>
                  <td style={{ padding: '14px 16px', color: '#475569' }}>{s.slaveId}</td>
                  <td style={{ padding: '14px 16px', color: '#475569' }}>×{s.scalingFactor}</td>
                  <td style={{ padding: '14px 16px', color: '#64748b', fontSize: '12px' }}>{MODBUS_DATA_TYPES.find(t => t.value === s.modbusDataType)?.label?.split(' ')[0] || s.modbusDataType}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => startEdit(s)} style={{ padding: '8px 14px', background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>✏️ Edit</button>
                      <button onClick={() => deleteSensor(s.id)} style={{ padding: '8px 14px', background: 'linear-gradient(135deg, #ef4444, #dc2626)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ==========================================
// HELPER COMPONENTS
// ==========================================

function InfoCard({ icon, label, value, color }: { icon: string; label: string; value: string; color?: string }) {
  return (
    <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
        <span style={{ fontSize: '16px' }}>{icon}</span>
        <p style={{ fontSize: '12px', color: '#64748b', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</p>
      </div>
      <p style={{ fontSize: '15px', color: color || '#0f172a', margin: 0, fontWeight: '700' }}>{value}</p>
    </div>
  )
}

function TabButton({ active, onClick, icon, text, subtitle }: { active: boolean; onClick: () => void; icon: string; text: string; subtitle: string }) {
  return (
    <button 
      onClick={onClick}
      style={{
        flex: 1,
        padding: '20px',
        border: 'none',
        borderBottom: active ? '3px solid #3b82f6' : '3px solid transparent',
        background: active ? 'linear-gradient(to bottom, #eff6ff, white)' : 'transparent',
        cursor: 'pointer',
        transition: 'all 0.2s',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '4px'
      }}
    >
      <span style={{ fontSize: '24px' }}>{icon}</span>
      <span style={{ fontSize: '15px', fontWeight: '700', color: active ? '#1d4ed8' : '#64748b' }}>{text}</span>
      <span style={{ fontSize: '12px', color: active ? '#3b82f6' : '#94a3b8' }}>{subtitle}</span>
    </button>
  )
}

function ConfirmModal({ onClose, onConfirm, sensors, deviceName, modbusType }: {
  onClose: () => void
  onConfirm: () => void
  sensors: SensorRow[]
  deviceName: string
  modbusType: string
}) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9998 }}>
      <div style={{ background: 'white', borderRadius: '20px', padding: '28px', maxWidth: '440px', width: '95%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ width: '64px', height: '64px', background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: '28px' }}>🚀</div>
          <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#0f172a', margin: '0 0 8px 0' }}>Send Configuration?</h3>
          <p style={{ fontSize: '14px', color: '#64748b', margin: 0 }}>
            <strong>{modbusType.toUpperCase()}</strong> • {deviceName}
          </p>
        </div>
        
        <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '16px', marginBottom: '24px', border: '1px solid #e2e8f0' }}>
          <p style={{ fontSize: '13px', color: '#374151', margin: '0 0 12px 0', fontWeight: '600' }}>📊 Parameters ({sensors.length})</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {sensors.map((s, i) => (
              <span key={i} style={{ padding: '6px 12px', background: 'white', borderRadius: '8px', fontSize: '13px', color: '#166534', fontWeight: '600', border: '1px solid #86efac' }}>
                {s.parameterName}
              </span>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={onClose} style={{ flex: 1, padding: '14px', background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: '12px', fontWeight: '600', cursor: 'pointer', fontSize: '15px' }}>Cancel</button>
          <button onClick={onConfirm} style={{ flex: 1, padding: '14px', background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '600', cursor: 'pointer', fontSize: '15px', boxShadow: '0 4px 12px rgba(59, 130, 246, 0.4)' }}>Send Config</button>
        </div>
      </div>
    </div>
  )
}

function ToastNotification({ message, type }: { message: string; type: 'success' | 'error' | 'info' }) {
  const bgColor = type === 'success' ? 'linear-gradient(135deg, #22c55e, #16a34a)' : type === 'error' ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'linear-gradient(135deg, #3b82f6, #1d4ed8)'
  return (
    <div style={{
      position: 'fixed',
      top: '24px',
      right: '24px',
      background: bgColor,
      color: 'white',
      padding: '16px 24px',
      borderRadius: '12px',
      fontSize: '14px',
      fontWeight: '600',
      zIndex: 10000,
      boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
      animation: 'slideUp 0.3s ease'
    }}>
      {message}
    </div>
  )
}

function FormInput({ label, value, onChange, placeholder, disabled, required }: { 
  label: string
  value?: string
  onChange?: (v: string) => void
  placeholder?: string
  disabled?: boolean
  required?: boolean 
}) {
  return (
    <div>
      <label style={{ fontSize: '13px', color: '#374151', fontWeight: '600', display: 'block', marginBottom: '8px' }}>
        {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
      </label>
      <input 
        value={value || ''} 
        onChange={(e) => onChange?.(e.target.value)} 
        placeholder={placeholder} 
        disabled={disabled}
        style={{ 
          width: '100%', 
          padding: '12px 14px', 
          border: '2px solid #e2e8f0', 
          borderRadius: '10px', 
          fontSize: '14px', 
          fontWeight: '500',
          background: disabled ? '#f1f5f9' : 'white',
          transition: 'border-color 0.2s',
          outline: 'none'
        }} 
      />
    </div>
  )
}

function FormSelect({ label, value, onChange, options, labels }: { 
  label: string
  value?: string
  onChange: (v: string) => void
  options: string[]
  labels?: string[] 
}) {
  return (
    <div>
      <label style={{ fontSize: '13px', color: '#374151', fontWeight: '600', display: 'block', marginBottom: '8px' }}>{label}</label>
      <select 
        value={value || options[0]} 
        onChange={(e) => onChange(e.target.value)}
        style={{ 
          width: '100%', 
          padding: '12px 14px', 
          border: '2px solid #e2e8f0', 
          borderRadius: '10px', 
          fontSize: '14px', 
          fontWeight: '500',
          background: 'white',
          cursor: 'pointer',
          outline: 'none'
        }}
      >
        {options.map((opt, i) => <option key={opt} value={opt}>{labels?.[i] || opt}</option>)}
      </select>
    </div>
  )
}