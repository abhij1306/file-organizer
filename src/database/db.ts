import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DB_PATH = process.env.DB_PATH || './data/organizer.db';

// Ensure data directory exists
const dataDir = dirname(DB_PATH);
if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
}

let SQL: any;
let db: SqlJsDatabase;

/**
 * Initialize SQL.js and database
 */
export async function initializeDatabase(): Promise<void> {
    // Initialize SQL.js
    SQL = await initSqlJs();

    // Load existing database or create new one
    if (existsSync(DB_PATH)) {
        const buffer = readFileSync(DB_PATH);
        db = new SQL.Database(buffer);
    } else {
        db = new SQL.Database();
    }

    // Load and execute schema
    const schemaPath = join(__dirname, 'schema.sql');
    const schema = readFileSync(schemaPath, 'utf-8');
    db.exec(schema);

    // Save database
    saveDatabase();

    console.log('✓ Database initialized successfully');
}

/**
 * Save database to disk
 */
function saveDatabase(): void {
    const data = db.export();
    const buffer = Buffer.from(data);
    writeFileSync(DB_PATH, buffer);
}

/**
 * Prepare statement wrapper
 */
export function prepare(sql: string) {
    return {
        run: (...params: any[]) => {
            db.run(sql, params);
            saveDatabase();
            return { lastInsertRowid: getLastInsertRowId(), changes: db.getRowsModified() };
        },
        get: (...params: any[]) => {
            const stmt = db.prepare(sql);
            stmt.bind(params);
            if (stmt.step()) {
                const row = stmt.getAsObject();
                stmt.free();
                return row;
            }
            stmt.free();
            return undefined;
        },
        all: (...params: any[]) => {
            const stmt = db.prepare(sql);
            stmt.bind(params);
            const results: any[] = [];
            while (stmt.step()) {
                results.push(stmt.getAsObject());
            }
            stmt.free();
            return results;
        },
    };
}

/**
 * Get last insert row ID
 */
function getLastInsertRowId(): number {
    const stmt = db.prepare('SELECT last_insert_rowid() as id');
    stmt.step();
    const result = stmt.getAsObject();
    stmt.free();
    return result.id as number;
}

/**
 * Execute SQL
 */
export function exec(sql: string): void {
    db.exec(sql);
    saveDatabase();
}

/**
 * Get database statistics
 */
export function getDatabaseStats() {
    const stats = {
        files: prepare('SELECT COUNT(*) as count FROM files').get() as { count: number },
        rules: prepare('SELECT COUNT(*) as count FROM rules WHERE is_active = 1').get() as { count: number },
        watchedFolders: prepare('SELECT COUNT(*) as count FROM watched_folders WHERE is_active = 1').get() as { count: number },
        auditLogs: prepare('SELECT COUNT(*) as count FROM audit_logs').get() as { count: number },
        tags: prepare('SELECT COUNT(*) as count FROM tags').get() as { count: number },
    };

    return stats;
}

/**
 * Clean up old audit logs (keep only 30 days)
 */
export function cleanupOldLogs(): void {
    const thirtyDaysAgo = Math.floor(Date.now() / 1000) - (30 * 24 * 60 * 60);

    prepare(`
    DELETE FROM audit_logs 
    WHERE created_at < ? AND can_undo = 0
  `).run(thirtyDaysAgo);

    console.log('✓ Cleaned up old audit logs');
}

/**
 * Close database connection
 */
export function closeDatabase(): void {
    saveDatabase();
    db.close();
    console.log('✓ Database connection closed');
}

// Initialize on import
await initializeDatabase();

// Export db object with prepare method
export default { prepare, exec };
