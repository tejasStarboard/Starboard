/** Audit actor for platform superadmin actions (`sa:` = superadmin). */
export function superadminActor(email: string): string {
  return `sa:${email}`
}
