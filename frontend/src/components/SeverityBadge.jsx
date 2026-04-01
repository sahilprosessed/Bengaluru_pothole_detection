import React from 'react'

export default function SeverityBadge({ severity }) {
    const map = {
        High: 'badge-high',
        Medium: 'badge-medium',
        Low: 'badge-low',
        Pending: 'badge-pending',
        'In Progress': 'badge-progress',
        Completed: 'badge-completed',
    }
    return <span className={`badge ${map[severity] || 'badge-low'}`}>{severity}</span>
}
