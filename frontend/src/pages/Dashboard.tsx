import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
    const navigate = useNavigate();
    const [targetPath, setTargetPath] = useState('');
    const [scanning, setScanning] = useState(false);

    const handleScan = async () => {
        if (!targetPath.trim()) {
            alert('Please enter a folder path to scan.');
            return;
        }

        setScanning(true);
        try {
            // Use Smart Scan endpoint
            const response = await axios.post('/api/scan/smart', { path: targetPath.trim() });

            // Navigate to ScanResults with the plan
            navigate('/scan-results', { state: { plan: response.data.plan } });
        } catch (error: any) {
            alert('Scan failed: ' + (error.response?.data?.error || error.message));
        } finally {
            setScanning(false);
        }
    };

    return (
        <div className="organize-page">
            <h1>⚡ Organize Files</h1>
            <p style={{ opacity: 0.8, marginBottom: '2rem' }}>
                Scan a folder to analyze and organize your files
            </p>

            {/* Main Scan Interface */}
            <section style={{
                padding: '3rem',
                background: 'var(--card-bg)',
                borderRadius: '16px',
                border: '1px solid var(--glass-border)',
                maxWidth: '800px',
                margin: '0 auto'
            }}>
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📁</div>
                    <h2 style={{ margin: 0, marginBottom: '0.5rem' }}>Smart Scan</h2>
                    <p style={{ opacity: 0.7, margin: 0 }}>
                        Enter a folder path to scan and analyze files
                    </p>
                </div>

                <div style={{ marginBottom: '2rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', opacity: 0.9 }}>
                        Folder Path
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <input
                            type="text"
                            value={targetPath}
                            onChange={(e) => setTargetPath(e.target.value)}
                            placeholder="C:\Users\YourName\Downloads"
                            style={{
                                flex: 1,
                                padding: '1rem',
                                borderRadius: '8px',
                                border: '1px solid rgba(255,255,255,0.1)',
                                background: 'rgba(0,0,0,0.3)',
                                color: 'white',
                                fontSize: '1rem'
                            }}
                            onKeyPress={(e) => e.key === 'Enter' && handleScan()}
                        />
                        <button
                            className="btn-secondary"
                            onClick={() => {
                                const input = document.createElement('input');
                                input.type = 'file';
                                input.webkitdirectory = true;
                                input.onchange = (e: any) => {
                                    const files = e.target.files;
                                    if (files.length > 0) {
                                        // Get the directory path from the first file
                                        const fullPath = files[0].path || files[0].webkitRelativePath;
                                        const dirPath = fullPath.substring(0, fullPath.lastIndexOf('\\') || fullPath.lastIndexOf('/'));
                                        setTargetPath(dirPath);
                                    }
                                };
                                input.click();
                            }}
                            style={{ padding: '1rem 1.5rem', whiteSpace: 'nowrap' }}
                        >
                            📁 Browse
                        </button>
                    </div>
                    <div style={{ fontSize: '0.85rem', opacity: 0.6, marginTop: '0.5rem' }}>
                        💡 Example: C:\Users\Downloads or C:\Documents
                    </div>
                </div>

                <button
                    className="btn-primary"
                    onClick={handleScan}
                    disabled={scanning}
                    style={{
                        width: '100%',
                        padding: '1.25rem',
                        fontSize: '1.2rem',
                        fontWeight: 'bold'
                    }}
                >
                    {scanning ? '🔄 Scanning...' : '🚀 Start Scan'}
                </button>

                <div style={{
                    marginTop: '2rem',
                    padding: '1.5rem',
                    background: 'rgba(108, 99, 255, 0.1)',
                    borderRadius: '8px',
                    border: '1px solid rgba(108, 99, 255, 0.3)'
                }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>ℹ️ What happens next?</div>
                    <ol style={{ margin: 0, paddingLeft: '1.5rem', opacity: 0.9 }}>
                        <li>Files will be scanned and analyzed</li>
                        <li>Each file will be classified and saved to database</li>
                        <li>You'll see the scan results page</li>
                        <li>Use Smart Folders or Automation to organize</li>
                    </ol>
                </div>
            </section>

            {/* Info Cards */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '1.5rem',
                marginTop: '3rem',
                maxWidth: '800px',
                margin: '3rem auto 0'
            }}>
                <div style={{
                    padding: '1.5rem',
                    background: 'var(--card-bg)',
                    borderRadius: '12px',
                    border: '1px solid var(--glass-border)',
                    textAlign: 'center'
                }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📁</div>
                    <h3 style={{ margin: 0, marginBottom: '0.5rem' }}>Smart Folders</h3>
                    <p style={{ opacity: 0.7, fontSize: '0.9rem', margin: 0, marginBottom: '1rem' }}>
                        Pre-configured categories for automatic organization
                    </p>
                    <button
                        className="btn-secondary"
                        onClick={() => navigate('/smart-folders')}
                        style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                    >
                        View Smart Folders
                    </button>
                </div>

                <div style={{
                    padding: '1.5rem',
                    background: 'var(--card-bg)',
                    borderRadius: '12px',
                    border: '1px solid var(--glass-border)',
                    textAlign: 'center'
                }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>⚙️</div>
                    <h3 style={{ margin: 0, marginBottom: '0.5rem' }}>Automation</h3>
                    <p style={{ opacity: 0.7, fontSize: '0.9rem', margin: 0, marginBottom: '1rem' }}>
                        Simple presets for automated file management
                    </p>
                    <button
                        className="btn-secondary"
                        onClick={() => navigate('/automation')}
                        style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                    >
                        View Automation
                    </button>
                </div>

                <div style={{
                    padding: '1.5rem',
                    background: 'var(--card-bg)',
                    borderRadius: '12px',
                    border: '1px solid var(--glass-border)',
                    textAlign: 'center'
                }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📊</div>
                    <h3 style={{ margin: 0, marginBottom: '0.5rem' }}>Insights</h3>
                    <p style={{ opacity: 0.7, fontSize: '0.9rem', margin: 0, marginBottom: '1rem' }}>
                        Visual analytics of your file storage
                    </p>
                    <button
                        className="btn-secondary"
                        onClick={() => navigate('/')}
                        style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                    >
                        View Insights
                    </button>
                </div>
            </div>
        </div>
    );
}
