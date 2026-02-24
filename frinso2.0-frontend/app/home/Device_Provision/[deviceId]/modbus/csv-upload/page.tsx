'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import * as ExcelJS from 'exceljs'

interface DeviceInfo {
  id: number
  imeiNumber: string
  deviceName: string
  deviceAlias: string
  organizationName: string
  vendorName: string
  templateName: string
  sensors: Array<{ tagName: string; label: string; unit?: string }>
}

interface UploadedRow {
  [key: string]: any
}

interface Toast {
  show: boolean
  message: string
  type: 'success' | 'error'
}

export default function DeviceDataUpload() {
  const params = useParams()
  const deviceId = params.deviceId as string

  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null)
  const [uploadedData, setUploadedData] = useState<UploadedRow[]>([])
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [toast, setToast] = useState<Toast>({
    show: false,
    message: '',
    type: 'success',
  })

  /* ================= FETCH DEVICE INFO ================= */
  useEffect(() => {
    if (!deviceId) return

    async function fetchDeviceInfo() {
      try {
        const res = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}`,{
          credentials: 'include',
        })
        if (!res.ok) throw new Error('Failed to fetch device info')

        const json = await res.json()
        
        // 🔥 Handle both response formats: { device: {...} } or direct {...}
        const device = json.device || json

        console.log('📥 Fetched device data:', device)

        setDeviceInfo({
          id: device.id,
          imeiNumber: device.imei || device.imeiNumber,
          deviceName: device.name || device.deviceName,
          deviceAlias: device.alias || device.deviceAlias,
          organizationName: device.organization || device.organizationName,
          vendorName: device.vendor || device.vendorName,
          templateName: device.template || device.templateName || 'N/A',
          sensors: device.sensors || [],
        })
      } catch (error) {
        console.error('Error fetching device info:', error)
        showToast('Failed to fetch device information', 'error')
      }
    }

    fetchDeviceInfo()
  }, [deviceId])

  /* ================= FETCH UPLOADED DATA ================= */
  useEffect(() => {
    if (!deviceId) return
    fetchUploadedData()
  }, [deviceId])

  const fetchUploadedData = async () => {
    try {
      const res = await fetch(
        `http://localhost:3000/api/device-provisions/${deviceId}/data/uploaded`,{
          credentials: 'include',
        }
      )
      if (res.ok) {
        const json = await res.json()
        setUploadedData(json.data || [])
      }
    } catch (error) {
      console.error('Error fetching uploaded data:', error)
    }
  }

  /* ================= TOAST ================= */
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ show: true, message, type })
    setTimeout(() => {
      setToast({ show: false, message: '', type: 'success' })
    }, 4000)
  }

  /* ================= FILE PARSING ================= */
  const parseCSV = (text: string): UploadedRow[] => {
    const lines = text.split('\n').filter((line) => line.trim())
    if (lines.length < 2) return []

    const headers = lines[0].split(',').map((h) => h.trim())
    const data: UploadedRow[] = []

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map((v) => v.trim())
      if (values.length === headers.length) {
        const row: any = {}
        headers.forEach((header, index) => {
          row[header] = values[index] || ''
        })
        data.push(row)
      }
    }

    return data
  }

  const parseExcel = async (file: File): Promise<UploadedRow[]> => {
    const buffer = await file.arrayBuffer()
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(buffer)

    const worksheet = workbook.worksheets[0]
    if (!worksheet) {
      throw new Error('No worksheet found in Excel file')
    }

    const data: UploadedRow[] = []
    const headers: string[] = []

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) {
        row.eachCell((cell) => {
          headers.push(String(cell.value || '').trim())
        })
      } else {
        const rowData: any = {}
        row.eachCell((cell, colNumber) => {
          const header = headers[colNumber - 1]
          if (header) {
            rowData[header] = String(cell.value || '').trim()
          }
        })
        if (Object.keys(rowData).length > 0) {
          data.push(rowData)
        }
      }
    })

    return data
  }

  const parseFile = async (file: File): Promise<UploadedRow[]> => {
    if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
      const text = await file.text()
      return parseCSV(text)
    } else {
      return parseExcel(file)
    }
  }

  /* ================= DOWNLOAD TEMPLATE ================= */
  const downloadTemplate = async () => {
    if (!deviceInfo) return

    try {
      // 🔥 Fetch latest device data to get actual payload structure
      let payloadFields: string[] = []
      
      try {
        const dataRes = await fetch(
          `http://localhost:3000/api/device-provisions/${deviceId}/data/template`,{
            credentials: 'include',
          }
        )
        
        if (dataRes.ok) {
          const latestData = await dataRes.json()
          
          // Extract fields from int_val or payload
          if (latestData.data && latestData.data.length > 0) {
            const samplePayload = latestData.data[0]
            
            // Check if int_val exists
            if (samplePayload.int_val) {
              payloadFields = Object.keys(samplePayload.int_val)
            } else {
              // Use all keys except timestamp and metadata
              payloadFields = Object.keys(samplePayload).filter(
                key => !['id', 'deviceId', 'timestamp', 'createdAt', 'rssi'].includes(key)
              )
            }
          }
        }
      } catch (err) {
        console.log('No previous data found, using template sensors')
      }

      // Fallback to template sensors if no payload data found
      if (payloadFields.length === 0 && deviceInfo.sensors.length > 0) {
        payloadFields = deviceInfo.sensors.map(s => s.tagName)
      }

      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Device Data Template')

      // 🔥 Add Device Info at the top
      worksheet.mergeCells('A1:E1')
      worksheet.getCell('A1').value = '📋 Device Information'
      worksheet.getCell('A1').font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } }
      worksheet.getCell('A1').fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF667EEA' },
      }
      worksheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' }
      worksheet.getRow(1).height = 25

      // Device details
      const deviceDetails = [
        ['Device Name:', deviceInfo.deviceName],
        ['IMEI Number:', deviceInfo.imeiNumber],
        ['Device Alias:', deviceInfo.deviceAlias],
        ['Organization:', deviceInfo.organizationName],
        ['Vendor:', deviceInfo.vendorName],
        ['Template:', deviceInfo.templateName],
        ['Payload Fields:', payloadFields.join(', ')],
      ]

      deviceDetails.forEach((detail, index) => {
        const row = worksheet.getRow(index + 2)
        row.getCell(1).value = detail[0]
        row.getCell(1).font = { bold: true }
        row.getCell(1).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF0F9FF' },
        }
        row.getCell(2).value = detail[1]
      })

      // Empty row
      worksheet.addRow([])

      // 🔥 Add Data Headers (using actual payload fields)
      const headerRow = deviceDetails.length + 3
      worksheet.mergeCells(`A${headerRow}:${String.fromCharCode(65 + payloadFields.length)}${headerRow}`)
      worksheet.getCell(`A${headerRow}`).value = '📊 Data Entry Section'
      worksheet.getCell(`A${headerRow}`).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } }
      worksheet.getCell(`A${headerRow}`).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF764BA2' },
      }
      worksheet.getCell(`A${headerRow}`).alignment = { horizontal: 'center', vertical: 'middle' }

      // Column headers (timestamp + payload fields)
      const dataHeaderRow = headerRow + 1
      const headers = ['timestamp', ...payloadFields]
      const headerRowObj = worksheet.getRow(dataHeaderRow)
      
      headers.forEach((header, index) => {
        const cell = headerRowObj.getCell(index + 1)
        cell.value = header
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF0891B2' },
        }
        cell.alignment = { horizontal: 'center', vertical: 'middle' }
      })

      // Add sample row with instructions
      const sampleRow = worksheet.getRow(dataHeaderRow + 1)
      sampleRow.getCell(1).value = '2024-01-03 10:30:00'
      payloadFields.forEach((field, index) => {
        sampleRow.getCell(index + 2).value = `Enter ${field} value`
      })
      sampleRow.font = { italic: true, color: { argb: 'FF666666' } }

      // Set column widths
      worksheet.columns = headers.map(() => ({ width: 20 }))

      // Generate file
      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })

      // Download
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${deviceInfo.deviceName}_Template_${new Date().toISOString().split('T')[0]}.xlsx`
      a.click()
      URL.revokeObjectURL(url)

      showToast('✅ Template downloaded with actual device fields!', 'success')
    } catch (error) {
      console.error('Error generating template:', error)
      showToast('Failed to generate template', 'error')
    }
  }

  /* ================= FILE UPLOAD ================= */
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      const validTypes = [
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ]

      if (
        validTypes.includes(file.type) ||
        file.name.endsWith('.csv') ||
        file.name.endsWith('.xlsx') ||
        file.name.endsWith('.xls')
      ) {
        setSelectedFile(file)
      } else {
        showToast('Please select a valid CSV or Excel file', 'error')
      }
    }
  }

  const handleUpload = async () => {
    if (!selectedFile || !deviceInfo) return

    setIsUploading(true)

    try {
      const parsedData = await parseFile(selectedFile)

      if (parsedData.length === 0) {
        throw new Error('No data found in file')
      }

      const res = await fetch(
        `http://localhost:3000/api/device-provisions/${deviceId}/data/upload`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imeiNumber: deviceInfo.imeiNumber,
            data: parsedData,
          }),
        }
      )

      const result = await res.json()

      if (!res.ok) throw new Error(result.error || 'Upload failed')

      // 🔥 Update table with uploaded data
      setUploadedData((prev) => [...parsedData, ...prev])

      showToast(`✅ ${parsedData.length} records uploaded successfully!`, 'success')
      setSelectedFile(null)

      // Reset file input
      const fileInput = document.getElementById('file-input') as HTMLInputElement
      if (fileInput) fileInput.value = ''
    } catch (e: any) {
      showToast(e.message || 'Upload failed', 'error')
    } finally {
      setIsUploading(false)
    }
  }

  if (!deviceInfo) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
      >
        <div
          style={{
            color: 'white',
            fontSize: '20px',
            fontWeight: '600',
          }}
        >
          Loading device information...
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '20px',
      }}
    >
      {/* Toast Notification */}
      {toast.show && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            background:
              toast.type === 'success'
                ? 'linear-gradient(135deg, #00b09b, #96c93d)'
                : 'linear-gradient(135deg, #ff416c, #ff4b2b)',
            color: 'white',
            padding: '15px 25px',
            borderRadius: '10px',
            boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
            zIndex: 1000,
            animation: 'slideInRight 0.5s ease-out',
            fontWeight: '500',
            fontSize: '14px',
          }}
        >
          {toast.message}
        </div>
      )}

      <div
        style={{
          maxWidth: '1400px',
          margin: '0 auto',
        }}
      >
        {/* Header Card */}
        <div
          style={{
            background: 'white',
            borderRadius: '15px',
            padding: '25px',
            marginBottom: '20px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
          }}
        >
          <h1
            style={{
              fontSize: '24px',
              fontWeight: '700',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              marginBottom: '20px',
            }}
          >
            Upload Device Data (CSV / Excel)
          </h1>

          {/* Device Info Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '20px',
              marginBottom: '25px',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '14px',
                  color: '#666',
                  marginBottom: '5px',
                  fontWeight: '600',
                }}
              >
                Device Name:
              </div>
              <div style={{ fontSize: '16px', fontWeight: '600', color: '#333' }}>
                {deviceInfo.deviceName}
              </div>
            </div>

            <div>
              <div
                style={{
                  fontSize: '14px',
                  color: '#666',
                  marginBottom: '5px',
                  fontWeight: '600',
                }}
              >
                IMEI Number:
              </div>
              <div style={{ fontSize: '16px', fontWeight: '600', color: '#333' }}>
                {deviceInfo.imeiNumber}
              </div>
            </div>

            <div>
              <div
                style={{
                  fontSize: '14px',
                  color: '#666',
                  marginBottom: '5px',
                  fontWeight: '600',
                }}
              >
                Device Alias:
              </div>
              <div style={{ fontSize: '16px', fontWeight: '600', color: '#333' }}>
                {deviceInfo.deviceAlias}
              </div>
            </div>

            <div>
              <div
                style={{
                  fontSize: '14px',
                  color: '#666',
                  marginBottom: '5px',
                  fontWeight: '600',
                }}
              >
                Organization:
              </div>
              <div style={{ fontSize: '16px', fontWeight: '600', color: '#333' }}>
                {deviceInfo.organizationName}
              </div>
            </div>

            <div>
              <div
                style={{
                  fontSize: '14px',
                  color: '#666',
                  marginBottom: '5px',
                  fontWeight: '600',
                }}
              >
                Template:
              </div>
              <div style={{ fontSize: '16px', fontWeight: '600', color: '#333' }}>
                {deviceInfo.templateName}
              </div>
            </div>
          </div>

          {/* Expected Columns Info */}
          {deviceInfo.sensors.length > 0 && (
            <div
              style={{
                background: '#f0f9ff',
                border: '1px solid #0891b2',
                borderRadius: '8px',
                padding: '15px',
                marginBottom: '20px',
              }}
            >
              <div
                style={{
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#0891b2',
                  marginBottom: '10px',
                }}
              >
                📊 Expected Columns in CSV/Excel:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <span
                  style={{
                    background: 'white',
                    padding: '5px 12px',
                    borderRadius: '5px',
                    fontSize: '13px',
                    fontWeight: '500',
                    color: '#0891b2',
                    border: '1px solid #0891b2',
                  }}
                >
                  timestamp
                </span>
                {deviceInfo.sensors.map((sensor) => (
                  <span
                    key={sensor.tagName}
                    style={{
                      background: 'white',
                      padding: '5px 12px',
                      borderRadius: '5px',
                      fontSize: '13px',
                      fontWeight: '500',
                      color: '#0891b2',
                      border: '1px solid #0891b2',
                    }}
                  >
                    {sensor.label} ({sensor.tagName})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* File Upload Section */}
          <div
            style={{
              display: 'flex',
              gap: '15px',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ flex: '1', minWidth: '300px' }}>
              <div
                style={{
                  fontSize: '14px',
                  color: '#666',
                  marginBottom: '8px',
                  fontWeight: '600',
                }}
              >
                Select File
              </div>
              <input
                id="file-input"
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileChange}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '2px solid #e0e0e0',
                  borderRadius: '8px',
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                }}
              />
              {selectedFile && (
                <div
                  style={{
                    marginTop: '8px',
                    fontSize: '13px',
                    color: '#00b09b',
                    fontWeight: '500',
                  }}
                >
                  ✓ Selected: {selectedFile.name}
                </div>
              )}
            </div>

            {/* Get XLSX Format Button */}
            <button
              onClick={downloadTemplate}
              style={{
                padding: '12px 30px',
                background: 'linear-gradient(135deg, #00b09b, #96c93d)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 5px 15px rgba(0, 176, 155, 0.4)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)'
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(0, 176, 155, 0.5)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = '0 5px 15px rgba(0, 176, 155, 0.4)'
              }}
            >
              📥 Get XLSX Format
            </button>

            {/* Upload Button */}
            <button
              onClick={handleUpload}
              disabled={!selectedFile || isUploading}
              style={{
                padding: '12px 35px',
                background:
                  selectedFile && !isUploading
                    ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                    : '#cccccc',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: selectedFile && !isUploading ? 'pointer' : 'not-allowed',
                transition: 'all 0.3s ease',
                boxShadow:
                  selectedFile && !isUploading
                    ? '0 5px 15px rgba(102, 126, 234, 0.4)'
                    : 'none',
              }}
              onMouseEnter={(e) => {
                if (selectedFile && !isUploading) {
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = '0 8px 20px rgba(102, 126, 234, 0.5)'
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow =
                  selectedFile && !isUploading
                    ? '0 5px 15px rgba(102, 126, 234, 0.4)'
                    : 'none'
              }}
            >
              {isUploading ? '⏳ Uploading...' : '📤 Upload'}
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div
          style={{
            background: 'white',
            borderRadius: '15px',
            padding: '25px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
          }}
        >
          <h2
            style={{
              fontSize: '20px',
              fontWeight: '700',
              color: '#333',
              marginBottom: '20px',
            }}
          >
            📊 Uploaded Data ({uploadedData.length} records)
          </h2>

          {uploadedData.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '50px',
                color: '#999',
                fontSize: '16px',
              }}
            >
              No data uploaded yet. Upload a CSV or Excel file to see data here.
            </div>
          ) : (
            <div
              style={{
                overflowX: 'auto',
              }}
            >
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                }}
              >
                <thead>
                  <tr
                    style={{
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    }}
                  >
                    <th
                      style={{
                        padding: '15px',
                        textAlign: 'center',
                        color: 'white',
                        fontWeight: '600',
                        fontSize: '14px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      S.NO
                    </th>
                    {Object.keys(uploadedData[0]).map((key) => (
                      <th
                        key={key}
                        style={{
                          padding: '15px',
                          textAlign: 'left',
                          color: 'white',
                          fontWeight: '600',
                          fontSize: '14px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {uploadedData.map((row, index) => (
                    <tr
                      key={index}
                      style={{
                        borderBottom: '1px solid #f0f0f0',
                        transition: 'background-color 0.2s ease',
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.backgroundColor = '#f8f9ff')
                      }
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')
                      }
                    >
                      <td
                        style={{
                          padding: '15px',
                          fontSize: '14px',
                          color: '#666',
                          textAlign: 'center',
                          fontWeight: '600',
                        }}
                      >
                        {index + 1}
                      </td>
                      {Object.values(row).map((value, idx) => (
                        <td
                          key={idx}
                          style={{
                            padding: '15px',
                            fontSize: '14px',
                            color: '#333',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {String(value)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div
            style={{
              marginTop: '20px',
              padding: '15px',
              background: '#fff3cd',
              borderRadius: '8px',
              border: '1px solid #ffc107',
              fontSize: '13px',
              color: '#856404',
            }}
          >
            <strong>Note:</strong> Make sure your CSV/Excel file has a <code>timestamp</code>{' '}
            column and sensor columns matching your device template.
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

        input[type='file']::-webkit-file-upload-button {
          padding: 8px 20px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          borderRadius: 6px;
          cursor: pointer;
          font-weight: 600;
          margin-right: 10px;
        }

        input[type='file']::-webkit-file-upload-button:hover {
          opacity: 0.9;
        }
      `}</style>
    </div>
  )
}