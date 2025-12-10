import { fileWatcher } from './services/fileWatcher.js';
import { classificationEngine } from './services/classifier/index.js';
import { rulesEngine } from './services/rulesEngine/index.js';
import { organizerService } from './services/organizer/index.js';
import db from './database/db.js';
import { config } from './config/index.js';
import type { FileEvent } from './services/fileWatcher.js';

/**
 * Main application orchestrator
 */
class FileOrganizerApp {
    private isRunning = false;

    async start(): Promise<void> {
        console.log('🚀 Starting Smart File Organizer...\n');

        // Initialize database
        console.log('📊 Database initialized');

        // Set up file event processing
        this.setupEventHandlers();

        // Start file watchers
        // User requested no auto-watching. Only manual scans or scheduled runs.
        // await fileWatcher.startAll();
        console.log('ℹ️ Auto-watch is disabled. Trigger a scan manually via API or verify scheduled tasks.');

        this.isRunning = true;
        console.log('\n✅ Smart File Organizer is running!');
        console.log(`📡 API server will be available at http://localhost:${config.port}\n`);
    }

    /**
     * Set up event handlers for file processing pipeline
     */
    private setupEventHandlers(): void {
        fileWatcher.on('fileEvent', async (event: FileEvent) => {
            try {
                await this.processFileEvent(event);
            } catch (error) {
                console.error('Error processing file event:', error);
            }
        });
    }

    /**
     * Process a file event through the complete pipeline
     */
    private async processFileEvent(event: FileEvent): Promise<void> {
        const { type, path } = event;

        // Skip deleted files
        if (type === 'unlink') {
            const stmt = db.prepare('DELETE FROM files WHERE path = ?');
            stmt.run(path);
            return;
        }

        // Classify the file
        const fileRecord = await classificationEngine.classifyFile(path);

        // Evaluate rules
        const actions = await rulesEngine.evaluateFile(fileRecord);

        // Execute actions if any
        if (actions.length > 0) {
            await organizerService.executeActions(fileRecord, actions, 'rule');
        }
    }

    async stop(): Promise<void> {
        console.log('\n🛑 Stopping Smart File Organizer...');

        await fileWatcher.stopAll();

        this.isRunning = false;
        console.log('✅ Stopped successfully');
    }
}

// Create and export app instance
export const app = new FileOrganizerApp();

// Handle graceful shutdown
process.on('SIGINT', async () => {
    await app.stop();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    await app.stop();
    process.exit(0);
});

// Start the application
if (import.meta.url === `file://${process.argv[1]}`) {
    app.start().catch(error => {
        console.error('Failed to start application:', error);
        process.exit(1);
    });
}
