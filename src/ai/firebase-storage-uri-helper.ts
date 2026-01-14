 8/**
 * @fileoverview Defines a custom Handlebars helper for Genkit to resolve Firebase Storage URIs.
 */

interface FirebaseStorageUriHelperOptions {
  bucket: string;
}

/**
 * Creates a custom Handlebars helper for resolving Firebase Storage paths to `gs://` URIs.
 * This allows the AI model to access files stored in Firebase Storage.
 *
 * @param options - Configuration for the helper.
 * @param options.bucket - The Firebase Storage bucket name (e.g., 'your-project-id.appspot.com').
 * @returns A record containing the `firebase_storage_uri` helper function.
 */
export function defineFirebaseStorageUriHelper(
  options: FirebaseStorageUriHelperOptions
) {
  return {
    /**
     * Handlebars helper to convert a Firebase Storage path to a `gs://` URI.
     * @param storagePath - The path to the file in Firebase Storage (e.g., 'folder/image.jpg').
     * @returns The full `gs://` URI for the file.
     */
    firebase_storage_uri: (storagePath: string) => {
      if (!storagePath) {
        throw new Error(
          'firebase_storage_uri helper requires a storagePath argument.'
        );
      }
      if (!options.bucket) {
        throw new Error(
          'Firebase Storage bucket name is not configured in defineFirebaseStorageUriHelper.'
        );
      }
      // Trim leading slashes if they exist
      const cleanPath = storagePath.startsWith('/')
        ? storagePath.substring(1)
        : storagePath;
      return `gs://${options.bucket}/${cleanPath}`;
    },
  };
}
