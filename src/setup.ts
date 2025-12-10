// Simple test script to add a default watched folder and create sample rules
import db from './database/db.js';
import { fileWatcher } from './services/fileWatcher.js';
import { rulesEngine } from './services/rulesEngine/index.js';
import { join } from 'path';
import { homedir } from 'os';

async function setupDefaults() {
    console.log('🔧 Setting up default configuration...\n');

    // Downloads folder is no longer added by default to respect user preference
    // for manual permission and to prevent initial overload.
    /*
    const downloadsPath = join(homedir(), 'Downloads');

    try {
        const folderId = await fileWatcher.addFolder(downloadsPath, {
            recursive: false,
            excludePatterns: ['*.tmp', '*.crdownload', '*.part'],
        });

        console.log(`✓ Added Downloads folder (ID: ${folderId})`);
    } catch (error) {
        console.log('⚠ Downloads folder may already be added');
    }
    */

    // Create sample rules
    const sampleRules = [
        {
            name: 'Organize PDFs',
            description: 'Move PDF documents to Documents/PDFs folder',
            isActive: true,
            priority: 10,
            conditions: {
                operator: 'AND' as const,
                conditions: [
                    {
                        field: 'extension' as const,
                        operator: 'equals' as const,
                        value: 'pdf',
                    },
                ],
            },
            actions: [
                {
                    type: 'move' as const,
                    params: {
                        destination: join(homedir(), 'Documents', 'PDFs'),
                    },
                },
                {
                    type: 'tag' as const,
                    params: {
                        tags: ['document', 'pdf'],
                    },
                },
            ],
        },
        {
            name: 'Organize Images',
            description: 'Move images to Pictures folder',
            isActive: true,
            priority: 10,
            conditions: {
                operator: 'OR' as const,
                conditions: [
                    {
                        field: 'extension' as const,
                        operator: 'equals' as const,
                        value: 'jpg',
                    },
                    {
                        field: 'extension' as const,
                        operator: 'equals' as const,
                        value: 'jpeg',
                    },
                    {
                        field: 'extension' as const,
                        operator: 'equals' as const,
                        value: 'png',
                    },
                ],
            },
            actions: [
                {
                    type: 'move' as const,
                    params: {
                        destination: join(homedir(), 'Pictures', 'Downloads'),
                    },
                },
            ],
        },
        {
            name: 'Tag Invoices',
            description: 'Auto-tag files classified as invoices',
            isActive: true,
            priority: 5,
            conditions: {
                operator: 'AND' as const,
                conditions: [
                    {
                        field: 'category' as const,
                        operator: 'equals' as const,
                        value: 'invoice',
                    },
                ],
            },
            actions: [
                {
                    type: 'tag' as const,
                    params: {
                        tags: ['financial', 'invoice', 'important'],
                    },
                },
            ],
        },
    ];

    for (const rule of sampleRules) {
        try {
            const ruleId = rulesEngine.createRule(rule);
            console.log(`✓ Created rule: "${rule.name}" (ID: ${ruleId})`);
        } catch (error) {
            console.log(`⚠ Rule "${rule.name}" may already exist`);
        }
    }

    console.log('\n✅ Default configuration complete!');
    console.log('\nYou can now:');
    console.log('1. Add your OpenRouter API key to .env file');
    console.log('2. Run "npm run dev" to start the application');
    console.log('3. Access the API at http://localhost:3000');
}

setupDefaults().catch(console.error);
