import { useState } from 'react';
import axios from 'axios';
import { CompactCard } from '../components/CompactComponents';

interface DuplicateGroup {
    hash: string;
    files: DuplicateFile[];
    totalSize: number;
    count: number;
}

interface DuplicateFile {
    path: string;
    filename: string;
    size: number;
    modifiedAt: number;
    selected: boolean;
}

export default function DuplicateFinder() {
    const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);
    const [scanning, setScanning] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [scanPath, setScanPath] = useState('');

    const scanForDuplicates = async () => {
        if (!scanPath.trim()) {
            alert('Please enter a folder path to scan.');
            return;
        }

        setScanning(true);
        try {
            const response = await axios.post('/api/duplicates/scan', { path: scanPath.trim() });
            setDuplicates(response.data.map((group: any) => ({
                ...group,
                files: group.files.map((f: any) => ({ ...f, selected: false }))
            })));
        } catch (error: any) {
            alert('Scan failed: ' + (error.response?.data?.error || error.message));
        } finally {
            setScanning(false);
        }
    };

    const toggleFile = (groupHash: string, filePath: string) => {
        setDuplicates(prev => prev.map(group => {
            if (group.hash === groupHash) {
                return {
                    ...group,
                    files: group.files.map(f =>
                        f.path === filePath ? { ...f, selected: !f.selected } : f
                    )
                };
            }
            return group;
        }));
    };

    const autoSelectOldest = (group: DuplicateGroup) => {
        const sorted = [...group.files].sort((a, b) => a.modifiedAt - b.modifiedAt);
        const keepNewest = sorted[sorted.length - 1];

        setDuplicates(prev => prev.map(g => {
            if (g.hash === group.hash) {
                return {
                    ...g,
                    files: g.files.map(f => ({
                        ...f,
                        selected: f.path !== keepNewest.path
                    }))
                };
            }
            return g;
        }));
    };

    const deleteDuplicates = async () => {
        const selectedFiles = duplicates.flatMap(g => g.files.filter(f => f.selected).map(f => f.path));

        if (selectedFiles.length === 0) {
            alert('Please select files to delete.');
            return;
        }

        if (!confirm(`Delete ${selectedFiles.length} duplicate files?`)) return;

        setDeleting(true);
        try {
            await axios.post('/api/duplicates/delete', { files: selectedFiles });
            alert(`Deleted ${selectedFiles.length} files successfully!`);
            scanForDuplicates();
        } catch (error: any) {
            alert('Delete failed: ' + (error.response?.data?.error || error.message));
        } finally {
            setDeleting(false);
        }
    };

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp * 1000).toLocaleDateString();
    };

    const totalPotentialSavings = duplicates.reduce((sum, group) => {
        const selectedCount = group.files.filter(f => f.selected).length;
        return sum + (group.files[0].size * selectedCount);
    }, 0);

    const totalSelected = duplicates.reduce((sum, group) =>
        sum + group.files.filter(f => f.selected).length, 0
    );

    return (
        <div className="duplicate-finder-page fade-in">
            <h1>🗑️ Duplicate Finder</h1>
            <p style={{ opacity: 0.8, marginBottom: 'var(--spacing-xl)', fontSize: 'var(--font-size-body)' }}>
                Find and remove duplicate files to reclaim storage space
            </p>

            {/* Scan Section */}
            <CompactCard style={{ marginBottom: 'var(--spacing-xl)' }}>
                <h2 style={{ marginTop: 0 }}>Scan for Duplicates</h2>
                <div style={{ display: 'flex', gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-md)' }}>
                    <input
                        type="text"
                        value={scanPath}
                        onChange={(e) => setScanPath(e.target.value)}
                        placeholder="C:\Users\YourName\Downloads"
                        disabled={scanning}
                        style={{ flex: 1 }}
                        onKeyPress={(e) => e.key === 'Enter' && scanForDuplicates()}
                    />
                    <button
                        className="btn-primary"
                        onClick={scanForDuplicates}
                        disabled={scanning || !scanPath.trim()}
                    >
                        {scanning ? '🔄 Scanning...' : '🔍 Scan'}
                    </button>
                </div>
                {duplicates.length > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--spacing-md)', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--border-radius-sm)' }}>
                        <div>
                            <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7 }}>Potential Savings</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 'var(--font-weight-bold)', color: 'var(--success)' }}>
                                {formatBytes(totalPotentialSavings)}
                            </div>
                        </div>
                        <button
                            className="btn-danger"
                            onClick={deleteDuplicates}
                            disabled={deleting || totalSelected === 0}
                        >
                            {deleting ? 'Deleting...' : `Delete ${totalSelected} Files`}
                        </button>
                    </div>
                )}
            </CompactCard>

            {/* Results */}
            {duplicates.length === 0 && !scanning && (
                <div className="empty-state">
                    <div style={{ fontSize: '3rem', marginBottom: 'var(--spacing-lg)' }}>🔍</div>
                    <h3>No Duplicates Found</h3>
                    <p style={{ opacity: 0.7 }}>Scan a folder to find duplicate files.</p>
                </div>
            )}

            {duplicates.map((group) => (
                <CompactCard key={group.hash} style={{ marginBottom: 'var(--spacing-lg)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-md)' }}>
                        <div>
                            <h3 style={{ margin: 0, fontSize: 'var(--font-size-h3)' }}>
                                {group.files[0].filename}
                            </h3>
                            <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7 }}>
                                {group.count} copies • {formatBytes(group.totalSize)} total
                            </div>
                        </div>
                        <button
                            className="btn-secondary btn-sm"
                            onClick={() => autoSelectOldest(group)}
                        >
                            ⚡ Keep Newest
                        </button>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
                        {group.files.map((file) => (
                            <div
                                key={file.path}
                                onClick={() => toggleFile(group.hash, file.path)}
                                style={{
                                    padding: 'var(--spacing-md)',
                                    background: file.selected ? 'var(--danger-light)' : 'rgba(255,255,255,0.02)',
                                    border: `1px solid ${file.selected ? 'var(--danger-border)' : 'var(--glass-border)'}`,
                                    borderRadius: 'var(--border-radius-sm)',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 'var(--spacing-md)',
                                    transition: 'all var(--transition-fast)'
                                }}
                            >
                                <input
                                    type="checkbox"
                                    checked={file.selected}
                                    onChange={() => toggleFile(group.hash, file.path)}
                                    onClick={(e) => e.stopPropagation()}
                                    style={{ width: '18px', height: '18px' }}
                                />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: 'var(--font-size-body)', fontWeight: 'var(--font-weight-medium)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {file.path}
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.6 }}>
                                        Modified: {formatDate(file.modifiedAt)} • {formatBytes(file.size)}
                                    </div>
                                </div>
                                {file.selected && (
                                    <div style={{ fontSize: 'var(--font-size-small)', color: 'var(--danger)', fontWeight: 'var(--font-weight-semibold)' }}>
                                        Will Delete
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </CompactCard>
            ))}
        </div>
    );
}
