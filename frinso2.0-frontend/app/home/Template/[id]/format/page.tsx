"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { FiArrowLeft, FiCopy, FiCheckCircle, FiCode, FiDownload, FiAlertCircle } from "react-icons/fi";

interface TemplateSensor {
  id: number;
  templateId: number;
  tagName: string;
  tag?: {
    tagName: string;
    unit: string;
    scalingFactor: number;
    sensorAlias: string;
  };
}

interface Template {
  id: number;
  name: string;
  sensors: TemplateSensor[];
}

interface ToastState {
  show: boolean;
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function TemplateFormatPage() {
  const params = useParams();
  const router = useRouter();
  const templateId = params?.id;

  const [template, setTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  
  const [toast, setToast] = useState<ToastState>({
    show: false,
    message: '',
    type: 'success',
  });

  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: '', type: 'success' });
    }, 3000);
  };

  useEffect(() => {
    if (templateId) {
      fetchTemplateFormat();
    }
  }, [templateId]);

  const fetchTemplateFormat = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:3000/api/templates/${templateId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch template');
      }
      
      const data = await response.json();
      setTemplate(data);
    } catch (error) {
      console.error("Error fetching template:", error);
      showToast("Failed to fetch template format", "error");
    } finally {
      setLoading(false);
    }
  };

  // Generate JSON format based on sensors
  const generateJsonFormat = () => {
    if (!template || !template.sensors || template.sensors.length === 0) {
      return {};
    }

    const intVal: Record<string, string> = {};
    
    template.sensors.forEach((sensor) => {
      const tagName = sensor.tag?.tagName || sensor.tagName;
      // Set default value based on common patterns
      if (tagName.toLowerCase().includes('error')) {
        intVal[tagName] = "ERROR";
      } else if (tagName.toLowerCase().includes('relay') || tagName.toLowerCase().includes('status')) {
        intVal[tagName] = "off";
      } else if (tagName.toLowerCase().includes('level') || tagName.toLowerCase().includes('percentage')) {
        intVal[tagName] = "0";
      } else if (tagName.toLowerCase().includes('temperature') || tagName.toLowerCase().includes('temp')) {
        intVal[tagName] = "0.00";
      } else if (tagName.toLowerCase().includes('voltage')) {
        intVal[tagName] = "00.0";
      } else if (tagName.toLowerCase().includes('current')) {
        intVal[tagName] = "00.0";
      } else if (tagName.toLowerCase().includes('power')) {
        intVal[tagName] = "0";
      } else if (tagName.toLowerCase().includes('flow')) {
        intVal[tagName] = "0.00";
      } else {
        intVal[tagName] = "0.00";
      }
    });

    return {
      Int_val: intVal,
      RSSI: 0,
      "Time Stamp": "DD/MM/YY,HH:MM:SS",
      "Device Id": "XXXXXXXXXXXX",
      Firm_Ver: "version"
    };
  };

  const jsonFormat = generateJsonFormat();
  const jsonString = JSON.stringify(jsonFormat, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonString);
    setCopied(true);
    showToast("JSON format copied to clipboard!", "success");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${template?.name || 'template'}_format.json`;
    a.click();
    window.URL.revokeObjectURL(url);
    showToast("JSON format downloaded!", "success");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mb-4"></div>
          <p className="text-lg text-gray-700 font-medium">Loading template format...</p>
        </div>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md text-center">
          <FiAlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Template Not Found</h2>
          <p className="text-gray-600 mb-6">The requested template could not be found.</p>
          <button
            onClick={() => router.push('/home/Template')}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all font-semibold shadow-lg"
          >
            Back to Templates
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/home/Template')}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium mb-4 transition-all hover:gap-3"
          >
            <FiArrowLeft size={20} />
            Back to Templates
          </button>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-2">Template Data Format</h1>
              <p className="text-gray-600">Template: <span className="font-semibold text-gray-800">{template.name}</span></p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleCopy}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                {copied ? <FiCheckCircle size={18} /> : <FiCopy size={18} />}
                {copied ? 'Copied!' : 'Copy JSON'}
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl hover:from-purple-600 hover:to-purple-700 transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                <FiDownload size={18} />
                Download
              </button>
            </div>
          </div>
        </div>

        {/* Sensor List Card */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <FiCode className="text-blue-600" />
            Selected Sensors ({template.sensors.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {template.sensors.map((sensor, index) => (
              <div
                key={index}
                className="px-4 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-lg text-sm font-medium text-blue-700"
              >
                {sensor.tag?.tagName || sensor.tagName}
              </div>
            ))}
          </div>
        </div>

        {/* JSON Format Display */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-6 py-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <FiCode size={20} />
              JSON Data Format
            </h2>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-green-500 text-white text-xs font-bold rounded-full">
                READY
              </span>
            </div>
          </div>
          
          <div className="relative">
            <pre className="p-6 bg-gray-900 text-green-400 font-mono text-sm overflow-x-auto max-h-[600px] overflow-y-auto">
              <code>{jsonString}</code>
            </pre>
            
            {/* Copy button overlay */}
            <button
              onClick={handleCopy}
              className="absolute top-4 right-4 p-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-all border border-gray-600"
              title="Copy to clipboard"
            >
              {copied ? <FiCheckCircle size={18} /> : <FiCopy size={18} />}
            </button>
          </div>
        </div>

        {/* Info Card */}
        <div className="mt-6 bg-blue-50 border-2 border-blue-200 rounded-xl p-6">
          <h3 className="text-lg font-bold text-blue-800 mb-3 flex items-center gap-2">
            <FiAlertCircle />
            Usage Instructions
          </h3>
          <ul className="space-y-2 text-blue-700">
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">•</span>
              <span>This JSON format should be used when sending data from IoT devices</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">•</span>
              <span>Replace placeholder values with actual sensor readings</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">•</span>
              <span>Maintain the exact structure and field names for proper data processing</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">•</span>
              <span>Update Time Stamp in format: DD/MM/YY,HH:MM:SS</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">•</span>
              <span>Set Device Id to your unique device identifier</span>
            </li>
          </ul>
        </div>

        {/* Sensor Details Table */}
        <div className="mt-6 bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
          <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
            <h2 className="text-xl font-bold text-gray-800">Sensor Details</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase">S.NO</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase">Tag Name</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase">Sensor Alias</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase">Unit</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase">Scaling Factor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {template.sensors.map((sensor, index) => (
                  <tr key={index} className="hover:bg-blue-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-700 font-medium">{index + 1}</td>
                    <td className="px-6 py-4 text-sm text-gray-800 font-medium">
                      {sensor.tag?.tagName || sensor.tagName}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {sensor.tag?.sensorAlias || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {sensor.tag?.unit || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {sensor.tag?.scalingFactor || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast.show && (
        <div className="fixed top-6 right-6 z-[60] animate-slideInRight">
          <div className={`${
            toast.type === 'success' ? 'bg-gradient-to-r from-green-500 to-green-600' :
            toast.type === 'error' ? 'bg-gradient-to-r from-red-500 to-red-600' :
            'bg-gradient-to-r from-blue-500 to-blue-600'
          } text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 min-w-[320px]`}>
            {toast.type === 'success' && <FiCheckCircle size={24} />}
            {toast.type === 'error' && <FiAlertCircle size={24} />}
            {toast.type === 'info' && <FiCode size={24} />}
            <p className="flex-1 font-medium">{toast.message}</p>
          </div>
        </div>
      )}

      <style jsx global>{`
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

        .animate-slideInRight {
          animation: slideInRight 0.3s ease-out;
        }

        /* Custom scrollbar for code block */
        pre::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }

        pre::-webkit-scrollbar-track {
          background: #1f2937;
          border-radius: 4px;
        }

        pre::-webkit-scrollbar-thumb {
          background: #4b5563;
          border-radius: 4px;
        }

        pre::-webkit-scrollbar-thumb:hover {
          background: #6b7280;
        }
      `}</style>
    </div>
  );
}