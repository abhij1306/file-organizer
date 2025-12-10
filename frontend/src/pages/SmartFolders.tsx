import { useEffect, useState } from 'react';
import axios from 'axios';

interface SmartFolder {
    id: string;
    name: string;
    description: string;
    icon: string;
    rules: string[];
    enabled: boolean;
    previewCount: number;
}

interface PreviewFile {
    filename: string;
    path: string;
    size: number;
}

export default function SmartFolders() {
    const [folders, setFolders] = useState<SmartFolder[]>([]);
    const [loading, setLoading] = useState(true);
    const [previewModal, setPreviewModal] = useState<{ folderId: string; files: PreviewFile[] } | null>(null);
    const [loadingPreview, setLoadingPreview] = useState(false);

    useEffect(() => {
        loadFolders();
    }, []);

    const loadFolders = async () => {
        try {
            const response = await axios.get('/api/smart-folders');
            setFolders(response.data);
        } catch (error) {
            console.error('Error loading smart folders:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleFolder = async (id: string) => {
        try {
            await axios.put(`/api/smart-folders/${id}`);
            loadFolders();
        } catch (error: any) {
            alert('Failed to toggle folder: ' + (error.response?.data?.error || error.message));
        }
    };

    const showPreview = async (id: string) => {
        setLoadingPreview(true);
        try {
            const response = await axios.get(`/api/smart-folders/${id}/preview`);
            setPreviewModal({ folderId: id, files: response.data });
        } catch (error: any) {
            alert('Failed to load preview: ' + (error.response?.data?.error || error.message));
        } finally {
            setLoadingPreview(false);
        }
    };

    const applyFolder = async (id: string) => {
        if (!confirm('Apply this smart folder organization?')) return;
        try {
            await axios.post(`/api/smart-folders/${id}/apply`);
            alert('Organization applied successfully!');
            loadFolders();
        } catch (error: any) {
            alert('Failed to apply: ' + (error.response?.data?.error || error.message));
        }
    };

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    if (loading) {
        return <div className="loading">Loading smart folders...</div>;
    }

    return (
        <div className="smart-folders-page fade-in">
            <h1>📁 Smart Folders</h1>
            <p style={{ opacity: 0.8, marginBottom: 'var(--spacing-xl)', fontSize: 'var(--font-size-body)' }}>
                Pre-configured intelligent categories for automatic file organization
            </p>

            {/* Compact Grid */}
            <div className="adaptive-grid">
                {folders.map((folder) => (
                    <div key={folder.id} className="card hover-lift" style={{ padding: 'var(--spacing-lg)', position: 'relative' }}>
                        {/* Toggle in top-right */}
                        <div style={{ position: 'absolute', top: 'var(--spacing-lg)', right: 'var(--spacing-lg)' }}>
                            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                                <input
                                    type="checkbox"
                                    checked={folder.enabled}
                                    onChange={() => toggleFolder(folder.id)}
                                    style={{ marginRight: 'var(--spacing-xs)' }}
                                />
                                <span style={{ fontSize: 'var(--font-size-small)', color: 'var(--text-secondary)' }}>
                                    {folder.enabled ? 'Active' : 'Inactive'}
                                </span>
                            </label>
                        </div>

                        {/* Icon + Title */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-md)' }}>
                            <div style={{ fontSize: 'var(--spacing-3xl)' }}>{folder.icon}</div>
                            <div>
                                <h3 style={{ margin: 0, fontSize: 'var(--font-size-h3)' }}>{folder.name}</h3>
                                <div style={{ fontSize: 'var(--font-size-small)', color: 'var(--text-secondary)' }}>
                                    {folder.previewCount} files
                                </div>
                            </div>
                        </div>

                        {/* Description */}
                        <p style={{ fontSize: 'var(--font-size-small)', opacity: 0.8, marginBottom: 'var(--spacing-md)' }}>
                            {folder.description}
                        </p>

                        {/* Rules - Compact */}
                        <details style={{ marginBottom: 'var(--spacing-md)' }}>
                            <summary style={{ cursor: 'pointer', fontSize: 'var(--font-size-small)', fontWeight: 'var(--font-weight-medium)', color: 'var(--primary)' }}>
                                View Rules ({folder.rules.length})
                            </summary>
                            <ul style={{ marginTop: 'var(--spacing-sm)', paddingLeft: 'var(--spacing-lg)', fontSize: 'var(--font-size-small)', opacity: 0.8 }}>
                                {folder.rules.map((rule, idx) => (
                                    <li key={idx} style={{ marginBottom: 'var(--spacing-xs)' }}>{rule}</li>
                                ))}
                            </ul>
                        </details>

                        {/* Actions */}
                        <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                            <button
                                className="btn-secondary btn-sm"
                                onClick={() => showPreview(folder.id)}
                                disabled={loadingPreview}
                                style={{ flex: 1 }}
                            >
                                👁️ Preview
                            </button>
                            <button
                                className="btn-primary btn-sm"
                                onClick={() => applyFolder(folder.id)}
                                style={{ flex: 1 }}
                            >
                                ✓ Apply
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Preview Modal */}
            {previewModal && (
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0,0,0,0.8)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1000,
                        padding: 'var(--spacing-xl)'
                    }}
                    onClick={() => setPreviewModal(null)}
                >
                    <div
                        className="card"
                        style={{ maxWidth: '600px', width: '100%', maxHeight: '80vh', overflow: 'auto' }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-lg)' }}>
                            <h3 style={{ margin: 0 }}>Preview Files</h3>
                            <button onClick={() => setPreviewModal(null)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>✕</button>
                        </div>
                        {previewModal.files.length === 0 ? (
                            <p style={{ opacity: 0.7 }}>No files to organize in this category.</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
                                {previewModal.files.map((file, idx) => (
                                    <div key={idx} style={{ padding: 'var(--spacing-sm)', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--border-radius-sm)', fontSize: 'var(--font-size-small)' }}>
                                        <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{file.filename}</div>
                                        <div style={{ opacity: 0.6, fontSize: 'var(--font-size-tiny)' }}>{file.path}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
