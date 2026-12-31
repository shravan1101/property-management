export const ROLES = ['admin', 'user'];
export const TYPES = ['House', 'Apartment', 'Land', 'Commercial', 'Other'];
export const STATUSES = ['Available', 'Occupied', 'Sold', 'Under Maintenance'];
export const MIN_PASSWORD = 10;
// bcrypt ignores everything after 72 bytes, so longer passwords are refused.
export const MAX_PASSWORD_BYTES = 72;
