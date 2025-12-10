import { stat } from 'fs/promises';
import { extname, basename } from 'path';
import mime from 'mime-types';
import type { FileMetadata } from '../types/index.js';

/**
 * Extract basic file metadata
 */
export async function extractMetadata(filePath: string): Promise<FileMetadata> {
    const stats = await stat(filePath);
    const extension = extname(filePath).toLowerCase().slice(1);
    const filename = basename(filePath);
    const mimeType = mime.lookup(filePath) || 'application/octet-stream';

    return {
        path: filePath,
        filename,
        extension,
        mimeType,
        sizeBytes: stats.size,
        createdAt: Math.floor(stats.birthtimeMs / 1000),
        modifiedAt: Math.floor(stats.mtimeMs / 1000),
        accessedAt: Math.floor(stats.atimeMs / 1000),
    };
}

/**
 * Determine basic file type from MIME type
 */
export function getBasicFileType(mimeType: string, extension: string): string {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType.startsWith('text/')) return 'document';

    if (mimeType === 'application/pdf') return 'document';
    if (mimeType.includes('word') || mimeType.includes('document')) return 'document';
    if (mimeType.includes('sheet') || mimeType.includes('excel')) return 'spreadsheet';
    if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) return 'presentation';

    if (mimeType.includes('zip') || mimeType.includes('archive') ||
        ['zip', 'rar', '7z', 'tar', 'gz'].includes(extension)) {
        return 'archive';
    }

    const codeExtensions = ['js', 'ts', 'py', 'java', 'cpp', 'c', 'h', 'cs', 'go', 'rs', 'php', 'rb', 'swift', 'kt'];
    if (codeExtensions.includes(extension)) return 'code';

    return 'other';
}

/**
 * Extract text content from file based on type
 */
export async function extractTextContent(filePath: string, mimeType: string): Promise<string | null> {
    try {
        const fileType = getBasicFileType(mimeType, extname(filePath).slice(1));

        // For now, return null - will be implemented with specific extractors
        // This will be enhanced with PDF parsing, OCR, etc.
        return null;
    } catch (error) {
        console.error(`Error extracting text from ${filePath}:`, error);
        return null;
    }
}
