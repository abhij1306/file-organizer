-- Files table: stores file metadata and classification results
CREATE TABLE IF NOT EXISTS files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    path TEXT NOT NULL UNIQUE,
    filename TEXT NOT NULL,
    extension TEXT,
    mime_type TEXT,
    size_bytes INTEGER,
    created_at INTEGER,
    modified_at INTEGER,
    accessed_at INTEGER,
    
    -- Classification results
    file_type TEXT, -- basic type: document, image, video, audio, etc.
    category TEXT, -- semantic category: invoice, resume, receipt, etc.
    classification_confidence REAL,
    ai_summary TEXT,
    
    -- Metadata
    tags TEXT, -- JSON array of tags
    custom_metadata TEXT, -- JSON object for custom fields
    
    -- Status
    is_duplicate BOOLEAN DEFAULT 0,
    duplicate_group_id INTEGER,
    is_archived BOOLEAN DEFAULT 0,
    is_encrypted BOOLEAN DEFAULT 0,
    
    -- Timestamps
    indexed_at INTEGER DEFAULT (strftime('%s', 'now')),
    last_classified_at INTEGER,
    
    FOREIGN KEY (duplicate_group_id) REFERENCES duplicate_groups(id)
);

-- Duplicate groups
CREATE TABLE IF NOT EXISTS duplicate_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hash TEXT NOT NULL,
    file_count INTEGER DEFAULT 0,
    total_size_bytes INTEGER,
    created_at INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Watched folders
CREATE TABLE IF NOT EXISTS watched_folders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    path TEXT NOT NULL UNIQUE,
    is_active BOOLEAN DEFAULT 1,
    include_patterns TEXT, -- JSON array
    exclude_patterns TEXT, -- JSON array
    recursive BOOLEAN DEFAULT 1,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    last_scanned_at INTEGER
);

-- Rules table: user-defined automation rules
CREATE TABLE IF NOT EXISTS rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT 1,
    priority INTEGER DEFAULT 0,
    
    -- Conditions (JSON)
    conditions TEXT NOT NULL, -- JSON object with condition logic
    
    -- Actions (JSON)
    actions TEXT NOT NULL, -- JSON array of actions
    
    -- Statistics
    execution_count INTEGER DEFAULT 0,
    last_executed_at INTEGER,
    
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    updated_at INTEGER DEFAULT (strftime('%s', 'now'))
);

-- ML History: tracks user actions for habit learning
CREATE TABLE IF NOT EXISTS ml_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_id INTEGER,
    file_path TEXT NOT NULL,
    
    -- Action details
    action_type TEXT NOT NULL, -- move, rename, delete, tag
    source_path TEXT,
    destination_path TEXT,
    
    -- Features at time of action
    features TEXT, -- JSON object with extracted features
    
    -- Context
    time_of_day INTEGER, -- hour 0-23
    day_of_week INTEGER, -- 0-6
    
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    
    FOREIGN KEY (file_id) REFERENCES files(id)
);

-- Audit logs: complete history of all file operations
CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    operation_type TEXT NOT NULL, -- move, copy, rename, delete, tag
    file_path TEXT NOT NULL,
    source_path TEXT,
    destination_path TEXT,
    
    -- Undo information
    can_undo BOOLEAN DEFAULT 1,
    undo_data TEXT, -- JSON with data needed to undo
    undone_at INTEGER,
    
    -- Batch tracking
    batch_id TEXT,
    
    -- Metadata
    triggered_by TEXT, -- rule, ml, manual, cleanup
    rule_id INTEGER,
    
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    
    FOREIGN KEY (rule_id) REFERENCES rules(id)
);

-- Settings table
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at INTEGER DEFAULT (strftime('%s', 'now'))
);

-- Tags table
CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    color TEXT,
    usage_count INTEGER DEFAULT 0,
    created_at INTEGER DEFAULT (strftime('%s', 'now'))
);

-- File tags junction table
CREATE TABLE IF NOT EXISTS file_tags (
    file_id INTEGER NOT NULL,
    tag_id INTEGER NOT NULL,
    confidence REAL DEFAULT 1.0,
    auto_generated BOOLEAN DEFAULT 0,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    
    PRIMARY KEY (file_id, tag_id),
    FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

-- File relationships
CREATE TABLE IF NOT EXISTS file_relationships (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_file_id INTEGER NOT NULL,
    related_file_id INTEGER NOT NULL,
    relationship_type TEXT NOT NULL, -- version, derivative, similar, related
    confidence REAL DEFAULT 1.0,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    
    FOREIGN KEY (source_file_id) REFERENCES files(id) ON DELETE CASCADE,
    FOREIGN KEY (related_file_id) REFERENCES files(id) ON DELETE CASCADE
);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL, -- suggestion, alert, cleanup, insight
    priority TEXT DEFAULT 'normal', -- low, normal, high
    title TEXT NOT NULL,
    message TEXT,
    action_data TEXT, -- JSON with action details
    
    is_read BOOLEAN DEFAULT 0,
    is_dismissed BOOLEAN DEFAULT 0,
    
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    read_at INTEGER,
    dismissed_at INTEGER
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_files_path ON files(path);
CREATE INDEX IF NOT EXISTS idx_files_category ON files(category);
CREATE INDEX IF NOT EXISTS idx_files_created_at ON files(created_at);
CREATE INDEX IF NOT EXISTS idx_files_duplicate ON files(is_duplicate, duplicate_group_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_batch_id ON audit_logs(batch_id);
CREATE INDEX IF NOT EXISTS idx_ml_history_file_path ON ml_history(file_path);
CREATE INDEX IF NOT EXISTS idx_duplicate_groups_hash ON duplicate_groups(hash);
CREATE INDEX IF NOT EXISTS idx_file_relationships_source ON file_relationships(source_file_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at, is_read);
