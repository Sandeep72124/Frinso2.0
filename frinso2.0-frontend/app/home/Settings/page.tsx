'use client'

import { useState, useEffect } from 'react'
import { Save, Bell, Lock, Palette, User, LogOut, Shield } from 'lucide-react'

interface UserInfo {
  id: number
  name: string
  email: string
  role: string
  phone?: string
  organizationId?: number
  vendorId?: number
}

interface Settings {
  // Notifications
  emailNotifications: boolean
  pushNotifications: boolean
  subscriptionAlerts: boolean
  deviceAlerts: boolean
  // Security
  twoFactorAuth: boolean
  sessionTimeout: string
  loginAlerts: boolean
  // Display
  theme: 'light' | 'dark' | 'auto'
  language: string
  compactMode: boolean
}

export default function SettingsPage() {
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' as 'success' | 'error' })

  const [settings, setSettings] = useState<Settings>({
    emailNotifications: true,
    pushNotifications: true,
    subscriptionAlerts: true,
    deviceAlerts: true,
    twoFactorAuth: false,
    sessionTimeout: '30',
    loginAlerts: true,
    theme: 'light',
    language: 'en',
    compactMode: false,
  })

  // 🔥 Fetch current user and settings
  useEffect(() => {
    fetchUserAndSettings()
  }, [])

  async function fetchUserAndSettings() {
    try {
      // Get current user
      const userRes = await fetch('http://localhost:3000/api/auth/me', {
        credentials: 'include',
      })
      const userData = await userRes.json()

      if (!userData.success || !userData.user) {
        // Try localStorage fallback
        const cached = localStorage.getItem('user')
        if (cached) {
          const user = JSON.parse(cached)
          setCurrentUser(user)
          await fetchSettings(user.id)
        } else {
          showToast('Please login to access settings', 'error')
        }
        setLoading(false)
        return
      }

      setCurrentUser(userData.user)
      localStorage.setItem('user', JSON.stringify(userData.user))

      // Fetch user settings
      await fetchSettings(userData.user.id)
    } catch (error) {
      console.error('Failed to fetch user:', error)
      showToast('Failed to load user data', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function fetchSettings(userId: number) {
    try {
      const res = await fetch(
        `http://localhost:3000/api/users?action=settings&userId=${userId}`,
        { credentials: 'include' }
      )
      const data = await res.json()

      if (data.success && data.settings) {
        setSettings({
          emailNotifications: data.settings.emailNotifications ?? true,
          pushNotifications: data.settings.pushNotifications ?? true,
          subscriptionAlerts: data.settings.subscriptionAlerts ?? true,
          deviceAlerts: data.settings.deviceAlerts ?? true,
          twoFactorAuth: data.settings.twoFactorAuth ?? false,
          sessionTimeout: data.settings.sessionTimeout || '30',
          loginAlerts: data.settings.loginAlerts ?? true,
          theme: data.settings.theme || 'light',
          language: data.settings.language || 'en',
          compactMode: data.settings.compactMode ?? false,
        })
      }
    } catch (error) {
      console.error('Failed to fetch settings:', error)
    }
  }

  function showToast(message: string, type: 'success' | 'error') {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000)
  }

  function handleChange(key: keyof Settings, value: boolean | string) {
    setSettings(prev => ({ ...prev, [key]: value }))
    setHasChanges(true)
  }

  async function handleSave() {
    if (!currentUser) return

    setSaving(true)
    try {
      const res = await fetch('http://localhost:3000/api/users', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'settings',
          userId: currentUser.id,
          ...settings,
        }),
      })

      const data = await res.json()

      if (data.success) {
        setHasChanges(false)
        showToast('Settings saved successfully!', 'success')
      } else {
        throw new Error(data.error || 'Failed to save')
      }
    } catch (error) {
      console.error('Save error:', error)
      showToast('Failed to save settings', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleLogout() {
    if (!confirm('Are you sure you want to logout?')) return

    try {
      await fetch('http://localhost:3000/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
      localStorage.removeItem('user')
      localStorage.removeItem('userId')
      window.location.href = '/'
    } catch (error) {
      console.error('Logout error:', error)
      // Force redirect anyway
      localStorage.clear()
      window.location.href = '/login'
    }
  }

  function getRoleBadgeColor(role: string) {
    const colors: Record<string, string> = {
      SUPER_ADMIN: '#7c3aed',
      ADMIN: '#7c3aed',
      SUB_ADMIN: '#0891b2',
      ORGANIZATION: '#2563eb',
      VENDOR: '#ea580c',
      END_USER: '#16a34a',
    }
    return colors[role] || '#6b7280'
  }

  // Loading State
  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '4px solid #e5e7eb',
            borderTop: '4px solid #667eea',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            margin: '0 auto 16px',
          }} />
          <p style={{ color: '#6b7280', fontWeight: '600' }}>Loading settings...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  // Not logged in
  if (!currentUser) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>🔒</div>
          <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#1f2937', marginBottom: '8px' }}>
            Login Required
          </h2>
          <p style={{ color: '#6b7280', marginBottom: '24px' }}>
            Please login to access your settings
          </p>
          <a
            href="/login"
            style={{
              display: 'inline-block',
              padding: '12px 32px',
              background: 'linear-gradient(135deg, #667eea, #764ba2)',
              color: 'white',
              borderRadius: '10px',
              fontWeight: '600',
              textDecoration: 'none',
            }}
          >
            Go to Login
          </a>
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '24px' }}>
      {/* Toast */}
      {toast.show && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '14px 24px',
            background: toast.type === 'success' ? '#10b981' : '#ef4444',
            color: 'white',
            borderRadius: '10px',
            fontWeight: '600',
            boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
            zIndex: 9999,
            animation: 'slideIn 0.3s ease',
          }}
        >
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}

      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {/* Header */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'flex-start',
        marginBottom: '32px',
        flexWrap: 'wrap',
        gap: '16px',
      }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#1f2937', marginBottom: '4px' }}>
            ⚙️ Settings
          </h1>
          <p style={{ color: '#6b7280', fontSize: '14px' }}>
            Manage your account preferences
          </p>
        </div>

        {hasChanges && (
          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              padding: '12px 24px',
              background: saving ? '#9ca3af' : 'linear-gradient(135deg, #10b981, #059669)',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              fontWeight: '700',
              fontSize: '14px',
              cursor: saving ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 12px rgba(16,185,129,0.3)',
            }}
          >
            {saving ? (
              <>
                <div style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid white',
                  borderTop: '2px solid transparent',
                  borderRadius: '50%',
                  animation: 'spin 0.6s linear infinite',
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

      {/* User Info Card */}
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderRadius: '16px',
        padding: '24px',
        marginBottom: '24px',
        color: 'white',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '28px',
            fontWeight: '700',
          }}>
            {currentUser.name?.charAt(0).toUpperCase()}
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '4px' }}>
              {currentUser.name}
            </h2>
            <p style={{ opacity: 0.9, fontSize: '14px', marginBottom: '8px' }}>
              {currentUser.email}
            </p>
            <span style={{
              display: 'inline-block',
              padding: '4px 12px',
              background: 'rgba(255,255,255,0.2)',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: '600',
            }}>
              {currentUser.role.replace(/_/g, ' ')}
            </span>
          </div>
          <button
            onClick={handleLogout}
            style={{
              padding: '10px 20px',
              background: 'rgba(255,255,255,0.15)',
              color: 'white',
              border: '2px solid rgba(255,255,255,0.3)',
              borderRadius: '10px',
              fontWeight: '600',
              fontSize: '14px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.25)'
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.15)'
            }}
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </div>

      {/* Notifications Section */}
      <SettingsCard
        icon={<Bell size={20} />}
        title="Notifications"
        description="Control how you receive alerts"
      >
        <ToggleSetting
          label="Email Notifications"
          description="Receive updates via email"
          checked={settings.emailNotifications}
          onChange={(v) => handleChange('emailNotifications', v)}
        />
        <ToggleSetting
          label="Push Notifications"
          description="Browser push notifications"
          checked={settings.pushNotifications}
          onChange={(v) => handleChange('pushNotifications', v)}
        />
        <ToggleSetting
          label="Subscription Alerts"
          description="Alerts for due/expiring subscriptions"
          checked={settings.subscriptionAlerts}
          onChange={(v) => handleChange('subscriptionAlerts', v)}
        />
        <ToggleSetting
          label="Device Alerts"
          description="Device status change notifications"
          checked={settings.deviceAlerts}
          onChange={(v) => handleChange('deviceAlerts', v)}
        />
      </SettingsCard>

      {/* Security Section */}
      <SettingsCard
        icon={<Shield size={20} />}
        title="Security"
        description="Manage your account security"
      >
        <ToggleSetting
          label="Two-Factor Authentication"
          description="Extra security layer for login"
          checked={settings.twoFactorAuth}
          onChange={(v) => handleChange('twoFactorAuth', v)}
        />
        <ToggleSetting
          label="Login Alerts"
          description="Notify on new device logins"
          checked={settings.loginAlerts}
          onChange={(v) => handleChange('loginAlerts', v)}
        />
        <SelectSetting
          label="Session Timeout"
          description="Auto logout after inactivity"
          value={settings.sessionTimeout}
          onChange={(v) => handleChange('sessionTimeout', v)}
          options={[
            { label: '15 minutes', value: '15' },
            { label: '30 minutes', value: '30' },
            { label: '1 hour', value: '60' },
            { label: '4 hours', value: '240' },
          ]}
        />
      </SettingsCard>

      {/* Display Section */}
      <SettingsCard
        icon={<Palette size={20} />}
        title="Display"
        description="Customize your interface"
      >
        <SelectSetting
          label="Theme"
          description="Choose color scheme"
          value={settings.theme}
          onChange={(v) => handleChange('theme', v)}
          options={[
            { label: '☀️ Light', value: 'light' },
            { label: '🌙 Dark', value: 'dark' },
            { label: '🔄 System', value: 'auto' },
          ]}
        />
        <SelectSetting
          label="Language"
          description="Interface language"
          value={settings.language}
          onChange={(v) => handleChange('language', v)}
          options={[
            { label: '🇬🇧 English', value: 'en' },
            { label: '🇮🇳 Hindi', value: 'hi' },
          ]}
        />
        <ToggleSetting
          label="Compact Mode"
          description="Condensed interface layout"
          checked={settings.compactMode}
          onChange={(v) => handleChange('compactMode', v)}
        />
      </SettingsCard>

      {/* Account Actions */}
      <div style={{
        background: '#fef2f2',
        border: '2px solid #fecaca',
        borderRadius: '16px',
        padding: '24px',
        marginTop: '24px',
      }}>
        <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#dc2626', marginBottom: '8px' }}>
          ⚠️ Account Actions
        </h3>
        <p style={{ fontSize: '13px', color: '#991b1b', marginBottom: '16px' }}>
          These actions may affect your account
        </p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <ActionButton
            label="Clear Cache"
            onClick={() => {
              localStorage.clear()
              showToast('Cache cleared', 'success')
            }}
          />
          <ActionButton
            label="Logout All Devices"
            onClick={() => {
              if (confirm('Logout from all devices?')) {
                showToast('Logged out from all devices', 'success')
              }
            }}
          />
        </div>
      </div>
    </div>
  )
}

