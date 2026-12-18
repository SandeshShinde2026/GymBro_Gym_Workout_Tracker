import type { WeightUnit } from '@/types/models';

const KG_TO_LBS = 2.2046226218;

export function kgToLbs(kg: number): number {
  return kg * KG_TO_LBS;
}

export function lbsToKg(lbs: number): number {
  return lbs / KG_TO_LBS;
}

export function roundToDecimals(value: number, decimals = 1): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function toDisplayWeight(canonicalKg: number, unit: WeightUnit, decimals = 1): number {
  const converted = unit === 'lbs' ? kgToLbs(canonicalKg) : canonicalKg;
  return roundToDecimals(converted, decimals);
}

export function toCanonicalKg(displayValue: number, unit: WeightUnit): number {
  if (!Number.isFinite(displayValue) || displayValue < 0) return 0;
  const kg = unit === 'lbs' ? lbsToKg(displayValue) : displayValue;
  return roundToDecimals(kg, 3);
}

export function formatWeight(canonicalKg: number, unit: WeightUnit, includeUnit = true): string {
  const val = toDisplayWeight(canonicalKg, unit, 1);
  const formatted = Number.isInteger(val) ? String(val) : val.toFixed(1).replace(/\.0$/, '');
  return includeUnit ? `${formatted} ${unit}` : formatted;
}

export function formatVolume(canonicalVolumeKg: number, unit: WeightUnit): string {
  const val = toDisplayWeight(canonicalVolumeKg, unit, 0);
  return `${val.toLocaleString()} ${unit}`;
}
