import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, Loader2 } from 'lucide-react';
import { apiClient } from '../api/client';

export const UploadSection = ({ onUploadSuccess }: { onUploadSuccess: () => void }) => {
  const [isUploading, setIsUploading] = useState(false);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    const formData = new FormData();
    formData.append('file', acceptedFiles[0]);
    setIsUploading(true);

    try {
      await apiClient.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onUploadSuccess();
    } catch (err) {
      alert("Error uploading file.");
    } finally {
      setIsUploading(false);
    }
  }, [onUploadSuccess]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop, accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'] }, multiple: false
  });

  return (
    <div 
      {...getRootProps()} 
      className={`relative overflow-hidden rounded-2xl border transition-all duration-200 cursor-pointer
        ${isDragActive ? 'border-emerald-500 bg-emerald-500/10' : 'border-zinc-800 bg-zinc-900/80 hover:border-emerald-500/50 hover:bg-zinc-900'}
      `}
    >
      <input {...getInputProps()} />
      <div className="flex items-center justify-between p-5 px-6">
        <div className="flex items-center space-x-4">
          <div className={`p-3 rounded-xl transition-colors ${isUploading ? 'bg-emerald-500/20' : 'bg-zinc-800'}`}>
            {isUploading ? <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" /> : <UploadCloud className="w-6 h-6 text-emerald-400" />}
          </div>
          <div>
            <h3 className="text-zinc-100 font-semibold">{isUploading ? 'Processing Receipt...' : 'Upload Statement or Receipt'}</h3>
            <p className="text-sm text-zinc-500">Drag & drop or click to browse (JPG, PNG, PDF)</p>
          </div>
        </div>
        {!isUploading && (
          <div className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium rounded-lg border border-zinc-700 transition-colors hidden sm:block">
            Browse Files
          </div>
        )}
      </div>
    </div>
  );
};
