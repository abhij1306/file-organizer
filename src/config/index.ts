import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export const config = {
    // Server
    port: parseInt(process.env.PORT || '3000', 10),
    nodeEnv: process.env.NODE_ENV || 'development',

    // Database
    dbPath: process.env.DB_PATH || './data/organizer.db',

    // OpenRouter API
    openRouter: {
        apiKey: process.env.OPENROUTER_API_KEY || '',
        model: process.env.OPENROUTER_MODEL || 'kwaipilot/kat-coder-pro-v1',
        baseUrl: 'https://openrouter.ai/api/v1',
    },

    // File Watcher
    fileWatcher: {
        debounceMs: parseInt(process.env.WATCH_DEBOUNCE_MS || '500', 10),
        maxFileSizeMB: parseInt(process.env.MAX_FILE_SIZE_MB || '100', 10),
    },

    // Classification
    classification: {
        confidenceThreshold: parseFloat(process.env.CLASSIFICATION_CONFIDENCE_THRESHOLD || '0.7'),
        enableAI: process.env.ENABLE_AI_CLASSIFICATION === 'true',
        enableOCR: process.env.ENABLE_OCR === 'true',
    },

    // Habit Learning
    habitLearning: {
        enabled: process.env.HABIT_LEARNING_ENABLED === 'true',
        autoActionThreshold: parseFloat(process.env.AUTO_ACTION_CONFIDENCE_THRESHOLD || '0.85'),
    },

    // Cleanup
    cleanup: {
        unusedFileDays: parseInt(process.env.UNUSED_FILE_DAYS || '180', 10),
        largeFileThresholdMB: parseInt(process.env.LARGE_FILE_THRESHOLD_MB || '50', 10),
    },

    // Privacy
    privacy: {
        enableScanner: process.env.ENABLE_PRIVACY_SCANNER === 'true',
    },

    // Notifications
    notifications: {
        digestMode: process.env.NOTIFICATION_DIGEST_MODE || 'daily',
    },
};

export default config;
