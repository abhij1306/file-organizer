import express, { Request, Response } from 'express';

const router = express.Router();

// Automation Presets
const PRESETS = [
    {
        id: 'downloads-organizer',
        name: 'Downloads Organizer',
        icon: '📥',
        description: 'Keep your Downloads folder clean and organized',
        rules: [
            'Move installers (.exe, .msi) to Software/',
            'Archive files older than 30 days',
            'Delete temp files automatically',
            'Organize by file type'
        ],
        enabled: false,
        executionCount: 0
    },
    {
        id: 'screenshot-manager',
        name: 'Screenshot Manager',
        icon: '📸',
        description: 'Auto-organize screenshots by date',
        rules: [
            'Move to Screenshots/YYYY-MM/',
            'Delete screenshots older than 90 days',
            'Rename with timestamp',
            'Archive old screenshots'
        ],
        enabled: false,
        executionCount: 0
    },
    {
        id: 'document-sorter',
        name: 'Document Sorter',
        icon: '📄',
        description: 'Organize documents by type',
        rules: [
            'Move invoices to Finance/Invoices',
            'Move receipts to Finance/Receipts',
            'Move contracts to Legal/',
            'Archive documents older than 1 year'
        ],
        enabled: false,
        executionCount: 0
    },
    {
        id: 'media-organizer',
        name: 'Media Organizer',
        icon: '🎬',
        description: 'Sort photos and videos by date',
        rules: [
            'Move photos to Photos/YYYY-MM',
            'Move videos to Videos/YYYY-MM',
            'Delete duplicates',
            'Compress large images'
        ],
        enabled: false,
        executionCount: 0
    },
    {
        id: 'workspace-cleaner',
        name: 'Workspace Cleaner',
        icon: '💼',
        description: 'Keep your work folders tidy',
        rules: [
            'Archive completed projects',
            'Delete temp work files',
            'Organize by project name',
            'Move old files to Archive/'
        ],
        enabled: false,
        executionCount: 0
    }
];

/**
 * Get all presets
 */
router.get('/presets', (req: Request, res: Response) => {
    // In a real app, load from DB
    res.json(PRESETS);
});

/**
 * Toggle preset
 */
router.put('/presets/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const { enabled } = req.body;

    // In a real app, save to DB
    res.json({ success: true, id, enabled });
});

export default router;
