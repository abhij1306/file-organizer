import { useState } from 'react';
import axios from 'axios';

interface GlobalScanModalProps {
    isOpen: boolean;
    onClose: () => void;
    onScanComplete?: (plan: any) => void;
    title?: string;
    defaultPath?: string;
}

export function GlobalScanModal({ isOpen, onClose, onScanComplete, title = 'Scan Folder', defaultPath = '' }: GlobalScanModalProps) {
    const [path, setPath] = useState(defaultPath);
    const [scanning, setScanning] = useState(false);
    const [progress, setProgress] = useState(0);

    const handleBrowse = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.webkitdirectory = true;
        input.onchange = (e: any) => {
            const files = e.target.files;
            if (files.length > 0) {
                const fullPath = files[0].path || files[0].webkitRelativePath;
                const dirPath = fullPath.substring(0, fullPath.lastIndexOf('\\') || fullPath.lastIndexOf('/'));
                setPath(dirPath);
            }
        };
        input.click();
    };

    const handleScan = async () => {
        if (!path.trim()) {
            alert('Please enter a folder path.');
            return;
        }

        setScanning(true);
        setProgress(0);

        // Simulate progress
        const progressInterval = setInterval(() => {
            setProgress(prev => Math.min(prev + 10, 90));
        }, 200);

        try {
            const response = await axios.post('/api/scan/smart', { path: path.trim() });
            setProgress(100);

            setTimeout(() => {
                clearInterval(progressInterval);
                onScanComplete?.(response.data.plan);
                onClose();
                setScanning(false);
                setProgress(0);
            }, 500);
        } catch (error: any) {
            clearInterval(progressInterval);
            alert('Scan failed: ' + (error.response?.data?.error || error.message));
            setScanning(false);
            setProgress(0);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0,0,0,0.85)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
                padding: 'var(--spacing-xl)',
                backdropFilter: 'blur(8px)'
            }}
            onClick={onClose}
        >
            <div
                className="card fade-in"
                style={{ maxWidth: '600px', width: '100%', padding: 'var(--spacing-2xl)' }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-xl)' }}>
                    <h2 style={{ margin: 0 }}>{title}</h2>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'none',
                            border: 'none',
                            fontSize: '1.5rem',
                            cursor: 'pointer',
                            color: 'var(--text-secondary)',
                            padding: 0
                        }}
                    >
                        ✕
                    </button>
                </div>

                {/* Folder Input */}
                <div style={{ marginBottom: 'var(--spacing-lg)' }}>
                    <label style={{ display: 'block', marginBottom: 'var(--spacing-sm)', fontWeight: 'var(--font-weight-medium)' }}>
                        Folder Path
                    </label>
                    <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                        <input
                            type="text"
                            value={path}
                            onChange={(e) => setPath(e.target.value)}
                            placeholder="C:\Users\YourName\Downloads"
                            disabled={scanning}
                            style={{ flex: 1 }}
                            onKeyPress={(e) => e.key === 'Enter' && !scanning && handleScan()}
                        />
                        <button
                            className="btn-secondary"
                            onClick={handleBrowse}
                            disabled={scanning}
                        >
                            📁 Browse
                        </button>
                    </div>
                </div>

                {/* Quick Presets */}
                <div style={{ marginBottom: 'var(--spacing-lg)' }}>
                    <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7, marginBottom: 'var(--spacing-sm)' }}>
                        Quick Presets:
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
                        {[
                            { icon: '📥', label: 'Downloads', path: 'C:\\Users\\' + (process.env.USERNAME || 'User') + '\\Downloads' },
                            { icon: '🖥️', label: 'Desktop', path: 'C:\\Users\\' + (process.env.USERNAME || 'User') + '\\Desktop' },
                            { icon: '📄', label: 'Documents', path: 'C:\\Users\\' + (process.env.USERNAME || 'User') + '\\Documents' }
                        ].map((preset) => (
                            <button
                                key={preset.label}
                                className="btn-secondary btn-sm"
                                onClick={() => setPath(preset.path)}
                                disabled={scanning}
                                style={{ fontSize: 'var(--font-size-small)' }}
                            >
                                {preset.icon} {preset.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Progress Bar */}
                {scanning && (
                    <div style={{ marginBottom: 'var(--spacing-lg)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--spacing-xs)' }}>
                            <span style={{ fontSize: 'var(--font-size-small)', opacity: 0.8 }}>Scanning...</span>
                            <span style={{ fontSize: 'var(--font-size-small)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--primary)' }}>
                                {progress}%
                            </span>
                        </div>
                        <div style={{ height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: 'var(--border-radius-full)', overflow: 'hidden' }}>
                            <div
                                style={{
                                    height: '100%',
                                    width: `${progress}%`,
                                    background: 'var(--gradient-main)',
                                    transition: 'width 0.3s ease',
                                    borderRadius: 'var(--border-radius-full)'
                                }}
                            />
                        </div>
                    </div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', gap: 'var(--spacing-md)', justifyContent: 'flex-end' }}>
                    <button
                        className="btn-secondary"
                        onClick={onClose}
                        disabled={scanning}
                    >
                        Cancel
                    </button>
                    <button
                        className="btn-primary"
                        onClick={handleScan}
                        disabled={scanning || !path.trim()}
                    >
                        {scanning ? '🔄 Scanning...' : '🚀 Start Scan'}
                    </button>
                </div>
            </div>
        </div>
    );
}

interface AICopilotProps {
    isOpen: boolean;
    onClose: () => void;
}

export function AICopilot({ isOpen, onClose }: AICopilotProps) {
    const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([
        { role: 'assistant', content: 'Hi! I\'m your AI file organization assistant. How can I help you today?' }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);

    const quickActions = [
        { icon: '🧹', label: 'Recommend cleanups', prompt: 'What files should I clean up?' },
        { icon: '📁', label: 'Suggest organization', prompt: 'How should I organize my files?' },
        { icon: '🔍', label: 'Explain file movements', prompt: 'Why were my files moved?' },
        { icon: '⚙️', label: 'Generate custom rule', prompt: 'Help me create a custom organization rule' }
    ];

    const sendMessage = async (message: string) => {
        if (!message.trim()) return;

        setMessages(prev => [...prev, { role: 'user', content: message }]);
        setInput('');
        setLoading(true);

        try {
            // Simulate AI response (replace with actual API call)
            await new Promise(resolve => setTimeout(resolve, 1000));

            const response = `I understand you want to "${message}". Here's my suggestion:\n\n1. Start by scanning your Downloads folder\n2. Enable the "Downloads Organizer" automation preset\n3. Review the Smart Folders for automatic categorization\n\nWould you like me to help you with any of these steps?`;

            setMessages(prev => [...prev, { role: 'assistant', content: response }]);
        } catch (error) {
            setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }]);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="ai-copilot slide-in-right"
            style={{
                position: 'fixed',
                top: 0,
                right: 0,
                bottom: 0,
                width: '400px',
                background: 'var(--card-bg)',
                backdropFilter: 'blur(var(--glass-blur))',
                border: '1px solid var(--glass-border)',
                borderRight: 'none',
                zIndex: 999,
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '-4px 0 20px rgba(0,0,0,0.3)'
            }}
        >
            {/* Header */}
            <div style={{ padding: 'var(--spacing-lg)', borderBottom: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h3 style={{ margin: 0, fontSize: 'var(--font-size-h2)' }}>🤖 AI Copilot</h3>
                    <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7 }}>Your smart assistant</div>
                </div>
                <button
                    onClick={onClose}
                    style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)', padding: 0 }}
                >
                    ✕
                </button>
            </div>

            {/* Quick Actions */}
            <div style={{ padding: 'var(--spacing-lg)', borderBottom: '1px solid var(--glass-border)' }}>
                <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7, marginBottom: 'var(--spacing-sm)' }}>Quick Actions:</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-xs)' }}>
                    {quickActions.map((action) => (
                        <button
                            key={action.label}
                            className="btn-secondary btn-sm"
                            onClick={() => sendMessage(action.prompt)}
                            disabled={loading}
                            style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                        >
                            {action.icon} {action.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 'var(--spacing-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                {messages.map((msg, idx) => (
                    <div
                        key={idx}
                        style={{
                            alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                            maxWidth: '85%',
                            padding: 'var(--spacing-md)',
                            background: msg.role === 'user' ? 'var(--primary-light)' : 'rgba(255,255,255,0.05)',
                            border: `1px solid ${msg.role === 'user' ? 'var(--primary-border)' : 'var(--glass-border)'}`,
                            borderRadius: 'var(--border-radius-md)',
                            fontSize: 'var(--font-size-small)',
                            whiteSpace: 'pre-wrap'
                        }}
                    >
                        {msg.content}
                    </div>
                ))}
                {loading && (
                    <div style={{ alignSelf: 'flex-start', padding: 'var(--spacing-md)' }}>
                        <div className="shimmer" style={{ width: '100px', height: '20px', borderRadius: 'var(--border-radius-sm)' }}></div>
                    </div>
                )}
            </div>

            {/* Input */}
            <div style={{ padding: 'var(--spacing-lg)', borderTop: '1px solid var(--glass-border)' }}>
                <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && sendMessage(input)}
                        placeholder="Ask me anything..."
                        disabled={loading}
                        style={{ flex: 1 }}
                    />
                    <button
                        className="btn-primary"
                        onClick={() => sendMessage(input)}
                        disabled={loading || !input.trim()}
                    >
                        ➤
                    </button>
                </div>
            </div>
        </div>
    );
}
