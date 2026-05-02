export function formatMoney(value: number | null | undefined, suffix = '') {
  if (value == null || Number.isNaN(value)) return `Price on request${suffix}`;
  return `${value.toLocaleString()} ETB${suffix}`;
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return '-';
  try {
    const d = new Date(value);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString();
  } catch {
    return '-';
  }
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return '-';
  try {
    const d = new Date(value);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleString();
  } catch {
    return '-';
  }
}

export function formatStatus(value: string | null | undefined) {
  if (!value) return '-';
  return value
    .toLowerCase()
    .split('_')
    .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1)}` : ''))
    .join(' ');
}

type EquipmentModeInput = {
  isAvailableForRent?: boolean;
  isAvailableForTrial?: boolean;
  isAvailableForSale?: boolean;
  canRent?: boolean;
  canTrial?: boolean;
  canBuy?: boolean;
  availability?: {
    canRent?: boolean;
    canTrial?: boolean;
    canBuy?: boolean;
  };
};

export function getEquipmentModeFlags(item?: EquipmentModeInput | null) {
  const canRent = Boolean(item?.isAvailableForRent ?? item?.canRent ?? item?.availability?.canRent);
  const canTrial = Boolean(item?.isAvailableForTrial ?? item?.canTrial ?? item?.availability?.canTrial);
  const canBuy = Boolean(item?.isAvailableForSale ?? item?.canBuy ?? item?.availability?.canBuy);

  return { canRent, canTrial, canBuy };
}

export function formatEquipmentModes(item?: EquipmentModeInput | null) {
  const { canRent, canTrial, canBuy } = getEquipmentModeFlags(item);
  const modes: string[] = [];

  if (canRent) modes.push('Rental');
  if (canTrial) modes.push('Trial');
  if (canBuy) modes.push('Purchase');

  return modes.length > 0 ? modes.join(' • ') : 'Mode not specified';
}

export function getEquipmentModeBadges(item?: EquipmentModeInput | null) {
  const { canRent, canTrial, canBuy } = getEquipmentModeFlags(item);
  const badges: string[] = [];

  if (canRent) badges.push('Rent');
  if (canTrial) badges.push('Trial');
  if (canBuy) badges.push('Sale');

  return badges;
}
