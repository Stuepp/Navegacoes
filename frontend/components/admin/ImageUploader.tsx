'use client';

import React, { useRef, useState } from 'react';
import { resolveMediaUrl, uploadImage } from '@/services/api';

interface ImageUploaderProps {
  label?: string;
  value?: string | null;
  onChange: (url: string) => void;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export default function ImageUploader({
  label = 'Image / Portrait',
  value,
  onChange,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = async (file: File) => {
    setError(null);
    if (!ALLOWED_MIME.has(file.type)) {
      setError('Unsupported format. Use PNG, JPEG, or WEBP.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Image exceeds the 5 MB size limit.');
      return;
    }

    setIsUploading(true);
    try {
      const res = await uploadImage(file);
      onChange(res.url);
    } catch (err) {
      // Offline / network fallback: store inline DataURL if server is unreachable
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('unauthorized')) {
        setError(msg);
      } else {
        try {
          const dataUrl = await readFileAsDataUrl(file);
          onChange(dataUrl);
        } catch {
          setError(msg || 'Failed to upload image.');
        }
      }
    } finally {
      setIsUploading(false);
    }
  };

  const resolvedPreview = resolveMediaUrl(value);

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-gray-300">{label}</label>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) void handleFile(dropped);
        }}
        className={`flex flex-col sm:flex-row items-center gap-3 p-3 rounded-lg border border-dashed transition ${
          isDragging
            ? 'border-amber-400 bg-amber-500/10'
            : 'border-slate-700 bg-slate-950/70'
        }`}
      >
        <div className="w-16 h-16 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
          {resolvedPreview ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={resolvedPreview}
              alt="Preview"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-xl text-slate-600">🖼️</span>
          )}
        </div>

        <div className="flex-1 w-full space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={isUploading}
              onClick={() => inputRef.current?.click()}
              className="px-3 py-1.5 rounded-md bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/40 text-amber-200 text-xs font-medium transition disabled:opacity-50"
            >
              {isUploading ? 'Uploading...' : 'Upload Image (PNG/JPG/WEBP)'}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-gray-300 text-xs transition"
              >
                Remove
              </button>
            )}
          </div>

          <input
            type="text"
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Or paste external image URL (https://...)"
            className="w-full bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
