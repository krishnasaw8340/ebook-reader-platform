/**
 * Centralized client-side image helpers for eroticScan uploads.
 *
 * Server-side Sharp optimization is authoritative: chapter pages upload their
 * original PNG/JPEG/WebP bytes so the backend can preserve originals in the
 * private R2 bucket and generate optimal delivery images safely.
 */

export type SupportedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface PreparedChapterPage {
    file: File;
    width: number;
    height: number;
    contentType: SupportedImageMime;
}

export const getImageContentType = (file: File): SupportedImageMime => {
    const mime = file.type?.toLowerCase();
    if (mime === 'image/png') return 'image/png';
    if (mime === 'image/webp') return 'image/webp';
    if (mime === 'image/jpeg' || mime === 'image/jpg') return 'image/jpeg';

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'png') return 'image/png';
    if (ext === 'webp') return 'image/webp';
    return 'image/jpeg';
};

/**
 * Reads real image dimensions for UI preview/progress without discarding or
 * re-encoding the original chapter page bytes before backend optimization.
 */
export const prepareChapterPageForUpload = async (file: File): Promise<PreparedChapterPage> => {
    const contentType = getImageContentType(file);
    const bitmap = await createImageBitmap(file);
    try {
        return {
            file,
            width: bitmap.width,
            height: bitmap.height,
            contentType,
        };
    } finally {
        bitmap.close();
    }
};

export const isImageFile = (file: File): boolean => {
    return file.type.startsWith('image/') || /\.(webp|jpe?g|png|avif|gif)$/i.test(file.name);
};

export const isPdfFile = (file: File): boolean => {
    return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
};
