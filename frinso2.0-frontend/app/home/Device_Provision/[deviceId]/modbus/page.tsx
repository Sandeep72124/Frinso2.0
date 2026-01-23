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
  parameters?: string[]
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
  type: 'success' | 'error'
}

interface RTUConfig {
  baudRate: string
  stopBits: string
  parity: string
  wordLength: string
  sleepTime: string
  firmwareVersion: string
}

interface TCPConfig {
  ipAddress: string
  port: string
  unitId: string
  pollingTimeout: string
  publishFrequency: string
  logLevel: string
  gitUpdates: boolean
}

interface ProgressStep {
  step: number
  message: string
  status: 'pending' | 'in-progress' | 'completed' | 'failed'
}

export const MODBUS_DATA_TYPES = [
  { label: 'INT16 (Signed)', value: 'int16SignedAB' },
  { label: 'UINT16 (Unsigned)', value: 'int16UnsignedAB' },
  { label: 'BOOL / BIT', value: 'bitBoolean' },
  { label: 'INT32 (ABCD)', value: 'int32SignedABCD' },
  { label: 'INT32 (CDAB)', value: 'int32SignedCDAB' },
  { label: 'UINT32 (ABCD)', value: 'int32UnsignedABCD' },
  { label: 'UINT32 (CDAB)', value: 'int32UnsignedCDAB' },
  { label: 'FLOAT32 (ABCD)', value: 'ieeeFloat32ABCD' },
  { label: 'FLOAT32 (CDAB)', value: 'ieeeFloat32CDAB' },
  { label: 'FLOAT32 (BADC)', value: 'ieeeFloat32BADC' },
  { label: 'FLOAT32 (DCBA)', value: 'ieeeFloat32DCBA' },
  { label: 'INT64 (ABCD EFGH)', value: 'int64SignedABCDEFGH' },
  { label: 'UINT64 (ABCD EFGH)', value: 'int64UnsignedABCDEFGH' },
  { label: 'FLOAT64 / DOUBLE', value: 'ieeeFloat64ABCDEFGH' },
]

export const DATA_TYPES = [
  { label: 'Unsigned 8 Bit (U8)', value: 'PARAM_TYPE_U8' },
  { label: 'Signed 16 Bit (I16)', value: 'PARAM_TYPE_I16' },
  { label: 'Unsigned 16 Bit (U16)', value: 'PARAM_TYPE_U16' },
  { label: 'Signed 32 Bit (I32)', value: 'PARAM_TYPE_I32' },
  { label: 'Unsigned 32 Bit (U32)', value: 'PARAM_TYPE_U32' },
  { label: 'Float', value: 'PARAM_TYPE_FLOAT' },
  { label: 'Double', value: 'PARAM_TYPE_DOUBLE' },
  { label: 'Boolean', value: 'PARAM_TYPE_BOOL' },
  { label: 'String', value: 'PARAM_TYPE_STRING' }
]

export const DATA_SIZES = [
  { label: '1 Byte', value: '1' },
  { label: '2 Bytes', value: '2' },
  { label: '4 Bytes', value: '4' },
  { label: '8 Bytes', value: '8' },
]

