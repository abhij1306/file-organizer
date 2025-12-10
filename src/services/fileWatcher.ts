import chokidar, { FSWatcher } from 'chokidar';
import { EventEmitter } from 'events';
import { stat, access } from 'fs/promises';
import { extname, basename } from 'path';
import db from '../database/db.js';
import type { WatchedFolder } from '../types/index.js';
import { config } from '../config/index.js';

export interface FileEvent {
    type: 'add' | 'change' | 'unlink';
    path: string;
    stats?: {
        size: number;
        mtime: Date;
        ctime: Date;
        atime: Date;
    };
}

export class FileWatcherService extends EventEmitter {
    private watchers: Map<number, FSWatcher> = new Map();
    private debounceTimers: Map<string, NodeJS.Timeout> = new Map();

    constructor() {
        super();
    }

    /**
     * Start watching all active folders from database
     */
    async startAll(): Promise<void> {
        const folders = this.getWatchedFolders();

        for (const folder of folders) {
            if (folder.isActive) {
                await this.watchFolder(folder);
            }
        }

        console.log(`✓ Started watching ${folders.length} folders`);
    }

    /**
     * Watch a specific folder
     */
    async watchFolder(folder: WatchedFolder): Promise<void> {
        try {
            // Check if folder exists
            await access(folder.path);

            const watcher = chokidar.watch(folder.path, {
                persistent: true,
                ignoreInitial: false,
                followSymlinks: false,
                depth: folder.recursive ? undefined : 0,
                awaitWriteFinish: {
                    stabilityThreshold: 2000,
                    pollInterval: 100,
                },
                ignored: this.buildIgnorePatterns(folder),
            });

            // File added
            watcher.on('add', (path, stats) => {
                this.handleFileEvent('add', path, stats);
            });

            // File changed
            watcher.on('change', (path, stats) => {
                this.handleFileEvent('change', path, stats);
            });

            // File removed
            watcher.on('unlink', (path) => {
                this.handleFileEvent('unlink', path);
            });

            // Error handling
            watcher.on('error', (error) => {
                console.error(`File watcher error for ${folder.path}:`, error);
            });

            // Ready event
            watcher.on('ready', () => {
                console.log(`✓ Watching: ${folder.path}`);
                this.updateLastScanned(folder.id!);
            });

            if (folder.id) {
                this.watchers.set(folder.id, watcher);
            }
        } catch (error) {
            console.error(`Failed to watch folder ${folder.path}:`, error);
        }
    }

    /**
     * Handle file events with debouncing
     */
    private handleFileEvent(type: 'add' | 'change' | 'unlink', path: string, stats?: any): void {
        // Clear existing debounce timer
        const existingTimer = this.debounceTimers.get(path);
        if (existingTimer) {
            clearTimeout(existingTimer);
        }

        // Set new debounce timer
        const timer = setTimeout(() => {
            this.processFileEvent(type, path, stats);
            this.debounceTimers.delete(path);
        }, config.fileWatcher.debounceMs);

        this.debounceTimers.set(path, timer);
    }

