import { useEffect, useState } from 'react';
import axios from 'axios';

interface Rule {
    id: number;
    name: string;
    description: string;
    is_active: boolean;
    priority: number;
    execution_count: number;
}

interface Template {
    name: string;
    description: string;
    priority: number;
    isActive: boolean;
    conditions: any;
    actions: any;
}

export default function Rules() {
    const [rules, setRules] = useState<Rule[]>([]);
    const [templates, setTemplates] = useState<Template[]>([]);
    const [activeTab, setActiveTab] = useState<'active' | 'custom' | 'templates'>('active');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadRules();
        loadTemplates(); // Load templates on mount
    }, []);

    const loadRules = async () => {
        try {
            const response = await axios.get('/api/rules');
            setRules(response.data);
        } catch (error) {
            console.error('Error loading rules:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadTemplates = async () => {
        try {
            const response = await axios.get('/api/rules/templates');
            setTemplates(response.data);
        } catch (error) {
            console.error('Error loading templates:', error);
        }
    };

    const toggleRule = async (id: number, isActive: boolean) => {
        try {
            await axios.put(`/api/rules/${id}`, { isActive: !isActive });
            loadRules();
        } catch (error) {
            console.error('Error toggling rule:', error);
        }
    };

    const createRuleFromTemplate = async (template: Template) => {
        try {
            await axios.post('/api/rules', template);
            alert(`Rule "${template.name}" created!`);
            setActiveTab('active');
            loadRules();
        } catch (error) {
            console.error('Error creating rule:', error);
            alert('Failed to create rule');
        }
    };

    if (loading) {
        return <div className="loading">Loading...</div>;
    }

    return (
        <div className="rules-page">
            <h1>Automation Rules</h1>

            <div className="tabs" style={{ marginBottom: '2rem', display: 'flex', gap: '1rem' }}>
                <button
                    className={`btn-tab ${activeTab === 'active' ? 'active' : ''}`}
                    onClick={() => setActiveTab('active')}
                    style={{ padding: '0.5rem 1rem', background: activeTab === 'active' ? 'var(--gradient-main)' : 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '8px', color: 'white', cursor: 'pointer' }}
                >
                    Active Rules
                </button>
                <button
                    className={`btn-tab ${activeTab === 'custom' ? 'active' : ''}`}
                    onClick={() => setActiveTab('custom')}
                    style={{ padding: '0.5rem 1rem', background: activeTab === 'custom' ? 'var(--gradient-main)' : 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '8px', color: 'white', cursor: 'pointer' }}
                >
                    🛠️ Custom Rule (If-Then)
                </button>
                <button
                    className={`btn-tab ${activeTab === 'templates' ? 'active' : ''}`}
                    onClick={() => setActiveTab('templates')}
                    style={{ padding: '0.5rem 1rem', background: activeTab === 'templates' ? 'var(--gradient-main)' : 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '8px', color: 'white', cursor: 'pointer' }}
                >
                    ✨ Templates
                </button>
            </div>

            {activeTab === 'active' && (
                <div className="rules-list">
                    {rules.length === 0 ? <p>No active rules. Create one to get started!</p> : null}
                    {rules.map(rule => (
                        <div key={rule.id} className={`rule-card ${rule.is_active ? 'active' : 'inactive'}`}>
                            <div className="rule-header">
                                <h3>{rule.name}</h3>
                                <button
                                    className={`toggle-btn ${rule.is_active ? 'active' : ''}`}
                                    onClick={() => toggleRule(rule.id, rule.is_active)}
                                >
                                    {rule.is_active ? 'Active' : 'Inactive'}
                                </button>
                            </div>
                            <p className="rule-description">{rule.description}</p>
                            <div className="rule-meta">
                                <span>Priority: {rule.priority}</span>
                                <span>Executions: {rule.execution_count}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {activeTab === 'templates' && (
                <div className="templates-list">
                    <h2>✨ Recommended Rules</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem', marginTop: '1rem' }}>
                        {templates.map((template, idx) => (
                            <div key={idx} className="rule-card" style={{ border: '1px solid rgba(100, 200, 255, 0.3)' }}>
                                <h3>{template.name}</h3>
                                <p style={{ opacity: 0.8, marginBottom: '1rem' }}>{template.description}</p>
                                <button
                                    className="btn-primary"
                                    style={{ width: '100%', marginTop: 'auto' }}
                                    onClick={() => createRuleFromTemplate(template)}
                                >
                                    ➕ Use This Rule
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'custom' && (
                <div className="custom-rule-builder" style={{ marginTop: '0', padding: '2rem', background: 'rgba(0,0,0,0.2)', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
                    <h3>🛠️ Create Custom Rule</h3>
                    <p style={{ opacity: 0.7 }}>Define your own "If This Then That" logic.</p>

                    <div className="builder-form" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1rem' }}>

                        {/* IF Section */}
                        <div className="rule-section">
                            <span className="badge" style={{ background: 'var(--accent-primary)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 'bold' }}>IF</span>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginTop: '0.5rem' }}>
                                <select id="field" className="input-field">
                                    <option value="extension">File Extension</option>
                                    <option value="name">File Name</option>
                                    <option value="size">File Size (Bytes)</option>
                                    <option value="fileType">File Type (image, video, etc)</option>
                                </select>
                                <select id="operator" className="input-field">
                                    <option value="equals">Equals</option>
                                    <option value="contains">Contains</option>
                                    <option value="starts_with">Starts With</option>
                                    <option value="ends_with">Ends With</option>
                                </select>
                                <input id="value" type="text" placeholder="e.g. pdf, invoice, 1024" className="input-field" />
                            </div>
                        </div>

                        {/* THEN Section */}
                        <div className="rule-section">
                            <span className="badge" style={{ background: '#10b981', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 'bold' }}>THEN</span>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem', marginTop: '0.5rem' }}>
                                <select id="action" className="input-field">
                                    <option value="move">Move to Folder</option>
                                    <option value="copy">Copy to Folder</option>
                                    <option value="delete">Delete File</option>
                                </select>
                                <input id="destination" type="text" placeholder="e.g. C:/Documents/Invoices or {User}/Docs/{Year}" className="input-field" />
                            </div>
                        </div>

                        {/* Helper info */}
                        <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>
                            💡 You can use dynamic variables in destination: <code>{`{Year}, {Month}, {Day}, {Ext}`}</code>
                        </div>

                        {/* Meta Section */}
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <input id="ruleName" type="text" placeholder="Rule Name (e.g. Move PDFs)" className="input-field" style={{ flex: 1 }} />
                            <input id="priority" type="number" placeholder="Priority (1-100)" defaultValue="10" className="input-field" style={{ width: '100px' }} />
                        </div>

                        <button
                            className="btn-primary"
                            onClick={async () => {
                                const field = (document.getElementById('field') as HTMLSelectElement).value;
                                const operator = (document.getElementById('operator') as HTMLSelectElement).value;
                                const value = (document.getElementById('value') as HTMLInputElement).value;
                                const actionType = (document.getElementById('action') as HTMLSelectElement).value;
                                const destination = (document.getElementById('destination') as HTMLInputElement).value;
                                const name = (document.getElementById('ruleName') as HTMLInputElement).value;
                                const priority = (document.getElementById('priority') as HTMLInputElement).value;

                                if (!value || !name) {
                                    alert('Please fill in Rule Name and Condition Value');
                                    return;
                                }

                                const newRule = {
                                    name,
                                    description: `When ${field} ${operator} "${value}", then ${actionType}`,
                                    priority: parseInt(priority),
                                    isActive: true,
                                    conditions: {
                                        operator: 'AND',
                                        conditions: [{ field, operator, value }]
                                    },
                                    actions: [{ type: actionType, params: { destination } }]
                                };

                                try {
                                    await axios.post('/api/rules', newRule);
                                    alert('Custom rule created successfully!');
                                    setActiveTab('active');
                                    loadRules();
                                } catch (err) {
                                    console.error(err);
                                    alert('Failed to create rule');
                                }
                            }}
                        >
                            💾 Save Custom Rule
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
