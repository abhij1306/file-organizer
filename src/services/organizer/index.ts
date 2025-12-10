import fs from 'fs';
import { rename, copyFile, unlink, mkdir } from 'fs/promises';
import { dirname, join, basename, extname } from 'path';
import { existsSync } from 'fs';
import * as fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import db from '../../database/db.js';
import type { RuleAction, FileRecord, AuditLog } from '../../types/index.js';

/**
 * File Organizer Service - executes file operations
 */
export class OrganizerService {
    /**
     * Organize a specific folder on demand
     */
    async organizeFolder(folderPath: string): Promise<{ processed: number, errors: number }> {
        console.log(`📂 Starting ad-hoc organization for: ${folderPath}`);

        if (!existsSync(folderPath)) {
            throw new Error(`Folder not found: ${folderPath}`);
        }

        let processed = 0;
        let errors = 0;

        try {
            const files = await fs.promises.readdir(folderPath, { withFileTypes: true });

            for (const dirent of files) {
                if (dirent.isDirectory()) continue;

                const filePath = join(folderPath, dirent.name);
                try {
                    // We reuse the existing logic: create a "FileRecord" lookalike and process it
                    // In a real app, we might want to register it in DB first, but for ad-hoc 
                    // we can just classifying and running rules directly if we want to skip DB.
                    // However, to reuse existing methods that expect a FileRecord (with ID), 
                    // we might need to upsert it into the DB.

                    // For simplicity and consistency, let's upsert into DB so we have a record
                    // matching existing architecture.

                    const stats = await fs.promises.stat(filePath);
                    const fileRecord = await this.upsertFileRecord({
                        path: filePath,
                        filename: dirent.name,
                        size: stats.size,
                        createdAt: Math.floor(stats.birthtimeMs / 1000)
                    });

                    // Now trigger the standard processing pipeline
                    // We need to import these services or pass them in. 
                    // Since this is inside OrganizerService, we can assume access to rulesEngine/classifier 
                    // if imported, or we need to refactor `index.ts` to export them.
                    // For this immediate step, I will need to make sure `processedFile` logic is accessible.
                    // Assuming we have a way to trigger the main pipeline:

                    await this.processFile(fileRecord);
                    processed++;

                } catch (err) {
                    console.error(`Error processing ${dirent.name}:`, err);
                    errors++;
                }
            }
        } catch (error) {
            console.error(`Failed to read folder ${folderPath}:`, error);
            throw error;
        }

        return { processed, errors };
    }

    // Helper to upsert file for ad-hoc runs
    private async upsertFileRecord(fileData: any): Promise<FileRecord> {
        const ext = extname(fileData.filename).toLowerCase().replace('.', '');

        // Check if exists
        const existing = db.prepare('SELECT * FROM files WHERE path = ?').get(fileData.path) as FileRecord;
        if (existing) return existing;

        // Insert
        const stmt = db.prepare(`
            INSERT INTO files (filename, path, extension, size, created_at, processed)
            VALUES (?, ?, ?, ?, ?, 0)
        `);
        const info = stmt.run(fileData.filename, fileData.path, ext, fileData.size, fileData.createdAt);

        return {
            id: info.lastInsertRowid as number,
            filename: fileData.filename,
            path: fileData.path,
            extension: ext,
            size: fileData.size,
            createdAt: fileData.createdAt,
            processed: false
        };
    }

    // We need to bring `processFile` logic inside or call it. 
    // Since `processFile` was likely in `fileWatcher.ts` or main `server.ts` or `index.ts`,
    // I will add a placeholder here that calls the Classification and Rule Engine.
    // Ideally this service should coordinate them. 

    private async processFile(file: FileRecord) {
        // Import dynamically to avoid circular dep if needed, or assume global/singleton availability.
        // For now, I'll rely on the existing architecture. 
        // If `OrganizerService` only DOES actions, who DECIDES them?
        // Usually `RulesEngine`. 

        const { rulesEngine } = await import('../rulesEngine/index.js');
        const { classifier } = await import('../classifier/index.js');

        // 1. Classify
        const classification = await classifier.classify(file);

        // Update DB with classification
        db.prepare('UPDATE files SET category = ?, file_type = ?, tags = ? WHERE id = ?')
            .run(classification.category, classification.fileType, JSON.stringify(classification.tags), file.id);

        const updatedFile = { ...file, ...classification };

        // 2. Evaluate Rules
        const actions = rulesEngine.evaluate(updatedFile);

        // 3. Execute Actions
        if (actions.length > 0) {
            await this.executeActions(updatedFile, actions, 'manual');
        }
    }


