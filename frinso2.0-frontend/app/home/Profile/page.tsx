'use client'

import { useState, useEffect } from 'react'
import { Mail, Phone, MapPin, Building, Edit2, Save, X, Camera, Shield } from 'lucide-react'

interface UserProfile {
  id: number
  name: string
  email: string
  phone?: string
  address?: string
  city?: string
  state?: string
  country?: string
  zipCode?: string
  role: string
  department?: string
  designation?: string
  profileImage?: string
  organizationId?: number
  vendorId?: number
  createdAt: string
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' as 'success' | 'error' })

  // Fetch profile on mount
  useEffect(() => {
    fetchProfile()
  }, [])

  async function fetchProfile() {
    try {
      // Try API first
      const res = await fetch('http://localhost:3000/api/auth/me', {
        credentials: 'include',
      })
      const data = await res.json()

      if (data.success && data.user) {
        // Fetch full profile
        const profileRes = await fetch(
          `http://localhost:3000/api/users?action=profile&userId=${data.user.id}`,
          { credentials: 'include' }
        )
        const profileData = await profileRes.json()

        if (profileData.success) {
          setProfile(profileData.user)
          setEditData(profileData.user)
          localStorage.setItem('user', JSON.stringify(data.user))
        } else {
          // Use basic user data
          setProfile(data.user)
          setEditData(data.user)
        }
      } else {
        // Fallback to localStorage
        const cached = localStorage.getItem('user')
        if (cached) {
          const user = JSON.parse(cached)
          setProfile(user)
          setEditData(user)
        } else {
          showToast('Please login to view profile', 'error')
        }
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error)
      const cached = localStorage.getItem('user')
      if (cached) {
        const user = JSON.parse(cached)
        setProfile(user)
        setEditData(user)
      }
    } finally {
      setLoading(false)
    }
  }

