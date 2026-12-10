/**
 * Cloudinary Upload Helper
 * Supports environment variables or Admin UI configured credentials stored in localStorage.
 */

import imageCompression from 'browser-image-compression';

const LOCAL_STORAGE_KEY_CLOUD_NAME = 'shan_ps_cloudinary_cloud_name';
const LOCAL_STORAGE_KEY_PRESET = 'shan_ps_cloudinary_upload_preset';
const LOCAL_STORAGE_KEY_FOLDER = 'shan_ps_cloudinary_folder';

export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
  folder: string;
}

export function getCloudinaryConfig(): CloudinaryConfig {
  const envCloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';
  const envPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '';
  const envFolder = import.meta.env.VITE_CLOUDINARY_FOLDER || '';

  const storedCloudName = typeof window !== 'undefined' ? localStorage.getItem(LOCAL_STORAGE_KEY_CLOUD_NAME) || '' : '';
  const storedPreset = typeof window !== 'undefined' ? localStorage.getItem(LOCAL_STORAGE_KEY_PRESET) || '' : '';
  const storedFolder = typeof window !== 'undefined' ? localStorage.getItem(LOCAL_STORAGE_KEY_FOLDER) || '' : '';

  return {
    cloudName: (storedCloudName || envCloudName || 'dhmc9ikzl').trim(),
    uploadPreset: (storedPreset || envPreset).trim(),
    folder: (storedFolder || envFolder || 'ssspsinfo').trim(),
  };
}

export function saveCloudinaryConfig(cloudName: string, uploadPreset: string, folder: string = 'ssspsinfo') {
  if (typeof window !== 'undefined') {
    if (cloudName) {
      localStorage.setItem(LOCAL_STORAGE_KEY_CLOUD_NAME, cloudName.trim());
    } else {
      localStorage.removeItem(LOCAL_STORAGE_KEY_CLOUD_NAME);
    }

    if (uploadPreset) {
      localStorage.setItem(LOCAL_STORAGE_KEY_PRESET, uploadPreset.trim());
    } else {
      localStorage.removeItem(LOCAL_STORAGE_KEY_PRESET);
    }

    if (folder) {
      localStorage.setItem(LOCAL_STORAGE_KEY_FOLDER, folder.trim());
    } else {
      localStorage.removeItem(LOCAL_STORAGE_KEY_FOLDER);
    }
  }
}

export function isCloudinaryConfigured(): boolean {
  const config = getCloudinaryConfig();
  return Boolean(config.cloudName && config.uploadPreset);
}

/**
 * Upload an image file directly to Cloudinary using unsigned upload preset
 */
export async function uploadImageToCloudinary(
  file: File,
  folder?: string
): Promise<string> {
  const config = getCloudinaryConfig();

  if (!config.cloudName || !config.uploadPreset) {
    throw new Error(
      'Cloudinary မသတ်မှတ်ရသေးပါ။ Admin Panel > "အရန်သိမ်း & စနစ်ဆက်တင်" တွင် Cloud Name နှင့် Upload Preset ကို ဦးစွာထည့်သွင်းပေးပါ။'
    );
  }

  // Validate file type and size
  if (!file.type.startsWith('image/')) {
    throw new Error('ကျေးဇူးပြု၍ ဓာတ်ပုံဖိုင် (JPG, PNG, WebP) သာ ရွေးချယ်ပေးပါ');
  }

  // Limit file size to 10MB
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('ဓာတ်ပုံဖိုင် အရွယ်အစားမှာ 10MB ထက် မကျော်လွန်ရပါ');
  }

  const targetFolder = folder || config.folder || 'ssspsinfo';

  // v24.19 (PERF): compress raster photos client-side BEFORE the upload,
  // so the stored original is a bounded ~1 MB / 1920 px image instead of
  // a full-size phone photo that every list tile then downloads in full.
  // Conservative on purpose: the longest side stays 1920 px (plenty for
  // the full-size Gallery lightbox), quality starts at 0.85, and the
  // original mime type is kept (no PNG -> JPEG conversion, so logos with
  // transparency keep working). GIF (animation) and SVG (vector) are
  // never re-encoded. Compression must never break an upload: any
  // failure, or a compressed file no smaller than the original, falls
  // back to the original file untouched. The stored secure_url shape is
  // unchanged — only the bytes behind it are smaller.
  let uploadFile: File = file;
  if (file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp') {
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 1,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
        initialQuality: 0.85,
      });
      if (compressed && compressed.size > 0 && compressed.size < file.size) {
        uploadFile = compressed;
      }
    } catch {
      uploadFile = file;
    }
  }

  const formData = new FormData();
  formData.append('file', uploadFile);
  formData.append('upload_preset', config.uploadPreset);
  if (targetFolder) {
    formData.append('folder', targetFolder);
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`;

  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData?.error?.message || `Upload failed with status ${response.status}`;
    throw new Error(`Cloudinary သို့ ပုံတင်ရာတွင် အမှားဖြစ်ပွားပါသည်: ${message}`);
  }

  const data = await response.json();
  if (!data.secure_url) {
    throw new Error('Cloudinary မှ ပုံလိပ်စာ (URL) မရရှိပါ');
  }

  return data.secure_url;
}

/**
 * v24.19 (PERF): delivery URL for a LIST TILE — the same stored image,
 * served resized by Cloudinary (`f_auto,q_auto,w_<width>`) instead of
 * the full-size original CSS-downscaled to a small tile. ONLY the
 * standard versioned Cloudinary delivery shape is rewritten:
 * `https://res.cloudinary.com/<cloud>/image/upload/v<digits>/...`.
 * Every other URL (non-Cloudinary hosts, manual URLs without a version
 * segment, URLs that already carry a transform) is returned EXACTLY as
 * passed, so a call site can use this helper on any stored URL without
 * proving the URL's origin first — non-matching URLs simply stay full-size.
 * Never use for the full-size view or for downloads: those keep the
 * original URL.
 */
export function cloudinaryThumbUrl(
  url: string | undefined | null,
  width: number
): string {
  if (!url || typeof url !== 'string') return url || '';
  const w = Math.max(32, Math.min(1920, Math.round(width) || 0));
  if (!w) return url;
  const match = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/(v\d+\/.*)$/.exec(url);
  if (!match) return url;
  const prefix = url.slice(0, url.length - match[1].length);
  return `${prefix}f_auto,q_auto,w_${w}/${match[1]}`;
}
