export const ROLES = ['admin', 'user'];
// The types always offered. A property can also have its own (custom) type.
export const TYPES = ['House', 'Apartment', 'Land', 'Commercial'];
export const MAX_TYPE = 40;
export const STATUSES = ['Available', 'Occupied', 'Sold', 'Under Maintenance'];
export const MIN_PASSWORD = 10;
// bcrypt ignores everything after 72 bytes, so longer passwords are refused.
export const MAX_PASSWORD_BYTES = 72;
