import { useEffect, useState } from 'react';
import axios from 'axios';

interface AutomationPreset {
    id: string;
    name: string;
    description: string;
    icon: string;
    whatItDoes: string[];
    enabled: boolean;
    executionCount: number;
    lastRun?: number;
}

export default function Automation() {
    const [presets, setPresets] = useState<AutomationPreset[]>([]);
    const [loading, setLoading] = useState(true);
    const [running, setRunning] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadPresets();
    }, []);

    const loadPresets = async () => {
        try {
            setError(null);
            const response = await axios.get('/api/automation/presets');
            setPresets(Array.isArray(response.data) ? response.data : []);
        } catch (err: any) {
            console.error('Error loading presets:', err);
            setError(err.message || 'Failed to load automation presets');
            setPresets([]);
        } finally {
            setLoading(false);
        }
    };

    const togglePreset = async (id: string) => {
        try {
            await axios.put(`/api/automation/presets/${id}`);
            await loadPresets();
        } catch (err: any) {
            alert('Failed to toggle preset: ' + (err.response?.data?.error || err.message));
        }
    };

    const runNow = async (id: string) => {
        setRunning(id);
        try {
            await axios.post(`/api/automation/presets/${id}/run`);
            alert('Automation executed successfully!');
            await loadPresets();
        } catch (err: any) {
            alert('Execution failed: ' + (err.response?.data?.error || err.message));
        } finally {
            setRunning(null);
        }
    };

    const formatDate = (timestamp?: number) => {
        if (!timestamp) return 'Never';
        return new Date(timestamp * 1000).toLocaleString();
    };

    if (loading) {
        return (
            <div className="automation-page fade-in">
                <h1>⚙️ Automation</h1>
                <div className="loading" style={{ padding: 'var(--spacing-3xl)', textAlign: 'center' }}>
                    Loading automation presets...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="automation-page fade-in">
                <h1>⚙️ Automation</h1>
                <div className="card" style={{ padding: 'var(--spacing-2xl)', textAlign: 'center', background: 'var(--danger-light)', border: '1px solid var(--danger-border)' }}>
                    <div style={{ fontSize: '2rem', marginBottom: 'var(--spacing-md)' }}>⚠️</div>
                    <h3>Error Loading Automation Presets</h3>
                    <p style={{ opacity: 0.8, marginBottom: 'var(--spacing-lg)' }}>{error}</p>
                    <button className="btn-primary" onClick={loadPresets}>
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="automation-page fade-in">
            <h1>⚙️ Automation</h1>
            <p style={{ opacity: 0.8, marginBottom: 'var(--spacing-xl)', fontSize: 'var(--font-size-body)' }}>
                Simple, pre-configured automation presets for hands-free file management
            </p>

            {presets.length === 0 ? (
                <div className="empty-state">
                    <div style={{ fontSize: '3rem', marginBottom: 'var(--spacing-lg)' }}>⚙️</div>
                    <h3>No Automation Presets</h3>
                    <p style={{ opacity: 0.7 }}>Automation presets will appear here once configured.</p>
                    <button className="btn-primary" onClick={loadPresets} style={{ marginTop: 'var(--spacing-lg)' }}>
                        Refresh
                    </button>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
                    {presets.map((preset) => (
                        <div
                            key={preset.id}
                            className="card hover-lift"
                            style={{
                                padding: 'var(--spacing-lg)',
                                display: 'flex',
                                gap: 'var(--spacing-lg)',
                                alignItems: 'flex-start'
                            }}
                        >
                            {/* Icon */}
                            <div style={{ fontSize: '2rem', flexShrink: 0 }}>{preset.icon}</div>

                            {/* Content */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                                {/* Title + Description */}
                                <div style={{ marginBottom: 'var(--spacing-sm)' }}>
                                    <h3 style={{ margin: 0, fontSize: 'var(--font-size-h3)', marginBottom: 'var(--spacing-xs)' }}>
                                        {preset.name}
                                    </h3>
                                    <p style={{ margin: 0, fontSize: 'var(--font-size-small)', opacity: 0.8 }}>
                                        {preset.description}
                                    </p>
                                </div>

                                {/* What it does - Collapsible */}
                                {preset.whatItDoes && preset.whatItDoes.length > 0 && (
                                    <details style={{ marginBottom: 'var(--spacing-sm)' }}>
                                        <summary style={{ cursor: 'pointer', fontSize: 'var(--font-size-small)', fontWeight: 'var(--font-weight-medium)', color: 'var(--primary)' }}>
                                            What it does
                                        </summary>
                                        <ul style={{ marginTop: 'var(--spacing-sm)', paddingLeft: 'var(--spacing-lg)', fontSize: 'var(--font-size-small)', opacity: 0.8 }}>
                                            {preset.whatItDoes.map((item, idx) => (
                                                <li key={idx} style={{ marginBottom: 'var(--spacing-xs)' }}>{item}</li>
                                            ))}
                                        </ul>
                                    </details>
                                )}

                                {/* Stats */}
                                <div style={{ display: 'flex', gap: 'var(--spacing-xl)', fontSize: 'var(--font-size-small)', opacity: 0.7 }}>
                                    <div>
                                        <span style={{ fontWeight: 'var(--font-weight-medium)' }}>Status:</span>{' '}
                                        <span style={{ color: preset.enabled ? 'var(--success)' : 'var(--text-muted)' }}>
                                            {preset.enabled ? 'Active' : 'Inactive'}
                                        </span>
                                    </div>
                                    <div>
                                        <span style={{ fontWeight: 'var(--font-weight-medium)' }}>Runs:</span> {preset.executionCount || 0}
                                    </div>
                                    <div>
                                        <span style={{ fontWeight: 'var(--font-weight-medium)' }}>Last Run:</span> {formatDate(preset.lastRun)}
                                    </div>
                                </div>
                            </div>

                            {/* Actions */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)', flexShrink: 0 }}>
                                <button
                                    className="btn-primary btn-sm"
                                    onClick={() => runNow(preset.id)}
                                    disabled={running === preset.id}
                                    style={{ minWidth: '100px' }}
                                >
                                    {running === preset.id ? '⏳ Running...' : '▶️ Run Now'}
                                </button>
                                <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)', cursor: 'pointer', fontSize: 'var(--font-size-small)' }}>
                                    <input
                                        type="checkbox"
                                        checked={preset.enabled}
                                        onChange={() => togglePreset(preset.id)}
                                    />
                                    <span>Auto-run</span>
                                </label>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
