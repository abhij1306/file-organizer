import { useEffect, useState } from 'react';
import axios from 'axios';

interface CleanupCategory {
    id: string;
    name: string;
    description: string;
    icon: string;
    size: number;
    count: number;
    safety: 'safe' | 'review' | 'careful';
    color: string;
}

export default function Cleanup() {
    const [categories, setCategories] = useState<CleanupCategory[]>([]);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [loading, setLoading] = useState(true);
    const [cleaning, setCleaning] = useState(false);

    useEffect(() => {
        scanCleanup();
    }, []);

    const scanCleanup = async () => {
        try {
            const response = await axios.get('/api/cleanup/scan');
            setCategories(response.data);
            // Auto-select safe categories
            const safeIds = response.data.filter((c: CleanupCategory) => c.safety === 'safe').map((c: CleanupCategory) => c.id);
            setSelected(new Set(safeIds));
        } catch (error) {
            console.error('Error scanning cleanup:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleCategory = (id: string) => {
        const newSelected = new Set(selected);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelected(newSelected);
    };

    const executeCleanup = async () => {
        if (selected.size === 0) {
            alert('Please select at least one category to clean.');
            return;
        }

        if (!confirm(`Clean ${selected.size} categories?`)) return;

        setCleaning(true);
        try {
            await axios.post('/api/cleanup/execute', { categories: Array.from(selected) });
            alert('Cleanup complete!');
            scanCleanup();
        } catch (error: any) {
            alert('Cleanup failed: ' + (error.response?.data?.error || error.message));
        } finally {
            setCleaning(false);
        }
    };

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    const totalPotential = categories.reduce((sum, cat) => sum + cat.size, 0);
    const selectedSize = categories.filter(c => selected.has(c.id)).reduce((sum, cat) => sum + cat.size, 0);

    const safetyIcons = {
        safe: '🟢',
        review: '🟡',
        careful: '🔴'
    };

    if (loading) {
        return <div className="loading">Scanning for cleanup opportunities...</div>;
    }

    return (
        <div className="cleanup-page fade-in">
            <h1>🧹 Smart Cleanup</h1>
            <p style={{ opacity: 0.8, marginBottom: 'var(--spacing-xl)', fontSize: 'var(--font-size-body)' }}>
                Identify and remove unnecessary files to reclaim storage space
            </p>

            {/* Summary Bar - Compact */}
            <div className="card" style={{ marginBottom: 'var(--spacing-xl)', padding: 'var(--spacing-lg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7, marginBottom: 'var(--spacing-xs)' }}>Potential Savings</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'var(--font-weight-bold)', color: 'var(--primary)' }}>{formatBytes(totalPotential)}</div>
                </div>
                <div>
                    <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7, marginBottom: 'var(--spacing-xs)' }}>Selected</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'var(--font-weight-bold)', color: 'var(--success)' }}>{formatBytes(selectedSize)}</div>
                </div>
                <button
                    className="btn-primary"
                    onClick={executeCleanup}
                    disabled={cleaning || selected.size === 0}
                    style={{ padding: '0 var(--spacing-2xl)' }}
                >
                    {cleaning ? 'Cleaning...' : `Clean ${selected.size} Categories`}
                </button>
            </div>

            {/* Categories - Compact Cards */}
            <div className="adaptive-grid">
                {categories.map((category) => (
                    <div
                        key={category.id}
                        className={`card hover-lift ${selected.has(category.id) ? 'selected' : ''}`}
                        style={{
                            padding: 'var(--spacing-lg)',
                            cursor: 'pointer',
                            border: selected.has(category.id) ? '2px solid var(--primary)' : '1px solid var(--glass-border)',
                            background: selected.has(category.id) ? 'var(--primary-light)' : 'var(--card-bg)'
                        }}
                        onClick={() => toggleCategory(category.id)}
                    >
                        {/* Header */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--spacing-md)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}>
                                <div style={{ fontSize: 'var(--spacing-2xl)' }}>{category.icon}</div>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: 'var(--font-size-h3)' }}>{category.name}</h3>
                                    <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7 }}>
                                        {safetyIcons[category.safety]} {category.safety.charAt(0).toUpperCase() + category.safety.slice(1)}
                                    </div>
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={selected.has(category.id)}
                                onChange={() => toggleCategory(category.id)}
                                style={{ width: '20px', height: '20px' }}
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>

                        {/* Description */}
                        <p style={{ fontSize: 'var(--font-size-small)', opacity: 0.8, marginBottom: 'var(--spacing-md)' }}>
                            {category.description}
                        </p>

                        {/* Stats */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: 'var(--spacing-sm)', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--border-radius-sm)' }}>
                            <div>
                                <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7 }}>Size</div>
                                <div style={{ fontWeight: 'var(--font-weight-semibold)', color: category.color }}>{formatBytes(category.size)}</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7 }}>Files</div>
                                <div style={{ fontWeight: 'var(--font-weight-semibold)' }}>{category.count}</div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {categories.length === 0 && (
                <div className="empty-state">
                    <div style={{ fontSize: '3rem', marginBottom: 'var(--spacing-lg)' }}>✨</div>
                    <h3>All Clean!</h3>
                    <p style={{ opacity: 0.7 }}>No cleanup opportunities found. Your system is well maintained.</p>
                </div>
            )}
        </div>
    );
}
