import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { useState } from 'react';
import Dashboard from './pages/Dashboard';
import Insights from './pages/Insights';
import SmartFolders from './pages/SmartFolders';
import Automation from './pages/Automation';
import History from './pages/History';
import Settings from './pages/Settings';
import Cleanup from './pages/Cleanup';
import ScanResults from './pages/ScanResults';
import DuplicateFinder from './pages/DuplicateFinder';
import { AICopilot } from './components/AdvancedComponents';
import './styles/animations.css';

function AppContent() {
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [copilotOpen, setCopilotOpen] = useState(false);
    const location = useLocation();

    const navItems = [
        { path: '/', icon: '📊', label: 'Insights' },
        { path: '/smart-folders', icon: '📁', label: 'Smart Folders' },
        { path: '/organize', icon: '⚡', label: 'Organize' },
        { path: '/cleanup', icon: '🧹', label: 'Cleanup' },
        { path: '/duplicates', icon: '🗑️', label: 'Duplicates' },
        { path: '/automation', icon: '⚙️', label: 'Automation' },
        { path: '/history', icon: '🕐', label: 'History' },
        { path: '/settings', icon: '🔧', label: 'Settings' },
    ];

    return (
        <div className="app">
            <nav className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
                <div className="logo">
                    {!sidebarCollapsed && <h1>📁 Smart Organizer</h1>}
                    {sidebarCollapsed && <h1 style={{ fontSize: '24px' }}>📁</h1>}
                </div>

                <button
                    onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                    style={{
                        background: 'var(--glass-bg)',
                        border: '1px solid var(--glass-border)',
                        borderRadius: 'var(--border-radius-sm)',
                        padding: 'var(--spacing-sm)',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        marginBottom: 'var(--spacing-lg)',
                        width: '100%',
                        fontSize: 'var(--icon-size-md)'
                    }}
                    title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                    {sidebarCollapsed ? '→' : '←'}
                </button>

                <ul className="nav-links">
                    {navItems.map((item) => (
                        <li key={item.path}>
                            <NavLink
                                to={item.path}
                                className={({ isActive }) => isActive ? 'active' : ''}
                                title={sidebarCollapsed ? item.label : ''}
                            >
                                <span className="icon">{item.icon}</span>
                                {!sidebarCollapsed && <span className="label">{item.label}</span>}
                            </NavLink>
                        </li>
                    ))}
                </ul>
            </nav>

            <main className={`main-content ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
                {/* AI Copilot Toggle Button */}
                <button
                    onClick={() => setCopilotOpen(!copilotOpen)}
                    style={{
                        position: 'fixed',
                        bottom: 'var(--spacing-xl)',
                        right: 'var(--spacing-xl)',
                        width: '56px',
                        height: '56px',
                        borderRadius: 'var(--border-radius-full)',
                        background: 'var(--gradient-main)',
                        border: 'none',
                        boxShadow: '0 4px 20px rgba(108, 99, 255, 0.4)',
                        cursor: 'pointer',
                        fontSize: '1.5rem',
                        zIndex: 998,
                        transition: 'all var(--transition-normal)'
                    }}
                    className="hover-lift"
                    title="AI Copilot"
                >
                    🤖
                </button>

                <Routes>
                    <Route path="/" element={<Insights />} />
                    <Route path="/smart-folders" element={<SmartFolders />} />
                    <Route path="/organize" element={<Dashboard />} />
                    <Route path="/automation" element={<Automation />} />
                    <Route path="/cleanup" element={<Cleanup />} />
                    <Route path="/duplicates" element={<DuplicateFinder />} />
                    <Route path="/scan-results" element={<ScanResults />} />
                    <Route path="/history" element={<History />} />
                    <Route path="/settings" element={<Settings />} />
                </Routes>
            </main>

            {/* AI Copilot Sidebar */}
            <AICopilot isOpen={copilotOpen} onClose={() => setCopilotOpen(false)} />
        </div>
    );
}

function App() {
    return (
        <BrowserRouter>
            <AppContent />
        </BrowserRouter>
    );
}

export default App;
