import db from '../../database/db.js';
import type { Rule, RuleConditions, RuleCondition, RuleAction, FileRecord } from '../../types/index.js';

/**
 * Rules Engine - evaluates and executes automation rules
 */
export class RulesEngine {
    /**
     * Evaluate all active rules against a file
     */
    async evaluateFile(file: FileRecord): Promise<RuleAction[]> {
        const rules = this.getActiveRules();
        const matchedActions: RuleAction[] = [];

        for (const rule of rules) {
            if (this.evaluateRule(rule, file)) {
                console.log(`✓ Rule matched: "${rule.name}" for ${file.filename}`);
                matchedActions.push(...rule.actions);

                // Update rule statistics
                this.updateRuleStats(rule.id!);
            }
        }

        return matchedActions;
    }

    /**
     * Evaluate a single rule against a file
     */
    private evaluateRule(rule: Rule, file: FileRecord): boolean {
        const conditions = rule.conditions;

        if (conditions.operator === 'AND') {
            return conditions.conditions.every(cond => this.evaluateCondition(cond, file));
        } else {
            return conditions.conditions.some(cond => this.evaluateCondition(cond, file));
        }
    }

    /**
     * Evaluate a single condition
     */
    private evaluateCondition(condition: RuleCondition, file: FileRecord): boolean {
        const { field, operator, value } = condition;

        let fieldValue: any;

        switch (field) {
            case 'filename':
                fieldValue = file.filename;
                break;
            case 'extension':
                fieldValue = file.extension;
                break;
            case 'size':
                fieldValue = file.sizeBytes;
                break;
            case 'createdDate':
                fieldValue = file.createdAt;
                break;
            case 'modifiedDate':
                fieldValue = file.modifiedAt;
                break;
            case 'fileType':
                fieldValue = file.fileType;
                break;
            case 'category':
                fieldValue = file.category;
                break;
            case 'content':
                fieldValue = file.aiSummary || '';
                break;
            default:
                return false;
        }

        // Evaluate based on operator
        switch (operator) {
            case 'contains':
                return String(fieldValue).toLowerCase().includes(String(value).toLowerCase());

            case 'equals':
                return String(fieldValue).toLowerCase() === String(value).toLowerCase();

            case 'startsWith':
                return String(fieldValue).toLowerCase().startsWith(String(value).toLowerCase());

            case 'endsWith':
                return String(fieldValue).toLowerCase().endsWith(String(value).toLowerCase());

            case 'regex':
                try {
                    const regex = new RegExp(String(value), 'i');
                    return regex.test(String(fieldValue));
                } catch {
                    return false;
                }

            case 'greaterThan':
                return Number(fieldValue) > Number(value);

            case 'lessThan':
                return Number(fieldValue) < Number(value);

            case 'between':
                if (Array.isArray(value) && value.length === 2) {
                    const numValue = Number(fieldValue);
                    return numValue >= value[0] && numValue <= value[1];
                }
                return false;

            default:
                return false;
        }
    }

    /**
     * Get all active rules ordered by priority
     */
    private getActiveRules(): Rule[] {
        const stmt = db.prepare(`
      SELECT * FROM rules 
      WHERE is_active = 1 
      ORDER BY priority DESC, id ASC
    `);

        const rows = stmt.all() as any[];

        return rows.map(row => ({
            id: row.id,
            name: row.name,
            description: row.description,
            isActive: Boolean(row.is_active),
            priority: row.priority,
            conditions: JSON.parse(row.conditions),
            actions: JSON.parse(row.actions),
            executionCount: row.execution_count,
            lastExecutedAt: row.last_executed_at,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        }));
    }

    /**
     * Update rule execution statistics
     */
    private updateRuleStats(ruleId: number): void {
        const stmt = db.prepare(`
      UPDATE rules 
      SET execution_count = execution_count + 1,
          last_executed_at = ?
      WHERE id = ?
    `);

        stmt.run(Math.floor(Date.now() / 1000), ruleId);
    }

