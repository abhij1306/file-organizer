import express, { Request, Response } from 'express';
import db from '../database/db.js';

const router = express.Router();

// Smart Folder Templates
const SMART_FOLDERS = [
    {
        id: 'documents',
        name: 'Documents',
        icon: '📄',
        description: 'Auto-organize invoices, receipts, contracts, and reports',
        enabled: false,
        rules: [
            'Move invoices to Finance/Invoices',
            'Move receipts to Finance/Receipts',
            'Move contracts to Legal/Contracts',
            'Archive documents older than 1 year'
        ]
    },
    {
        id: 'media',
        name: 'Media',
        icon: '📸',
        description: 'Organize photos, screenshots, videos, and memes',
        enabled: false,
        rules: [
            'Move screenshots to Screenshots/YYYY-MM',
            'Move photos to Photos/YYYY-MM',
            'Move memes to Entertainment/Memes',
            'Delete screenshots older than 90 days'
        ]
    },
    {
        id: 'downloads',
        name: 'Downloads',
        icon: '📥',
        description: 'Clean and organize download folder',
        enabled: false,
        rules: [
            'Move installers to Software/',
            'Archive files older than 30 days',
            'Delete temp files automatically',
            'Organize by file type'
        ]
    },
    {
        id: 'work',
        name: 'Work',
        icon: '💼',
        description: 'Organize projects, presentations, and spreadsheets',
        enabled: false,
        rules: [
            'Move presentations to Work/Presentations',
            'Move spreadsheets to Work/Data',
            'Group by project name',
            'Archive completed projects'
        ]
    }
];

/**
 * Get all smart folders
 */
router.get('/', (req: Request, res: Response) => {
    try {
        // In a real app, load enabled state from DB
        // For now, return templates with preview counts
        const foldersWithCounts = SMART_FOLDERS.map(folder => {
            let previewCount = 0;

            // Calculate preview count based on folder type
            if (folder.id === 'documents') {
                const stmt = db.prepare(`
                    SELECT COUNT(*) as count
                    FROM files
                    WHERE category IN ('invoice', 'receipt', 'contract', 'document')
                `);
                previewCount = (stmt.get() as any)?.count || 0;
            } else if (folder.id === 'media') {
                const stmt = db.prepare(`
                    SELECT COUNT(*) as count
                    FROM files
                    WHERE category IN ('screenshot', 'photo', 'meme', 'image')
                `);
                previewCount = (stmt.get() as any)?.count || 0;
            } else if (folder.id === 'downloads') {
                const stmt = db.prepare(`
                    SELECT COUNT(*) as count
                    FROM files
                    WHERE path LIKE '%Downloads%'
                `);
                previewCount = (stmt.get() as any)?.count || 0;
            }

            return { ...folder, previewCount };
        });

        res.json(foldersWithCounts);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * Toggle smart folder
 */
router.put('/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const { enabled } = req.body;

    // In a real app, save to DB
    res.json({ success: true, id, enabled });
});

/**
 * Preview smart folder
 */
router.get('/:id/preview', (req: Request, res: Response) => {
    const { id } = req.params;

    try {
        let files: any[] = [];

        if (id === 'documents') {
            const stmt = db.prepare(`
                SELECT filename, path, category
                FROM files
                WHERE category IN ('invoice', 'receipt', 'contract', 'document')
                LIMIT 50
            `);
            files = (stmt.all() as any[]).map(f => ({
                filename: f.filename,
                action: 'Move',
                destination: `Finance/${f.category}s/`
            }));
        } else if (id === 'media') {
            const stmt = db.prepare(`
                SELECT filename, path, category
                FROM files
                WHERE category IN ('screenshot', 'photo', 'meme')
                LIMIT 50
            `);
            files = (stmt.all() as any[]).map(f => ({
                filename: f.filename,
                action: 'Move',
                destination: f.category === 'screenshot' ? 'Screenshots/' : 'Photos/'
            }));
        } else if (id === 'downloads') {
            const stmt = db.prepare(`
                SELECT filename, path, extension
                FROM files
                WHERE path LIKE '%Downloads%'
                LIMIT 50
            `);
            files = (stmt.all() as any[]).map(f => ({
                filename: f.filename,
                action: 'Move',
                destination: `Organized/${f.extension}/`
            }));
        }

        res.json(files);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * Apply smart folder
 */
router.post('/:id/apply', async (req: Request, res: Response) => {
    const { id } = req.params;

    try {
        // In a real app, execute the organization based on folder rules
        // For now, just return success
        res.json({ success: true, message: `Smart Folder "${id}" applied` });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
