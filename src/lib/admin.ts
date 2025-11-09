const DEFAULT_ADMIN_EMAILS = ["y.w.moustafa123@gmail.com"];

function normalizeEmails(list: string | undefined) {
  if (!list) return [];
  return list
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

const configuredAdmins = new Set([
  ...DEFAULT_ADMIN_EMAILS,
  ...normalizeEmails(process.env.NEXT_PUBLIC_ADMIN_EMAILS),
  ...normalizeEmails(process.env.ADMIN_EMAILS)
]);

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return configuredAdmins.has(email.toLowerCase());
}

const DEFAULT_ADMIN_EMAILS = ["y.w.moustafa123@gmail.com"];

function normalizeEmails(list: string | undefined) {
  if (!list) return [];
  return list
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

const configuredAdmins = new Set([
  ...DEFAULT_ADMIN_EMAILS,
  ...normalizeEmails(process.env.NEXT_PUBLIC_ADMIN_EMAILS),
  ...normalizeEmails(process.env.ADMIN_EMAILS)
]);

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return configuredAdmins.has(email.toLowerCase());
}


