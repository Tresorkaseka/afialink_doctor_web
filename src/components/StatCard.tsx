// React not needed with new JSX transform
import type { LucideIcon } from 'lucide-react';
import './StatCard.css';

interface StatCardProps {
    icon: LucideIcon;
    label: string;
    value: number | string;
    badge?: 'warning' | 'success' | 'info';
    trend?: { value: string; up: boolean };
    color?: 'primary' | 'warning' | 'success' | 'info';
}

export const StatCard: React.FC<StatCardProps> = ({
    icon: Icon,
    label,
    value,
    badge,
    trend,
    color = 'primary'
}) => {
    return (
        <div className="stat-card">
            <div className={`stat-card-icon ${color}`}>
                <Icon size={24} />
            </div>
            <div className="stat-card-content">
                <span className="stat-card-value">{value}</span>
                <span className="stat-card-label">{label}</span>
            </div>
            {badge && (
                <div className={`stat-card-badge ${badge}`}>
                    {badge === 'warning' ? 'À traiter' : badge === 'success' ? 'OK' : 'Info'}
                </div>
            )}
            {trend && (
                <div className={`stat-card-trend ${trend.up ? 'up' : 'down'}`}>
                    <span>{trend.value}</span>
                </div>
            )}
        </div>
    );
};