  function showToast(message: string, type: 'success' | 'error') {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000)
  }

  function handleEdit() {
    setEditData(profile)
    setIsEditing(true)
  }

  function handleCancel() {
    setEditData(profile)
    setIsEditing(false)
  }

  async function handleSave() {
    if (!editData || !profile) return

    setSaving(true)
    try {
      const res = await fetch('http://localhost:3000/api/users', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'profile',
          userId: profile.id,
          name: editData.name,
          email: editData.email,
          phone: editData.phone,
          address: editData.address,
          city: editData.city,
          state: editData.state,
          country: editData.country,
          zipCode: editData.zipCode,
          department: editData.department,
          designation: editData.designation,
          profileImage: editData.profileImage,
        }),
      })

      const data = await res.json()

      if (data.success) {
        setProfile(data.user)
        setIsEditing(false)
        showToast('Profile updated successfully!', 'success')
      } else {
        throw new Error(data.error || 'Failed to update')
      }
    } catch (error) {
      console.error('Update error:', error)
      showToast('Failed to update profile', 'error')
    } finally {
      setSaving(false)
    }
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 2 * 1024 * 1024) {
      showToast('Image must be less than 2MB', 'error')
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      if (editData) {
        setEditData({ ...editData, profileImage: event.target?.result as string })
      }
    }
    reader.readAsDataURL(file)
  }

  function getRoleBadge(role: string) {
    const colors: Record<string, { bg: string; text: string }> = {
      SUPER_ADMIN: { bg: '#7c3aed', text: 'white' },
      ADMIN: { bg: '#7c3aed', text: 'white' },
      SUB_ADMIN: { bg: '#0891b2', text: 'white' },
      ORGANIZATION: { bg: '#2563eb', text: 'white' },
      VENDOR: { bg: '#ea580c', text: 'white' },
      END_USER: { bg: '#16a34a', text: 'white' },
    }
    return colors[role] || { bg: '#6b7280', text: 'white' }
  }

  // Loading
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
          <p style={{ color: '#6b7280', fontWeight: '600' }}>Loading profile...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  // Not logged in
  if (!profile) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>👤</div>
          <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#1f2937', marginBottom: '8px' }}>
            Login Required
          </h2>
          <p style={{ color: '#6b7280', marginBottom: '24px' }}>
            Please login to view your profile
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

  const roleBadge = getRoleBadge(profile.role)

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '24px' }}>
      {/* Toast */}
      {toast.show && (
        <div style={{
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
        }}>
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
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#1f2937', marginBottom: '4px' }}>
          👤 My Profile
        </h1>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>
          Manage your personal information
        </p>
      </div>

      {/* Profile Card */}
      <div style={{
        background: 'white',
        borderRadius: '16px',
        overflow: 'hidden',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        border: '1px solid #e5e7eb',
      }}>
        {/* Header Banner */}
        <div style={{
          height: '140px',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          position: 'relative',
        }}>
          {/* Edit Button */}
          <button
            onClick={isEditing ? handleCancel : handleEdit}
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              padding: '10px 20px',
              background: 'white',
              color: '#667eea',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              fontSize: '14px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            }}
          >
            {isEditing ? <><X size={16} /> Cancel</> : <><Edit2 size={16} /> Edit</>}
          </button>
        </div>

        {/* Profile Content */}
        <div style={{ padding: '0 32px 32px', marginTop: '-60px' }}>
          {/* Avatar */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '20px', marginBottom: '24px' }}>
            <div style={{ position: 'relative' }}>
              <div style={{
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                border: '4px solid white',
                overflow: 'hidden',
                boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                background: 'linear-gradient(135deg, #667eea, #764ba2)',
              }}>
                {(isEditing ? editData?.profileImage : profile.profileImage) ? (
                  <img
                    src={isEditing ? editData?.profileImage : profile.profileImage}
                    alt={profile.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '48px',
                    fontWeight: '700',
                  }}>
                    {profile.name?.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              {isEditing && (
                <label style={{
                  position: 'absolute',
                  bottom: '4px',
                  right: '4px',
                  width: '36px',
                  height: '36px',
                  background: '#667eea',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  border: '3px solid white',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                }}>
                  <Camera size={16} color="white" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    style={{ display: 'none' }}
                  />
                </label>
              )}
            </div>

            <div style={{ flex: 1, paddingBottom: '8px' }}>
              <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#1f2937', marginBottom: '4px' }}>
                {profile.name}
              </h2>
              <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '8px' }}>
                {profile.designation || 'No designation'} {profile.department && `• ${profile.department}`}
              </p>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 12px',
                background: roleBadge.bg,
                color: roleBadge.text,
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: '600',
              }}>
                <Shield size={12} />
                {profile.role.replace(/_/g, ' ')}
              </span>
            </div>
          </div>

          {/* Form / View */}
          {isEditing && editData ? (
            <EditForm
              data={editData}
              setData={setEditData}
              onSave={handleSave}
              saving={saving}
            />
          ) : (
            <ViewProfile profile={profile} />
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginTop: '24px',
      }}>
        <StatCard
          icon="🆔"
          label="User ID"
          value={`#${profile.id}`}
          color="#667eea"
        />
        <StatCard
          icon="📅"
          label="Member Since"
          value={new Date(profile.createdAt).toLocaleDateString('en-IN', {
            month: 'short',
            year: 'numeric',
          })}
          color="#10b981"
        />
        <StatCard
          icon="✅"
          label="Account Status"
          value="Active"
          color="#22c55e"
        />
      </div>
    </div>
  )
}

