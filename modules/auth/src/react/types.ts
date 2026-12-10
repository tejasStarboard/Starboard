export type AuthUser = {
  id: string
  email: string
  name?: string | null
}

export type AuthSession = {
  user: AuthUser
  activeOrganizationId: string | null
  memberId: string | null
  isSuperAdmin: boolean
  impersonating: boolean
}

export type AuthContextValue = {
  session: AuthSession | null
  isPending: boolean
  error: string | null
  signInEmail: (input: { email: string; password: string }) => Promise<void>
  signUpEmail: (input: {
    email: string
    password: string
    name?: string
  }) => Promise<void>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
}
