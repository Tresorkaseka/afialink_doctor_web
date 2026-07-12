
import { PatientGrowthChart } from './PatientGrowthChart';
import { GenderDistributionChart } from './GenderDistributionChart';

interface DashboardChartsProps {
    patientGrowth: any[];
    genderStats: {
        male: number;
        female: number;
        malePercentage: number;
        femalePercentage: number;
    };
    patientHighlights: {
        total: number;
        new: number;
        old: number;
        growth: number;
    };
}

export const DashboardCharts = ({ patientGrowth, genderStats, patientHighlights }: DashboardChartsProps) => {
    return (
        <div className="charts-grid">
            {/* Chart Principal - 2 colonnes */}
            <div className="stats-column">
                <PatientGrowthChart data={patientGrowth} />
            </div>

            {/* Stats Cards & Gender Chart - 1 colonne */}
            <div className="stats-column">
                {/* Petites cartes stats */}
                <div className="mini-stats-grid">
                    <div className="mini-stat-card">
                        <div className="card-header" style={{ marginBottom: '8px' }}>
                            <div className="stat-icon blue">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: '16px', height: '16px' }}>
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                            <span className="stat-label">Nouveaux (ce mois)</span>
                        </div>
                        <div className="stat-value-row">
                            <span className="stat-value">{patientHighlights.new}</span>
                            <span className="stat-trend positive">{patientHighlights.growth > 0 ? '+' : ''}{patientHighlights.growth}%</span>
                        </div>
                    </div>

                    <div className="mini-stat-card">
                        <div className="card-header" style={{ marginBottom: '8px' }}>
                            <div className="stat-icon orange">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: '16px', height: '16px' }}>
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <span className="stat-label">Anciens</span>
                        </div>
                        <div className="stat-value-row">
                            <span className="stat-value">{patientHighlights.old}</span>
                            <span className="stat-trend neutral">Total: {patientHighlights.total}</span>
                        </div>
                    </div>
                </div>

                {/* Chart Genre (prend le reste de la hauteur) */}
                <div style={{ flex: 1 }}>
                    <GenderDistributionChart data={genderStats} />
                </div>
            </div>
        </div>
    );
};
