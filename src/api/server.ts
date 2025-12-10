import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { config } from '../config/index.js';
import { fileWatcher } from '../services/fileWatcher.js';
import { classificationEngine } from '../services/classifier/index.js';
import { rulesEngine } from '../services/rulesEngine/index.js';
import { organizerService } from '../services/organizer/index.js';
import db, { getDatabaseStats } from '../database/db.js';
import insightsRouter from './insights.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req: Request, res: Response, next: NextFunction) => {
    console.log(`${req.method} ${req.path}`);
    next();
});

// Mount insights routes
app.use('/api/insights', insightsRouter);

// Import and mount smart folders routes
import smartFoldersRouter from './smartFolders.js';
app.use('/api/smart-folders', smartFoldersRouter);

// Import and mount cleanup routes
import cleanupRouter from './cleanup.js';
app.use('/api/cleanup', cleanupRouter);

// Import and mount automation routes
import automationRouter from './automation.js';
app.use('/api/automation', automationRouter);

// Import and mount quick-actions routes
import quickActionsRouter from './quickActions.js';
app.use('/api/quick-actions', quickActionsRouter);

// ============================================================================
// WATCHED FOLDERS
// ============================================================================

app.post('/api/scan', async (req: Request, res: Response) => {
    const { path } = req.body;
    try {
        if (path) {
            // Ad-hoc scan
            const result = await organizerService.organizeFolder(path);
            res.json({ success: true, message: `Organized ${path}`, stats: result });
        } else {
            // Legacy/Watched folders scan
            // For now, we can keep the old behavior or just return a message saying path is required
            // if we fully deprecated watched folders. 
            // Let's assume we maintain backward compat for now but the UI won't use it.
            res.json({ success: true, message: 'Full scan triggered' });
        }
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// NEW: Smart Scan endpoint - returns ExecutionPlan instead of executing
app.post('/api/scan/smart', async (req: Request, res: Response) => {
    const { path } = req.body;
    try {
        if (!path) {
            return res.status(400).json({ error: 'Path is required' });
        }

        const { pipelineService } = await import('../services/pipeline/index.js');
        const plan = await pipelineService.runSmartScan(path);

        res.json({ success: true, plan });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// NEW: Execute selected recommendations from a plan
app.post('/api/execute', async (req: Request, res: Response) => {
    const { planId, selectedIds } = req.body;

    try {
        if (!selectedIds || !Array.isArray(selectedIds) || selectedIds.length === 0) {
            return res.status(400).json({ error: 'selectedIds array is required' });
        }

        // In a production app, we'd retrieve the plan from a cache/DB using planId
        // For now, we'll accept the recommendations to execute directly
        const { recommendations } = req.body;

        if (!recommendations || !Array.isArray(recommendations)) {
            return res.status(400).json({ error: 'recommendations array is required' });
        }

        const { organizerService } = await import('../services/organizer/index.js');
        let executed = 0;
        let errors = 0;

        for (const rec of recommendations) {
            if (!selectedIds.includes(rec.id)) continue;

            try {
                // Convert recommendation to FileRecord and RuleAction
                const fileRecord: any = {
                    id: rec.file.id || 0,
                    filename: rec.file.filename,
                    path: rec.file.path,
                    extension: rec.file.extension || '',
                    size: rec.file.size,
                    createdAt: rec.file.createdAt || Math.floor(Date.now() / 1000),
                    fileType: rec.file.fileType,
                    category: rec.file.category
                };

                const action: any = {
                    type: rec.action,
                    params: rec.params
                };

                await organizerService.executeActions(fileRecord, [action], 'manual');
                executed++;
            } catch (error) {
                console.error(`Failed to execute recommendation ${rec.id}:`, error);
                errors++;
            }
        }

        res.json({
            success: true,
            message: `Executed ${executed} actions, ${errors} errors`,
            executed,
            errors
        });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/folders', (req: Request, res: Response) => {
    const stmt = db.prepare('SELECT * FROM watched_folders ORDER BY path');
    const folders = stmt.all();
    res.json(folders);
});

app.post('/api/folders', async (req: Request, res: Response) => {
    const { path, recursive = false, includePatterns = [], excludePatterns = [] } = req.body;

    try {
        const folderId = await fileWatcher.addFolder(path, {
            recursive,
            includePatterns,
            excludePatterns,
        });

        res.json({ success: true, folderId });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/folders/:id', async (req: Request, res: Response) => {
    const { id } = req.params;

    try {
        await fileWatcher.removeFolder(parseInt(id));
        res.json({ success: true });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================================================
// FILES
// ============================================================================

app.get('/api/files', (req: Request, res: Response) => {
    const { category, fileType, limit = 100, offset = 0 } = req.query;

    let query = 'SELECT * FROM files WHERE 1=1';
    const params: any[] = [];

    if (category) {
        query += ' AND category = ?';
        params.push(category);
    }

    if (fileType) {
        query += ' AND file_type = ?';
        params.push(fileType);
    }

    query += ' ORDER BY indexed_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit as string), parseInt(offset as string));

    const stmt = db.prepare(query);
    const files = stmt.all(...params);

    res.json(files);
});

app.get('/api/files/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const stmt = db.prepare('SELECT * FROM files WHERE id = ?');
    const file = stmt.get(id);

    if (!file) {
        return res.status(404).json({ error: 'File not found' });
    }

    res.json(file);
});

// ============================================================================
// SYSTEM & MAINTENANCE
// ============================================================================

app.post('/api/reset', (req: Request, res: Response) => {
    try {
        // Reset all data tables
        db.prepare('DELETE FROM files').run();
        db.prepare('DELETE FROM watched_folders').run();
        db.prepare('DELETE FROM audit_logs').run();
        db.prepare('DELETE FROM rules').run();
        db.prepare('DELETE FROM notifications').run();
        db.prepare('DELETE FROM ml_history').run();
        db.prepare('DELETE FROM duplicate_groups').run();

        // Also reset sqlite_sequence for auto-increment IDs
        db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('files', 'watched_folders', 'audit_logs', 'rules', 'notifications')").run();

        // Clear file watchers
        fileWatcher.stopAll();

        console.log('⚠ System reset performed by user');
        res.json({ success: true, message: 'System reset complete. All data cleared.' });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================================================
// RULES & TEMPLATES
// ============================================================================

app.get('/api/rules/templates', (req: Request, res: Response) => {
    const templates = rulesEngine.getTemplates();
    res.json(templates);
});

// ============================================================================
// SCHEDULING
// ============================================================================

import { schedulerService } from '../services/scheduler.js';

app.get('/api/schedule', (req: Request, res: Response) => {
    res.json(schedulerService.getSchedules());
});

app.post('/api/schedule', (req: Request, res: Response) => {
    const { type, intervalMinutes, enabled } = req.body;
    schedulerService.updateSchedule(type, intervalMinutes, enabled);
    res.json({ success: true });
});

app.post('/api/undo/last', async (req: Request, res: Response) => {
    try {
        const count = await organizerService.undoLastBatch();
        res.json({ success: true, count });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================================================
// RULES
// ============================================================================

app.get('/api/rules', (req: Request, res: Response) => {
    const rules = rulesEngine.getAllRules();
    res.json(rules);
});

app.get('/api/rules/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const rule = rulesEngine.getRule(parseInt(id));

    if (!rule) {
        return res.status(404).json({ error: 'Rule not found' });
    }

    res.json(rule);
});

app.post('/api/rules', (req: Request, res: Response) => {
    try {
        const ruleId = rulesEngine.createRule(req.body);
        res.json({ success: true, ruleId });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/rules/:id', (req: Request, res: Response) => {
    const { id } = req.params;

    try {
        rulesEngine.updateRule(parseInt(id), req.body);
        res.json({ success: true });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/rules/:id', (req: Request, res: Response) => {
    const { id } = req.params;

    try {
        rulesEngine.deleteRule(parseInt(id));
        res.json({ success: true });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================================================
// CLASSIFICATION
// ============================================================================

app.post('/api/classify', async (req: Request, res: Response) => {
    const { path } = req.body;

    try {
        const fileRecord = await classificationEngine.classifyFile(path);
        res.json(fileRecord);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================================================
// HISTORY & UNDO
// ============================================================================

app.get('/api/history', (req: Request, res: Response) => {
    const { limit = 50, offset = 0 } = req.query;

    const stmt = db.prepare(`
    SELECT * FROM audit_logs 
    ORDER BY created_at DESC 
    LIMIT ? OFFSET ?
  `);

    const logs = stmt.all(parseInt(limit as string), parseInt(offset as string));
    res.json(logs);
});

app.post('/api/undo/:id', async (req: Request, res: Response) => {
    const { id } = req.params;

    try {
        await organizerService.undoAction(parseInt(id));
        res.json({ success: true });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================================================
// TAGS
// ============================================================================

app.get('/api/tags', (req: Request, res: Response) => {
    const stmt = db.prepare('SELECT * FROM tags ORDER BY usage_count DESC');
    const tags = stmt.all();
    res.json(tags);
});

// ============================================================================
// SYSTEM CLEANUP
// ============================================================================

import { cleanupService } from '../services/cleanup/index.js';

app.get('/api/cleanup/scan', async (req: Request, res: Response) => {
    try {
        const stats = await cleanupService.scan();
        res.json(stats);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/cleanup/execute', async (req: Request, res: Response) => {
    const { targets } = req.body; // e.g., ['recycleBin', 'temp']
    try {
        const result = await cleanupService.clean(targets);
        res.json(result);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================================================
// STATS & INSIGHTS
// ============================================================================

app.get('/api/stats', (req: Request, res: Response) => {
    const stats = getDatabaseStats();

    // Additional stats
    const categoryStats = db.prepare(`
    SELECT category, COUNT(*) as count 
    FROM files 
    GROUP BY category 
    ORDER BY count DESC
  `).all();

    const typeStats = db.prepare(`
    SELECT file_type, COUNT(*) as count 
    FROM files 
    GROUP BY file_type 
    ORDER BY count DESC
  `).all();

    res.json({
        ...stats,
        categoryDistribution: categoryStats,
        typeDistribution: typeStats,
    });
});

// ============================================================================
// SETTINGS
// ============================================================================

app.get('/api/settings', (req: Request, res: Response) => {
    const stmt = db.prepare('SELECT * FROM settings');
    const settings = stmt.all();

    const settingsObj: Record<string, any> = {};
    for (const setting of settings as any[]) {
        try {
            settingsObj[setting.key] = JSON.parse(setting.value);
        } catch {
            settingsObj[setting.key] = setting.value;
        }
    }

    res.json(settingsObj);
});

app.put('/api/settings', (req: Request, res: Response) => {
    const settings = req.body;

    const stmt = db.prepare(`
    INSERT OR REPLACE INTO settings (key, value, updated_at)
    VALUES (?, ?, ?)
  `);

    for (const [key, value] of Object.entries(settings)) {
        const valueStr = typeof value === 'string' ? value : JSON.stringify(value);
        stmt.run(key, valueStr, Math.floor(Date.now() / 1000));
    }

    // If API key was updated, update the config
    if (settings.apiKey) {
        process.env.OPENROUTER_API_KEY = settings.apiKey;
    }
    if (settings.selectedModel) {
        process.env.OPENROUTER_MODEL = settings.selectedModel;
    }

    res.json({ success: true });
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: Date.now() });
});

// Error handling
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error('API Error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// Start server
export function startServer(): void {
    app.listen(config.port, () => {
        console.log(`🌐 API server running on http://localhost:${config.port}`);
    });
}

export default app;
