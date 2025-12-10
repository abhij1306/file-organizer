import { useEffect, useState } from 'react';
import axios from 'axios';

interface File {
    id: number;
    filename: string;
    category: string;
    file_type: string;
    size_bytes: number;
    indexed_at: number;
}

export default function Files() {
    const [files, setFiles] = useState<File[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadFiles();
    }, []);

    const loadFiles = async () => {
        try {
            const response = await axios.get('/api/files?limit=50');
            setFiles(response.data);
        } catch (error) {
            console.error('Error loading files:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
        return (bytes / 1024 / 1024).toFixed(2) + ' MB';
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp * 1000).toLocaleString();
    };

    if (loading) {
        return <div className="loading">Loading...</div>;
    }

    return (
        <div className="files-page">
            <h1>Files</h1>

            <div className="files-table">
                <table>
                    <thead>
                        <tr>
                            <th>Filename</th>
                            <th>Category</th>
                            <th>Type</th>
                            <th>Size</th>
                            <th>Indexed</th>
                        </tr>
                    </thead>
                    <tbody>
                        {files.map(file => (
                            <tr key={file.id}>
                                <td className="filename">{file.filename}</td>
                                <td><span className="badge">{file.category}</span></td>
                                <td>{file.file_type}</td>
                                <td>{formatSize(file.size_bytes)}</td>
                                <td>{formatDate(file.indexed_at)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
