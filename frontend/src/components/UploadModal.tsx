import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, Loader2, X } from 'lucide-react';
import { apiClient } from '../api/client';

export const UploadModal = ({ onClose, onUploadSuccess }: { onClose: () => void, onUploadSuccess: () => void }) => {
  const [isUploading, setIsUploading] = useState(false);

  const onDrop = useCallback(async (acceptedFiles: File[], fileRejections: any[]) => {
    if (fileRejections.length > 0) {
      alert("Frontend blocked the file! Reason: " + fileRejections[0].errors[0].message);
      return;
    }
    if (acceptedFiles.length === 0) return;
    const formData = new FormData();
    formData.append('file', acceptedFiles[0]);
    setIsUploading(true);

    try {
      const response = await apiClient.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (response.data && response.data.length === 0) {
        alert("The AI successfully read your file, but couldn't find any financial transactions inside it! Make sure it looks like a real receipt or bill.");
      }
      onUploadSuccess();
    } catch (err: any) {
      const msg = err.response?.data?.detail || "Error uploading file.";
      alert("Upload Failed: " + msg);
    } finally {
      setIsUploading(false);
    }
  }, [onUploadSuccess]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop, accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'], 'application/pdf': ['.pdf'], 'application/x-pdf': ['.pdf'] }, multiple: false
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[#2a2a2a] w-full max-w-md rounded-2xl border border-[#3f3f46] shadow-2xl relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
          <X className="w-5 h-5" />
        </button>
        <div className="p-6">
          <h2 className="text-xl font-semibold text-white mb-6">Upload Receipt</h2>
          <div 
            {...getRootProps()} 
            className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-200
              ${isDragActive ? 'border-indigo-500 bg-indigo-500/10' : 'border-[#3f3f46] bg-[#1c1c1c] hover:border-indigo-400/50'}
            `}
          >
            <input {...getInputProps()} />
            {isUploading ? (
              <div className="flex flex-col items-center text-indigo-400">
                <Loader2 className="w-10 h-10 animate-spin mb-3" />
                <p className="font-medium text-sm">Processing with AI...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center text-gray-400">
                <UploadCloud className="w-10 h-10 text-indigo-400 mb-3" />
                <p className="font-medium text-gray-300 text-sm">Drag & drop image here</p>
                <p className="text-xs text-gray-500 mt-2">Supports JPG, PNG, WEBP, PDF</p>
                <button className="mt-6 px-5 py-2 bg-[#3f3f46] hover:bg-[#4f4f56] text-white rounded-lg font-medium transition-colors text-xs">
                  Browse Files
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
