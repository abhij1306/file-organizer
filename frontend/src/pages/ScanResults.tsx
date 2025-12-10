import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';

interface Recommendation {
    id: string;
    file: {
        filename: string;
        path: string;
        size: number;
        category: string;
        fileType: string;
    };
    action: string;
    params: any;
    reason: string;
    confidence: number;
    isHighConfidence: boolean;
}

interface ExecutionPlan {
    id: string;
    totalFiles: number;
    recommendations: Recommendation[];
    summary: {
        moves: number;
        deletes: number;
        archives: number;
        spaceReclaimed: number;
    };
}

export default function ScanResults() {
    const location = useLocation();
    const navigate = useNavigate();
    const [plan, setPlan] = useState<ExecutionPlan | null>(null);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [executing, setExecuting] = useState(false);

    useEffect(() => {
        // Plan passed via navigation state
        if (location.state?.plan) {
            const receivedPlan = location.state.plan as ExecutionPlan;
            setPlan(receivedPlan);

            // Auto-select high-confidence recommendations
            const highConfidence = new Set(
                receivedPlan.recommendations
                    .filter(r => r.isHighConfidence)
                    .map(r => r.id)
            );
            setSelected(highConfidence);
        }
    }, [location]);

    const toggleSelection = (id: string) => {
        const newSelected = new Set(selected);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelected(newSelected);
    };

    const executeSelected = async () => {
        if (!plan) return;

        if (selected.size === 0) {
            alert('Please select at least one action to execute.');
            return;
        }

        if (!confirm(`Execute ${selected.size} actions?`)) {
            return;
        }

        setExecuting(true);
        try {
            const selectedRecommendations = plan.recommendations.filter(r => selected.has(r.id));

            await axios.post('/api/execute', {
                planId: plan.id,
                selectedIds: Array.from(selected),
                recommendations: selectedRecommendations
            });

            alert('Execution complete!');
            navigate('/');
        } catch (error: any) {
            alert('Execution failed: ' + (error.response?.data?.error || error.message));
        } finally {
            setExecuting(false);
        }
    };

    if (!plan) {
        return <div className="loading">Loading scan results...</div>;
    }

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    return (
        <div className="scan-results">
            <h1>📊 Smart Scan Results</h1>

            {/* Summary Cards */}
            <div className="summary-cards" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                <div className="stat-card">
                    <div className="stat-value">{plan.totalFiles}</div>
                    <div className="stat-label">Files Scanned</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{plan.recommendations.length}</div>
                    <div className="stat-label">Recommendations</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{plan.summary.moves}</div>
                    <div className="stat-label">Moves</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{plan.summary.deletes}</div>
                    <div className="stat-label">Deletes</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{formatBytes(plan.summary.spaceReclaimed)}</div>
                    <div className="stat-label">Space to Reclaim</div>
                </div>
            </div>

            {/* Proposed Actions */}
            <section>
                <h2>Proposed Actions</h2>
                {plan.recommendations.length === 0 ? (
                    <div style={{
                        padding: '3rem',
                        textAlign: 'center',
                        background: 'var(--card-bg)',
                        border: '1px solid var(--glass-border)',
                        borderRadius: '12px'
                    }}>
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
                        <h3 style={{ marginBottom: '1rem' }}>Files Scanned Successfully!</h3>
                        <p style={{ opacity: 0.8, marginBottom: '2rem' }}>
                            {plan.totalFiles} files have been analyzed and saved to your database.
                        </p>
                        <div style={{
                            padding: '1.5rem',
                            background: 'rgba(108, 99, 255, 0.1)',
                            borderRadius: '8px',
                            marginBottom: '1rem'
                        }}>
                            <p style={{ margin: 0, opacity: 0.9 }}>
                                💡 <strong>Want to organize these files?</strong>
                            </p>
                            <p style={{ margin: '0.5rem 0 0 0', opacity: 0.8 }}>
                                Use <strong>Smart Folders</strong> or <strong>Automation Presets</strong> to automatically organize your files!
                            </p>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                            <button
                                className="btn-primary"
                                onClick={() => navigate('/smart-folders')}
                                style={{ padding: '0.75rem 1.5rem' }}
                            >
                                📁 Go to Smart Folders
                            </button>
                            <button
                                className="btn-secondary"
                                onClick={() => navigate('/automation')}
                                style={{ padding: '0.75rem 1.5rem' }}
                            >
                                ⚙️ Go to Automation
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        <p style={{ opacity: 0.7, marginBottom: '1rem' }}>
                            Review and select actions to execute. High-confidence actions are pre-selected.
                        </p>
                        <div className="recommendations-list">
                            {plan.recommendations.map(rec => (
                                <div
                                    key={rec.id}
                                    className={`recommendation-card ${selected.has(rec.id) ? 'selected' : ''}`}
                                    style={{
                                        padding: '1rem',
                                        background: selected.has(rec.id) ? 'rgba(108, 99, 255, 0.1)' : 'rgba(255,255,255,0.05)',
                                        border: `1px solid ${selected.has(rec.id) ? '#6C63FF' : 'rgba(255,255,255,0.1)'}`,
                                        borderRadius: '8px',
                                        marginBottom: '0.5rem',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s'
                                    }}
                                    onClick={() => toggleSelection(rec.id)}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        <input
                                            type="checkbox"
                                            checked={selected.has(rec.id)}
                                            onChange={() => toggleSelection(rec.id)}
                                            style={{ width: '20px', height: '20px' }}
                                        />
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontWeight: 'bold', marginBottom: '0.25rem' }}>
                                                {rec.file.filename}
                                            </div>
                                            <div style={{ fontSize: '0.9rem', opacity: 0.7 }}>
                                                <span style={{
                                                    background: rec.action === 'move' ? '#10b981' : rec.action === 'delete' ? '#ff4f6d' : '#6C63FF',
                                                    padding: '2px 8px',
                                                    borderRadius: '4px',
                                                    marginRight: '0.5rem'
                                                }}>
                                                    {rec.action.toUpperCase()}
                                                </span>
                                                {rec.reason}
                                            </div>
                                            {rec.params.destination && (
                                                <div style={{ fontSize: '0.85rem', opacity: 0.6, marginTop: '0.25rem' }}>
                                                    → {rec.params.destination}
                                                </div>
                                            )}
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>
                                                {formatBytes(rec.file.size)}
                                            </div>
                                            <div style={{ fontSize: '0.75rem', opacity: 0.5 }}>
                                                {Math.round(rec.confidence * 100)}% confidence
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </section>

            {/* Action Buttons */}
            <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button
                    className="btn-secondary"
                    onClick={() => navigate('/')}
                    disabled={executing}
                >
                    {plan.recommendations.length === 0 ? 'Back to Insights' : 'Cancel'}
                </button>
                {plan.recommendations.length > 0 && (
                    <button
                        className="btn-primary"
                        onClick={executeSelected}
                        disabled={executing || selected.size === 0}
                        style={{ padding: '0.75rem 2rem' }}
                    >
                        {executing ? 'Executing...' : `Execute ${selected.size} Actions`}
                    </button>
                )}
            </div>
        </div>
    );
}
