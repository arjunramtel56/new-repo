export type DeliveryZoneOption = {
  districts: string[];
  chargePaisa: number;
  freeAbovePaisa: number | null;
};

function chargeWithFreeDelivery(
  chargePaisa: number,
  freeAbovePaisa: number | null,
  subtotalPaisa: number,
) {
  if (freeAbovePaisa !== null && subtotalPaisa >= freeAbovePaisa) return 0;
  return Math.max(0, chargePaisa);
}

function findDeliveryZone(zones: DeliveryZoneOption[], district: string) {
  const key = district.trim().toLowerCase();
  if (!key) return null;
  return (
    zones.find((zone) =>
      zone.districts.some((name) => name.trim().toLowerCase() === key),
    ) ?? null
  );
}

export function districtChoices(zones: DeliveryZoneOption[]) {
  const seen = new Map<string, string>();
  for (const zone of zones) {
    for (const raw of zone.districts) {
      const name = raw.trim();
      if (name && !seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name);
    }
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

/**
 * Delivery charge for a district. Returns null when zones exist but the
 * district does not match any active zone. With no zones, the flat storefront
 * charge and free-delivery limit apply.
 */
export function deliveryChargeForDistrict(
  zones: DeliveryZoneOption[],
  district: string,
  subtotalPaisa: number,
  fallback: { chargePaisa: number; freeAbovePaisa: number | null },
): number | null {
  if (zones.length === 0) {
    return chargeWithFreeDelivery(
      fallback.chargePaisa,
      fallback.freeAbovePaisa,
      subtotalPaisa,
    );
  }
  const zone = findDeliveryZone(zones, district);
  return zone
    ? chargeWithFreeDelivery(zone.chargePaisa, zone.freeAbovePaisa, subtotalPaisa)
    : null;
}
