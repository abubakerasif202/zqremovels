import contract from '../.generated/business-contract.json' with { type: 'json' };
import { calculateMovingEstimate } from '../../../site-src/data/pricing-math.mjs';

const packageKeys = ['small', 'large2', 'large3'] as const;
type PackageKey = (typeof packageKeys)[number];

export const packages = packageKeys.map((key) => ({ ...contract.packages[key], key }));

// A one-day bound for the local estimator, not a service or booking restriction.
export const maxEstimateMinutes = 24 * 60;

function isPackageKey(value: unknown): value is PackageKey {
  return packageKeys.some((key) => key === value);
}

export function estimateLocalMove(packageKey: unknown, minutes: unknown) {
  if (!isPackageKey(packageKey) || typeof minutes !== 'string' || !/^[1-9][0-9]{0,3}$/.test(minutes)) {
    return null;
  }
  const duration = Number(minutes);
  if (duration > maxEstimateMinutes) return null;

  return calculateMovingEstimate({
    requestedHours: duration / 60,
    ratePerHalfHour: contract.packages[packageKey].halfHour.ex,
  });
}
