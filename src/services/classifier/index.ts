import { extractMetadata, getBasicFileType } from './metadataExtractor.js';
import { classifyWithAI } from './aiClassifier.js';
import db from '../../database/db.js';
import type { FileMetadata, FileClassification, ClassificationResult, FileRecord } from '../../types/index.js';
import { config } from '../../config/index.js';

/**
 * Main classification orchestrator
 */
export class ClassificationEngine {
    /**
     * Classify a file through the complete pipeline
     */
    async classifyFile(filePath: string): Promise<FileRecord> {
        try {
            // Step 1: Extract metadata
            const metadata = await extractMetadata(filePath);

            // Step 2: Basic type detection
            const basicType = getBasicFileType(metadata.mimeType, metadata.extension);

            // Step 3: AI classification (if enabled)
            let aiResult: ClassificationResult | null = null;
            if (config.classification.enableAI) {
                aiResult = await classifyWithAI({
                    filename: metadata.filename,
                    fileType: basicType,
                    extension: metadata.extension,
                });
            }

            // Step 4: Combine results
            const classification: FileClassification = {
                fileType: aiResult?.fileType || basicType,
                category: aiResult?.category || this.inferCategory(metadata, basicType),
                confidence: aiResult?.confidence || 0.6,
                aiSummary: aiResult?.summary,
                tags: aiResult?.tags || [],
            };

            // Step 5: Save to database
            const fileRecord = await this.saveFileRecord(metadata, classification, aiResult);

            console.log(`✓ Classified: ${metadata.filename} → ${classification.category}`);

            return fileRecord;
        } catch (error) {
            console.error(`Error classifying file ${filePath}:`, error);
            throw error;
        }
    }

    /**
     * Infer category from metadata when AI is not available
     */
    private inferCategory(metadata: FileMetadata, basicType: string): string {
        const filename = metadata.filename.toLowerCase();
        const ext = metadata.extension.toLowerCase();

        // Document categories
        if (basicType === 'document') {
            if (filename.includes('invoice') || filename.includes('bill')) return 'invoice';
            if (filename.includes('resume') || filename.includes('cv')) return 'resume';
            if (filename.includes('receipt')) return 'receipt';
            if (filename.includes('contract') || filename.includes('agreement')) return 'contract';
            if (filename.includes('report')) return 'report';
            if (filename.includes('note')) return 'note';
            return 'document';
        }

        // Image categories
        if (basicType === 'image') {
            if (filename.includes('screenshot') || filename.includes('screen')) return 'screenshot';
            if (filename.includes('meme')) return 'meme';
            if (ext === 'png' && filename.includes('logo')) return 'logo';
            return 'photo';
        }

        // Code categories
        if (basicType === 'code') {
            return `${ext}_code`;
        }

        return basicType;
    }

    /**
     * Save file record to database
     */
    private async saveFileRecord(
        metadata: FileMetadata,
        classification: FileClassification,
        aiResult: ClassificationResult | null
    ): Promise<FileRecord> {
        const stmt = db.prepare(`
      INSERT OR REPLACE INTO files (
        path, filename, extension, mime_type, size_bytes,
        created_at, modified_at, accessed_at,
        file_type, category, classification_confidence, ai_summary, tags,
        last_classified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

        const now = Math.floor(Date.now() / 1000);

        const result = stmt.run(
            metadata.path,
            metadata.filename,
            metadata.extension,
            metadata.mimeType,
            metadata.sizeBytes,
            metadata.createdAt,
            metadata.modifiedAt,
            metadata.accessedAt,
            classification.fileType,
            classification.category,
            classification.confidence,
            classification.aiSummary || null,
            JSON.stringify(classification.tags || []),
            now
        );

        // Save tags if any
        if (aiResult?.tags && aiResult.tags.length > 0) {
            await this.saveTags(result.lastInsertRowid as number, aiResult.tags);
        }

        return {
            id: result.lastInsertRowid as number,
            ...metadata,
            fileType: classification.fileType,
            category: classification.category,
            classificationConfidence: classification.confidence,
            aiSummary: classification.aiSummary,
            tags: classification.tags,
            lastClassifiedAt: now,
        };
    }

    /**
     * Save tags for a file
     */
    private async saveTags(fileId: number, tags: string[]): Promise<void> {
        for (const tagName of tags) {
            // Get or create tag
            let tagStmt = db.prepare('SELECT id FROM tags WHERE name = ?');
            let tag = tagStmt.get(tagName) as { id: number } | undefined;

            if (!tag) {
                const insertStmt = db.prepare('INSERT INTO tags (name) VALUES (?)');
                const result = insertStmt.run(tagName);
                tag = { id: result.lastInsertRowid as number };
            }

            // Link file to tag
            const linkStmt = db.prepare(`
        INSERT OR IGNORE INTO file_tags (file_id, tag_id, auto_generated)
        VALUES (?, ?, 1)
      `);
            linkStmt.run(fileId, tag.id);

            // Update tag usage count
            const updateStmt = db.prepare('UPDATE tags SET usage_count = usage_count + 1 WHERE id = ?');
            updateStmt.run(tag.id);
        }
    }

    /**
     * Get file record by path
     */
    getFileByPath(path: string): FileRecord | null {
        const stmt = db.prepare('SELECT * FROM files WHERE path = ?');
        const row = stmt.get(path) as any;

        if (!row) return null;

        return this.rowToFileRecord(row);
    }

    /**
     * Convert database row to FileRecord
     */
    private rowToFileRecord(row: any): FileRecord {
        return {
            id: row.id,
            path: row.path,
            filename: row.filename,
            extension: row.extension,
            mimeType: row.mime_type,
            sizeBytes: row.size_bytes,
            createdAt: row.created_at,
            modifiedAt: row.modified_at,
            accessedAt: row.accessed_at,
            fileType: row.file_type,
            category: row.category,
            classificationConfidence: row.classification_confidence,
            aiSummary: row.ai_summary,
            tags: row.tags ? JSON.parse(row.tags) : [],
            isDuplicate: Boolean(row.is_duplicate),
            duplicateGroupId: row.duplicate_group_id,
            isArchived: Boolean(row.is_archived),
            isEncrypted: Boolean(row.is_encrypted),
            indexedAt: row.indexed_at,
            lastClassifiedAt: row.last_classified_at,
        };
    }
}

// Export singleton instance
export const classificationEngine = new ClassificationEngine();
