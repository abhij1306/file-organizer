import express, { Request, Response } from 'express';
import db from '../database/db.js';

const router = express.Router();

/**
 * Scan for cleanup opportunities
 */
router.get('/scan', (req: Request, res: Response) => {
    try {
        const categories = [];

        // 1. Temp Files (Safe)
        const tempStmt = db.prepare(`
            SELECT COUNT(*) as count, SUM(size_bytes) as size
            FROM files
            WHERE filename LIKE '%.tmp' OR filename LIKE '%~%' OR path LIKE '%temp%'
        `);
        const temp = tempStmt.get() as any;
        if (temp.count > 0) {
            categories.push({
                id: 'temp',
                name: 'Temp Files',
                icon: '🗑️',
                description: 'Temporary and cache files',
                size: temp.size || 0,
                count: temp.count || 0,
                safety: 'safe',
                selected: true
            });
        }

        // 2. Old Downloads (Review)
        const downloadsStmt = db.prepare(`
            SELECT COUNT(*) as count, SUM(size_bytes) as size
            FROM files
            WHERE path LIKE '%Downloads%'
            AND created_at < ?
        `);
        const ninetyDaysAgo = Math.floor(Date.now() / 1000) - (90 * 24 * 60 * 60);
        const downloads = downloadsStmt.get(ninetyDaysAgo) as any;
        if (downloads.count > 0) {
            categories.push({
                id: 'old-downloads',
                name: 'Old Downloads',
                icon: '📥',
                description: 'Files in Downloads older than 90 days',
                size: downloads.size || 0,
                count: downloads.count || 0,
                safety: 'review',
                selected: false
            });
        }

        // 3. Duplicates (Review)
        const dupStmt = db.prepare(`
            SELECT COUNT(*) as count, SUM(size_bytes) as size
            FROM files
            WHERE duplicate_group_id IS NOT NULL
        `);
        const duplicates = dupStmt.get() as any;
        if (duplicates.count > 0) {
            categories.push({
                id: 'duplicates',
                name: 'Duplicate Files',
                icon: '📋',
                description: 'Identical files in different locations',
                size: duplicates.size || 0,
                count: duplicates.count || 0,
                safety: 'review',
                selected: false
            });
        }

        // 4. Large Files (Careful)
        const largeStmt = db.prepare(`
            SELECT COUNT(*) as count, SUM(size_bytes) as size
            FROM files
            WHERE size_bytes > 100000000
        `);
        const large = largeStmt.get() as any;
        if (large.count > 0) {
            categories.push({
                id: 'large-files',
                name: 'Large Files',
                icon: '📊',
                description: 'Files larger than 100MB',
                size: large.size || 0,
                count: large.count || 0,
                safety: 'careful',
                selected: false
            });
        }

        // 5. Old Screenshots (Safe)
        const screenshotsStmt = db.prepare(`
            SELECT COUNT(*) as count, SUM(size_bytes) as size
            FROM files
            WHERE category = 'screenshot'
            AND created_at < ?
        `);
        const sixtyDaysAgo = Math.floor(Date.now() / 1000) - (60 * 24 * 60 * 60);
        const screenshots = screenshotsStmt.get(sixtyDaysAgo) as any;
        if (screenshots.count > 0) {
            categories.push({
                id: 'old-screenshots',
                name: 'Old Screenshots',
                icon: '📸',
                description: 'Screenshots older than 60 days',
                size: screenshots.size || 0,
                count: screenshots.count || 0,
                safety: 'safe',
                selected: true
            });
        }

        res.json(categories);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * Execute cleanup
 */
router.post('/execute', async (req: Request, res: Response) => {
    const { categories } = req.body;

    try {
        let freedSpace = 0;

        // In a real app, execute actual cleanup based on categories
        // For now, just return mock success

        for (const categoryId of categories) {
            if (categoryId === 'temp') {
                // Delete temp files
                freedSpace += 50000000; // Mock 50MB
            } else if (categoryId === 'old-screenshots') {
                // Delete old screenshots
                freedSpace += 30000000; // Mock 30MB
            }
        }

        res.json({ success: true, freedSpace });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
