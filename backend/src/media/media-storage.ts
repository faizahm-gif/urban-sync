import type { SupabaseClient } from "@supabase/supabase-js";

export const SIGNED_URL_SECONDS = 10 * 60;

/** Report photos in a private Supabase Storage bucket. Reads go through short-lived signed URLs. */
export type PhotoStore = {
  upload(path: string, bytes: Buffer, contentType: string): Promise<void>;
  remove(path: string): Promise<void>;
  /** A link valid for SIGNED_URL_SECONDS, or null when the object is missing. */
  signedUrl(path: string): Promise<string | null>;
};

/** Uses the service-role client: the backend has already checked who may upload or read. */
export function createSupabasePhotoStore(admin: SupabaseClient, bucket: string): PhotoStore {
  const files = () => admin.storage.from(bucket);
  return {
    async upload(path, bytes, contentType) {
      const { error } = await files().upload(path, bytes, { contentType, upsert: false });
      if (error) throw new Error(`Storage upload failed: ${error.message}`);
    },
    async remove(path) {
      const { error } = await files().remove([path]);
      if (error) console.error("Storage delete failed:", error.message);
    },
    async signedUrl(path) {
      const { data, error } = await files().createSignedUrl(path, SIGNED_URL_SECONDS);
      return error ? null : data.signedUrl;
    },
  };
}
