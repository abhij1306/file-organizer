import fs from 'fs';
import path from 'path';
import os from 'os';
import { exec } from 'child_process';
import util from 'util';

const execPromise = util.promisify(exec);

export interface CleanupStats {
    recycleBin: { size: number; count: number; error?: string };
    tempFiles: { size: number; count: number };
    browserCache: { size: number; count: number; paths: string[] };
}

export class CleanupService {

    /**
     * Scan system for cleanup targets
     */
    async scan(): Promise<CleanupStats> {
        const stats: CleanupStats = {
            recycleBin: { size: 0, count: 0 },
            tempFiles: { size: 0, count: 0 },
            browserCache: { size: 0, count: 0, paths: [] }
        };

        // 1. Scan Recycle Bin (Windows only)
        try {
            if (process.platform === 'win32') {
                const { stdout } = await execPromise('powershell -Command "Get-RecycleBin | Measure-Object -Property Size -Sum | Select-Object Count, Sum | ConvertTo-Json"');
                const result = JSON.parse(stdout);
                if (result) {
                    stats.recycleBin = {
                        count: result.Count || 0,
                        size: result.Sum || 0
                    };
                }
            }
        } catch (error: any) {
            console.error('Error scanning Recycle Bin:', error.message);
            stats.recycleBin.error = 'Failed to scan Recycle Bin';
        }

        // 2. Scan Temp Files
        try {
            const tempDir = os.tmpdir();
            const tempStats = await this.getFolderStats(tempDir);
            stats.tempFiles = tempStats;
        } catch (error) {
            console.error('Error scanning Temp:', error);
        }

        // 3. Scan Browser Cache (Chrome/Edge Standard Paths)
        try {
            const localAppData = process.env.LOCALAPPDATA;
            if (localAppData) {
                const browserPaths = [
                    path.join(localAppData, 'Google', 'Chrome', 'User Data', 'Default', 'Cache', 'Cache_Data'),
                    path.join(localAppData, 'Microsoft', 'Edge', 'User Data', 'Default', 'Cache', 'Cache_Data'),
                ];

                for (const cachePath of browserPaths) {
                    if (fs.existsSync(cachePath)) {
                        const cacheStats = await this.getFolderStats(cachePath);
                        stats.browserCache.size += cacheStats.size;
                        stats.browserCache.count += cacheStats.count;
                        stats.browserCache.paths.push(cachePath);
                    }
                }
            }
        } catch (error) {
            console.error('Error scanning Browser Cache:', error);
        }

        return stats;
    }

    /**
     * Execute cleanup
     */
    async clean(targets: Array<'recycleBin' | 'temp' | 'browser'>): Promise<{ success: boolean; message: string }> {
        const results: string[] = [];

        for (const target of targets) {
            try {
                if (target === 'recycleBin' && process.platform === 'win32') {
                    await execPromise('powershell -Command "Clear-RecycleBin -Force -ErrorAction SilentlyContinue"');
                    results.push('Recycle Bin emptied');
                }

                if (target === 'temp') {
                    const tempDir = os.tmpdir();
                    await this.cleanFolder(tempDir);
                    results.push('Temp files cleared');
                }

                if (target === 'browser') {
                    const localAppData = process.env.LOCALAPPDATA;
                    if (localAppData) {
                        const browserPaths = [
                            path.join(localAppData, 'Google', 'Chrome', 'User Data', 'Default', 'Cache', 'Cache_Data'),
                            path.join(localAppData, 'Microsoft', 'Edge', 'User Data', 'Default', 'Cache', 'Cache_Data'),
                        ];
                        for (const cachePath of browserPaths) {
                            if (fs.existsSync(cachePath)) {
                                await this.cleanFolder(cachePath);
                            }
                        }
                        results.push('Browser cache cleared');
                    }
                }
            } catch (error: any) {
                console.error(`Error cleaning ${target}:`, error);
                results.push(`Failed to clean ${target}: ${error.message}`);
            }
        }

        return { success: true, message: results.join(', ') };
    }

    /**
     * Helper to get recursive folder stats
     * Note: limiting depth to avoid performance issues in deep temp structures
     */
    private async getFolderStats(folderPath: string, depth = 0): Promise<{ size: number; count: number }> {
        let size = 0;
        let count = 0;
        if (depth > 3) return { size, count };

        try {
            const files = await fs.promises.readdir(folderPath, { withFileTypes: true });

            for (const file of files) {
                const fullPath = path.join(folderPath, file.name);
                try {
                    // Skip locked files or system files often found in temp
                    if (file.name.includes('lock') || file.name.startsWith('~')) continue;

                    if (file.isDirectory()) {
                        const subStats = await this.getFolderStats(fullPath, depth + 1);
                        size += subStats.size;
                        count += subStats.count;
                    } else {
                        const stat = await fs.promises.stat(fullPath);
                        size += stat.size;
                        count++;
                    }
                } catch {
                    // Ignore access errors
                }
            }
        } catch {
            // Ignore readdir errors
        }

        return { size, count };
    }

    /**
     * Helper to clean folder contents
     */
    private async cleanFolder(folderPath: string): Promise<void> {
        try {
            const files = await fs.promises.readdir(folderPath);
            for (const file of files) {
                const fullPath = path.join(folderPath, file.name);
                try {
                    const stat = await fs.promises.stat(fullPath);
                    if (stat.isDirectory()) {
                        // For temp, we often want to delete subfolders too, but be careful
                        // using recursive rmdir
                        await fs.promises.rm(fullPath, { recursive: true, force: true });
                    } else {
                        await fs.promises.unlink(fullPath);
                    }
                } catch {
                    // Ignore busy/locked files
                    console.log(`Skipped locked file: ${file}`);
                }
            }
        } catch (error) {
            console.error(`Error cleaning folder ${folderPath}:`, error);
        }
    }
}

export const cleanupService = new CleanupService();
