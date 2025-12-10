import { promises as fs } from 'fs';
import { join, extname, basename } from 'path';
import { existsSync, statSync } from 'fs';
import { v4 as uuidv4 } from 'uuid';
import type { ScannedFile, EnrichedFile, Recommendation, ExecutionPlan } from '../../types/index.js';

/**
 * Smart Pipeline Service - Orchestrates Discovery → Enrichment → Recommendation → Execution
 */
export class PipelineService {

    /**
     * Phase 1: Discover Files
     * Recursively scan a folder and return basic file metadata
     */
    async discoverFiles(folderPath: string): Promise<ScannedFile[]> {
        console.log(`🔍 Discovery Phase: Scanning ${folderPath}`);

        if (!existsSync(folderPath)) {
            throw new Error(`Folder not found: ${folderPath}`);
        }

        const scannedFiles: ScannedFile[] = [];
        await this.scanDirectory(folderPath, scannedFiles);

        console.log(`✓ Discovered ${scannedFiles.length} files`);
        return scannedFiles;
    }

    private async scanDirectory(dirPath: string, results: ScannedFile[]): Promise<void> {
        const entries = await fs.readdir(dirPath, { withFileTypes: true });

        for (const entry of entries) {
            const fullPath = join(dirPath, entry.name);

            if (entry.isDirectory()) {
                // Recursive scan
                await this.scanDirectory(fullPath, results);
            } else {
                const stats = statSync(fullPath);
                const ext = extname(entry.name).toLowerCase().replace('.', '');

                results.push({
                    path: fullPath,
                    filename: entry.name,
                    extension: ext,
                    size: stats.size,
                    createdAt: Math.floor(stats.birthtimeMs / 1000),
                    modifiedAt: Math.floor(stats.mtimeMs / 1000),
                    isDirectory: false
                });
            }
        }
    }

    /**
     * Phase 2: Enrich Metadata
     * Add classification, tags, and deep analysis
     * NOW PERSISTS TO DATABASE
     */
    async enrichFiles(scannedFiles: ScannedFile[]): Promise<EnrichedFile[]> {
        console.log(`🧠 Enrichment Phase: Processing ${scannedFiles.length} files`);

        const { classificationEngine } = await import('../classifier/index.js');
        const enrichedFiles: EnrichedFile[] = [];

        for (const file of scannedFiles) {
            try {
                // Use classifyFile which saves to database
                const fileRecord = await classificationEngine.classifyFile(file.path);

                // Calculate usage score
                const usageScore = this.calculateUsageScore(file);

                enrichedFiles.push({
                    ...file,
                    id: fileRecord.id,
                    fileType: fileRecord.fileType || 'unknown',
                    category: fileRecord.category || 'uncategorized',
                    tags: fileRecord.tags || [],
                    usageScore,
                    metadata: {}
                });

                console.log(`✓ Enriched and saved: ${file.filename}`);
            } catch (error) {
                console.error(`Failed to enrich ${file.filename}:`, error);
                // Add with minimal enrichment (without DB save)
                enrichedFiles.push({
                    ...file,
                    fileType: 'unknown',
                    category: 'uncategorized',
                    tags: [],
                    metadata: {}
                });
            }
        }

        console.log(`✓ Enriched and persisted ${enrichedFiles.length} files to database`);
        return enrichedFiles;
    }

    private calculateUsageScore(file: ScannedFile): number {
        // Simple heuristic: newer files = higher score
        const ageInDays = (Date.now() / 1000 - file.modifiedAt) / 86400;
        if (ageInDays < 7) return 1.0;
        if (ageInDays < 30) return 0.7;
        if (ageInDays < 90) return 0.4;
        return 0.1;
    }

    /**
     * Phase 3: Generate Recommendations
     * NOTE: This now returns empty recommendations since the new system
     * uses Smart Folders and Automation Presets instead of the old rules engine.
     * The Organize page will show "No recommendations" after scanning.
     */
    async generateRecommendations(enrichedFiles: EnrichedFile[]): Promise<ExecutionPlan> {
        console.log(`📋 Recommendation Phase: Processing ${enrichedFiles.length} files`);

        // In the new design, we don't use the old rules engine
        // Smart Folders and Automation Presets handle organization instead
        const recommendations: Recommendation[] = [];

        // Generate summary
        const summary = {
            moves: 0,
            deletes: 0,
            archives: 0,
            spaceReclaimed: 0
        };

        const plan: ExecutionPlan = {
            id: uuidv4(),
            createdAt: Math.floor(Date.now() / 1000),
            totalFiles: enrichedFiles.length,
            recommendations,
            summary
        };

        console.log(`✓ Scan complete: ${enrichedFiles.length} files analyzed, 0 recommendations (use Smart Folders or Automation Presets for organization)`);
        return plan;
    }

    /**
     * Full Smart Scan: Discovery → Enrichment → Recommendations
     */
    async runSmartScan(folderPath: string): Promise<ExecutionPlan> {
        console.log(`🚀 Starting Smart Scan for: ${folderPath}`);

        const scannedFiles = await this.discoverFiles(folderPath);
        const enrichedFiles = await this.enrichFiles(scannedFiles);
        const plan = await this.generateRecommendations(enrichedFiles);

        console.log(`✅ Smart Scan Complete. Plan ID: ${plan.id}`);
        return plan;
    }
}

export const pipelineService = new PipelineService();
