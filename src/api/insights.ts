import express, { Request, Response } from 'express';
import db from '../database/db.js';

const router = express.Router();

/**
 * Get storage breakdown by category
 */
router.get('/storage', (req: Request, res: Response) => {
    try {
        const stmt = db.prepare(`
            SELECT 
                COALESCE(category, 'uncategorized') as category,
                SUM(size_bytes) as size,
                COUNT(*) as count
            FROM files
            GROUP BY category
            ORDER BY size DESC
        `);

        const results = stmt.all() as any[];

        // Add colors for visualization
        const colors = ['#6C63FF', '#00C4FF', '#10b981', '#f59e0b', '#FF4F6D', '#8A73FF'];
        const data = results.map((row, idx) => ({
            category: row.category,
            size: row.size || 0,
            count: row.count || 0,
            color: colors[idx % colors.length]
        }));

        res.json(data);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * Get smart suggestions
 */
router.get('/suggestions', (req: Request, res: Response) => {
    try {
        const suggestions: any[] = [];

        // Suggestion 1: Old screenshots
        const screenshotsStmt = db.prepare(`
            SELECT COUNT(*) as count, SUM(size_bytes) as size
            FROM files
            WHERE category = 'screenshot' 
            AND created_at < ?
        `);
        const thirtyDaysAgo = Math.floor(Date.now() / 1000) - (30 * 24 * 60 * 60);
        const screenshots = screenshotsStmt.get(thirtyDaysAgo) as any;

        if (screenshots.count > 0) {
            suggestions.push({
                id: 'old-screenshots',
                icon: '📸',
                message: `${screenshots.count} old screenshots can be archived`,
                action: 'archive-screenshots',
                count: screenshots.count,
                size: screenshots.size
            });
        }

        // Suggestion 2: Large files
        const largeStmt = db.prepare(`
            SELECT COUNT(*) as count, SUM(size_bytes) as size
            FROM files
            WHERE size_bytes > 100000000
        `);
        const large = largeStmt.get() as any;

        if (large.count > 5) {
            suggestions.push({
                id: 'large-files',
                icon: '📊',
                message: `${large.count} large files (>100MB) found`,
                action: 'review-large-files',
                count: large.count,
                size: large.size
            });
        }

        // Suggestion 3: Old downloads
        const downloadsStmt = db.prepare(`
            SELECT COUNT(*) as count, SUM(size_bytes) as size
            FROM files
            WHERE path LIKE '%Downloads%'
            AND created_at < ?
        `);
        const ninetyDaysAgo = Math.floor(Date.now() / 1000) - (90 * 24 * 60 * 60);
        const downloads = downloadsStmt.get(ninetyDaysAgo) as any;

        if (downloads.count > 10) {
            suggestions.push({
                id: 'old-downloads',
                icon: '📥',
                message: `${downloads.count} files in Downloads older than 90 days`,
                action: 'clean-downloads',
                count: downloads.count,
                size: downloads.size
            });
        }

        res.json(suggestions);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * Get largest files
 */
router.get('/large-files', (req: Request, res: Response) => {
    try {
        const stmt = db.prepare(`
            SELECT filename, path, size_bytes as size, category
            FROM files
            ORDER BY size_bytes DESC
            LIMIT 20
        `);

        const files = stmt.all();
        res.json(files);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
