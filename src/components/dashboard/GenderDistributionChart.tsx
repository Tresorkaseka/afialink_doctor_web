
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface GenderDistributionChartProps {
    data: {
        male: number;
        female: number;
        malePercentage: number;
        femalePercentage: number;
    };
}

export const GenderDistributionChart = ({ data }: GenderDistributionChartProps) => {
    const chartData = [
        { name: 'Hommes', value: data.male, color: '#4A90E2' },
        { name: 'Femmes', value: data.female, color: '#FF8042' } // Orange doux pour le contraste
    ];

    return (
        <div className="dashboard-card" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div className="card-header">
                <h3 className="card-title">Genre</h3>
                <span className="card-subtitle">2024-2025</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
                <div style={{ height: '160px', width: '160px', position: 'relative' }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={chartData}
                                cx="50%"
                                cy="50%"
                                innerRadius={55}
                                outerRadius={75}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                    {/* Centre du Donut */}
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                        <div style={{ textAlign: 'center' }}>
                            <span style={{ display: 'block', fontSize: '24px', fontWeight: 'bold', color: '#1e293b' }}>{data.male + data.female}</span>
                            <span style={{ display: 'block', fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total</span>
                        </div>
                    </div>
                </div>

                <div className="chart-legend">
                    <div className="legend-item">
                        <div className="legend-label">
                            <span className="legend-dot" style={{ background: '#4A90E2' }}></span>
                            <span className="legend-text">Hommes</span>
                        </div>
                        <div className="legend-value">
                            {data.malePercentage}% <span className="legend-sub">({data.male})</span>
                        </div>
                    </div>
                    <div className="legend-item">
                        <div className="legend-label">
                            <span className="legend-dot" style={{ background: '#FF8042' }}></span>
                            <span className="legend-text">Femmes</span>
                        </div>
                        <div className="legend-value">
                            {data.femalePercentage}% <span className="legend-sub">({data.female})</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
