import React from 'react';

interface CompactCardProps {
    children: React.ReactNode;
    onClick?: () => void;
    selected?: boolean;
    className?: string;
    style?: React.CSSProperties;
}

export function CompactCard({ children, onClick, selected, className = '', style = {} }: CompactCardProps) {
    return (
        <div
            className={`card hover-lift ${selected ? 'selected' : ''} ${className}`}
            onClick={onClick}
            style={{
                padding: 'var(--card-padding)',
                cursor: onClick ? 'pointer' : 'default',
                border: selected ? '2px solid var(--primary)' : '1px solid var(--glass-border)',
                background: selected ? 'var(--primary-light)' : 'var(--card-bg)',
                ...style
            }}
        >
            {children}
        </div>
    );
}

interface QuickActionPillProps {
    icon: string;
    label: string;
    onClick: () => void;
    disabled?: boolean;
}

export function QuickActionPill({ icon, label, onClick, disabled }: QuickActionPillProps) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className="hover-lift ripple"
            style={{
                height: '52px',
                padding: '0 var(--spacing-lg)',
                background: 'var(--card-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--border-radius-full)',
                color: 'var(--text-primary)',
                cursor: disabled ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-sm)',
                fontSize: 'var(--font-size-body)',
                fontWeight: 'var(--font-weight-medium)',
                transition: 'all var(--transition-normal)',
                opacity: disabled ? 0.5 : 1
            }}
        >
            <span style={{ fontSize: 'var(--icon-size-lg)' }}>{icon}</span>
            <span>{label}</span>
        </button>
    );
}

interface AccordionProps {
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
}

export function Accordion({ title, children, defaultOpen = false }: AccordionProps) {
    return (
        <details open={defaultOpen} className="accordion">
            <summary
                style={{
                    cursor: 'pointer',
                    fontSize: 'var(--font-size-small)',
                    fontWeight: 'var(--font-weight-medium)',
                    color: 'var(--primary)',
                    padding: 'var(--spacing-sm) 0',
                    listStyle: 'none',
                    userSelect: 'none'
                }}
            >
                {title}
            </summary>
            <div className="accordion-content" style={{ marginTop: 'var(--spacing-sm)' }}>
                {children}
            </div>
        </details>
    );
}

interface CompactTableProps {
    headers: string[];
    rows: React.ReactNode[][];
    onRowClick?: (index: number) => void;
}

export function CompactTable({ headers, rows, onRowClick }: CompactTableProps) {
    return (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                    <tr>
                        {headers.map((header, idx) => (
                            <th
                                key={idx}
                                style={{
                                    textAlign: 'left',
                                    padding: 'var(--spacing-md) var(--spacing-lg)',
                                    fontSize: 'var(--font-size-small)',
                                    fontWeight: 'var(--font-weight-semibold)',
                                    color: 'var(--text-secondary)',
                                    borderBottom: '1px solid var(--glass-border)',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px'
                                }}
                            >
                                {header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, rowIdx) => (
                        <tr
                            key={rowIdx}
                            onClick={() => onRowClick?.(rowIdx)}
                            style={{
                                cursor: onRowClick ? 'pointer' : 'default',
                                transition: 'background var(--transition-fast)'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                            {row.map((cell, cellIdx) => (
                                <td
                                    key={cellIdx}
                                    style={{
                                        padding: 'var(--spacing-md) var(--spacing-lg)',
                                        fontSize: 'var(--font-size-body)',
                                        color: 'var(--text-secondary)',
                                        borderBottom: rowIdx < rows.length - 1 ? '1px solid rgba(255,255,255,0.03)' : 'none'
                                    }}
                                >
                                    {cell}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

interface ScanningLoaderProps {
    message?: string;
}

export function ScanningLoader({ message = 'Scanning...' }: ScanningLoaderProps) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--spacing-lg)', padding: 'var(--spacing-3xl)' }}>
            <div className="ring-loader"></div>
            <div style={{ fontSize: 'var(--font-size-body)', fontWeight: 'var(--font-weight-medium)', color: 'var(--primary)' }}>
                {message}
            </div>
        </div>
    );
}

interface BadgeProps {
    children: React.ReactNode;
    variant?: 'primary' | 'success' | 'danger' | 'warning';
}

export function Badge({ children, variant = 'primary' }: BadgeProps) {
    const variants = {
        primary: { bg: 'var(--primary-light)', color: 'var(--primary)', border: 'var(--primary-border)' },
        success: { bg: 'var(--success-light)', color: 'var(--success)', border: 'var(--success-border)' },
        danger: { bg: 'var(--danger-light)', color: 'var(--danger)', border: 'var(--danger-border)' },
        warning: { bg: 'var(--warning-light)', color: 'var(--warning)', border: 'var(--warning-border)' }
    };

    const style = variants[variant];

    return (
        <span
            className="badge"
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: 'var(--spacing-xs) var(--spacing-md)',
                background: style.bg,
                color: style.color,
                border: `1px solid ${style.border}`,
                borderRadius: 'var(--border-radius-full)',
                fontSize: 'var(--font-size-small)',
                fontWeight: 'var(--font-weight-semibold)',
                whiteSpace: 'nowrap'
            }}
        >
            {children}
        </span>
    );
}