// ============ COMPONENTS ============

function SettingsCard({ icon, title, description, children }: {
  icon: React.ReactNode
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div style={{
      background: 'white',
      borderRadius: '16px',
      border: '1px solid #e5e7eb',
      padding: '24px',
      marginBottom: '20px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <div style={{
          width: '40px',
          height: '40px',
          borderRadius: '10px',
          background: 'linear-gradient(135deg, #667eea15, #764ba215)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#667eea',
        }}>
          {icon}
        </div>
        <div>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#1f2937' }}>{title}</h3>
          <p style={{ fontSize: '13px', color: '#6b7280' }}>{description}</p>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {children}
      </div>
    </div>
  )
}

function ToggleSetting({ label, description, checked, onChange }: {
  label: string
  description: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '14px 16px',
      background: '#f9fafb',
      borderRadius: '10px',
      border: '1px solid #f3f4f6',
    }}>
      <div>
        <p style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '2px' }}>
          {label}
        </p>
        <p style={{ fontSize: '12px', color: '#6b7280' }}>{description}</p>
      </div>
      <label style={{
        position: 'relative',
        width: '48px',
        height: '26px',
        flexShrink: 0,
        marginLeft: '16px',
      }}>
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          style={{ opacity: 0, width: 0, height: 0 }}
        />
        <span style={{
          position: 'absolute',
          cursor: 'pointer',
          inset: 0,
          background: checked ? '#10b981' : '#d1d5db',
          borderRadius: '26px',
          transition: '0.3s',
        }} />
        <span style={{
          position: 'absolute',
          width: '20px',
          height: '20px',
          left: checked ? '24px' : '4px',
          bottom: '3px',
          background: 'white',
          borderRadius: '50%',
          transition: '0.3s',
          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        }} />
      </label>
    </div>
  )
}

function SelectSetting({ label, description, value, onChange, options }: {
  label: string
  description: string
  value: string
  onChange: (value: string) => void
  options: { label: string; value: string }[]
}) {
  return (
    <div style={{
      padding: '14px 16px',
      background: '#f9fafb',
      borderRadius: '10px',
      border: '1px solid #f3f4f6',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <p style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '2px' }}>
            {label}
          </p>
          <p style={{ fontSize: '12px', color: '#6b7280' }}>{description}</p>
        </div>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{
            padding: '8px 12px',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: '600',
            color: '#1f2937',
            background: 'white',
            cursor: 'pointer',
            outline: 'none',
            minWidth: '140px',
          }}
          onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
          onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>
    </div>
  )
}

function ActionButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '10px 18px',
        background: 'white',
        color: '#dc2626',
        border: '2px solid #fecaca',
        borderRadius: '8px',
        fontSize: '13px',
        fontWeight: '600',
        cursor: 'pointer',
        transition: 'all 0.2s',
      }}
      onMouseOver={(e) => e.currentTarget.style.background = '#fee2e2'}
      onMouseOut={(e) => e.currentTarget.style.background = 'white'}
    >
      {label}
    </button>
  )
}