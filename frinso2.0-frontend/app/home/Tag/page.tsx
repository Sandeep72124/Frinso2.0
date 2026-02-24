// pages/tags/page.tsx
"use client";

import { useState, useEffect } from "react";
import { FiEdit, FiTrash2, FiDownload, FiPlus, FiX, FiChevronLeft, FiChevronRight, FiCheckCircle, FiAlertCircle, FiAlertTriangle } from "react-icons/fi";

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

export default function TagsPage() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [filteredTags, setFilteredTags] = useState<Tag[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentTag, setCurrentTag] = useState<Tag | null>(null);
  const [loading, setLoading] = useState(false);

  // Toast state
  const [toast, setToast] = useState<ToastState>({
    show: false,
    message: '',
    type: 'success',
  });

  // Delete confirmation state
  const [deleteConfirm, setDeleteConfirm] = useState<{
    show: boolean;
    tagId: number | null;
    tagName: string;
  }>({
    show: false,
    tagId: null,
    tagName: '',
  });

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Form states
  const [formData, setFormData] = useState({
    tagName: "",
    unit: "",
    scalingFactor: "",
    sensorAlias: "",
  });

  // Show toast function
  const showToast = (message: string, type: 'success' | 'error' | 'warning') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: '', type: 'success' });
    }, 3000);
  };

  // Fetch tags on component mount
  useEffect(() => {
    fetchTags();
  }, []);

  // Filter tags based on search query
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredTags(tags);
    } else {
      const filtered = tags.filter(
        (tag) =>
          tag.tagName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          tag.unit.toLowerCase().includes(searchQuery.toLowerCase()) ||
          tag.sensorAlias.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredTags(filtered);
    }
    setCurrentPage(1);
  }, [searchQuery, tags]);

  const fetchTags = async () => {
    try {
      setLoading(true);
      const response = await fetch("http://localhost:3000/api/tags",{credentials: 'include'});
      const data = await response.json();
      setTags(data);
      setFilteredTags(data);
    } catch (error) {
      console.error("Error fetching tags:", error);
      showToast("Failed to fetch tags", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setIsEditMode(false);
    setCurrentTag(null);
    setFormData({
      tagName: "",
      unit: "",
      scalingFactor: "",
      sensorAlias: "",
    });
    setIsModalOpen(true);
  };

  const handleEdit = (tag: Tag) => {
    setIsEditMode(true);
    setCurrentTag(tag);
    setFormData({
      tagName: tag.tagName,
      unit: tag.unit,
      scalingFactor: tag.scalingFactor.toString(),
      sensorAlias: tag.sensorAlias,
    });
    setIsModalOpen(true);
  };

  const handleDeleteClick = (tag: Tag) => {
    setDeleteConfirm({
      show: true,
      tagId: tag.id,
      tagName: tag.tagName,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm.tagId) return;

    try {
      const response = await fetch(`http://localhost:3000/api/tags/${deleteConfirm.tagId}`, {
        method: "DELETE",
        credentials: 'include'
      });

      if (response.ok) {
        showToast("Tag deleted successfully!", "success");
        fetchTags();
      } else {
        const error = await response.json();
        showToast(error.message || "Failed to delete tag", "error");
      }
    } catch (error) {
      console.error("Error deleting tag:", error);
      showToast("Failed to delete tag", "error");
    } finally {
      setDeleteConfirm({ show: false, tagId: null, tagName: '' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      tagName: formData.tagName,
      unit: formData.unit,
      scalingFactor: parseFloat(formData.scalingFactor),
      sensorAlias: formData.sensorAlias,
    };

    try {
      const url = isEditMode ? `http://localhost:3000/api/tags/${currentTag?.id}` : "http://localhost:3000/api/tags";
      const method = isEditMode ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        credentials: 'include',
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        setIsModalOpen(false);
        fetchTags();
        setFormData({
          tagName: "",
          unit: "",
          scalingFactor: "",
          sensorAlias: "",
        });
        
        if (isEditMode) {
          showToast("Tag updated successfully!", "success");
        } else {
          showToast("Tag created successfully!", "success");
        }
      } else {
        const error = await response.json();
        showToast(error.message || "Operation failed", "error");
      }
    } catch (error) {
      console.error("Error saving tag:", error);
      showToast("Failed to save tag", "error");
    }
  };

  const handleExport = () => {
    const csvContent = [
      ["S.NO", "TAG NAME", "UNIT", "SCALING FACTOR", "Sensor Alias"],
      ...filteredTags.map((tag, index) => [
        index + 1,
        tag.tagName,
        tag.unit,
        tag.scalingFactor,
        tag.sensorAlias,
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tags.csv";
    a.click();
    
    showToast("Data exported successfully!", "success");
  };

  // Pagination calculations
  const totalPages = Math.ceil(filteredTags.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentTags = filteredTags.slice(startIndex, endIndex);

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
      

        {/* Search and Action Buttons */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6 border border-gray-200">
          <div className="flex justify-between items-center">
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                placeholder="Search tags..."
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
                    TAG NAME
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                    UNIT
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                    SCALING FACTOR
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                    Sensor Alias
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                    ACTION
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                        <p className="text-lg">Loading...</p>
                      </div>
                    </td>
                  </tr>
                ) : currentTags.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center">
                        <svg
                          className="w-16 h-16 text-gray-300 mb-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                          />
                        </svg>
                        <p className="text-lg font-medium">No tags found</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  currentTags.map((tag, index) => (
                    <tr
                      key={tag.id}
                      className="hover:bg-blue-50 transition-colors duration-150"
                    >
                      <td className="px-6 py-4 text-sm text-gray-700 font-medium">
                        {startIndex + index + 1}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-800 font-medium">
                        {tag.tagName}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">{tag.unit}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {tag.scalingFactor}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {tag.sensorAlias}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(tag)}
                            className="p-2.5 text-blue-600 hover:bg-blue-100 rounded-lg transition-all transform hover:scale-110"
                            title="Edit"
                          >
                            <FiEdit size={18} />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(tag)}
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
          {!loading && filteredTags.length > 0 && (
            <div className="border-t-2 border-gray-200 px-6 py-5 flex items-center justify-between bg-gray-50">
              <div className="text-sm text-gray-600 font-medium">
                Showing <span className="font-bold text-gray-800">{startIndex + 1}</span> to{" "}
                <span className="font-bold text-gray-800">
                  {Math.min(endIndex, filteredTags.length)}
                </span>{" "}
                of <span className="font-bold text-gray-800">{filteredTags.length}</span> entries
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
            className="absolute inset-0 bg-white/30 backdrop-blur-md"
            onClick={() => setIsModalOpen(false)}
          ></div>

          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 animate-slideUp border-2 border-gray-200">
            <div className="flex justify-between items-center p-6 border-b-2 border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-t-2xl">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                {isEditMode ? "Edit Tag" : "Add New Tag"}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-500 hover:text-gray-700 hover:bg-gray-200 p-2 rounded-full transition-all"
              >
                <FiX size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Tag Name
                  </label>
                  <input
                    type="text"
                    placeholder="Enter tag name"
                    value={formData.tagName}
                    onChange={(e) =>
                      setFormData({ ...formData, tagName: e.target.value })
                    }
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Unit
                  </label>
                  <input
                    type="text"
                    placeholder="Enter unit (e.g., m³)"
                    value={formData.unit}
                    onChange={(e) =>
                      setFormData({ ...formData, unit: e.target.value })
                    }
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Scaling Factor
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Enter scaling factor"
                    value={formData.scalingFactor}
                    onChange={(e) =>
                      setFormData({ ...formData, scalingFactor: e.target.value })
                    }
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Sensor Alias
                  </label>
                  <input
                    type="text"
                    placeholder="Enter sensor alias"
                    value={formData.sensorAlias}
                    onChange={(e) =>
                      setFormData({ ...formData, sensorAlias: e.target.value })
                    }
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    required
                  />
                </div>
              </div>

              <div className="flex gap-4 mt-8">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3.5 rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  {isEditMode ? "Update Tag" : "Create Tag"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 bg-gradient-to-r from-red-500 to-red-600 text-white py-3.5 rounded-xl hover:from-red-600 hover:to-red-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-white/30 backdrop-blur-md"
            onClick={() => setDeleteConfirm({ show: false, tagId: null, tagName: '' })}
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
                onClick={() => setDeleteConfirm({ show: false, tagId: null, tagName: '' })}
                className="text-gray-500 hover:text-gray-700 hover:bg-gray-200 p-2 rounded-full transition-all"
              >
                <FiX size={24} />
              </button>
            </div>

            <div className="p-6">
              <p className="text-gray-700 text-lg mb-2">
                Are you sure you want to delete this tag?
              </p>
              <p className="text-gray-600">
                Tag Name: <span className="font-bold text-red-600">{deleteConfirm.tagName}</span>
              </p>
              <p className="text-sm text-red-600 mt-4 bg-red-50 p-3 rounded-lg border border-red-200">
                ⚠️ This action cannot be undone. The tag will be permanently deleted.
              </p>
            </div>

            <div className="flex gap-3 p-6 pt-0">
              <button
                onClick={() => setDeleteConfirm({ show: false, tagId: null, tagName: '' })}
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
          } text-white px-6 py-4 rounded-lg shadow-2xl flex items-center gap-3 min-w-[300px]`}>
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