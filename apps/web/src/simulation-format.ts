import type { TelemetrySample } from '@orbital/domain';

export function formatSimulationTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return `${hours}h ${minutes}m ${remainder}s`;
}

export function formatSimulationValue(sample: Pick<TelemetrySample, 'value' | 'unit'>): string {
  return `${sample.value.toFixed(2)} ${sample.unit}`;
}
