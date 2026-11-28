export function getChartTheme(isDark) {
  return {
    gridStroke: isDark ? '#1e293b' : '#e2e8f0',
    axisText: isDark ? '#94a3b8' : '#475569',
    yAxisText: isDark ? '#cbd5e1' : '#334155',
    tooltipStyle: isDark
      ? {
          backgroundColor: '#0f172a',
          border: '1px solid #334155',
          borderRadius: '8px',
          color: '#f8fafc',
          fontSize: '12px',
        }
      : {
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '8px',
          color: '#0f172a',
          fontSize: '12px',
        },
    tooltipItemStyle: {
      color: isDark ? '#e2e8f0' : '#0f172a',
    },
    tooltipLabelStyle: {
      color: isDark ? '#f8fafc' : '#0f172a',
      fontWeight: 600,
    },
    actualGreen: isDark ? '#10b981' : '#065f46',
    predictedBlue: isDark ? '#38bdf8' : '#0284c7',
    baselineSlate: isDark ? '#64748b' : '#475569',
  };
}
