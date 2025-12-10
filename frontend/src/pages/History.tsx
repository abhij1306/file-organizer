import { useEffect, useState } from 'react';
import axios from 'axios';

interface AuditLog {
    id: number;
    operation_type: string;
    file_path: string;
    destination_path?: string;
    can_undo: boolean;
    created_at: number;
    triggered_by: string;
}

export default function History() {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        try {
            const response = await axios.get('/api/history?limit=50');
            setLogs(response.data);
        } catch (error) {
            console.error('Error loading history:', error);
        } finally {
            setLoading(false);
        }
    };

    const undoAction = async (id: number) => {
        try {
            await axios.post(`/api/undo/${id}`);
            loadHistory();
            alert('Action undone successfully');
        } catch (error) {
            console.error('Error undoing action:', error);
            alert('Failed to undo action');
        }
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp * 1000).toLocaleString();
    };

    if (loading) {
        return <div className="loading">Loading...</div>;
    }

    return (
        <div className="history-page">
            <h1>Action History</h1>

            <div className="history-list">
                {logs.map(log => (
                    <div key={log.id} className="history-item">
                        <div className="history-icon">
                            {log.operation_type === 'move' && '📦'}
                            {log.operation_type === 'copy' && '📋'}
                            {log.operation_type === 'rename' && '✏️'}
                            {log.operation_type === 'delete' && '🗑️'}
                            {log.operation_type === 'tag' && '🏷️'}
                        </div>
                        <div className="history-content">
                            <div className="history-operation">{log.operation_type.toUpperCase()}</div>
                            <div className="history-path">{log.file_path}</div>
                            {log.destination_path && (
                                <div className="history-destination">→ {log.destination_path}</div>
                            )}
                            <div className="history-meta">
                                <span>{formatDate(log.created_at)}</span>
                                <span className="triggered-by">{log.triggered_by}</span>
                            </div>
                        </div>
                        {log.can_undo && (
                            <button
                                className="undo-btn"
                                onClick={() => undoAction(log.id)}
                            >
                                Undo
                            </button>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
