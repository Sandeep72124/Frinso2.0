'use client'

import { useState, useEffect } from 'react'
import { User, Mail, Phone, MapPin, Briefcase, Shield, Edit2, Save, X, Camera, Check, AlertCircle } from 'lucide-react'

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
  createdAt: string
  lastLogin?: string
}

interface Toast {
  show: boolean
  message: string
  type: 'success' | 'error' | 'info'
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)
  const [toast, setToast] = useState<Toast>({ show: false, message: '', type: 'success' })
  const [uploadingImage, setUploadingImage] = useState(false)

  // ✅ Fetch current user from localStorage
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        // Get userId from localStorage (saved during login)
        const userId = localStorage.getItem('userId')

        if (!userId) {
          showToast('Please login first', 'error')
          setPageLoading(false)
          return
        }

        // Fetch profile using userId
        const profileRes = await fetch(
          `http://localhost:3000/api/users?action=profile&userId=${userId}`,
          {
            cache: 'no-store',
          }
        )

        const data = await profileRes.json()
        
        if (data.success) {
          setProfile(data.user)
          setEditData(data.user)
        } else {
          showToast('Failed to load profile', 'error')
        }
      } catch (error) {
        console.error('Failed to fetch profile:', error)
        showToast('Failed to load profile', 'error')
      } finally {
        setPageLoading(false)
      }
    }
    
    fetchProfile()
  }, [])

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000)
  }

  const handleEdit = () => {
    setEditData(profile)
    setIsEditing(true)
  }

  const handleCancel = () => {
    setIsEditing(false)
    setEditData(profile)
  }

  const handleSave = async () => {
    if (!editData || !profile) return

    setLoading(true)
    try {
      const userId = localStorage.getItem('userId')
      
      if (!userId) {
        showToast('User session not found', 'error')
        setLoading(false)
        return
      }

      const res = await fetch('http://localhost:3000/api/users', {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'profile',
          userId: Number(userId),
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
        })
      })

      if (!res.ok) {
        throw new Error('Failed to update profile')
      }

      const data = await res.json()
      if (data.success) {
        setProfile(data.user)
        setIsEditing(false)
        showToast('✓ Profile updated successfully!', 'success')
      }
    } catch (error) {
      console.error('Update profile error:', error)
      showToast('✕ Failed to update profile', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image size must be less than 5MB', 'error')
      return
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file', 'error')
      return
    }

    setUploadingImage(true)
    try {
      const reader = new FileReader()
      reader.onload = (event) => {
        if (editData) {
          setEditData({
            ...editData,
            profileImage: event.target?.result as string
          })
          showToast('✓ Image selected (save to apply)', 'info')
        }
      }
      reader.readAsDataURL(file)
    } catch (error) {
      showToast('✕ Failed to upload image', 'error')
    } finally {
      setUploadingImage(false)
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
          <p style={{ color: '#6b7280', fontWeight: '600' }}>Loading profile...</p>
        </div>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    )
  }

  if (!profile || !editData) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '400px' }}>
        <div style={{ textAlign: 'center' }}>
          <AlertCircle size={48} style={{ color: '#ef4444', margin: '0 auto 16px' }} />
          <p style={{ color: '#6b7280', fontWeight: '600' }}>Failed to load profile</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      {/* Toast Notification */}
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
            fontWeight: '600',
            fontSize: '15px'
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
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#1f2937', marginBottom: '10px' }}>
          👤 My Profile
        </h1>
        <p style={{ fontSize: '15px', color: '#6b7280' }}>
          View and manage your personal information
        </p>
      </div>

      {/* Profile Card */}
      <div style={{
        background: 'white',
        borderRadius: '16px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
        overflow: 'hidden',
        marginBottom: '30px'
      }}>
        {/* Cover */}
        <div style={{
          height: '200px',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          position: 'relative'
        }}>
          {/* Profile Image */}
          <div style={{
            position: 'absolute',
            bottom: '-50px',
            left: '40px'
          }}>
            <div style={{
              width: '140px',
              height: '140px',
              borderRadius: '50%',
              border: '5px solid white',
              overflow: 'hidden',
              boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
              position: 'relative',
              background: 'white'
            }}>
              {editData.profileImage ? (
                <img src={editData.profileImage} alt={editData.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{
                  width: '100%',
                  height: '100%',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: '48px',
                  fontWeight: '800'
                }}>
                  {editData.name.charAt(0).toUpperCase()}
                </div>
              )}
              
              {isEditing && (
                <label style={{
                  position: 'absolute',
                  bottom: '0',
                  right: '0',
                  width: '45px',
                  height: '45px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  border: '3px solid white',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                }}>
                  <Camera size={20} style={{ color: 'white' }} />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                    style={{ display: 'none' }}
                  />
                </label>
              )}
            </div>
          </div>

          {/* Edit Button */}
          <button
            onClick={isEditing ? handleCancel : handleEdit}
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              padding: '10px 20px',
              background: 'white',
              color: '#667eea',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
            }}
          >
            {isEditing ? (
              <>
                <X size={16} /> Cancel
              </>
            ) : (
              <>
                <Edit2 size={16} /> Edit Profile
              </>
            )}
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '80px 40px 40px' }}>
          {isEditing ? (
            <EditForm
              data={editData}
              setData={setEditData}
              onSave={handleSave}
              loading={loading}
            />
          ) : (
            <ViewProfile profile={profile} />
          )}
        </div>
      </div>

      {/* Additional Info Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '20px',
        marginTop: '30px'
      }}>
        <InfoCard
          icon={<Briefcase size={24} />}
          title="Designation"
          value={profile.designation || 'Not set'}
          color="#3b82f6"
        />
        <InfoCard
          icon={<Shield size={24} />}
          title="Role"
          value={profile.role}
          color="#8b5cf6"
        />
        <InfoCard
          icon={<User size={24} />}
          title="Department"
          value={profile.department || 'Not set'}
          color="#f59e0b"
        />
        <InfoCard
          icon={<Mail size={24} />}
          title="Account Created"
          value={new Date(profile.createdAt).toLocaleDateString('en-IN')}
          color="#10b981"
        />
      </div>

      {/* Activity */}
      <div style={{
        marginTop: '40px',
        background: 'white',
        borderRadius: '16px',
        padding: '30px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
      }}>
        <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1f2937', marginBottom: '20px' }}>
          📊 Account Activity
        </h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '20px'
        }}>
          <ActivityItem label="Last Login" value={profile.lastLogin ? new Date(profile.lastLogin).toLocaleDateString('en-IN') : 'N/A'} />
          <ActivityItem label="Account Status" value="Active" status="active" />
          <ActivityItem label="User ID" value={`#${profile.id}`} />
          <ActivityItem label="Email Verified" value="Yes" status="active" />
        </div>
      </div>
    </div>
  )
}

