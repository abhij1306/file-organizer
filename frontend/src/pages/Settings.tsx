import { useState } from 'react';
import axios from 'axios';

export default function Settings() {
    const [organizeInterval, setOrganizeInterval] = useState(30);
    const [cleanupInterval, setCleanupInterval] = useState(1440);
    const [organizeEnabled, setOrganizeEnabled] = useState(false);
    const [cleanupEnabled, setCleanupEnabled] = useState(false);
    const [saving, setSaving] = useState(false);

    const saveSettings = async () => {
        setSaving(true);
        try {
            await axios.post('/api/settings', {
                schedules: {
                    organize: { interval: organizeInterval, enabled: organizeEnabled },
                    cleanup: { interval: cleanupInterval, enabled: cleanupEnabled }
                }
            });
            alert('Settings saved successfully!');
        } catch (error: any) {
            alert('Failed to save settings: ' + (error.response?.data?.error || error.message));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="settings-page fade-in">
            <h1>🔧 Settings</h1>
            <p style={{ opacity: 0.8, marginBottom: 'var(--spacing-xl)', fontSize: 'var(--font-size-body)' }}>
                Configure your file organizer preferences and automation schedules
            </p>

            {/* Schedule Table */}
            <section className="card" style={{ marginBottom: 'var(--spacing-2xl)' }}>
                <h2 style={{ marginTop: 0 }}>⏰ Automation Schedules</h2>
                <table style={{ width: '100%', marginTop: 'var(--spacing-md)' }}>
                    <thead>
                        <tr>
                            <th style={{ textAlign: 'left', padding: 'var(--spacing-md) 0', fontSize: 'var(--font-size-small)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                                Task
                            </th>
                            <th style={{ textAlign: 'left', padding: 'var(--spacing-md) 0', fontSize: 'var(--font-size-small)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                                Interval
                            </th>
                            <th style={{ textAlign: 'right', padding: 'var(--spacing-md) 0', fontSize: 'var(--font-size-small)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                                Status
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr style={{ borderTop: '1px solid var(--glass-border)' }}>
                            <td style={{ padding: 'var(--spacing-md) 0', fontSize: 'var(--font-size-body)' }}>
                                Organize Files
                            </td>
                            <td style={{ padding: 'var(--spacing-md) 0' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
                                    <span style={{ fontSize: 'var(--font-size-body)' }}>Every</span>
                                    <input
                                        type="number"
                                        value={organizeInterval}
                                        onChange={(e) => setOrganizeInterval(Number(e.target.value))}
                                        style={{ width: '80px', height: 'var(--input-height)', padding: '0 var(--spacing-sm)', fontSize: 'var(--font-size-body)' }}
                                    />
                                    <span style={{ fontSize: 'var(--font-size-body)' }}>min</span>
                                </div>
                            </td>
                            <td style={{ padding: 'var(--spacing-md) 0', textAlign: 'right' }}>
                                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--spacing-sm)', cursor: 'pointer' }}>
                                    <input
                                        type="checkbox"
                                        checked={organizeEnabled}
                                        onChange={(e) => setOrganizeEnabled(e.target.checked)}
                                    />
                                    <span style={{ fontSize: 'var(--font-size-small)', color: organizeEnabled ? 'var(--success)' : 'var(--text-muted)' }}>
                                        {organizeEnabled ? 'Enabled' : 'Disabled'}
                                    </span>
                                </label>
                            </td>
                        </tr>
                        <tr style={{ borderTop: '1px solid var(--glass-border)' }}>
                            <td style={{ padding: 'var(--spacing-md) 0', fontSize: 'var(--font-size-body)' }}>
                                Cleanup Files
                            </td>
                            <td style={{ padding: 'var(--spacing-md) 0' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
                                    <span style={{ fontSize: 'var(--font-size-body)' }}>Every</span>
                                    <input
                                        type="number"
                                        value={cleanupInterval}
                                        onChange={(e) => setCleanupInterval(Number(e.target.value))}
                                        style={{ width: '80px', height: 'var(--input-height)', padding: '0 var(--spacing-sm)', fontSize: 'var(--font-size-body)' }}
                                    />
                                    <span style={{ fontSize: 'var(--font-size-body)' }}>min</span>
                                </div>
                            </td>
                            <td style={{ padding: 'var(--spacing-md) 0', textAlign: 'right' }}>
                                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--spacing-sm)', cursor: 'pointer' }}>
                                    <input
                                        type="checkbox"
                                        checked={cleanupEnabled}
                                        onChange={(e) => setCleanupEnabled(e.target.checked)}
                                    />
                                    <span style={{ fontSize: 'var(--font-size-small)', color: cleanupEnabled ? 'var(--success)' : 'var(--text-muted)' }}>
                                        {cleanupEnabled ? 'Enabled' : 'Disabled'}
                                    </span>
                                </label>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </section>

            {/* General Settings */}
            <section className="card" style={{ marginBottom: 'var(--spacing-2xl)' }}>
                <h2 style={{ marginTop: 0 }}>⚙️ General Settings</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)', marginTop: 'var(--spacing-md)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', cursor: 'pointer' }}>
                        <input type="checkbox" />
                        <div>
                            <div style={{ fontSize: 'var(--font-size-body)', fontWeight: 'var(--font-weight-medium)' }}>
                                Show notifications
                            </div>
                            <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7 }}>
                                Get notified when automation tasks complete
                            </div>
                        </div>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', cursor: 'pointer' }}>
                        <input type="checkbox" defaultChecked />
                        <div>
                            <div style={{ fontSize: 'var(--font-size-body)', fontWeight: 'var(--font-weight-medium)' }}>
                                Confirm before delete
                            </div>
                            <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7 }}>
                                Always ask for confirmation before deleting files
                            </div>
                        </div>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', cursor: 'pointer' }}>
                        <input type="checkbox" defaultChecked />
                        <div>
                            <div style={{ fontSize: 'var(--font-size-body)', fontWeight: 'var(--font-weight-medium)' }}>
                                Enable undo
                            </div>
                            <div style={{ fontSize: 'var(--font-size-small)', opacity: 0.7 }}>
                                Keep a history of actions for undo functionality
                            </div>
                        </div>
                    </label>
                </div>
            </section>

            {/* Save Button */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--spacing-md)' }}>
                <button className="btn-secondary" onClick={() => window.location.reload()}>
                    Cancel
                </button>
                <button className="btn-primary" onClick={saveSettings} disabled={saving}>
                    {saving ? 'Saving...' : 'Save Settings'}
                </button>
            </div>
        </div>
    );
}
