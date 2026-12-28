import { auth } from './firebase';

export type UploadPurpose = 'portfolio' | 'portrait' | 'article' | 'cv';
export type UploadResourceType = 'image' | 'raw';

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
  originalFilename: string;
}

interface SignResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  resourceType: UploadResourceType;
  signature: string;
  error?: string;
  code?: string;
}

export async function checkCloudinaryStatus(): Promise<{
  configured: boolean;
  cloudName: string | null;
  folder: string;
}> {
  const user = auth.currentUser;
  if (!user) return { configured: false, cloudName: null, folder: 'mike-sam-portfolio' };
  const token = await user.getIdToken();
  const res = await fetch('/api/cloudinary/status', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    return { configured: false, cloudName: null, folder: 'mike-sam-portfolio' };
  }
  return (await res.json()) as { configured: boolean; cloudName: string | null; folder: string };
}

export async function uploadSignedToCloudinary(
  file: File,
  purpose: UploadPurpose,
  resourceType: UploadResourceType = 'image'
): Promise<CloudinaryUploadResult> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('ADMIN_AUTH_REQUIRED');
  }

  const idToken = await user.getIdToken();
  const signRes = await fetch('/api/cloudinary/sign', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ purpose, resourceType }),
  });

  const signData = (await signRes.json()) as SignResponse;
  if (!signRes.ok) {
    const err = new Error(signData.error || 'Unable to sign upload.');
    (err as Error & { code?: string }).code = signData.code;
    throw err;
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', signData.apiKey);
  formData.append('timestamp', String(signData.timestamp));
  formData.append('signature', signData.signature);
  formData.append('folder', signData.folder);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    signData.cloudName
  )}/${encodeURIComponent(signData.resourceType)}/upload`;

  const uploadRes = await fetch(endpoint, { method: 'POST', body: formData });
  const uploadJson = (await uploadRes.json()) as {
    secure_url?: string;
    public_id?: string;
    width?: number;
    height?: number;
    original_filename?: string;
    error?: { message?: string };
  };

  if (!uploadRes.ok || !uploadJson.secure_url || !uploadJson.public_id) {
    throw new Error(uploadJson.error?.message || 'Cloudinary upload failed.');
  }

  return {
    secureUrl: uploadJson.secure_url,
    publicId: uploadJson.public_id,
    width: typeof uploadJson.width === 'number' ? Math.round(uploadJson.width) : 0,
    height: typeof uploadJson.height === 'number' ? Math.round(uploadJson.height) : 0,
    originalFilename: uploadJson.original_filename || file.name,
  };
}

export async function destroyCloudinaryAsset(
  publicId: string,
  resourceType: UploadResourceType = 'image'
): Promise<void> {
  if (!publicId) return;
  const user = auth.currentUser;
  if (!user) return;
  const idToken = await user.getIdToken();
  await fetch('/api/cloudinary/destroy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ publicId, resourceType }),
  });
}