    /**
     * Create a new rule
     */
    createRule(rule: Omit<Rule, 'id' | 'executionCount' | 'lastExecutedAt' | 'createdAt' | 'updatedAt'>): number {
        const stmt = db.prepare(`
      INSERT INTO rules (name, description, is_active, priority, conditions, actions)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

        const result = stmt.run(
            rule.name,
            rule.description || null,
            rule.isActive ? 1 : 0,
            rule.priority,
            JSON.stringify(rule.conditions),
            JSON.stringify(rule.actions)
        );

        return result.lastInsertRowid as number;
    }

    /**
     * Update an existing rule
     */
    updateRule(id: number, updates: Partial<Rule>): void {
        const fields: string[] = [];
        const values: any[] = [];

        if (updates.name !== undefined) {
            fields.push('name = ?');
            values.push(updates.name);
        }
        if (updates.description !== undefined) {
            fields.push('description = ?');
            values.push(updates.description);
        }
        if (updates.isActive !== undefined) {
            fields.push('is_active = ?');
            values.push(updates.isActive ? 1 : 0);
        }
        if (updates.priority !== undefined) {
            fields.push('priority = ?');
            values.push(updates.priority);
        }
        if (updates.conditions !== undefined) {
            fields.push('conditions = ?');
            values.push(JSON.stringify(updates.conditions));
        }
        if (updates.actions !== undefined) {
            fields.push('actions = ?');
            values.push(JSON.stringify(updates.actions));
        }

        fields.push('updated_at = ?');
        values.push(Math.floor(Date.now() / 1000));

        values.push(id);

        const stmt = db.prepare(`
      UPDATE rules SET ${fields.join(', ')} WHERE id = ?
    `);

        stmt.run(...values);
    }

    /**
     * Delete a rule
     */
    deleteRule(id: number): void {
        const stmt = db.prepare('DELETE FROM rules WHERE id = ?');
        stmt.run(id);
    }

    /**
     * Get rule by ID
     */
    getRule(id: number): Rule | null {
        const stmt = db.prepare('SELECT * FROM rules WHERE id = ?');
        const row = stmt.get(id) as any;

        if (!row) return null;

        return {
            id: row.id,
            name: row.name,
            description: row.description,
            isActive: Boolean(row.is_active),
            priority: row.priority,
            conditions: JSON.parse(row.conditions),
            actions: JSON.parse(row.actions),
            executionCount: row.execution_count,
            lastExecutedAt: row.last_executed_at,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        };
    }

    /**
     * Get all rules
     */
    /**
     * Get all rules
     */
    getAllRules(): Rule[] {
        const stmt = db.prepare('SELECT * FROM rules ORDER BY priority DESC, id ASC');
        const rows = stmt.all() as any[];

        return rows.map(row => ({
            id: row.id,
            name: row.name,
            description: row.description,
            isActive: Boolean(row.is_active),
            priority: row.priority,
            conditions: JSON.parse(row.conditions),
            actions: JSON.parse(row.actions),
            executionCount: row.execution_count,
            lastExecutedAt: row.last_executed_at,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        }));
    }

    /**
     * Get rule templates
     */
    getTemplates(): Partial<Rule>[] {
        return [
            {
                name: 'Organize Images by Date',
                description: 'Move images into Year/Month folders',
                isActive: true,
                priority: 10,
                conditions: {
                    operator: 'OR',
                    conditions: [
                        { field: 'fileType', operator: 'equals', value: 'image' },
                        { field: 'extension', operator: 'equals', value: 'jpg' },
                        { field: 'extension', operator: 'equals', value: 'png' }
                    ]
                },
                actions: [
                    { type: 'move', params: { destination: '{User}/Pictures/{Year}/{Month}' } }
                ]
            },
            {
                name: 'Cleanup Downloads',
                description: 'Move installers and archives to a specific folder',
                isActive: true,
                priority: 5,
                conditions: {
                    operator: 'OR',
                    conditions: [
                        { field: 'extension', operator: 'equals', value: 'exe' },
                        { field: 'extension', operator: 'equals', value: 'msi' },
                        { field: 'extension', operator: 'equals', value: 'zip' },
                        { field: 'extension', operator: 'equals', value: 'rar' }
                    ]
                },
                actions: [
                    { type: 'move', params: { destination: '{User}/Downloads/Installers' } }
                ]
            },
            {
                name: 'Archive Old Documents',
                description: 'Move documents older than 1 year to Archive',
                isActive: false,
                priority: 1,
                conditions: {
                    operator: 'AND',
                    conditions: [
                        { field: 'fileType', operator: 'equals', value: 'document' },
                        // This would need a "daysAgo" operator or similar in the future, 
                        // for now using a placeholder or we can implement 'lessThan' on createdDate timestamp
                        // { field: 'createdDate', operator: 'lessThan', value: '...timestamp...' }
                    ]
                },
                actions: [
                    { type: 'move', params: { destination: '{User}/Documents/Archive/{Year}' } }
                ]
            },
            {
                name: 'Project Organizer',
                description: 'Organize files by project code (e.g. PRJ-123)',
                isActive: true,
                priority: 8,
                conditions: {
                    operator: 'AND',
                    conditions: [
                        { field: 'filename', operator: 'regex', value: 'PRJ-\\d+' }
                    ]
                },
                actions: [
                    // Logic to extract regex match would be advanced, 
                    // for now simple folder based on project
                    { type: 'tag', params: { tags: ['project'] } }
                ]
            }
        ];
    }
}

// Export singleton instance
export const rulesEngine = new RulesEngine();
