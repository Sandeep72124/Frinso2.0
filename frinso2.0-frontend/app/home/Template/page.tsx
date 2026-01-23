"use client";

import { useState, useEffect } from "react";
import { FiEdit, FiTrash2, FiDownload, FiPlus, FiX, FiChevronLeft, FiChevronRight, FiCheckCircle, FiAlertCircle, FiAlertTriangle, FiCode } from "react-icons/fi";
import { useRouter } from 'next/navigation'

interface Template {
  id: number;
  templateName: string;
  templateDataFormat: string;
  sensors: TemplateSensor[];
}

interface TemplateSensor {
  id: number;
  templateId: number;
  tagName: string;
  templateName?: string;
}

interface Tag {
  id: number;
  tagName: string;
  unit: string;
  scalingFactor: number;
  sensorAlias: string;
}

interface ToastState {
  show: boolean;
  message: string;
  type: 'success' | 'error' | 'warning';
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [filteredTemplates, setFilteredTemplates] = useState<Template[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentTemplate, setCurrentTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter()

  // Available tags/sensors
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [selectedSensors, setSelectedSensors] = useState<string[]>([]);

  // Toast state
  const [toast, setToast] = useState<ToastState>({
    show: false,
    message: '',
    type: 'success',
  });

  // Delete confirmation state
  const [deleteConfirm, setDeleteConfirm] = useState<{
    show: boolean;
    templateId: number | null;
    templateName: string;
  }>({
    show: false,
    templateId: null,
    templateName: '',
  });

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Form states
  const [formData, setFormData] = useState<{
    templateName: string
  }>({
    templateName: '',
  })


  // Show toast function
  const showToast = (message: string, type: 'success' | 'error' | 'warning') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: '', type: 'success' });
    }, 3000);
  };

  // Fetch templates on component mount
  useEffect(() => {
    fetchTemplates();
    fetchTags();
  }, []);

  // Filter templates based on search query
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredTemplates(templates);
    } else {
      const filtered = templates.filter(
        (template) =>
          template.templateName.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredTemplates(filtered);
    }
    setCurrentPage(1);
  }, [searchQuery, templates]);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await fetch("http://localhost:3000/api/templates");
      
      if (!response.ok) {
        throw new Error('Failed to fetch templates');
      }
      
      const data = await response.json();
      
      const rawTemplates = Array.isArray(data) ? data : (data.templates || []);

      const templatesArray = rawTemplates.map((t: any) => ({
        id: t.id,
        templateName: t.name,
        templateDataFormat: '',
        sensors: t.sensors || [],
      }));

      setTemplates(templatesArray);
      setFilteredTemplates(templatesArray);

    } catch (error) {
      console.error("Error fetching templates:", error);
      showToast("Failed to fetch templates", "error");
      setTemplates([]);
      setFilteredTemplates([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchTags = async () => {
    try {
      const response = await fetch("http://localhost:3000/api/tags");
      
      if (!response.ok) {
        throw new Error('Failed to fetch tags');
      }
      
      const data = await response.json();
      const tagsArray = Array.isArray(data) ? data : (data.tags || []);
      
      setAvailableTags(tagsArray);
    } catch (error) {
      console.error("Error fetching tags:", error);
      showToast("Failed to fetch tags", "error");
      setAvailableTags([]);
    }
  };

  const handleAddNew = () => {
    setIsEditMode(false);
    setCurrentTemplate(null);
    setFormData({
      templateName: "",
    });
    setSelectedSensors([]);
    setIsModalOpen(true);
  };

  const handleEdit = (template: any) => {
    setIsEditMode(true)
    setCurrentTemplate(template)

    setFormData({
      templateName: template?.templateName ?? template?.name ?? '',
    })

    setSelectedSensors(
      Array.isArray(template?.sensors)
        ? template.sensors.map((s: any) => s.tagName)
        : []
    )

    setIsModalOpen(true)
  }


  const handleDeleteClick = (template: Template) => {
    setDeleteConfirm({
      show: true,
      templateId: template.id,
      templateName: template.templateName,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm.templateId) return;

    try {
      const response = await fetch(`http://localhost:3000/api/templates/${deleteConfirm.templateId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        showToast("Template deleted successfully!", "success");
        fetchTemplates();
      } else {
        const error = await response.json();
        showToast(error.message || "Failed to delete template", "error");
      }
    } catch (error) {
      console.error("Error deleting template:", error);
      showToast("Failed to delete template", "error");
    } finally {
      setDeleteConfirm({ show: false, templateId: null, templateName: '' });
    }
  };

  const handleSensorToggle = (tagName: string) => {
    setSelectedSensors(prev => {
      if (prev.includes(tagName)) {
        return prev.filter(s => s !== tagName);
      } else {
        return [...prev, tagName];
      }
    });
  };

  const handleRemoveSensor = (tagName: string) => {
    setSelectedSensors(prev => prev.filter(s => s !== tagName));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.templateName.trim()) {
      showToast("Please enter a template name", "warning");
      return;
    }

    if (selectedSensors.length === 0) {
      showToast("Please select at least one sensor", "warning");
      return;
    }

    const payload = {
      templateName: formData.templateName,
      sensors: selectedSensors,
    };

    try {
      const url = isEditMode 
        ? `http://localhost:3000/api/templates/${currentTemplate?.id}` 
        : "http://localhost:3000/api/templates";
      const method = isEditMode ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const result = await response.json();
        setIsModalOpen(false);
        fetchTemplates();
        setFormData({
          templateName: "",
        });
        setSelectedSensors([]);
        
        if (isEditMode) {
          showToast("Template updated successfully!", "success");
        } else {
          showToast("Template created successfully! Redirecting to format page...", "success");
          // Navigate to format page after creating template
          setTimeout(() => {
            router.push(`/home/Template`);
          }, 1500);
        }
      } else {
        const error = await response.json();
        showToast(error.message || "Operation failed", "error");
      }
    } catch (error) {
      console.error("Error saving template:", error);
      showToast("Failed to save template", "error");
    }
  };

  const handleExport = () => {
    if (filteredTemplates.length === 0) {
      showToast("No data to export", "warning");
      return;
    }

    const csvContent = [
      ["S.NO", "TEMPLATE NAME", "TEMPLATE DATA FORMAT"],
      ...filteredTemplates.map((template, index) => [
        index + 1,
        template.templateName,
        template.templateDataFormat,
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "templates.csv";
    a.click();
    window.URL.revokeObjectURL(url);
    
    showToast("Data exported successfully!", "success");
  };

  // Pagination calculations
  const totalPages = Math.ceil(filteredTemplates.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentTemplates = filteredTemplates.slice(startIndex, endIndex);

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToPage = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Template Management</h1>
          <p className="text-gray-600">Manage your device templates and sensor configurations</p>
        </div>

        {/* Search and Action Buttons */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6 border border-gray-200">
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                placeholder="Search templates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-5 py-3 pl-12 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm"
              />
              <svg
                className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleExport}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                <FiDownload size={18} />
                Export Data
              </button>
              <button
                onClick={handleAddNew}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                <FiPlus size={18} />
                Add New
              </button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                    S.NO
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                    TEMPLATE NAME
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-bold text-gray-700 uppercase tracking-wider">
                    TEMPLATE DATA FORMAT
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-bold text-gray-700 uppercase tracking-wider">
                    ACTION
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                        <p className="text-lg">Loading...</p>
                      </div>
                    </td>
                  </tr>
                ) : currentTemplates.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center">
                        <FiCode className="w-16 h-16 text-gray-300 mb-4" />
                        <p className="text-lg font-medium">No templates found</p>
                        <p className="text-sm text-gray-400 mt-2">
                          {searchQuery ? "Try adjusting your search" : "Click 'Add New' to create your first template"}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  currentTemplates.map((template, index) => (
                    <tr
                      key={template.id}
                      className="hover:bg-blue-50 transition-colors duration-150"
                    >
                      <td className="px-6 py-4 text-sm text-gray-700 font-medium">
                        {startIndex + index + 1}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-800 font-medium">
                        {template.templateName}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => router.push(`/home/Template/${template.id}/format`)}
                          className="p-2 rounded-lg hover:bg-blue-100 transition-all inline-flex items-center justify-center transform hover:scale-110"
                          title="View Template Data Format"
                        >
                          <FiCode className="text-blue-600" size={24} />
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => handleEdit(template)}
                            className="p-2.5 text-blue-600 hover:bg-blue-100 rounded-lg transition-all transform hover:scale-110"
                            title="Edit"
                          >
                            <FiEdit size={18} />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(template)}
                            className="p-2.5 text-red-600 hover:bg-red-100 rounded-lg transition-all transform hover:scale-110"
                            title="Delete"
                          >
                            <FiTrash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && filteredTemplates.length > 0 && (
            <div className="border-t-2 border-gray-200 px-6 py-5 flex items-center justify-between bg-gray-50 flex-wrap gap-4">
              <div className="text-sm text-gray-600 font-medium">
                Showing <span className="font-bold text-gray-800">{startIndex + 1}</span> to{" "}
                <span className="font-bold text-gray-800">
                  {Math.min(endIndex, filteredTemplates.length)}
                </span>{" "}
                of <span className="font-bold text-gray-800">{filteredTemplates.length}</span> entries
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={goToPreviousPage}
                  disabled={currentPage === 1}
                  className="p-2.5 rounded-lg border-2 border-gray-300 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all hover:border-blue-400"
                  title="Previous"
                >
                  <FiChevronLeft size={20} />
                </button>

                <div className="flex gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                    if (
                      page === 1 ||
                      page === totalPages ||
                      (page >= currentPage - 1 && page <= currentPage + 1)
                    ) {
                      return (
                        <button
                          key={page}
                          onClick={() => goToPage(page)}
                          className={`min-w-[40px] px-4 py-2 rounded-lg border-2 transition-all font-medium ${
                            currentPage === page
                              ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white border-blue-600 shadow-md"
                              : "border-gray-300 hover:bg-gray-100 hover:border-blue-400"
                          }`}
                        >
                          {page}
                        </button>
                      );
                    } else if (page === currentPage - 2 || page === currentPage + 2) {
                      return (
                        <span key={page} className="px-2 py-2 text-gray-500">
                          ...
                        </span>
                      );
                    }
                    return null;
                  })}
                </div>

                <button
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages}
                  className="p-2.5 rounded-lg border-2 border-gray-300 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all hover:border-blue-400"
                  title="Next"
                >
                  <FiChevronRight size={20} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={() => setIsModalOpen(false)}
          ></div>

          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl mx-4 animate-slideUp border-2 border-gray-200 max-h-[90vh] overflow-y-auto">
            {/* Template Form Section */}
            <div className="border-b-2 border-gray-200">
              <div className="flex justify-between items-center p-6 bg-gradient-to-r from-blue-50 to-indigo-50">
                <h2 className="text-2xl font-bold text-gray-800">
                  {isEditMode ? 'Edit Template' : 'Add New Template'}
                </h2>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-500 hover:text-gray-700 hover:bg-gray-200 p-2 rounded-full transition-all"
                >
                  <FiX size={24} />
                </button>
              </div>

              <div className="p-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Template Name *
                </label>
                <input
                  type="text"
                  placeholder="Enter template name"
                  value={formData.templateName ?? ''}
                  onChange={(e) =>
                    setFormData({ templateName: e.target.value })
                  }
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  required
                />
              </div>
            </div>

            {/* Sensor Config Section */}
            <div className="p-6 bg-gray-50">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Sensor Configuration</h3>
              
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Select Sensors *
                </label>
                <div className="relative">
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        handleSensorToggle(e.target.value);
                        e.target.value = "";
                      }
                    }}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all appearance-none bg-white cursor-pointer"
                  >
                    <option value="">Choose a sensor...</option>
                    {availableTags.map((tag) => (
                      <option 
                        key={tag.id} 
                        value={tag.tagName}
                        disabled={selectedSensors.includes(tag.tagName)}
                      >
                        {tag.tagName} - {tag.sensorAlias}
                      </option>
                    ))}
                  </select>
                  <FiChevronRight className="absolute right-4 top-1/2 transform -translate-y-1/2 rotate-90 text-gray-400 pointer-events-none" size={20} />
                </div>
              </div>

              {/* Selected Sensors Table */}
              {selectedSensors.length > 0 && (
                <div className="bg-white rounded-xl border-2 border-gray-200 overflow-hidden mt-4">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                        <tr>
                          <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">
                            Template Name
                          </th>
                          <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">
                            Tag Name
                          </th>
                          <th className="px-4 py-3 text-center text-sm font-bold text-gray-700">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {selectedSensors.map((tagName, idx) => {
                          const tag = availableTags.find(t => t.tagName === tagName);
                          return (
                            <tr key={idx} className="hover:bg-blue-50 transition-colors">
                              <td className="px-4 py-3 text-sm text-gray-700">
                                {formData.templateName || '-'}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-700">
                                {tagName}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  onClick={() => handleRemoveSensor(tagName)}
                                  className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-all"
                                  title="Remove"
                                >
                                  <FiTrash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-4 mt-6">
                <button
                  onClick={handleSubmit}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3.5 rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  {isEditMode ? 'Update Template' : 'Create Template'}
                </button>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 bg-gradient-to-r from-gray-400 to-gray-500 text-white py-3.5 rounded-xl hover:from-gray-500 hover:to-gray-600 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={() => setDeleteConfirm({ show: false, templateId: null, templateName: '' })}
          ></div>

          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 animate-slideUp border-2 border-red-200">
            <div className="flex justify-between items-center p-6 border-b-2 border-red-100 bg-gradient-to-r from-red-50 to-orange-50 rounded-t-2xl">
              <div className="flex items-center gap-3">
                <div className="bg-red-100 p-2 rounded-full">
                  <FiAlertTriangle className="text-red-600" size={24} />
                </div>
                <h2 className="text-xl font-bold text-gray-800">Confirm Delete</h2>
              </div>
              <button
                onClick={() => setDeleteConfirm({ show: false, templateId: null, templateName: '' })}
                className="text-gray-500 hover:text-gray-700 hover:bg-gray-200 p-2 rounded-full transition-all"
              >
                <FiX size={24} />
              </button>
            </div>

            <div className="p-6">
              <p className="text-gray-700 text-lg mb-2">
                Are you sure you want to delete this template?
              </p>
              <p className="text-gray-600">
                Template Name: <span className="font-bold text-red-600">{deleteConfirm.templateName}</span>
              </p>
              <p className="text-sm text-red-600 mt-4 bg-red-50 p-3 rounded-lg border border-red-200">
                ⚠️ This action cannot be undone. The template will be permanently deleted.
              </p>
            </div>

            <div className="flex gap-3 p-6 pt-0">
              <button
                onClick={() => setDeleteConfirm({ show: false, templateId: null, templateName: '' })}
                className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl hover:bg-gray-300 transition-all font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="flex-1 bg-gradient-to-r from-red-500 to-red-600 text-white py-3 rounded-xl hover:from-red-600 hover:to-red-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast.show && (
        <div className="fixed top-6 right-6 z-[60] animate-slideInRight">
          <div className={`${
            toast.type === 'success' ? 'bg-gradient-to-r from-green-500 to-green-600' :
            toast.type === 'error' ? 'bg-gradient-to-r from-red-500 to-red-600' :
            'bg-gradient-to-r from-yellow-500 to-yellow-600'
          } text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 min-w-[320px]`}>
            {toast.type === 'success' && <FiCheckCircle size={24} />}
            {toast.type === 'error' && <FiAlertCircle size={24} />}
            {toast.type === 'warning' && <FiAlertTriangle size={24} />}
            <p className="flex-1 font-medium">{toast.message}</p>
            <button
              onClick={() => setToast({ show: false, message: '', type: 'success' })}
              className="hover:bg-white/20 p-1 rounded transition-colors"
            >
              <FiX size={20} />
            </button>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(100%);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }

        .animate-slideInRight {
          animation: slideInRight 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}