    /**
     * Process file event after debouncing
     */
    private async processFileEvent(type: 'add' | 'change' | 'unlink', path: string, stats?: any): Promise<void> {
        try {
            // Skip if file is too large
            if (stats && stats.size > config.fileWatcher.maxFileSizeMB * 1024 * 1024) {
                console.log(`⚠ Skipping large file: ${path} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
                return;
            }

            const event: FileEvent = {
                type,
                path,
                stats: stats ? {
                    size: stats.size,
                    mtime: stats.mtime,
                    ctime: stats.ctime,
                    atime: stats.atime,
                } : undefined,
            };

            // Emit event for processing pipeline
            this.emit('fileEvent', event);

            console.log(`📁 ${type.toUpperCase()}: ${basename(path)}`);
        } catch (error) {
            console.error(`Error processing file event for ${path}:`, error);
        }
    }

    /**
     * Build ignore patterns from folder configuration
     */
    private buildIgnorePatterns(folder: WatchedFolder): string[] | ((path: string) => boolean) {
        const strictSystemPatterns = [
            '**/node_modules/**',
            '**/.git/**',
            '**/dist/**',
            '**/build/**',
            '**/.vscode/**',
            '**/.idea/**',
            '**/Thumbs.db',
            '**/.DS_Store',
            '**/Program Files/**',
            '**/Program Files (x86)/**',
            '**/Windows/**',
            '**/AppData/**',
            '**/$Recycle.Bin/**',
            '**/System Volume Information/**'
        ];

        const patterns: string[] = [...strictSystemPatterns];

        if (folder.excludePatterns && folder.excludePatterns.length > 0) {
            patterns.push(...folder.excludePatterns);
        }

        return patterns;
    }

    /**
     * Stop watching a specific folder
     */
    async stopWatchingFolder(folderId: number): Promise<void> {
        const watcher = this.watchers.get(folderId);
        if (watcher) {
            await watcher.close();
            this.watchers.delete(folderId);
            console.log(`✓ Stopped watching folder ID: ${folderId}`);
        }
    }

    /**
     * Stop all watchers
     */
    async stopAll(): Promise<void> {
        for (const [folderId, watcher] of this.watchers) {
            await watcher.close();
        }
        this.watchers.clear();

        // Clear all debounce timers
        for (const timer of this.debounceTimers.values()) {
            clearTimeout(timer);
        }
        this.debounceTimers.clear();

        console.log('✓ All file watchers stopped');
    }

    /**
     * Get all watched folders from database
     */
    private getWatchedFolders(): WatchedFolder[] {
        const stmt = db.prepare(`
      SELECT * FROM watched_folders 
      WHERE is_active = 1
      ORDER BY path
    `);

        const rows = stmt.all() as any[];

        return rows.map(row => ({
            id: row.id,
            path: row.path,
            isActive: Boolean(row.is_active),
            includePatterns: row.include_patterns ? JSON.parse(row.include_patterns) : [],
            excludePatterns: row.exclude_patterns ? JSON.parse(row.exclude_patterns) : [],
            recursive: Boolean(row.recursive),
            createdAt: row.created_at,
            lastScannedAt: row.last_scanned_at,
        }));
    }

    /**
     * Update last scanned timestamp
     */
    private updateLastScanned(folderId: number): void {
        const stmt = db.prepare(`
      UPDATE watched_folders 
      SET last_scanned_at = ? 
      WHERE id = ?
    `);

        stmt.run(Math.floor(Date.now() / 1000), folderId);
    }

    /**
     * Add a new folder to watch
     */
    async addFolder(path: string, options: Partial<WatchedFolder> = {}): Promise<number> {
        const stmt = db.prepare(`
      INSERT INTO watched_folders (path, is_active, include_patterns, exclude_patterns, recursive)
      VALUES (?, ?, ?, ?, ?)
    `);

        const result = stmt.run(
            path,
            options.isActive !== false ? 1 : 0,
            JSON.stringify(options.includePatterns || []),
            JSON.stringify(options.excludePatterns || []),
            options.recursive !== false ? 1 : 0
        );

        const folderId = result.lastInsertRowid as number;

        // Start watching immediately if active
        if (options.isActive !== false) {
            await this.watchFolder({
                id: folderId,
                path,
                isActive: true,
                includePatterns: options.includePatterns || [],
                excludePatterns: options.excludePatterns || [],
                recursive: options.recursive !== false,
            });
        }

        return folderId;
    }

    /**
     * Remove a watched folder
     */
    async removeFolder(folderId: number): Promise<void> {
        await this.stopWatchingFolder(folderId);

        const stmt = db.prepare('DELETE FROM watched_folders WHERE id = ?');
        stmt.run(folderId);

        console.log(`✓ Removed watched folder ID: ${folderId}`);
    }

    /**
     * trigger a manual scan of all active folders
     */
    async scanAll(): Promise<void> {
        const folders = this.getWatchedFolders();
        console.log(`🔍 Starting manual scan of ${folders.length} folders...`);

        for (const folder of folders) {
            if (folder.isActive) {
                await this.scanFolder(folder);
            }
        }
        console.log('✅ Manual scan complete');
    }

    /**
     * Scan a specific folder once
     */
    async scanFolder(folder: WatchedFolder): Promise<void> {
        return new Promise((resolve) => {
            console.log(`📂 Scanning: ${folder.path}`);

            const watcher = chokidar.watch(folder.path, {
                persistent: false, // Run once and exit
                ignoreInitial: false,
                followSymlinks: false,
                depth: folder.recursive ? undefined : 0,
                ignored: this.buildIgnorePatterns(folder),
            });

            watcher.on('add', (path, stats) => {
                this.handleFileEvent('add', path, stats);
            });

            watcher.on('error', (error) => {
                console.error(`Scan error for ${folder.path}:`, error);
            });

            watcher.on('ready', () => {
                // With persistent: false, ready is emitted when the initial scan is done.
                // However, chokidar might not auto-close immediately depending on implementation, 
                // but usually persistent:false means it stops after initial scan? 
                // Actually chokidar docs say: "If set to false, the process will not stay alive even if there are watched files..."
                // But we want to know when it's *done* scanning.
                // 'ready' event indicates initial scan is complete.
                console.log(`✓ Finished scanning: ${folder.path}`);
                watcher.close().then(() => resolve());
            });
        });
    }
}

// Export singleton instance
export const fileWatcher = new FileWatcherService();
