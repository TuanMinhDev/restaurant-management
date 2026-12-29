import { Box, Tooltip, VisuallyHidden } from '@mantine/core';
import classes from './bar-chart.module.css';

interface BarChartProps {
  caption: string;
  data: { key: string; label: string; value: number }[];
  formatValue: (value: number) => string;
}

const MAX_AXIS_LABELS = 8;
const compactFormat = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });

function getAxisMax(value: number) {
  if (value === 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 5, 10].find((candidate) => candidate * magnitude >= value) ?? 10;
  return step * magnitude;
}

export function BarChart({ caption, data, formatValue }: BarChartProps) {
  const highest = Math.max(...data.map(({ value }) => value), 0);
  const axisMax = getAxisMax(highest);
  const labelInterval = Math.ceil(data.length / MAX_AXIS_LABELS);
  return (
    <Box>
      <Box className={classes.plot} aria-hidden>
        {[1, 0.5, 0].map((ratio) => (
          <Box key={ratio} className={classes.gridline} style={{ bottom: `${ratio * 100}%` }}>
            <span>{highest === 0 && ratio > 0 ? '' : compactFormat.format(axisMax * ratio)}</span>
          </Box>
        ))}
        <Box className={classes.bars}>
          {data.map(({ key, label, value }, index) => (
            <Tooltip key={key} label={`${label}: ${formatValue(value)}`}>
              <Box className={classes.slot}>
                <Box className={classes.bar} style={{ height: `${(value / axisMax) * 100}%` }} />
                {index % labelInterval === 0 && <span className={classes.label}>{label}</span>}
              </Box>
            </Tooltip>
          ))}
        </Box>
      </Box>
      <VisuallyHidden>
        <table>
          <caption>{caption}</caption>
          <tbody>
            {data.map(({ key, label, value }) => (
              <tr key={key}>
                <th scope="row">{label}</th>
                <td>{formatValue(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </VisuallyHidden>
    </Box>
  );
}
