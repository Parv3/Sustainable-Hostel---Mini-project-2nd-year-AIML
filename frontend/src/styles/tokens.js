export const PALETTE = {
  bgMain: '#171916',
  bgSecondary: '#20231E',
  bgElevated: '#292D27',
  surfaceWarm: '#F0EFE8',
  textPrimary: '#F2F0E9',
  textSecondary: '#A4A69A',
  borderSubtle: '#2E332B',
  borderStrong: '#3E4439',
  sage: '#A0AA87',
  olive: '#858E6C',
  amber: '#D7A75C',
  warning: '#D89B4D',
  critical: '#C96B60',
  success: '#829D78',
  neutral: '#6C7066',
};

export const CHART_AXIS_STYLE = {
  tick: { fill: '#A4A69A', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' },
  axisLine: { stroke: '#2E332B' },
  tickLine: false,
};

export const CHART_TOOLTIP_STYLE = {
  contentStyle: {
    backgroundColor: '#20231E',
    borderColor: '#3E4439',
    borderRadius: '8px',
    color: '#F2F0E9',
    fontSize: '12px',
  },
  itemStyle: { color: '#F2F0E9' },
  labelStyle: { color: '#A4A69A', marginBottom: '4px' },
};
