
import { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface PatientGrowthChartProps {
    data: any[];
}

export const PatientGrowthChart = ({ data }: PatientGrowthChartProps) => {
    const growthStats = useMemo(() => {
        if (!data || data.length === 0) return { percent: 0, isPositive: true };

        const currentYearTotal = data.reduce((acc, curr) => acc + (curr.patients || 0), 0);
        const lastYearTotal = data.reduce((acc, curr) => acc + (curr.lastYear || 0), 0);

        if (lastYearTotal === 0) {
            return { percent: currentYearTotal > 0 ? 100 : 0, isPositive: true };
        }

        // Special case: If current year is 0 (start of year), don't show -100%
        if (currentYearTotal === 0) {
            return { percent: 0, isPositive: true, hide: true };
        }

        const growth = ((currentYearTotal - lastYearTotal) / lastYearTotal) * 100;
        return {
            percent: Math.round(Math.abs(growth)),
            isPositive: growth >= 0
        };
    }, [data]);

    return (
        <div className="dashboard-card">
            <div className="card-header">
                <div>
                    <h3 className="card-title">Total Patients</h3>
                    <div className="card-subtitle">
                        {!growthStats.hide && (
                            <>
                                <span className={`growth-badge ${!growthStats.isPositive ? 'negative' : ''}`} style={{
                                    color: growthStats.isPositive ? '#16a34a' : '#dc2626',
                                    background: growthStats.isPositive ? '#f0fdf4' : '#fef2f2'
                                }}>
                                    <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"
                                        style={{ width: '12px', height: '12px', marginRight: '4px', transform: growthStats.isPositive ? 'none' : 'rotate(180deg)' }}>
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                                    </svg>
                                    {growthStats.isPositive ? '+' : '-'}{growthStats.percent}%
                                </span>
                                <span style={{ marginLeft: '8px', fontSize: '13px' }}>vs année dernière</span>
                            </>
                        )}
                        {growthStats.hide && (
                            <span style={{ fontSize: '13px', color: '#64748b' }}>Données de l'année en cours</span>
                        )}
                    </div>
                </div>
            </div>

            <div style={{ height: '300px', width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorPatients" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#4A90E2" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#4A90E2" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorLastYear" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.1} />
                                <stop offset="95%" stopColor="#94a3b8" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis
                            dataKey="name"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#94a3b8', fontSize: 12 }}
                            dy={10}
                        />
                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#94a3b8', fontSize: 12 }}
                        />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: '#fff',
                                border: 'none',
                                borderRadius: '8px',
                                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                padding: '12px'
                            }}
                            itemStyle={{ fontSize: '13px', fontWeight: 500 }}
                        />
                        <Area
                            type="monotone"
                            dataKey="lastYear"
                            stroke="#cbd5e1"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorLastYear)"
                            name="Année dernière"
                        />
                        <Area
                            type="monotone"
                            dataKey="patients"
                            stroke="#4A90E2"
                            strokeWidth={3}
                            fillOpacity={1}
                            fill="url(#colorPatients)"
                            name="Cette année"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};