function ViewProfile({ profile }: { profile: UserProfile }) {
  return (
    <div>
      <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#1f2937', marginBottom: '10px' }}>
        {profile.name}
      </h2>
      <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '30px' }}>
        {profile.designation || 'No designation'} • {profile.department || 'No department'}
      </p>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '30px'
      }}>
        <div>
          <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#374151', marginBottom: '15px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Contact Information
          </h4>
          <div>
            <InfoRow icon={<Mail size={16} />} label="Email" value={profile.email} />
            <InfoRow icon={<Phone size={16} />} label="Phone" value={profile.phone || 'Not provided'} />
            <InfoRow icon={<MapPin size={16} />} label="Address" value={profile.address || 'Not provided'} />
          </div>
        </div>

        <div>
          <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#374151', marginBottom: '15px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Location
          </h4>
          <div>
            <InfoRow icon={<MapPin size={16} />} label="City" value={profile.city || 'Not provided'} />
            <InfoRow icon={<MapPin size={16} />} label="State" value={profile.state || 'Not provided'} />
            <InfoRow icon={<MapPin size={16} />} label="Country" value={profile.country || 'Not provided'} />
          </div>
        </div>
      </div>
    </div>
  )
}

function EditForm({ data, setData, onSave, loading }: { data: UserProfile; setData: (data: UserProfile) => void; onSave: () => void; loading: boolean }) {
  return (
    <div>
      <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#1f2937', marginBottom: '30px' }}>
        Edit Profile
      </h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '20px',
        marginBottom: '30px'
      }}>
        <FormField
          label="Full Name"
          value={data.name}
          onChange={(value: string) => setData({ ...data, name: value })}
          required
        />
        <FormField
          label="Email"
          value={data.email}
          onChange={(value: string) => setData({ ...data, email: value })}
          type="email"
          required
        />
        <FormField
          label="Phone"
          value={data.phone}
          onChange={(value: string) => setData({ ...data, phone: value })}
        />
        <FormField
          label="Designation"
          value={data.designation}
          onChange={(value: string) => setData({ ...data, designation: value })}
        />
        <FormField
          label="Department"
          value={data.department}
          onChange={(value: string) => setData({ ...data, department: value })}
        />
        <FormField
          label="City"
          value={data.city}
          onChange={(value: string) => setData({ ...data, city: value })}
        />
        <FormField
          label="Address"
          value={data.address}
          onChange={(value: string) => setData({ ...data, address: value })}
          fullWidth={true}
        />
        <FormField
          label="State"
          value={data.state}
          onChange={(value: string) => setData({ ...data, state: value })}
        />
        <FormField
          label="Country"
          value={data.country}
          onChange={(value: string) => setData({ ...data, country: value })}
        />
        <FormField
          label="Zip Code"
          value={data.zipCode}
          onChange={(value: string) => setData({ ...data, zipCode: value })}
        />
      </div>

      {/* Buttons */}
      <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
        <button
          onClick={onSave}
          disabled={loading}
          style={{
            padding: '12px 24px',
            background: loading ? '#9ca3af' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '700',
            cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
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
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

function FormField({ label, value, onChange, type = 'text', fullWidth = false, required = false }: { label: string; value?: string; onChange: (value: string) => void; type?: string; fullWidth?: boolean; required?: boolean }) {
  return (
    <div style={{ gridColumn: fullWidth ? '1 / -1' : 'auto' }}>
      <label style={{
        display: 'block',
        fontSize: '14px',
        fontWeight: '600',
        color: '#374151',
        marginBottom: '8px'
      }}>
        {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
      </label>
      <input
        type={type}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        style={{
          width: '100%',
          padding: '12px 14px',
          border: '2px solid #e5e7eb',
          borderRadius: '8px',
          fontSize: '14px',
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
      />
    </div>
  )
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px', padding: '12px', background: '#f9fafb', borderRadius: '8px' }}>
      <div style={{ color: '#667eea', flexShrink: 0 }}>
        {icon}
      </div>
      <div>
        <p style={{ fontSize: '12px', color: '#6b7280', fontWeight: '600', marginBottom: '2px' }}>
          {label}
        </p>
        <p style={{ fontSize: '14px', color: '#1f2937', fontWeight: '600' }}>
          {value}
        </p>
      </div>
    </div>
  )
}

function InfoCard({ icon, title, value, color }: { icon: React.ReactNode; title: string; value?: string; color: string }) {
  return (
    <div style={{
      background: 'white',
      borderRadius: '12px',
      padding: '24px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
      border: `2px solid ${color}20`
    }}>
      <div style={{
        width: '48px',
        height: '48px',
        borderRadius: '12px',
        background: `${color}15`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: color,
        marginBottom: '12px'
      }}>
        {icon}
      </div>
      <p style={{ fontSize: '13px', color: '#6b7280', fontWeight: '600', marginBottom: '8px' }}>
        {title}
      </p>
      <p style={{ fontSize: '16px', color: '#1f2937', fontWeight: '800' }}>
        {value}
      </p>
    </div>
  )
}

function ActivityItem({ label, value, status }: { label: string; value: string; status?: string }) {
  return (
    <div style={{
      padding: '16px',
      background: '#f9fafb',
      borderRadius: '10px',
      border: '1px solid #e5e7eb'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
        <p style={{ fontSize: '13px', color: '#6b7280', fontWeight: '600' }}>
          {label}
        </p>
        {status && (
          <span style={{
            fontSize: '11px',
            fontWeight: '700',
            padding: '4px 10px',
            borderRadius: '6px',
            background: status === 'active' ? '#ecfdf5' : '#fef3c7',
            color: status === 'active' ? '#047857' : '#b45309'
          }}>
            {status === 'active' ? '● Active' : '● Inactive'}
          </span>
        )}
      </div>
      <p style={{ fontSize: '15px', color: '#1f2937', fontWeight: '700' }}>
        {value}
      </p>
    </div>
  )
}