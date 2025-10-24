export const FIREBASE_COLLECTIONS = {
  users: "users",
  runs: "runs",
  drafts: "drafts",
  approvals: "approvals",
  resumes: "resumes"
} as const;

export const FIREBASE_STORAGE_BUCKET = process.env.FIREBASE_STORAGE_BUCKET ?? process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "";

export const FIREBASE_EMULATOR = {
  host: process.env.NEXT_PUBLIC_FIREBASE_EMULATOR_HOST,
  ports: process.env.NEXT_PUBLIC_FIREBASE_EMULATOR_PORTS ? JSON.parse(process.env.NEXT_PUBLIC_FIREBASE_EMULATOR_PORTS) : undefined
} as const;
