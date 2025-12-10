import { useEffect, useState } from 'react';
import axios from 'axios';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface StorageData {
    category: string;
    size: number;
    count: number;
    color: string;
}

interface Suggestion {
    id: string;
    icon: string;
    message: string;
    action: string;
    count?: number;
    size?: number;
}

interface LargeFile {
    filename: string;
    path: string;
    size: number;
    category: string;
}

export default function Insights() {
    const [storageData, setStorageData] = useState<StorageData[]>([]);
    const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
    const [largeFiles, setLargeFiles] = useState<LargeFile[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadInsights();
    }, []);

    const loadInsights = async () => {
        try {
            const [storage, suggest, large] = await Promise.all([
                axios.get('/api/insights/storage'),
                axios.get('/api/insights/suggestions'),
                axios.get('/api/insights/large-files')
            ]);

            setStorageData(storage.data);
            setSuggestions(suggest.data);
            setLargeFiles(large.data);
        } catch (error) {
            console.error('Error loading insights:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    const handleQuickAction = async (action: string) => {
        try {
            await axios.post(`/api/quick-actions/${action}`);
            alert(`${action} completed!`);
            loadInsights();
        } catch (error: any) {
            alert('Action failed: ' + (error.response?.data?.error || error.message));
        }
    };

    if (loading) {
        return <div className="loading">Loading insights...</div>;
    }

    const totalSize = storageData.reduce((sum, item) => sum + item.size, 0);

    return (
        <div className="insights-page fade-in">
            <h1>📊 Smart Insights</h1>
            <p style={{ opacity: 0.8, marginBottom: 'var(--spacing-xl)', fontSize: 'var(--font-size-body)' }}>
                Visual analytics and intelligent suggestions for your files
            </p>

            {/* Quick Actions - Compact Pills */}
            <section style={{ marginBottom: 'var(--spacing-2xl)' }}>
                <h2>⚡ Quick Actions</h2>
                <div style={{ display: 'flex', gap: 'var(--spacing-md)', flexWrap: 'wrap', marginTop: 'var(--spacing-md)' }}>
                    {[
                        { icon: '🧹', label: 'Clean Downloads', action: 'clean-downloads' },
                        { icon: '📦', label: 'Archive Old', action: 'archive-old' },
                        { icon: '🗑️', label: 'Remove Duplicates', action: 'remove-duplicates' },
                        { icon: '🖥️', label: 'Organize Desktop', action: 'organize-desktop' }
                    ].map((item) => (
                        <button
                            key={item.action}
                            onClick={() => handleQuickAction(item.action)}
                            className="hover-lift"
                            style={{
                                height: '52px',
                                padding: '0 var(--spacing-lg)',
                                background: 'var(--card-bg)',
                                border: '1px solid var(--glass-border)',
                                borderRadius: 'var(--border-radius-full)',
                                color: 'var(--text-primary)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--spacing-sm)',
                                fontSize: 'var(--font-size-body)',
                                fontWeight: 'var(--font-weight-medium)',
                                transition: 'all var(--transition-normal)'
                            }}
                        >
                            <span style={{ fontSize: 'var(--icon-size-lg)' }}>{item.icon}</span>
                            <span>{item.label}</span>
                        </button>
                    ))}
                </div>
            </section>

            {/* Storage Breakdown - Compact */}
            <section style={{ marginBottom: 'var(--spacing-2xl)' }}>
                <h2>💾 Storage Breakdown</h2>
                <div className="adaptive-grid" style={{ marginTop: 'var(--spacing-md)' }}>
                    {/* Pie Chart - Smaller */}
                    <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <ResponsiveContainer width="100%" height={180}>
                            <PieChart>
                                <Pie
                                    data={storageData}
                                    dataKey="size"
                                    nameKey="category"
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={70}
                                    innerRadius={40}
                                >
                                    {storageData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value: any) => formatBytes(value)} />
                            </PieChart>
                        </ResponsiveContainer>
                        <div style={{ textAlign: 'center', marginTop: 'var(--spacing-md)', fontWeight: 'var(--font-weight-bold)' }}>
                            Total: {formatBytes(totalSize)}
                        </div>
                    </div>

                    {/* Category Details - Compact */}
                    <div className="card">
                        <h3 style={{ marginTop: 0, fontSize: 'var(--font-size-h3)' }}>Category Details</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
                            {storageData.map((item, idx) => (
                                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--spacing-sm)', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--border-radius-sm)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
                                        <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: item.color }}></div>
                                        <span style={{ fontSize: 'var(--font-size-body)' }}>{item.category}</span>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-body)' }}>{formatBytes(item.size)}</div>
                                        <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7 }}>{item.count} files</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Smart Suggestions - Compact */}
            <section style={{ marginBottom: 'var(--spacing-2xl)' }}>
                <h2>💡 Smart Suggestions</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)', marginTop: 'var(--spacing-md)' }}>
                    {suggestions.length === 0 ? (
                        <p style={{ opacity: 0.7, fontSize: 'var(--font-size-body)' }}>No suggestions at the moment. Your files are well organized!</p>
                    ) : (
                        suggestions.map((suggestion) => (
                            <div
                                key={suggestion.id}
                                className="card hover-lift"
                                style={{
                                    padding: 'var(--spacing-lg)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 'var(--spacing-md)'
                                }}
                            >
                                <div style={{ fontSize: 'var(--spacing-2xl)' }}>{suggestion.icon}</div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 'var(--font-weight-semibold)', marginBottom: 'var(--spacing-xs)', fontSize: 'var(--font-size-body)' }}>{suggestion.message}</div>
                                    {suggestion.size && (
                                        <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7 }}>
                                            Potential savings: {formatBytes(suggestion.size)}
                                        </div>
                                    )}
                                </div>
                                <button
                                    className="btn-primary btn-sm"
                                    onClick={() => handleQuickAction(suggestion.action)}
                                >
                                    Apply
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </section>

            {/* Large Files - Compact Table */}
            <section>
                <h2>📊 Largest Files</h2>
                <div className="card" style={{ marginTop: 'var(--spacing-md)', padding: 0, overflow: 'hidden' }}>
                    {largeFiles.slice(0, 10).map((file, idx) => (
                        <div
                            key={idx}
                            style={{
                                padding: 'var(--spacing-md) var(--spacing-lg)',
                                borderBottom: idx < 9 ? '1px solid var(--glass-border)' : 'none',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                transition: 'background var(--transition-fast)'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontWeight: 'var(--font-weight-medium)', fontSize: 'var(--font-size-body)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.filename}</div>
                                <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.path}</div>
                            </div>
                            <div style={{ textAlign: 'right', marginLeft: 'var(--spacing-lg)' }}>
                                <div style={{ fontWeight: 'var(--font-weight-semibold)', color: 'var(--primary)', fontSize: 'var(--font-size-body)' }}>{formatBytes(file.size)}</div>
                                <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.6 }}>{file.category}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