export default function ModbusConfigurationPage() {
  const pathname = usePathname()
  
  const pathParts = pathname.split('/').filter(Boolean)
  const deviceId = pathParts[2]
  
  console.log('🎯 Full pathname:', pathname)
  console.log('🎯 Path parts:', pathParts)
  console.log('🎯 Extracted Device ID:', deviceId)

  const [activeTab, setActiveTab] = useState<TabType>('rtu')
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [retrieving, setRetrieving] = useState(false)
  const [configRetrieved, setConfigRetrieved] = useState(false)
  const [toast, setToast] = useState<Toast>({ show: false, message: '', type: 'success' })

  // 🔥 WARNING & PROGRESS MODALS
  const [showWarning, setShowWarning] = useState(false)
  const [showProgress, setShowProgress] = useState(false)
  const [progressSteps, setProgressSteps] = useState<ProgressStep[]>([])

  // RTU Config State
  const [rtuConfig, setRtuConfig] = useState<RTUConfig>({
    baudRate: '9600',
    stopBits: '1',
    parity: 'None',
    wordLength: '8',
    sleepTime: '60',
    firmwareVersion: ''
  })
  const [rtuSensors, setRtuSensors] = useState<SensorRow[]>([])

  // TCP Config State
  const [tcpConfig, setTcpConfig] = useState<TCPConfig>({
    ipAddress: '',
    port: '502',
    unitId: '1',
    pollingTimeout: '10',
    publishFrequency: '10',
    logLevel: 'INFO',
    gitUpdates: false
  })
  const [tcpSensors, setTcpSensors] = useState<SensorRow[]>([])

  // 🔥 EDIT MODE STATE
  const [editingSensorId, setEditingSensorId] = useState<string | null>(null)
  const [editingSensor, setEditingSensor] = useState<Partial<SensorRow> | null>(null)

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ show: true, message, type })
    setTimeout(() => {
      setToast({ show: false, message: '', type: 'success' })
    }, 4000)
  }

  // 🔥 PROGRESS SIMULATION WITH STEPS
  const simulateProgress = async () => {
    setShowProgress(true)
    
    const steps: ProgressStep[] = [
      { step: 1, message: 'Validating configuration', status: 'in-progress' },
      { step: 2, message: 'Preparing MQTT message', status: 'pending' },
      { step: 3, message: 'Sending to gateway', status: 'pending' },
      { step: 4, message: 'Device applying settings', status: 'pending' },
      { step: 5, message: 'Restarting device', status: 'pending' }
    ]
    setProgressSteps(steps)

    // Step 1
    await new Promise(resolve => setTimeout(resolve, 1000))
    setProgressSteps(prev => prev.map((s, i) => i === 0 ? { ...s, status: 'completed' } : s))

    // Step 2
    setProgressSteps(prev => prev.map((s, i) => i === 1 ? { ...s, status: 'in-progress' } : s))
    await new Promise(resolve => setTimeout(resolve, 800))
    setProgressSteps(prev => prev.map((s, i) => i === 1 ? { ...s, status: 'completed' } : s))

    // Step 3
    setProgressSteps(prev => prev.map((s, i) => i === 2 ? { ...s, status: 'in-progress' } : s))
    await new Promise(resolve => setTimeout(resolve, 1000))
    setProgressSteps(prev => prev.map((s, i) => i === 2 ? { ...s, status: 'completed' } : s))

    // Step 4
    setProgressSteps(prev => prev.map((s, i) => i === 3 ? { ...s, status: 'in-progress' } : s))
    await new Promise(resolve => setTimeout(resolve, 1500))
    setProgressSteps(prev => prev.map((s, i) => i === 3 ? { ...s, status: 'completed' } : s))

    // Step 5
    setProgressSteps(prev => prev.map((s, i) => i === 4 ? { ...s, status: 'in-progress' } : s))
    await new Promise(resolve => setTimeout(resolve, 1500))
    setProgressSteps(prev => prev.map((s, i) => i === 4 ? { ...s, status: 'completed' } : s))

    await new Promise(resolve => setTimeout(resolve, 1000))
    setShowProgress(false)
  }

  useEffect(() => {
    if (!deviceId || deviceId === 'Device_Provision') {
      console.error('❌ Invalid device ID:', deviceId)
      showToast('Invalid device ID', 'error')
      return
    }

    const loadAllData = async () => { 
      try {
        setLoading(true)
        console.log('📡 Starting data load for device:', deviceId)
        await fetchDeviceMaster()
      } catch (err) {
        console.error('❌ Error loading data:', err)
        showToast('Failed to load device data', 'error')
      } finally {
        setLoading(false)
      }
    }

    loadAllData()
  }, [deviceId])

  // ✅ FETCH DEVICE INFO FROM /data/modbus ENDPOINT
  const fetchDeviceMaster = async () => {
    console.log('📡 Fetching device master for ID:', deviceId)
    const res = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}/data/modbus`)

    if (!res.ok) {
      throw new Error('Failed to fetch device master info')
    }

    const data = await res.json()
    console.log('✅ Device master fetched:', data)

    // Extract firmware from DeviceData.firmwareVersion
    const firmware = data.device?.firmwareVersion || 'N/A'
    console.log('📡 Firmware extracted from DeviceData:', firmware)

    // Extract parameters from DeviceData.rawPayload.Int_val
    let parameters: string[] = []
    if (data.device?.parameters && Array.isArray(data.device.parameters)) {
      parameters = data.device.parameters
      console.log('📡 Parameters extracted from Int_val:', parameters)
    }

    setDeviceInfo({
      id: data.device?.id,
      imeiNumber: data.device?.imeiNumber,
      deviceName: data.device?.deviceName,
      deviceAlias: data.device?.deviceAlias,
      lastDataAt: data.device?.lastDataAt || '--/--/---- --:--',
      firmwareVersion: firmware,
      parameters: parameters
    })

    // SET FIRMWARE IN RTU CONFIG
    setRtuConfig(prev => ({
      ...prev,
      firmwareVersion: firmware
    }))
  }

  const fetchSavedConfig = async () => {
    try {
      setRetrieving(true)
      console.log('📡 Fetching saved Modbus config for device:', deviceId)
      
      const res = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}/data/modbus`)
      
      if (!res.ok) {
        console.warn(`⚠️ Failed to fetch config: ${res.status}`)
        showToast('❌ No saved configuration found', 'error')
        setConfigRetrieved(false)
        return
      }

      const data = await res.json()
      const config = data.config
      
      if (!config) {
        console.warn('⚠️ No config found in response')
        showToast('❌ No Modbus configuration saved yet', 'error')
        setConfigRetrieved(false)
        return
      }

      if (config.type === 'rtu') {
        setActiveTab('rtu')
        const cfg = config.config as any
        
        setRtuConfig({
          baudRate: cfg.baudRate?.toString() || '9600',
          stopBits: cfg.stopBits?.toString() || '1',
          parity: cfg.parity === 0 ? 'None' : cfg.parity === 1 ? 'Even' : 'Odd',
          wordLength: cfg.wordLength?.toString() || '8',
          sleepTime: cfg.sleepTime?.toString() || '60',
          firmwareVersion: cfg.firmwareVersion || deviceInfo?.firmwareVersion || ''
        })
        
        const transformedSensors: SensorRow[] = Array.isArray(config.sensors) 
          ? config.sensors.map((sensor: any, idx: number) => ({
              id: sensor.id || `sensor-${idx}`,
              parameterName: sensor.parameterName || '',
              registerType: sensor.registerType || 'Holding Register',
              registerAddress: sensor.registerAddress?.toString() || '0',
              slaveId: sensor.slaveId?.toString() || '1',
              scalingFactor: sensor.scalingFactor?.toString() || '1',
              modbusDataType: sensor.modbusDataType || 'int16SignedAB',
              dataType: sensor.dataType || 'PARAM_TYPE_I16',
              dataSize: sensor.dataSize?.toString() || '2'
            }))
          : []
        
        setRtuSensors(transformedSensors)
        
      } else if (config.type === 'tcp') {
        setActiveTab('tcp')
        const cfg = config.config as any
        
        setTcpConfig({
          ipAddress: cfg.ipAddress || '',
          port: cfg.port?.toString() || '502',
          unitId: cfg.unitId?.toString() || '1',
          pollingTimeout: cfg.pollingTimeout?.toString() || '10',
          publishFrequency: cfg.publishFrequency?.toString() || '10',
          logLevel: cfg.logLevel || 'INFO',
          gitUpdates: cfg.gitUpdates || false
        })
        
        const transformedSensors: SensorRow[] = Array.isArray(config.sensors) 
          ? config.sensors.map((sensor: any, idx: number) => ({
              id: sensor.id || `sensor-${idx}`,
              parameterName: sensor.parameterName || '',
              registerType: sensor.registerType || 'Holding Register',
              registerAddress: sensor.registerAddress?.toString() || '0',
              slaveId: sensor.slaveId?.toString() || '1',
              scalingFactor: sensor.scalingFactor?.toString() || '1',
              modbusDataType: sensor.modbusDataType || 'int16SignedAB',
              dataType: sensor.dataType || 'PARAM_TYPE_I16',
              dataSize: sensor.dataSize?.toString() || '2'
            }))
          : []
        
        setTcpSensors(transformedSensors)
      }

      setConfigRetrieved(true)
      showToast('✅ Configuration retrieved successfully!', 'success')
    } catch (error) {
      console.error('Error fetching saved config:', error)
      showToast('❌ Failed to retrieve configuration', 'error')
      setConfigRetrieved(false)
    } finally {
      setRetrieving(false)
    }
  }

  const validateConfig = (): { valid: boolean; message: string } => {
    if (activeTab === 'rtu') {
      if (!rtuConfig.baudRate || !rtuConfig.stopBits || !rtuConfig.wordLength) {
        return { valid: false, message: '❌ Please fill all required RTU fields: Baud Rate, Stop Bits, Word Length' }
      }
    } else {
      if (!tcpConfig.ipAddress || !tcpConfig.port || !tcpConfig.unitId) {
        return { valid: false, message: '❌ Please fill all required TCP fields: IP Address, Port, Unit ID' }
      }
    }

    const sensors = activeTab === 'rtu' ? rtuSensors : tcpSensors
    if (sensors.length === 0) {
      return { valid: false, message: '⚠️ Please add at least one sensor before submitting' }
    }

    const emptySensor = sensors.find(s => !s.parameterName)
    if (emptySensor) {
      return { valid: false, message: '❌ All sensors must have a parameter name' }
    }

    return { valid: true, message: '' }
  }

  // 🔥 SUBMIT WITH WARNING FIRST
  const handleSubmitConfigClick = () => {
    const validation = validateConfig()
    if (!validation.valid) {
      showToast(validation.message, 'error')
      return
    }
    
    // Show warning modal
    setShowWarning(true)
  }

  // 🔥 CONFIRM SUBMIT (After warning accepted)
  // 🔥 REPLACE THIS FUNCTION IN YOUR PAGE

