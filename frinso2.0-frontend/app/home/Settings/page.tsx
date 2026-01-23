'use client'

import { useState, useEffect } from 'react'
import { Bell, Lock, Eye, Moon, Sun, Globe, Volume2, Save, Check, AlertCircle } from 'lucide-react'

interface Settings {
  emailNotifications: boolean
  pushNotifications: boolean
  subscriptionAlerts: boolean
  deviceAlerts: boolean
  weeklyDigest: boolean
  twoFactorAuth: boolean
  sessionTimeout: string
  rememberDevice: boolean
  loginAlerts: boolean
  autoSave: boolean
  compactMode: boolean
  showTooltips: boolean
  soundEnabled: boolean
  analyticsTracking: boolean
  crashReports: boolean
}

interface Toast {
  show: boolean
  message: string
  type: 'success' | 'error' | 'info'
}

export default function SettingsPage() {
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)
  const [theme, setTheme] = useState<'light' | 'dark' | 'auto'>('light')
  const [language, setLanguage] = useState('en')
  const [toast, setToast] = useState<Toast>({ show: false, message: '', type: 'success' })
  const [unsavedChanges, setUnsavedChanges] = useState(false)
  const [loading, setLoading] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)

  const [settings, setSettings] = useState<Settings>({
    emailNotifications: true,
    pushNotifications: true,
    subscriptionAlerts: true,
    deviceAlerts: true,
    weeklyDigest: false,
    twoFactorAuth: true,
    sessionTimeout: '30',
    rememberDevice: true,
    loginAlerts: true,
    autoSave: true,
    compactMode: false,
    showTooltips: true,
    soundEnabled: true,
    analyticsTracking: true,
    crashReports: true,
  })

  // ✅ Fetch settings from localStorage userId
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        // Get userId from localStorage (saved during login)
        const userId = localStorage.getItem('userId')

        if (!userId) {
          showToast('Please login first', 'error')
          setPageLoading(false)
          return
        }

        setCurrentUserId(Number(userId))

        // Fetch settings using userId
        const settingsRes = await fetch(
          `http://localhost:3000/api/users?action=settings&userId=${userId}`,
          { cache: 'no-store' }
        )

        const data = await settingsRes.json()
        
        if (data.success) {
          setSettings(data.settings)
          setTheme(data.settings.theme || 'light')
          setLanguage(data.settings.language || 'en')
        } else {
          showToast('Failed to load settings', 'error')
        }
      } catch (error) {
        console.error('Failed to fetch settings:', error)
        showToast('Failed to load settings', 'error')
      } finally {
        setPageLoading(false)
      }
    }
    
    fetchSettings()
  }, [])

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000)
  }

  const handleSettingChange = (key: string, value: boolean | string) => {
    setSettings(prev => ({ ...prev, [key]: value }))
    setUnsavedChanges(true)
  }

  const handleSaveSettings = async () => {
    const userId = localStorage.getItem('userId')
    
    if (!userId) {
      showToast('User session not found', 'error')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('http://localhost:3000/api/users', {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'settings',
          userId: Number(userId),
          theme,
          language,
          ...settings
        })
      })

      if (!res.ok) {
        throw new Error('Failed to save settings')
      }

      const data = await res.json()
      if (data.success) {
        setUnsavedChanges(false)
        showToast('✓ Settings saved successfully!', 'success')
      }
    } catch (error) {
      console.error('Save settings error:', error)
      showToast('✕ Failed to save settings', 'error')
    } finally {
      setLoading(false)
    }
  }

  if (pageLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '400px' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '4px solid #e5e7eb',
            borderTop: '4px solid #667eea',
            borderRadius: '50%',
            animation: 'spin 0.6s linear infinite',
            margin: '0 auto 16px'
          }} />
          <p style={{ color: '#6b7280', fontWeight: '600' }}>Loading settings...</p>
        </div>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '40px' }}>
      {/* Toast */}
      {toast.show && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            background: toast.type === 'success' ? '#10b981' : toast.type === 'error' ? '#ef4444' : '#3b82f6',
            color: 'white',
            padding: '16px 24px',
            borderRadius: '12px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            zIndex: 9999,
            animation: 'slideInRight 0.5s ease-out',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontWeight: '600'
          }}
        >
          {toast.type === 'success' && '✓'}
          {toast.type === 'error' && '✕'}
          {toast.type === 'info' && 'ℹ'}
          {toast.message}
        </div>
      )}

      <style>{`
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
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#1f2937', marginBottom: '8px' }}>
            ⚙️ Settings
          </h1>
          <p style={{ fontSize: '15px', color: '#6b7280' }}>
            Manage your preferences and account settings
          </p>
        </div>
        
        {unsavedChanges && (
          <button
            onClick={handleSaveSettings}
            disabled={loading}
            style={{
              padding: '12px 24px',
              background: loading ? '#9ca3af' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: '700',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
              opacity: loading ? 0.7 : 1
            }}
          >
            {loading ? (
              <>
                <div style={{
                  width: '14px',
                  height: '14px',
                  border: '2px solid white',
                  borderTop: '2px solid transparent',
                  borderRadius: '50%',
                  animation: 'spin 0.6s linear infinite'
                }} />
                Saving...
              </>
            ) : (
              <>
                <Save size={16} />
                Save Changes
              </>
            )}
          </button>
        )}
      </div>

      {/* Notification Settings */}
      <SettingsSection title="🔔 Notifications" description="Control how you receive alerts and updates">
        <SettingToggle
          label="Email Notifications"
          description="Receive important updates via email"
          value={settings.emailNotifications}
          onChange={(value) => handleSettingChange('emailNotifications', value)}
        />
        <SettingToggle
          label="Push Notifications"
          description="Get real-time browser notifications"
          value={settings.pushNotifications}
          onChange={(value) => handleSettingChange('pushNotifications', value)}
        />
        <SettingToggle
          label="Subscription Alerts"
          description="Alert me about due and overdue subscriptions"
          value={settings.subscriptionAlerts}
          onChange={(value) => handleSettingChange('subscriptionAlerts', value)}
        />
        <SettingToggle
          label="Device Alerts"
          description="Notify me about device status changes"
          value={settings.deviceAlerts}
          onChange={(value) => handleSettingChange('deviceAlerts', value)}
        />
        <SettingToggle
          label="Weekly Digest"
          description="Send me a weekly summary of activities"
          value={settings.weeklyDigest}
          onChange={(value) => handleSettingChange('weeklyDigest', value)}
        />
      </SettingsSection>

      {/* Privacy & Security */}
      <SettingsSection title="🔐 Privacy & Security" description="Manage your security preferences">
        <SettingToggle
          label="Two-Factor Authentication"
          description="Add an extra layer of security to your account"
          value={settings.twoFactorAuth}
          onChange={(value) => handleSettingChange('twoFactorAuth', value)}
          icon={<Lock size={18} />}
        />
        <SettingSelect
          label="Session Timeout"
          description="How long before your session expires"
          value={settings.sessionTimeout}
          onChange={(value) => handleSettingChange('sessionTimeout', value)}
          options={[
            { label: '15 minutes', value: '15' },
            { label: '30 minutes', value: '30' },
            { label: '1 hour', value: '60' },
            { label: 'Never', value: 'never' }
          ]}
        />
        <SettingToggle
          label="Remember This Device"
          description="Keep me logged in on this device"
          value={settings.rememberDevice}
          onChange={(value) => handleSettingChange('rememberDevice', value)}
        />
        <SettingToggle
          label="Login Alerts"
          description="Notify me of login attempts from new devices"
          value={settings.loginAlerts}
          onChange={(value) => handleSettingChange('loginAlerts', value)}
        />
      </SettingsSection>

      {/* Display Settings */}
      <SettingsSection title="🎨 Display" description="Customize your interface">
        <SettingSelect
          label="Theme"
          description="Choose your preferred color scheme"
          value={theme}
          onChange={(value) => {
            setTheme(value as 'light' | 'dark' | 'auto')
            handleSettingChange('theme', value)
          }}
          options={[
            { label: '☀️ Light', value: 'light' },
            { label: '🌙 Dark', value: 'dark' },
            { label: '🔄 Auto', value: 'auto' }
          ]}
        />
        <SettingSelect
          label="Language"
          description="Select your preferred language"
          value={language}
          onChange={(value) => {
            setLanguage(value)
            handleSettingChange('language', value)
          }}
          options={[
            { label: '🇬🇧 English', value: 'en' },
            { label: '🇮🇳 Hindi', value: 'hi' },
            { label: '🇪🇸 Spanish', value: 'es' }
          ]}
        />
        <SettingToggle
          label="Compact Mode"
          description="Use a more compact interface layout"
          value={settings.compactMode}
          onChange={(value) => handleSettingChange('compactMode', value)}
        />
        <SettingToggle
          label="Show Tooltips"
          description="Display helpful tooltips throughout the app"
          value={settings.showTooltips}
          onChange={(value) => handleSettingChange('showTooltips', value)}
        />
      </SettingsSection>

      {/* General Settings */}
      <SettingsSection title="⚡ General" description="Other preferences">
        <SettingToggle
          label="Auto-Save"
          description="Automatically save changes as you work"
          value={settings.autoSave}
          onChange={(value) => handleSettingChange('autoSave', value)}
        />
        <SettingToggle
          label="Sound Effects"
          description="Play sounds for important actions"
          value={settings.soundEnabled}
          onChange={(value) => handleSettingChange('soundEnabled', value)}
          icon={<Volume2 size={18} />}
        />
      </SettingsSection>

      {/* Data & Privacy */}
      <SettingsSection title="📊 Data & Privacy" description="Manage data collection">
        <SettingToggle
          label="Usage Analytics"
          description="Help us improve by sharing anonymous usage data"
          value={settings.analyticsTracking}
          onChange={(value) => handleSettingChange('analyticsTracking', value)}
        />
        <SettingToggle
          label="Crash Reports"
          description="Automatically send crash reports"
          value={settings.crashReports}
          onChange={(value) => handleSettingChange('crashReports', value)}
        />
      </SettingsSection>

      {/* Danger Zone */}
      <SettingsSection title="⚠️ Danger Zone" description="Irreversible actions" danger={true}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            style={{
              padding: '12px 20px',
              background: 'white',
              color: '#ef4444',
              border: '2px solid #fecaca',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#fee2e2'
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = 'white'
            }}
          >
            Clear Cache
          </button>
          <button
            onClick={() => {
              if (confirm('Are you sure you want to logout from all devices?')) {
                showToast('Logging out from all devices...', 'info')
                // Implement logout from all devices logic
              }
            }}
            style={{
              padding: '12px 20px',
              background: 'white',
              color: '#ef4444',
              border: '2px solid #fecaca',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#fee2e2'
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = 'white'
            }}
          >
            Logout All Devices
          </button>
          <button
            onClick={() => {
              showToast('Preparing data export...', 'info')
              // Implement data export logic
            }}
            style={{
              padding: '12px 20px',
              background: 'white',
              color: '#ef4444',
              border: '2px solid #fecaca',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#fee2e2'
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = 'white'
            }}
          >
            Export Data
          </button>
        </div>
      </SettingsSection>
    </div>
  )
}

function SettingsSection({ title, description, children, danger = false }: { title: string; description: string; children: React.ReactNode; danger?: boolean }) {
  return (
    <div style={{
      background: 'white',
      borderRadius: '16px',
      padding: '30px',
      marginBottom: '24px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
      border: danger ? '2px solid #fecaca' : '1px solid #e5e7eb'
    }}>
      <div style={{ marginBottom: '24px' }}>
        <h3 style={{
          fontSize: '18px',
          fontWeight: '700',
          color: danger ? '#dc2626' : '#1f2937',
          marginBottom: '6px'
        }}>
          {title}
        </h3>
        <p style={{ fontSize: '14px', color: '#6b7280' }}>
          {description}
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {children}
      </div>
    </div>
  )
}

function SettingToggle({ label, description, value, onChange, icon }: { label: string; description: string; value: boolean; onChange: (value: boolean) => void; icon?: React.ReactNode }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '16px',
      background: '#f9fafb',
      borderRadius: '10px',
      border: '1px solid #e5e7eb',
      transition: 'all 0.2s'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
        {icon && (
          <div style={{ color: '#667eea' }}>
            {icon}
          </div>
        )}
        <div>
          <p style={{ fontSize: '14px', fontWeight: '700', color: '#1f2937', marginBottom: '4px' }}>
            {label}
          </p>
          <p style={{ fontSize: '13px', color: '#6b7280' }}>
            {description}
          </p>
        </div>
      </div>

      {/* Toggle Switch */}
      <label style={{
        position: 'relative',
        display: 'inline-block',
        width: '52px',
        height: '28px',
        marginLeft: '16px',
        flexShrink: 0
      }}>
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
          style={{
            opacity: 0,
            width: 0,
            height: 0
          }}
        />
        <span style={{
          position: 'absolute',
          cursor: 'pointer',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: value ? '#10b981' : '#d1d5db',
          transition: '.3s',
          borderRadius: '28px'
        }}
        />
        <span style={{
          position: 'absolute',
          cursor: 'pointer',
          height: '20px',
          width: '20px',
          left: value ? '24px' : '4px',
          bottom: '4px',
          background: 'white',
          transition: '.3s',
          borderRadius: '50%'
        }}
        />
      </label>
    </div>
  )
}

function SettingSelect({ label, description, value, onChange, options }: { label: string; description: string; value: string; onChange: (value: string) => void; options: Array<{ label: string; value: string }> }) {
  return (
    <div style={{
      padding: '16px',
      background: '#f9fafb',
      borderRadius: '10px',
      border: '1px solid #e5e7eb'
    }}>
      <div style={{ marginBottom: '12px' }}>
        <p style={{ fontSize: '14px', fontWeight: '700', color: '#1f2937', marginBottom: '4px' }}>
          {label}
        </p>
        <p style={{ fontSize: '13px', color: '#6b7280' }}>
          {description}
        </p>
      </div>

      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: '100%',
          padding: '10px 12px',
          border: '2px solid #e5e7eb',
          borderRadius: '8px',
          fontSize: '14px',
          fontWeight: '600',
          color: '#1f2937',
          background: 'white',
          cursor: 'pointer',
          outline: 'none',
          transition: 'all 0.2s'
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = '#667eea'
          e.currentTarget.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)'
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = '#e5e7eb'
          e.currentTarget.style.boxShadow = 'none'
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}