    /**
     * Execute actions on a file
     */
    async executeActions(file: FileRecord, actions: RuleAction[], triggeredBy: string = 'rule', ruleId?: number): Promise<void> {
        const batchId = uuidv4();

        for (const action of actions) {
            try {
                await this.executeAction(file, action, batchId, triggeredBy, ruleId);
            } catch (error) {
                console.error(`Error executing action ${action.type} on ${file.filename}:`, error);
            }
        }
    }

    /**
     * Execute a single action
     */
    private async executeAction(
        file: FileRecord,
        action: RuleAction,
        batchId: string,
        triggeredBy: string,
        ruleId?: number
    ): Promise<void> {
        switch (action.type) {
            case 'move':
                await this.moveFile(file, action.params.destination!, batchId, triggeredBy, ruleId);
                break;

            case 'copy':
                await this.copyFileAction(file, action.params.destination!, batchId, triggeredBy, ruleId);
                break;

            case 'rename':
                await this.renameFile(file, action.params.pattern!, batchId, triggeredBy, ruleId);
                break;

            case 'tag':
                await this.tagFile(file, action.params.tags!, batchId, triggeredBy, ruleId);
                break;

            case 'delete':
                await this.deleteFile(file, batchId, triggeredBy, ruleId);
                break;
        }
    }

    /**
     * Move a file
     */
    private async moveFile(
        file: FileRecord,
        destination: string,
        batchId: string,
        triggeredBy: string,
        ruleId?: number
    ): Promise<void> {
        // Ensure destination directory exists
        await mkdir(destination, { recursive: true });

        const newPath = join(destination, file.filename);
        const finalPath = await this.resolveConflict(newPath);

        // Perform move
        await rename(file.path, finalPath);

        // Log action
        await this.logAction({
            operationType: 'move',
            filePath: finalPath,
            sourcePath: file.path,
            destinationPath: finalPath,
            canUndo: true,
            undoData: { originalPath: file.path },
            batchId,
            triggeredBy,
            ruleId,
        });

        // Update database
        const stmt = db.prepare('UPDATE files SET path = ? WHERE id = ?');
        stmt.run(finalPath, file.id);

        console.log(`✓ Moved: ${file.filename} → ${destination}`);
    }

    /**
     * Copy a file
     */
    private async copyFileAction(
        file: FileRecord,
        destination: string,
        batchId: string,
        triggeredBy: string,
        ruleId?: number
    ): Promise<void> {
        await mkdir(destination, { recursive: true });

        const newPath = join(destination, file.filename);
        const finalPath = await this.resolveConflict(newPath);

        await copyFile(file.path, finalPath);

        await this.logAction({
            operationType: 'copy',
            filePath: file.path,
            destinationPath: finalPath,
            canUndo: true,
            undoData: { copiedPath: finalPath },
            batchId,
            triggeredBy,
            ruleId,
        });

        console.log(`✓ Copied: ${file.filename} → ${destination}`);
    }

    /**
     * Rename a file
     */
    private async renameFile(
        file: FileRecord,
        pattern: string,
        batchId: string,
        triggeredBy: string,
        ruleId?: number
    ): Promise<void> {
        const newFilename = this.applyRenamePattern(file, pattern);
        const newPath = join(dirname(file.path), newFilename);
        const finalPath = await this.resolveConflict(newPath);

        await rename(file.path, finalPath);

        await this.logAction({
            operationType: 'rename',
            filePath: finalPath,
            sourcePath: file.path,
            destinationPath: finalPath,
            canUndo: true,
            undoData: { originalPath: file.path },
            batchId,
            triggeredBy,
            ruleId,
        });

        const stmt = db.prepare('UPDATE files SET path = ?, filename = ? WHERE id = ?');
        stmt.run(finalPath, basename(finalPath), file.id);

        console.log(`✓ Renamed: ${file.filename} → ${newFilename}`);
    }