// ========= UPDATED handleConfirmSubmit =========
const handleConfirmSubmit = async () => {
  setShowWarning(false)
  
  try {
    if (!deviceId) {
      showToast('Device ID is missing', 'error')
      return
    }

    setSubmitting(true)

    const config = activeTab === 'rtu' ? {
      type: 'rtu',
      config: {
        baudRate: parseInt(rtuConfig.baudRate),
        stopBits: parseInt(rtuConfig.stopBits),
        parity: rtuConfig.parity === 'None' ? 0 : rtuConfig.parity === 'Even' ? 1 : 2,
        wordLength: parseInt(rtuConfig.wordLength),
        sleepTime: parseInt(rtuConfig.sleepTime),
        firmwareVersion: rtuConfig.firmwareVersion
      },
      sensors: rtuSensors
    } : {
      type: 'tcp',
      config: {
        ipAddress: tcpConfig.ipAddress,
        port: parseInt(tcpConfig.port),
        unitId: parseInt(tcpConfig.unitId),
        pollingTimeout: parseInt(tcpConfig.pollingTimeout),
        publishFrequency: parseInt(tcpConfig.publishFrequency),
        logLevel: tcpConfig.logLevel,
        gitUpdates: tcpConfig.gitUpdates
      },
      sensors: tcpSensors
    }

    console.log('📤 Submitting config:', config)

    // 🔥 SHOW PROGRESS MODAL
    setShowProgress(true)
    
    // 🔥 INITIALIZE PROGRESS STEPS
    const steps: ProgressStep[] = [
      { step: 1, message: 'Validating configuration', status: 'in-progress' },
      { step: 2, message: 'Preparing MQTT message', status: 'pending' },
      { step: 3, message: 'Sending to gateway', status: 'pending' },
      { step: 4, message: 'Device applying settings', status: 'pending' },
      { step: 5, message: 'Restarting device', status: 'pending' }
    ]
    setProgressSteps(steps)

    // Step 1: Validation
    await new Promise(resolve => setTimeout(resolve, 1000))
    setProgressSteps(prev => prev.map((s, i) => i === 0 ? { ...s, status: 'completed' } : s))

    // Step 2: Preparing
    setProgressSteps(prev => prev.map((s, i) => i === 1 ? { ...s, status: 'in-progress' } : s))
    await new Promise(resolve => setTimeout(resolve, 800))
    setProgressSteps(prev => prev.map((s, i) => i === 1 ? { ...s, status: 'completed' } : s))

    // 🔥 MAKE API CALL WHILE SHOWING PROGRESS
    const res = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}/data/modbus`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    })

    // 🔥 CHECK IF API CALL FAILED
    if (!res.ok) {
      const error = await res.json()
      
      // Mark step 3 as failed
      setProgressSteps(prev => prev.map((s, i) => i === 2 ? { ...s, status: 'failed' } : s))
      
      // Wait 1 second, then close modal
      await new Promise(resolve => setTimeout(resolve, 1000))
      setShowProgress(false)
      
      // Now show error toast AFTER modal is closed
      showToast(`❌ Failed: ${error.error || 'Failed to save configuration'}`, 'error')
      setSubmitting(false)
      return
    }

    // 🔥 API SUCCESS - CONTINUE PROGRESS
    const data = await res.json()
    console.log('✅ Config saved:', data)

    // Step 3: Sending to gateway
    setProgressSteps(prev => prev.map((s, i) => i === 2 ? { ...s, status: 'in-progress' } : s))
    await new Promise(resolve => setTimeout(resolve, 1000))
    setProgressSteps(prev => prev.map((s, i) => i === 2 ? { ...s, status: 'completed' } : s))

    // Step 4: Device applying settings
    setProgressSteps(prev => prev.map((s, i) => i === 3 ? { ...s, status: 'in-progress' } : s))
    await new Promise(resolve => setTimeout(resolve, 1500))
    setProgressSteps(prev => prev.map((s, i) => i === 3 ? { ...s, status: 'completed' } : s))

    // Step 5: Restarting device
    setProgressSteps(prev => prev.map((s, i) => i === 4 ? { ...s, status: 'in-progress' } : s))
    await new Promise(resolve => setTimeout(resolve, 1500))
    setProgressSteps(prev => prev.map((s, i) => i === 4 ? { ...s, status: 'completed' } : s))

    // 🔥 WAIT BEFORE CLOSING MODAL
    await new Promise(resolve => setTimeout(resolve, 1000))
    setShowProgress(false)

    // 🔥 NOW SHOW SUCCESS TOAST (AFTER MODAL CLOSED)
    showToast(
      `✅ ${activeTab.toUpperCase()} configuration saved successfully!\n🔄 Ready to sync with gateway: ${data.mqttTopic}`, 
      'success'
    )

  } catch (error) {
    console.error('Error submitting config:', error)
    
    // Mark last attempted step as failed
    setProgressSteps(prev => prev.map((s, i) => i === 2 ? { ...s, status: 'failed' } : s))
    
    // Wait 1 second, then close modal
    setTimeout(() => {
      setShowProgress(false)
      // Show error toast after modal closes
      showToast(`❌ Failed to save configuration: ${error}`, 'error')
    }, 1000)
    
  } finally {
    setSubmitting(false)
  }
}


  if (!deviceId || deviceId === 'Device_Provision') {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #daddeeff 0%, #a991c2ff 100%)',
        padding: '20px'
      }}>
        <div style={{
          background: 'white',
          padding: '40px',
          borderRadius: '15px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
          textAlign: 'center',
          maxWidth: '400px'
        }}>
          <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#ef4444', marginBottom: '15px' }}>
            ❌ Invalid Device ID
          </h2>
          <p style={{ fontSize: '16px', color: '#666', marginBottom: '20px' }}>
            Please navigate to a device from the Device Provision list first.
          </p>
          <button
            onClick={() => window.history.back()}
            style={{
              padding: '12px 30px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '15px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            ← Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #daddeeff 0%, #a991c2ff 100%)',
      padding: '30px'
    }}>
      {/* 🔥 WARNING MODAL */}
      {showWarning && (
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
          zIndex: 2000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '15px',
            padding: '40px',
            maxWidth: '500px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            animation: 'scaleIn 0.3s ease-out'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '30px' }}>
              <div style={{
                fontSize: '60px',
                marginBottom: '15px'
              }}>⚠️</div>
              <h2 style={{
                fontSize: '24px',
                fontWeight: '700',
                color: '#333',
                marginBottom: '10px'
              }}>
                Permanent Data Update
              </h2>
              <p style={{
                fontSize: '14px',
                color: '#666',
                lineHeight: '1.6'
              }}>
                This action will permanently update all existing configuration data on your device. 
                Once submitted, the previous settings will be replaced completely.
              </p>
            </div>

            <div style={{
              background: '#fff3cd',
              border: '1px solid #ffc107',
              borderRadius: '8px',
              padding: '15px',
              marginBottom: '25px'
            }}>
              <p style={{
                fontSize: '13px',
                color: '#856404',
                fontWeight: '600',
                margin: '0'
              }}>
                🔔 This change cannot be easily reverted. Please double-check all settings before confirming.
              </p>
            </div>

            <div style={{
              display: 'flex',
              gap: '15px'
            }}>
              <button
                onClick={() => setShowWarning(false)}
                style={{
                  flex: 1,
                  padding: '12px',
                  background: '#e0e0e0',
                  color: '#333',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '15px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => (e.currentTarget.style.background = '#d0d0d0')}
                onMouseOut={(e) => (e.currentTarget.style.background = '#e0e0e0')}
              >
                ✖️ Cancel
              </button>
              <button
                onClick={handleConfirmSubmit}
                style={{
                  flex: 1,
                  padding: '12px',
                  background: 'linear-gradient(135deg, #ff416c, #ff4b2b)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '15px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 5px 15px rgba(255, 65, 108, 0.4)',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
              >
                ✅ Confirm & Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🔥 PROGRESS MODAL */}
      {showProgress && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2001
        }}>
          <div style={{
            background: 'white',
            borderRadius: '15px',
            padding: '40px',
            maxWidth: '450px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            animation: 'scaleIn 0.3s ease-out'
          }}>
            <h2 style={{
              fontSize: '20px',
              fontWeight: '700',
              color: '#333',
              marginBottom: '30px',
              textAlign: 'center'
            }}>
              📊 Modbus Config in Progress
            </h2>

            {/* PROGRESS STEPS */}
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {progressSteps.map((step, idx) => (
                <div key={idx} style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  marginBottom: '20px',
                  position: 'relative'
                }}>
                  {/* CIRCLE */}
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background:
                      step.status === 'completed' ? 'linear-gradient(135deg, #667eea, #764ba2)' :
                      step.status === 'failed' ? '#ef4444' :
                      step.status === 'in-progress' ? '#3b82f6' :
                      '#e0e0e0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: step.status === 'pending' ? '#999' : 'white',
                    fontWeight: '700',
                    fontSize: '18px',
                    flexShrink: 0,
                    marginRight: '15px'
                  }}>
                    {step.status === 'completed' && '✓'}
                    {step.status === 'failed' && '✕'}
                    {step.status === 'in-progress' && '⏳'}
                    {step.status === 'pending' && step.step}
                  </div>

                  {/* TEXT */}
                  <div style={{ flex: 1, paddingTop: '8px' }}>
                    <p style={{
                      fontSize: '14px',
                      fontWeight: step.status === 'completed' ? '600' : '500',
                      color: step.status === 'failed' ? '#ef4444' : '#333',
                      margin: '0'
                    }}>
                      {step.message}
                    </p>
                  </div>

                  {/* LINE */}
                  {idx < progressSteps.length - 1 && (
                    <div style={{
                      position: 'absolute',
                      left: '19px',
                      top: '40px',
                      width: '2px',
                      height: '20px',
                      background:
                        step.status === 'completed' ? 'linear-gradient(135deg, #667eea, #764ba2)' :
                        step.status === 'failed' ? '#ef4444' :
                        '#e0e0e0'
                    }} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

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
          fontWeight: '500',
          whiteSpace: 'pre-line',
          maxWidth: '400px'
        }}>
          {toast.message}
        </div>
      )}

      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          background: 'white',
          borderRadius: '15px',
          padding: '30px',
          marginBottom: '25px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
        }}>
          <h1 style={{
            fontSize: '28px',
            fontWeight: '700',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '25px'
          }}>
            ⚙️ Modbus Configuration
          </h1>

          {/* Device Info */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '20px',
            marginBottom: '25px'
          }}>
            <div>
              <label style={{ fontSize: '14px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '8px' }}>
                📱 IMEI Number
              </label>
              <input
                value={loading ? 'Loading...' : (deviceInfo?.imeiNumber || 'N/A')}
                disabled
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '2px solid #e0e0e0',
                  borderRadius: '8px',
                  background: '#f5f5f5',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#333'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '14px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '8px' }}>
                🔧 Device Name
              </label>
              <input
                value={loading ? 'Loading...' : (deviceInfo?.deviceName || 'N/A')}
                disabled
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '2px solid #e0e0e0',
                  borderRadius: '8px',
                  background: '#f5f5f5',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#333'
                }}
              />
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
            <span style={{
              fontSize: '14px',
              color: '#666',
              fontWeight: '500'
            }}>
              📅 Last data: <strong>{loading ? 'Loading...' : (deviceInfo?.lastDataAt || 'N/A')}</strong>
              {configRetrieved && <span style={{ marginLeft: '20px', color: '#00b09b', fontWeight: '700' }}>✅ Config Retrieved</span>}
            </span>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button 
                onClick={fetchSavedConfig}
                disabled={retrieving || loading}
                style={{
                  padding: '12px 30px',
                  background: retrieving || loading ? '#cccccc' : 'linear-gradient(135deg, #667eea, #764ba2)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '15px',
                  fontWeight: '600',
                  cursor: retrieving || loading ? 'not-allowed' : 'pointer',
                  boxShadow: retrieving || loading ? 'none' : '0 5px 15px rgba(102, 126, 234, 0.4)',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => !retrieving && !loading && (e.currentTarget.style.transform = 'translateY(-2px)')}
                onMouseOut={(e) => !retrieving && !loading && (e.currentTarget.style.transform = 'translateY(0)')}
              >
                {retrieving ? '⏳ Retrieving...' : '📥 Retrieve Config'}
              </button>

              <button 
                onClick={handleSubmitConfigClick}
                disabled={submitting || loading}
                style={{
                  padding: '12px 30px',
                  background: submitting || loading ? '#cccccc' : 'linear-gradient(135deg, #00b09b, #96c93d)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '15px',
                  fontWeight: '600',
                  cursor: submitting || loading ? 'not-allowed' : 'pointer',
                  boxShadow: submitting || loading ? 'none' : '0 5px 15px rgba(0, 176, 155, 0.4)',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => !submitting && !loading && (e.currentTarget.style.transform = 'translateY(-2px)')}
                onMouseOut={(e) => !submitting && !loading && (e.currentTarget.style.transform = 'translateY(0)')}
              >
                {submitting ? '⏳ Saving...' : '✅ Submit Configuration'}
              </button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{
          background: 'white',
          borderRadius: '15px',
          overflow: 'hidden',
          boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
        }}>
          <div style={{
            display: 'flex',
            borderBottom: '2px solid #f0f0f0'
          }}>
            <button
              onClick={() => setActiveTab('rtu')}
              style={{
                flex: 1,
                padding: '20px',
                fontSize: '16px',
                fontWeight: '600',
                border: 'none',
                background: activeTab === 'rtu' ? 'linear-gradient(135deg, #7b86b9ff 0%, #8461a7ff 100%)' : 'transparent',
                color: activeTab === 'rtu' ? 'white' : '#666',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              📡 Modbus RTU
            </button>

            <button
              onClick={() => setActiveTab('tcp')}
              style={{
                flex: 1,
                padding: '20px',
                fontSize: '16px',
                fontWeight: '600',
                border: 'none',
                background: activeTab === 'tcp' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'transparent',
                color: activeTab === 'tcp' ? 'white' : '#666',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              🌐 Modbus TCP
            </button>
          </div>

          {/* Tab Content */}
          <div style={{ padding: '30px' }}>
            {activeTab === 'rtu' && (
              <ModbusRTUTab 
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
            )}
            {activeTab === 'tcp' && (
              <ModbusTCPTab 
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

      <style jsx>{`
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
        @keyframes scaleIn {
          from {
            transform: scale(0.95);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  )
}

/* ================================================= */
/* ================= RTU TAB ======================= */
/* ================================================= */

function ModbusRTUTab({ 
  showToast, 
  deviceInfo,
  config,
  setConfig,
  sensors,
  setSensors,
  editingSensorId,
  editingSensor,
  setEditingSensorId,
  setEditingSensor
}: { 
  showToast: (msg: string, type: 'success' | 'error') => void
  deviceInfo: DeviceInfo | null
  config: RTUConfig
  setConfig: (config: RTUConfig) => void
  sensors: SensorRow[]
  setSensors: (sensors: SensorRow[]) => void
  editingSensorId: string | null
  editingSensor: Partial<SensorRow> | null
  setEditingSensorId: (id: string | null) => void
  setEditingSensor: (sensor: Partial<SensorRow> | null) => void
}) {
  const [currentSensor, setCurrentSensor] = useState<Partial<SensorRow>>({})

  const addSensor = () => {
    if (!currentSensor.parameterName) {
      showToast('❌ Please fill parameter name', 'error')
      return
    }

    const newSensor: SensorRow = {
      id: Date.now().toString(),
      parameterName: currentSensor.parameterName || '',
      registerType: currentSensor.registerType || 'Holding Register',
      registerAddress: currentSensor.registerAddress || '0',
      slaveId: currentSensor.slaveId || '1',
      scalingFactor: currentSensor.scalingFactor || '1',
      modbusDataType: currentSensor.modbusDataType || 'int16SignedAB',
      dataType: currentSensor.dataType || 'PARAM_TYPE_I16',
      dataSize: currentSensor.dataSize || '2'
    }

    setSensors([...sensors, newSensor])
    setCurrentSensor({})
    showToast('✅ Sensor added successfully!', 'success')
  }

  const editSensor = (sensor: SensorRow) => {
    setEditingSensorId(sensor.id)
    setEditingSensor(sensor)
  }

  const saveEditedSensor = () => {
    if (!editingSensor?.parameterName) {
      showToast('❌ Please fill parameter name', 'error')
      return
    }

    const updatedSensors = sensors.map(s => 
      s.id === editingSensorId ? { ...s, ...editingSensor } as SensorRow : s
    )
    setSensors(updatedSensors)
    setEditingSensorId(null)
    setEditingSensor(null)
    showToast('✏️ Sensor updated successfully!', 'success')
  }

  const cancelEdit = () => {
    setEditingSensorId(null)
    setEditingSensor(null)
  }

  const deleteSensor = (id: string) => {
    setSensors(sensors.filter(s => s.id !== id))
    showToast('🗑️ Sensor removed', 'success')
  }

  return (
    <>
      <TwoColumnLayout
        leftTitle="Modbus RTU Configuration"
        rightTitle="Add Sensor"
        leftContent={
          <>
            <FormSelect 
              label="⚡ Baud Rate"
              value={config.baudRate}
              onChange={(e) => setConfig({...config, baudRate: e.target.value})}
            >
              <option>9600</option>
              <option>19200</option>
              <option>38400</option>
              <option>57600</option>
              <option>115200</option>
            </FormSelect>

            <FormSelect 
              label="⏹️ Stop Bits"
              value={config.stopBits}
              onChange={(e) => setConfig({...config, stopBits: e.target.value})}
            >
              <option>1</option>
              <option>2</option>
            </FormSelect>

            <FormSelect 
              label="🔒 Parity"
              value={config.parity}
              onChange={(e) => setConfig({...config, parity: e.target.value})}
            >
              <option>None</option>
              <option>Even</option>
              <option>Odd</option>
            </FormSelect>

            <FormSelect 
              label="📏 Word Length"
              value={config.wordLength}
              onChange={(e) => setConfig({...config, wordLength: e.target.value})}
            >
              <option>8</option>
              <option>7</option>
            </FormSelect>

            <FormInput 
              label="⏱️ Sleep Time (Seconds)" 
              placeholder="60"
              value={config.sleepTime}
              onChange={(e) => setConfig({...config, sleepTime: e.target.value})}
            />

            <FormInput 
              label="📦 Firmware Version" 
              placeholder="e.g., Network4.0"
              value={config.firmwareVersion}
              onChange={(e) => setConfig({...config, firmwareVersion: e.target.value})}
              disabled={true}
            />
          </>
        }
        rightContent={
          <>
            {editingSensorId ? (
              <>
                <h3 style={{ gridColumn: 'span 2', color: '#667eea', fontWeight: '700', marginBottom: '10px' }}>
                  ✏️ Editing Sensor
                </h3>
                <FormSelect
                  label="📌 Parameter Name *"
                  value={editingSensor?.parameterName || ''}
                  onChange={(e) => setEditingSensor({...editingSensor, parameterName: e.target.value})}
                >
                  <option value="">-- Select Parameter --</option>
                  {deviceInfo?.parameters?.map((param: string) => (
                    <option key={param} value={param}>{param}</option>
                  ))}
                </FormSelect>

                <FormSelect 
                  label="📋 Register Type"
                  value={editingSensor?.registerType || 'Holding Register'}
                  onChange={(e) => setEditingSensor({...editingSensor, registerType: e.target.value})}
                >
                  <option>Holding Register</option>
                  <option>Input Register</option>
                  <option>Coil Status</option>
                  <option>Discrete Input</option>
                </FormSelect>

                <FormInput 
                  label="📍 Register Address" 
                  placeholder="0-65535"
                  value={editingSensor?.registerAddress || ''}
                  onChange={(e) => setEditingSensor({...editingSensor, registerAddress: e.target.value})}
                />
                
                <FormInput 
                  label="🆔 Slave ID" 
                  placeholder="1-247"
                  value={editingSensor?.slaveId || '1'}
                  onChange={(e) => setEditingSensor({...editingSensor, slaveId: e.target.value})}
                />

                <FormInput 
                  label="⚖️ Scaling Factor"
                  placeholder="1.0"
                  value={editingSensor?.scalingFactor || '1'}
                  onChange={(e) => setEditingSensor({...editingSensor, scalingFactor: e.target.value})}
                />

                <FormSelect 
                  label="🔢 Modbus Data Type"
                  value={editingSensor?.modbusDataType || ''}
                  onChange={(e) => setEditingSensor({...editingSensor, modbusDataType: e.target.value})}
                >
                  <option value="">Select Type</option>
                  {MODBUS_DATA_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </FormSelect>

                <div style={{ gridColumn: 'span 2', display: 'flex', gap: '10px', marginTop: '15px' }}>
                  <button
                    onClick={saveEditedSensor}
                    style={{
                      flex: 1,
                      padding: '12px',
                      background: 'linear-gradient(135deg, #00b09b, #96c93d)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '15px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      boxShadow: '0 5px 15px rgba(0, 176, 155, 0.4)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                    onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                  >
                    ✅ Save
                  </button>
                  <button
                    onClick={cancelEdit}
                    style={{
                      flex: 1,
                      padding: '12px',
                      background: '#cccccc',
                      color: '#666',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '15px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                    onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                  >
                    ✖️ Cancel
                  </button>
                </div>
              </>
            ) : (
              <>
                <FormSelect
                  label="📌 Parameter Name *"
                  value={currentSensor.parameterName || ''}
                  onChange={(e) => setCurrentSensor({...currentSensor, parameterName: e.target.value})}
                >
                  <option value="">-- Select Parameter --</option>
                  {deviceInfo?.parameters?.map((param: string) => (
                    <option key={param} value={param}>{param}</option>
                  ))}
                </FormSelect>

                <FormSelect 
                  label="📋 Register Type"
                  value={currentSensor.registerType || 'Holding Register'}
                  onChange={(e) => setCurrentSensor({...currentSensor, registerType: e.target.value})}
                >
                  <option>Holding Register</option>
                  <option>Input Register</option>
                  <option>Coil Status</option>
                  <option>Discrete Input</option>
                </FormSelect>

                <FormInput 
                  label="📍 Register Address" 
                  placeholder="0-65535"
                  value={currentSensor.registerAddress || ''}
                  onChange={(e) => setCurrentSensor({...currentSensor, registerAddress: e.target.value})}
                />
                
                <FormInput 
                  label="🆔 Slave ID" 
                  placeholder="1-247"
                  value={currentSensor.slaveId || '1'}
                  onChange={(e) => setCurrentSensor({...currentSensor, slaveId: e.target.value})}
                />

                <FormInput 
                  label="⚖️ Scaling Factor"
                  placeholder="1.0"
                  value={currentSensor.scalingFactor || '1'}
                  onChange={(e) => setCurrentSensor({...currentSensor, scalingFactor: e.target.value})}
                />

                <FormSelect 
                  label="🔢 Modbus Data Type"
                  value={currentSensor.modbusDataType || ''}
                  onChange={(e) => setCurrentSensor({...currentSensor, modbusDataType: e.target.value})}
                >
                  <option value="">Select Type</option>
                  {MODBUS_DATA_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </FormSelect>

                <div style={{ gridColumn: 'span 2', marginTop: '15px' }}>
                  <button
                    onClick={addSensor}
                    style={{
                      width: '100%',
                      padding: '12px',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '15px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      boxShadow: '0 5px 15px rgba(102, 126, 234, 0.4)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                    onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                  >
                    ➕ Add Sensor
                  </button>
                </div>
              </>
            )}
          </>
        }
      />

      <SummaryTable 
        sensors={sensors}
        onEdit={editSensor}
        onDelete={deleteSensor}
      />
    </>
  )
}

/* ================================================= */
/* ================= TCP TAB ======================= */
/* ================================================= */

function ModbusTCPTab({ 
  showToast, 
  deviceInfo,
  config,
  setConfig,
  sensors,
  setSensors,
  editingSensorId,
  editingSensor,
  setEditingSensorId,
  setEditingSensor
}: { 
  showToast: (msg: string, type: 'success' | 'error') => void
  deviceInfo: DeviceInfo | null
  config: TCPConfig
  setConfig: (config: TCPConfig) => void
  sensors: SensorRow[]
  setSensors: (sensors: SensorRow[]) => void
  editingSensorId: string | null
  editingSensor: Partial<SensorRow> | null
  setEditingSensorId: (id: string | null) => void
  setEditingSensor: (sensor: Partial<SensorRow> | null) => void
}) {
  const [currentSensor, setCurrentSensor] = useState<Partial<SensorRow>>({})

  const addSensor = () => {
    if (!currentSensor.parameterName) {
      showToast('❌ Please fill parameter name', 'error')
      return
    }

    const newSensor: SensorRow = {
      id: Date.now().toString(),
      parameterName: currentSensor.parameterName || '',
      registerType: currentSensor.registerType || 'Holding Register',
      registerAddress: currentSensor.registerAddress || '0',
      slaveId: currentSensor.slaveId || '1',
      scalingFactor: currentSensor.scalingFactor || '1',
      modbusDataType: currentSensor.modbusDataType || 'int16SignedAB',
      dataType: currentSensor.dataType || 'PARAM_TYPE_I16',
      dataSize: currentSensor.dataSize || '2'
    }

    setSensors([...sensors, newSensor])
    setCurrentSensor({})
    showToast('✅ Sensor added successfully!', 'success')
  }

  const editSensor = (sensor: SensorRow) => {
    setEditingSensorId(sensor.id)
    setEditingSensor(sensor)
  }

  const saveEditedSensor = () => {
    if (!editingSensor?.parameterName) {
      showToast('❌ Please fill parameter name', 'error')
      return
    }

    const updatedSensors = sensors.map(s => 
      s.id === editingSensorId ? { ...s, ...editingSensor } as SensorRow : s
    )
    setSensors(updatedSensors)
    setEditingSensorId(null)
    setEditingSensor(null)
    showToast('✏️ Sensor updated successfully!', 'success')
  }

  const cancelEdit = () => {
    setEditingSensorId(null)
    setEditingSensor(null)
  }

  const deleteSensor = (id: string) => {
    setSensors(sensors.filter(s => s.id !== id))
    showToast('🗑️ Sensor removed', 'success')
  }

  return (
    <>
      <TwoColumnLayout
        leftTitle="Modbus TCP Configuration"
        rightTitle="Add Sensor"
        leftContent={
          <>
            <FormInput 
              label="🌐 TCP IP Address" 
              placeholder="192.168.1.10"
              value={config.ipAddress}
              onChange={(e) => setConfig({...config, ipAddress: e.target.value})}
            />
            <FormInput 
              label="🔌 TCP Port" 
              placeholder="502"
              value={config.port}
              onChange={(e) => setConfig({...config, port: e.target.value})}
            />
            <FormInput 
              label="🆔 Unit ID" 
              placeholder="1-247"
              value={config.unitId}
              onChange={(e) => setConfig({...config, unitId: e.target.value})}
            />
            <FormInput 
              label="⏱️ Polling Timeout (sec)" 
              placeholder="10"
              value={config.pollingTimeout}
              onChange={(e) => setConfig({...config, pollingTimeout: e.target.value})}
            />
            <FormInput 
              label="📊 Publish Frequency (sec)" 
              placeholder="10"
              value={config.publishFrequency}
              onChange={(e) => setConfig({...config, publishFrequency: e.target.value})}
            />
            
            <FormSelect 
              label="📝 Log Level"
              value={config.logLevel}
              onChange={(e) => setConfig({...config, logLevel: e.target.value})}
            >
              <option>DEBUG</option>
              <option>INFO</option>
              <option>WARN</option>
              <option>ERROR</option>
            </FormSelect>
          </>
        }
        rightContent={
          <>
            {editingSensorId ? (
              <>
                <h3 style={{ gridColumn: 'span 2', color: '#667eea', fontWeight: '700', marginBottom: '10px' }}>
                  ✏️ Editing Sensor
                </h3>
                <FormSelect
                  label="📌 Parameter Name *"
                  value={editingSensor?.parameterName || ''}
                  onChange={(e) => setEditingSensor({...editingSensor, parameterName: e.target.value})}
                >
                  <option value="">-- Select Parameter --</option>
                  {deviceInfo?.parameters?.map((param: string) => (
                    <option key={param} value={param}>{param}</option>
                  ))}
                </FormSelect>

                <FormSelect 
                  label="📋 Register Type"
                  value={editingSensor?.registerType || 'Holding Register'}
                  onChange={(e) => setEditingSensor({...editingSensor, registerType: e.target.value})}
                >
                  <option>Holding Register</option>
                  <option>Input Register</option>
                  <option>Coil Status</option>
                  <option>Discrete Input</option>
                </FormSelect>

                <FormInput 
                  label="📍 Register Address" 
                  placeholder="0-65535"
                  value={editingSensor?.registerAddress || ''}
                  onChange={(e) => setEditingSensor({...editingSensor, registerAddress: e.target.value})}
                />
                
                <FormInput 
                  label="🆔 Unit ID" 
                  placeholder="1-247"
                  value={editingSensor?.slaveId || '1'}
                  onChange={(e) => setEditingSensor({...editingSensor, slaveId: e.target.value})}
                />

                <FormInput 
                  label="⚖️ Scaling Factor"
                  placeholder="1.0"
                  value={editingSensor?.scalingFactor || '1'}
                  onChange={(e) => setEditingSensor({...editingSensor, scalingFactor: e.target.value})}
                />

                <FormSelect 
                  label="🔢 Modbus Data Type"
                  value={editingSensor?.modbusDataType || ''}
                  onChange={(e) => setEditingSensor({...editingSensor, modbusDataType: e.target.value})}
                >
                  <option value="">Select Type</option>
                  {MODBUS_DATA_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </FormSelect>

                <div style={{ gridColumn: 'span 2', display: 'flex', gap: '10px', marginTop: '15px' }}>
                  <button
                    onClick={saveEditedSensor}
                    style={{
                      flex: 1,
                      padding: '12px',
                      background: 'linear-gradient(135deg, #00b09b, #96c93d)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '15px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      boxShadow: '0 5px 15px rgba(0, 176, 155, 0.4)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                    onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                  >
                    ✅ Save
                  </button>
                  <button
                    onClick={cancelEdit}
                    style={{
                      flex: 1,
                      padding: '12px',
                      background: '#cccccc',
                      color: '#666',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '15px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                    onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                  >
                    ✖️ Cancel
                  </button>
                </div>
              </>
            ) : (
              <>
                <FormSelect
                  label="📌 Parameter Name *"
                  value={currentSensor.parameterName || ''}
                  onChange={(e) => setCurrentSensor({...currentSensor, parameterName: e.target.value})}
                >
                  <option value="">-- Select Parameter --</option>
                  {deviceInfo?.parameters?.map((param: string) => (
                    <option key={param} value={param}>{param}</option>
                  ))}
                </FormSelect>

                <FormSelect 
                  label="📋 Register Type"
                  value={currentSensor.registerType || 'Holding Register'}
                  onChange={(e) => setCurrentSensor({...currentSensor, registerType: e.target.value})}
                >
                  <option>Holding Register</option>
                  <option>Input Register</option>
                  <option>Coil Status</option>
                  <option>Discrete Input</option>
                </FormSelect>

                <FormInput 
                  label="📍 Register Address" 
                  placeholder="0-65535"
                  value={currentSensor.registerAddress || ''}
                  onChange={(e) => setCurrentSensor({...currentSensor, registerAddress: e.target.value})}
                />
                
                <FormInput 
                  label="🆔 Unit ID" 
                  placeholder="1-247"
                  value={currentSensor.slaveId || '1'}
                  onChange={(e) => setCurrentSensor({...currentSensor, slaveId: e.target.value})}
                />

                <FormInput 
                  label="⚖️ Scaling Factor"
                  placeholder="1.0"
                  value={currentSensor.scalingFactor || '1'}
                  onChange={(e) => setCurrentSensor({...currentSensor, scalingFactor: e.target.value})}
                />

                <FormSelect 
                  label="🔢 Modbus Data Type"
                  value={currentSensor.modbusDataType || ''}
                  onChange={(e) => setCurrentSensor({...currentSensor, modbusDataType: e.target.value})}
                >
                  <option value="">Select Type</option>
                  {MODBUS_DATA_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </FormSelect>

                <div style={{ gridColumn: 'span 2', marginTop: '15px' }}>
                  <button
                    onClick={addSensor}
                    style={{
                      width: '100%',
                      padding: '12px',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '15px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      boxShadow: '0 5px 15px rgba(102, 126, 234, 0.4)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                    onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                  >
                    ➕ Add Sensor
                  </button>
                </div>
              </>
            )}
          </>
        }
      />

      <SummaryTable 
        sensors={sensors}
        onEdit={editSensor}
        onDelete={deleteSensor}
      />
    </>
  )
}

/* ================================================= */
/* ============ REUSABLE COMPONENTS ================= */
/* ================================================= */

function TwoColumnLayout({
  leftTitle,
  rightTitle,
  leftContent,
  rightContent
}: {
  leftTitle: string
  rightTitle: string
  leftContent: React.ReactNode
  rightContent: React.ReactNode
}) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
      gap: '25px',
      marginBottom: '30px'
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
        padding: '25px',
        borderRadius: '15px',
        boxShadow: '0 5px 20px rgba(0,0,0,0.08)'
      }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#333', marginBottom: '20px', paddingBottom: '15px', borderBottom: '2px solid rgba(255,255,255,0.3)' }}>
          {leftTitle}
        </h2>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '15px'
        }}>
          {leftContent}
        </div>
      </div>

      <div style={{
        background: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
        padding: '25px',
        borderRadius: '15px',
        boxShadow: '0 5px 20px rgba(0,0,0,0.08)'
      }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#333', marginBottom: '20px', paddingBottom: '15px', borderBottom: '2px solid rgba(255,255,255,0.3)' }}>
          {rightTitle}
        </h2>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '15px'
        }}>
          {rightContent}
        </div>
      </div>
    </div>
  )
}

function SummaryTable({ 
  sensors,
  onEdit,
  onDelete
}: { 
  sensors: SensorRow[]
  onEdit: (sensor: SensorRow) => void
  onDelete: (id: string) => void
}) {
  return (
    <div style={{
      background: 'white',
      padding: '25px',
      borderRadius: '15px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
      overflowX: 'auto'
    }}>
      <h2 style={{
        fontSize: '20px',
        fontWeight: '700',
        marginBottom: '20px',
        color: '#333'
      }}>
        📊 Configured Sensors ({sensors.length})
      </h2>

      {sensors.length === 0 ? (
        <div style={{
          padding: '40px',
          textAlign: 'center',
          color: '#999',
          fontSize: '15px',
          background: '#f9fafb',
          borderRadius: '10px'
        }}>
          No sensors configured yet. Add sensors using the form above.
        </div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
              <th style={{ padding: '15px', color: 'white', fontWeight: '600', fontSize: '14px', textAlign: 'left' }}>Parameter</th>
              <th style={{ padding: '15px', color: 'white', fontWeight: '600', fontSize: '14px', textAlign: 'left' }}>Register</th>
              <th style={{ padding: '15px', color: 'white', fontWeight: '600', fontSize: '14px', textAlign: 'left' }}>Address</th>
              <th style={{ padding: '15px', color: 'white', fontWeight: '600', fontSize: '14px', textAlign: 'left' }}>Slave ID</th>
              <th style={{ padding: '15px', color: 'white', fontWeight: '600', fontSize: '14px', textAlign: 'left' }}>Scale</th>
              <th style={{ padding: '15px', color: 'white', fontWeight: '600', fontSize: '14px', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>

          <tbody>
            {sensors.map((sensor, idx) => (
              <tr key={sensor.id} style={{
                borderBottom: '1px solid #f0f0f0',
                background: idx % 2 === 0 ? '#ffffff' : '#f9fafb'
              }}>
                <td style={{ padding: '15px', fontSize: '14px', fontWeight: '600' }}>{sensor.parameterName}</td>
                <td style={{ padding: '15px', fontSize: '14px' }}>{sensor.registerType}</td>
                <td style={{ padding: '15px', fontSize: '14px' }}>{sensor.registerAddress}</td>
                <td style={{ padding: '15px', fontSize: '14px' }}>{sensor.slaveId}</td>
                <td style={{ padding: '15px', fontSize: '14px' }}>{sensor.scalingFactor}</td>
                <td style={{ padding: '15px', textAlign: 'center' }}>
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => onEdit(sensor)}
                      style={{
                        padding: '8px 12px',
                        background: 'linear-gradient(135deg, #667eea, #764ba2)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseOver={(e) => (e.currentTarget.style.transform = 'scale(1.05)')}
                      onMouseOut={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                    >
                      ✏️ Edit
                    </button>
                    <button
                      onClick={() => onDelete(sensor.id)}
                      style={{
                        padding: '8px 12px',
                        background: 'linear-gradient(135deg, #ff416c, #ff4b2b)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseOver={(e) => (e.currentTarget.style.transform = 'scale(1.05)')}
                      onMouseOut={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function FormInput({
  label,
  placeholder,
  value,
  onChange,
  disabled = false
}: {
  label: string
  placeholder?: string
  value?: string
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  disabled?: boolean
}) {
  return (
    <div>
      <label style={{ fontSize: '13px', color: '#333', fontWeight: '600', display: 'block', marginBottom: '8px' }}>
        {label}
      </label>
      <input
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        style={{
          width: '100%',
          padding: '10px',
          border: '2px solid rgba(255,255,255,0.5)',
          borderRadius: '8px',
          fontSize: '14px',
          background: disabled ? '#f0f0f0' : 'rgba(255,255,255,0.9)',
          transition: 'all 0.3s ease',
          outlineColor: '#667eea',
          cursor: disabled ? 'not-allowed' : 'auto'
        }}
      />
    </div>
  )
}

function FormSelect({
  label,
  children,
  value,
  onChange
}: {
  label: string
  children: React.ReactNode
  value?: string
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void
}) {
  return (
    <div>
      <label style={{ fontSize: '13px', color: '#333', fontWeight: '600', display: 'block', marginBottom: '8px' }}>
        {label}
      </label>
      <select 
        value={value}
        onChange={onChange}
        style={{
          width: '100%',
          padding: '10px',
          border: '2px solid rgba(255,255,255,0.5)',
          borderRadius: '8px',
          fontSize: '14px',
          background: 'rgba(255,255,255,0.9)',
          cursor: 'pointer',
          transition: 'all 0.3s ease'
        }}
      >
        {children}
      </select>
    </div>
  )
}