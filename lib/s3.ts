import { createClient } from "@supabase/supabase-js";
import { env } from "./env";
import type { FileType, FileBucket } from "./generated/prisma/enums";

export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const BUCKET_BY_TYPE: Record<FileType, FileBucket> = {
  AVATAR: "AVATARS",
  DOCUMENT: "DOCUMENTS",
  INVOICE: "INVOICES",
  EMPLOYEE_FILE: "EMPLOYEE_FILES",
  PRODUCT_IMAGE: "PRODUCT_IMAGES",
  RECEIPT: "DOCUMENTS",
  TASK_ATTACHMENT: "DOCUMENTS",
};

export function bucketForType(type: FileType): FileBucket {
  return BUCKET_BY_TYPE[type];
}

function bucketLower(bucket: FileBucket): string {
  return bucket.toLowerCase().replace(/_/g, "-");
}

export async function generatePresignedUploadUrl(params: {
  type: FileType;
  key: string;
  contentType: string;
  size: number;
  expiresIn?: number;
}) {
  const bucket = bucketLower(bucketForType(params.type));
  const { data, error } = await supabase.storage.from(bucket).createSignedUploadUrl(params.key, {
    upsert: true,
  });

  if (error) {
    throw new Error(`Failed to create signed upload URL: ${error.message}`);
  }

  return data.signedUrl;
}

export async function generatePresignedDownloadUrl(key: string, expiresIn = 3600) {
  const { data, error } = await supabase.storage.from("documents").createSignedUrl(key, expiresIn);

  if (error) {
    throw new Error(`Failed to create signed download URL: ${error.message}`);
  }

  return data.signedUrl;
}

export function getFileUrl(key: string): string {
  const { data } = supabase.storage.from("documents").getPublicUrl(key);
  return data.publicUrl;
}

export async function deleteFromStorage(type: FileType, key: string): Promise<void> {
  const bucket = bucketLower(bucketForType(type));
  const { error } = await supabase.storage.from(bucket).remove([key]);
  if (error) {
    throw new Error(`Failed to delete file from storage: ${error.message}`);
  }
}

export const UPLOAD_LIMITS = {
  avatar: { maxSize: 5 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] },
  document: {
    maxSize: 25 * 1024 * 1024,
    types: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
      "text/csv",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "image/jpeg",
      "image/png",
      "image/webp",
    ],
  },
  invoice: { maxSize: 25 * 1024 * 1024, types: ["application/pdf"] },
  product_image: {
    maxSize: 5 * 1024 * 1024,
    types: ["image/jpeg", "image/png", "image/webp"],
  },
} as const;

export function getLimitForType(type: FileType) {
  switch (type) {
    case "AVATAR":
      return UPLOAD_LIMITS.avatar;
    case "PRODUCT_IMAGE":
      return UPLOAD_LIMITS.product_image;
    case "INVOICE":
      return UPLOAD_LIMITS.invoice;
    default:
      return UPLOAD_LIMITS.document;
  }
}

export function allowedMime(t: FileType): readonly string[] {
  return getLimitForType(t).types;
}

export function allowedMaxSize(t: FileType): number {
  return getLimitForType(t).maxSize;
}