// ============ VIEW PROFILE ============
function ViewProfile({ profile }: { profile: UserProfile }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
      gap: '24px',
    }}>
      {/* Contact Info */}
      <div>
        <h3 style={{ fontSize: '14px', fontWeight: '700', color: '#374151', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Contact Information
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <InfoRow icon={<Mail size={16} />} label="Email" value={profile.email} />
          <InfoRow icon={<Phone size={16} />} label="Phone" value={profile.phone || 'Not provided'} />
        </div>
      </div>

      {/* Address */}
      <div>
        <h3 style={{ fontSize: '14px', fontWeight: '700', color: '#374151', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Address
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <InfoRow icon={<MapPin size={16} />} label="Address" value={profile.address || 'Not provided'} />
          <InfoRow icon={<Building size={16} />} label="City" value={profile.city || 'Not provided'} />
          <InfoRow icon={<MapPin size={16} />} label="State" value={profile.state || 'Not provided'} />
          <InfoRow icon={<MapPin size={16} />} label="Country" value={profile.country || 'Not provided'} />
        </div>
      </div>
    </div>
  )
}

// ============ EDIT FORM ============
function EditForm({ data, setData, onSave, saving }: {
  data: UserProfile
  setData: (data: UserProfile) => void
  onSave: () => void
  saving: boolean
}) {
  return (
    <div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '16px',
        marginBottom: '24px',
      }}>
        <InputField
          label="Full Name"
          value={data.name}
          onChange={(v) => setData({ ...data, name: v })}
          required
        />
        <InputField
          label="Email"
          value={data.email}
          onChange={(v) => setData({ ...data, email: v })}
          type="email"
          required
        />
        <InputField
          label="Phone"
          value={data.phone || ''}
          onChange={(v) => setData({ ...data, phone: v })}
        />
        <InputField
          label="Designation"
          value={data.designation || ''}
          onChange={(v) => setData({ ...data, designation: v })}
        />
        <InputField
          label="Department"
          value={data.department || ''}
          onChange={(v) => setData({ ...data, department: v })}
        />
        <InputField
          label="City"
          value={data.city || ''}
          onChange={(v) => setData({ ...data, city: v })}
        />
        <InputField
          label="State"
          value={data.state || ''}
          onChange={(v) => setData({ ...data, state: v })}
        />
        <InputField
          label="Country"
          value={data.country || ''}
          onChange={(v) => setData({ ...data, country: v })}
        />
        <InputField
          label="Address"
          value={data.address || ''}
          onChange={(v) => setData({ ...data, address: v })}
          fullWidth
        />
        <InputField
          label="Zip Code"
          value={data.zipCode || ''}
          onChange={(v) => setData({ ...data, zipCode: v })}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          onClick={onSave}
          disabled={saving}
          style={{
            padding: '12px 28px',
            background: saving ? '#9ca3af' : 'linear-gradient(135deg, #667eea, #764ba2)',
            color: 'white',
            border: 'none',
            borderRadius: '10px',
            fontWeight: '600',
            fontSize: '14px',
            cursor: saving ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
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
      </div>
    </div>
  )
}

// ============ COMPONENTS ============
function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      padding: '12px 14px',
      background: '#f9fafb',
      borderRadius: '10px',
      border: '1px solid #f3f4f6',
    }}>
      <div style={{ color: '#667eea', flexShrink: 0 }}>{icon}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '11px', color: '#6b7280', fontWeight: '600', marginBottom: '2px' }}>{label}</p>
        <p style={{
          fontSize: '14px',
          color: '#1f2937',
          fontWeight: '600',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>{value}</p>
      </div>
    </div>
  )
}

function InputField({ label, value, onChange, type = 'text', required = false, fullWidth = false }: {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  required?: boolean
  fullWidth?: boolean
}) {
  return (
    <div style={{ gridColumn: fullWidth ? '1 / -1' : 'auto' }}>
      <label style={{
        display: 'block',
        fontSize: '13px',
        fontWeight: '600',
        color: '#374151',
        marginBottom: '6px',
      }}>
        {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        style={{
          width: '100%',
          padding: '10px 14px',
          border: '2px solid #e5e7eb',
          borderRadius: '8px',
          fontSize: '14px',
          outline: 'none',
          transition: 'border-color 0.2s',
        }}
        onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
        onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
      />
    </div>
  )
}

function StatCard({ icon, label, value, color }: {
  icon: string
  label: string
  value: string
  color: string
}) {
  return (
    <div style={{
      background: 'white',
      borderRadius: '12px',
      padding: '20px',
      border: '1px solid #e5e7eb',
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{
          width: '44px',
          height: '44px',
          borderRadius: '10px',
          background: `${color}15`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '20px',
        }}>
          {icon}
        </div>
        <div>
          <p style={{ fontSize: '12px', color: '#6b7280', fontWeight: '600' }}>{label}</p>
          <p style={{ fontSize: '16px', color: '#1f2937', fontWeight: '700' }}>{value}</p>
        </div>
      </div>
    </div>
  )
}