    /**
     * Tag a file
     */
    private async tagFile(
        file: FileRecord,
        tags: string[],
        batchId: string,
        triggeredBy: string,
        ruleId?: number
    ): Promise<void> {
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
        VALUES (?, ?, 0)
      `);
            linkStmt.run(file.id, tag.id);
        }

        await this.logAction({
            operationType: 'tag',
            filePath: file.path,
            canUndo: false,
            batchId,
            triggeredBy,
            ruleId,
        });

        console.log(`✓ Tagged: ${file.filename} with [${tags.join(', ')}]`);
    }

    /**
     * Delete a file
     */
    private async deleteFile(
        file: FileRecord,
        batchId: string,
        triggeredBy: string,
        ruleId?: number
    ): Promise<void> {
        await unlink(file.path);

        await this.logAction({
            operationType: 'delete',
            filePath: file.path,
            canUndo: false,
            batchId,
            triggeredBy,
            ruleId,
        });

        const stmt = db.prepare('DELETE FROM files WHERE id = ?');
        stmt.run(file.id);

        console.log(`✓ Deleted: ${file.filename}`);
    }

    /**
     * Apply rename pattern
     */
    private applyRenamePattern(file: FileRecord, pattern: string): string {
        const date = new Date(file.createdAt * 1000);

        let result = pattern
            .replace('{filename}', basename(file.filename, extname(file.filename)))
            .replace('{ext}', file.extension)
            .replace('{category}', file.category || 'uncategorized')
            .replace('{type}', file.fileType || 'other')
            .replace('{year}', date.getFullYear().toString())
            .replace('{month}', String(date.getMonth() + 1).padStart(2, '0'))
            .replace('{day}', String(date.getDate()).padStart(2, '0'))
            .replace('{timestamp}', Date.now().toString());

        // Add extension if not present
        if (!result.includes('.')) {
            result += `.${file.extension}`;
        }

        return result;
    }

    /**
     * Resolve file name conflicts
     */
    private async resolveConflict(path: string): Promise<string> {
        if (!existsSync(path)) {
            return path;
        }

        const dir = dirname(path);
        const ext = extname(path);
        const name = basename(path, ext);

        let counter = 1;
        let newPath: string;

        do {
            newPath = join(dir, `${name} (${counter})${ext}`);
            counter++;
        } while (existsSync(newPath));

        return newPath;
    }

    /**
     * Log action to audit log
     */
    private async logAction(log: Omit<AuditLog, 'id' | 'createdAt' | 'undoneAt'>): Promise<void> {
        const stmt = db.prepare(`
      INSERT INTO audit_logs (
        operation_type, file_path, source_path, destination_path,
        can_undo, undo_data, batch_id, triggered_by, rule_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

        stmt.run(
            log.operationType,
            log.filePath,
            log.sourcePath || null,
            log.destinationPath || null,
            log.canUndo ? 1 : 0,
            log.undoData ? JSON.stringify(log.undoData) : null,
            log.batchId || null,
            log.triggeredBy,
            log.ruleId || null
        );
    }

    /**
     * Undo an action
     */
    async undoAction(logId: number): Promise<void> {
        const stmt = db.prepare('SELECT * FROM audit_logs WHERE id = ? AND can_undo = 1 AND undone_at IS NULL');
        const log = stmt.get(logId) as any;

        if (!log) {
            throw new Error('Action cannot be undone or already undone');
        }

        const undoData = log.undo_data ? JSON.parse(log.undo_data) : {};

        switch (log.operation_type) {
            case 'move':
            case 'rename':
                if (undoData.originalPath && existsSync(log.file_path)) {
                    await rename(log.file_path, undoData.originalPath);
                    const updateStmt = db.prepare('UPDATE files SET path = ? WHERE path = ?');
                    updateStmt.run(undoData.originalPath, log.file_path);
                }
                break;

            case 'copy':
                if (undoData.copiedPath && existsSync(undoData.copiedPath)) {
                    await unlink(undoData.copiedPath);
                }
                break;
        }

        // Mark as undone
        const markStmt = db.prepare('UPDATE audit_logs SET undone_at = ? WHERE id = ?');
        markStmt.run(Math.floor(Date.now() / 1000), logId);

        console.log(`✓ Undone action ID: ${logId}`);
    }
    /**
     * Undo the last batch of actions
     */
    async undoLastBatch(): Promise<number> {
        // Find the latest batch_id
        const batchStmt = db.prepare(`
            SELECT batch_id 
            FROM audit_logs 
            WHERE batch_id IS NOT NULL 
            AND undone_at IS NULL 
            ORDER BY created_at DESC 
            LIMIT 1
        `);

        const result = batchStmt.get() as { batch_id: string } | undefined;
        if (!result) {
            console.log('⚠ No recent batch found to undo');
            return 0;
        }

        const batchId = result.batch_id;
        console.log(`↺ Undoing batch: ${batchId}`);

        // Get all logs for this batch
        const logsStmt = db.prepare(`
            SELECT * FROM audit_logs 
            WHERE batch_id = ? 
            AND can_undo = 1 
            AND undone_at IS NULL
            ORDER BY created_at DESC
        `);

        const logs = logsStmt.all(batchId) as any[];
        let undoCount = 0;

        for (const log of logs) {
            try {
                await this.undoAction(log.id);
                undoCount++;
            } catch (error) {
                console.error(`Failed to undo action ${log.id}:`, error);
            }
        }

        console.log(`✅ Batch undo complete. Undid ${undoCount} actions.`);
        return undoCount;
    }
}

// Export singleton instance
export const organizerService = new OrganizerService();
