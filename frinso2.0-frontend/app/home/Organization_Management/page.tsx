'use client'

import { useEffect, useState } from 'react'
import { Pencil, Trash2, X, CheckCircle } from 'lucide-react'

interface Organization {
  id: number
  name: string
  domain: string
  siteCount: number
  activeDevices: number
  totalDevices: number
  status: string
  templateId?: number | null
}

interface Template {
  id: number
  templateName: string
}

type DomainType = 'default' | 'frinso' | 'custom'

export default function OrganizationPage() {
  const [data, setData] = useState<Organization[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null)
  const [showDelete, setShowDelete] = useState<Organization | null>(null)
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null)

  // pagination
  const [page, setPage] = useState(1)
  const pageSize = 10

  // domain logic
  const [domainType, setDomainType] = useState<DomainType>('default')
  const [domainName, setDomainName] = useState('')

  /* ================= ALERT ================= */
  const showAlert = (type: 'success' | 'error', message: string) => {
    setAlert({ type, message })
    setTimeout(() => setAlert(null), 3000)
  }

  /* ================= FETCH TEMPLATES ================= */
  const fetchTemplates = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/templates', {
        credentials: 'include'  // ✅ ADDED
      })
      const data = await res.json()

      const list = Array.isArray(data) ? data : data.templates ?? []

      setTemplates(
        list.map((t: any) => ({
          id: t.id,
          templateName: t.name || t.templateName,
        }))
      )
    } catch (err) {
      console.error('Failed to fetch templates', err)
    }
  }

  /* ================= FETCH ORGANIZATIONS ================= */
  const fetchOrganizations = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/organizations', {
        cache: 'no-store',
        credentials: 'include'  // ✅ ADDED
      })
      const json = await res.json()
      setData(json.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTemplates()
    fetchOrganizations()
  }, [])

  /* ================= SUBMIT ================= */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)

    let finalDomain = 'frinso.io' // default value

    if (domainType === 'frinso') {
      finalDomain = `${domainName}.frinso.io`
    } else if (domainType === 'custom') {
      finalDomain = domainName
    }

    form.append('domainType', domainType)
    form.append('domain', finalDomain)

    // Add template ID if selected
    if (selectedTemplateId) {
      form.append('templateId', selectedTemplateId.toString())
    }

    const url = editingOrg
      ? `http://localhost:3000/api/organizations/${editingOrg.id}`
      : 'http://localhost:3000/api/organizations'

    const method = editingOrg ? 'PUT' : 'POST'

    try {
      await fetch(url, { 
        method, 
        body: form,
        credentials: 'include'  // ✅ ADDED
      })

      if (editingOrg) {
        showAlert('success', 'Organization edited successfully! 🎉')
      } else {
        showAlert('success', 'Organization created successfully! 🎉')
      }

      setOpen(false)
      setEditingOrg(null)
      setDomainName('')
      setDomainType('default')
      setSelectedTemplateId(null)
      fetchOrganizations()
    } catch (err) {
      showAlert('error', 'Something went wrong!')
    }
  }

  /* ================= DELETE HANDLER ================= */
  const handleDelete = async () => {
    if (!showDelete) return
    
    try {
      await fetch(
        `http://localhost:3000/api/organizations/${showDelete.id}`,
        { 
          method: 'DELETE',
          credentials: 'include'  // ✅ ADDED
        }
      )
      showAlert('success', 'Organization deleted successfully!')
      setShowDelete(null)
      fetchOrganizations()
    } catch (err) {
      showAlert('error', 'Failed to delete organization!')
    }
  }

  const filtered = data.filter((org) =>
    org.name.toLowerCase().includes(search.toLowerCase())
  )

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div className="bg-white rounded-xl border shadow-sm p-6">
      {/* ================= INLINE STYLES FOR ANIMATIONS ================= */}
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

        @keyframes slideInUp {
          from {
            transform: translateY(20px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        .animate-slideInRight {
          animation: slideInRight 0.3s ease-out;
        }

        .animate-slideInUp {
          animation: slideInUp 0.3s ease-out;
        }
      `}</style>

      {/* ================= ALERT ================= */}
      {alert && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-6 py-4 rounded-lg shadow-lg animate-slideInRight ${
            alert.type === 'success' ? 'bg-green-500' : 'bg-red-500'
          } text-white`}
        >
          <CheckCircle size={20} />
          <span className="font-medium">{alert.message}</span>
          <button onClick={() => setAlert(null)} className="ml-2">
            <X size={18} />
          </button>
        </div>
      )}

      {/* ================= HEADER ================= */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Organizations</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your organizations</p>
        </div>

        <div className="flex gap-3">
          <input
            placeholder="Search organizations..."
            className="border border-gray-300 rounded-lg px-4 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <button
            onClick={() =>
              window.open('http://localhost:3000/api/organizations/export')
            }
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <span>⬇</span> Export
          </button>

          <button
            onClick={() => {
              setEditingOrg(null)
              setDomainName('')
              setDomainType('default')
              setSelectedTemplateId(null)
              setOpen(true)
            }}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <span>+</span> Add New
          </button>
        </div>
      </div>

      {/* ================= MODAL ================= */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <form
            onSubmit={handleSubmit}
            className="bg-white w-full max-w-3xl rounded-xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto animate-slideInUp"
          >
            {/* Header */}
            <div className="flex justify-between items-center border-b pb-4 mb-6">
              <h2 className="text-xl font-bold text-gray-800">
                {editingOrg ? 'Edit Organization' : 'Add New Organization'}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-gray-400 hover:text-red-500 transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <Input
                name="name"
                placeholder="Organization Name"
                defaultValue={editingOrg?.name}
                required
              />
              <Input
                name="email"
                type="email"
                placeholder="Enter Email"
                required
              />
              <Input name="contactNumber" placeholder="Contact Number" required />
            </div>

            {/* Domain Type */}
            <div className="mb-6">
              <label className="text-sm font-medium text-gray-700 block mb-3">
                Domain Type
              </label>
              <div className="flex gap-6">
                <Radio
                  label="Default (frinso.io)"
                  checked={domainType === 'default'}
                  onChange={() => {
                    setDomainType('default')
                    setDomainName('')
                  }}
                />
                <Radio
                  label="Sub-domain (.frinso.io)"
                  checked={domainType === 'frinso'}
                  onChange={() => setDomainType('frinso')}
                />
                <Radio
                  label="Custom Domain"
                  checked={domainType === 'custom'}
                  onChange={() => setDomainType('custom')}
                />
              </div>
            </div>

            {/* Domain Input */}
            {domainType !== 'default' && (
              <div className="mb-6">
                <label className="text-sm font-medium text-gray-700 block mb-2">
                  Domain Name *
                </label>

                <div className="flex">
                  <input
                    value={domainName}
                    onChange={(e) => setDomainName(e.target.value)}
                    placeholder={
                      domainType === 'frinso'
                        ? 'your-organization'
                        : 'yourdomain.com'
                    }
                    required
                    className="flex-1 border border-gray-300 rounded-l-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />

                  {domainType === 'frinso' && (
                    <span className="px-4 py-2 border border-l-0 border-gray-300 rounded-r-lg bg-gray-50 text-sm text-gray-600">
                      .frinso.io
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Show domain preview for default */}
            {domainType === 'default' && (
              <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">
                  <span className="font-semibold">Domain:</span> frinso.io
                </p>
              </div>
            )}

            {/* Branding */}
            {domainType !== 'default' && (
              <div className="mb-6">
                <label className="text-sm font-medium text-gray-700 block mb-3">
                  Branding Assets
                </label>
                <div className="grid grid-cols-3 gap-4">
                  <UploadBox label="App Logo" name="appLogo" />
                  <UploadBox label="Favicon" name="favicon" />
                  <UploadBox label="BG Image" name="bgImage" />
                </div>
              </div>
            )}

            {/* Assigned Template */}
            <div className="mb-6">
              <label className="text-sm font-medium text-gray-700 block mb-2">
                Assign Template
              </label>
              <select
                value={selectedTemplateId || ''}
                onChange={(e) => setSelectedTemplateId(e.target.value ? Number(e.target.value) : null)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Template (Optional)</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.templateName}
                  </option>
                ))}
              </select>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-6 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
              >
                {editingOrg ? 'Update' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================= TABLE ================= */}
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  S.NO
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Organization Name
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Domain Name
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Site Count
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Devices
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {paginated.length > 0 ? (
                paginated.map((org, i) => (
                  <tr
                    key={org.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {(page - 1) * pageSize + i + 1}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {org.name}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {org.domain}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {org.siteCount}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <span className="font-medium text-green-600">
                        {org.activeDevices}
                      </span>
                      <span className="text-gray-400"> / </span>
                      <span>{org.totalDevices}</span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        {org.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2">
                        <button
                          className="p-2 hover:bg-blue-50 border border-gray-300 rounded-lg transition-colors"
                          onClick={() => {
                            setEditingOrg(org)

                            // Check domain type
                            if (org.domain === 'frinso.io') {
                              setDomainType('default')
                              setDomainName('')
                            } else if (org.domain.includes('.frinso.io')) {
                              setDomainType('frinso')
                              setDomainName(org.domain.replace('.frinso.io', ''))
                            } else {
                              setDomainType('custom')
                              setDomainName(org.domain)
                            }

                            // Set selected template
                            setSelectedTemplateId(org.templateId || null)

                            setOpen(true)
                          }}
                        >
                          <Pencil size={16} className="text-blue-600" />
                        </button>

                        <button
                          className="p-2 hover:bg-red-50 border border-gray-300 rounded-lg transition-colors"
                          onClick={() => setShowDelete(org)}
                        >
                          <Trash2 size={16} className="text-red-600" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center text-gray-500"
                  >
                    <div className="flex flex-col items-center">
                      <span className="text-4xl mb-2">📋</span>
                      <p className="text-lg font-medium">No organizations found</p>
                      <p className="text-sm">Try adjusting your search</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filtered.length > 0 && (
          <div className="bg-gray-50 px-6 py-4 flex items-center justify-between border-t border-gray-200">
            <div className="text-sm text-gray-600">
              Showing {(page - 1) * pageSize + 1} to{' '}
              {Math.min(page * pageSize, filtered.length)} of {filtered.length}{' '}
              organizations
            </div>

            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white transition-colors"
              >
                ← Previous
              </button>

              <button
                disabled={page * pageSize >= filtered.length}
                onClick={() => setPage(page + 1)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white transition-colors"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ================= DELETE MODAL ================= */}
      {showDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl p-6 w-96 shadow-2xl animate-slideInUp">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <Trash2 size={24} className="text-red-600" />
              </div>
              <div>
                <p className="text-lg font-semibold text-gray-800">
                  Delete Organization?
                </p>
                <p className="text-sm text-gray-500">
                  This action cannot be undone
                </p>
              </div>
            </div>

            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to delete{' '}
              <span className="font-semibold">{showDelete.name}</span>? All data
              will be permanently removed.
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDelete(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ================= REUSABLE COMPONENTS ================= */

const inputClass =
  'border border-gray-300 rounded-lg px-4 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all'

function Input(props: any) {
  return <input {...props} className={inputClass} />
}

function Radio({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: () => void
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer group">
      <input
        type="radio"
        checked={checked}
        onChange={onChange}
        className="w-4 h-4 text-blue-600 cursor-pointer"
      />
      <span className="text-sm text-gray-700 group-hover:text-gray-900">
        {label}
      </span>
    </label>
  )
}

function UploadBox({ label, name }: { label: string; name: string }) {
  return (
    <label className="border-2 border-dashed border-gray-300 hover:border-blue-400 rounded-lg p-6 flex flex-col items-center cursor-pointer transition-all hover:bg-blue-50 group">
      <input type="file" name={name} className="hidden" />
      <span className="text-3xl mb-2 group-hover:scale-110 transition-transform">
        🖼
      </span>
      <span className="text-sm font-medium text-gray-600 group-hover:text-blue-600">
        {label}
      </span>
      <span className="text-xs text-gray-400 mt-1">Click to upload</span>
    </label>
  )
}