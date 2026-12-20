import {
  members,
  organizations,
  permissionGroups,
  rolePermissionGroups,
  roles,
  type Db,
} from "@workspace/db"

export type SeededOrganization = {
  organizationId: string
  memberId: string | null
  ownerRoleId: string
}

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  return base || "org"
}

/** Create org + default roles/permission packs. Owner membership is optional. */
export async function createOrganizationWithDefaults(
  db: Db,
  input: { name: string; userId?: string; slug?: string }
): Promise<SeededOrganization> {
  const slugBase = input.slug ? slugify(input.slug) : slugify(input.name)
  const slug = `${slugBase}-${crypto.randomUUID().slice(0, 8)}`

  const [org] = await db
    .insert(organizations)
    .values({
      name: input.name.trim(),
      slug,
    })
    .returning()

  if (!org) throw new Error("failed to create organization")

  const [ownerRole, memberRole] = await db
    .insert(roles)
    .values([
      {
        organizationId: org.id,
        key: "owner",
        name: "Owner",
      },
      {
        organizationId: org.id,
        key: "member",
        name: "Member",
      },
    ])
    .returning()

  if (!ownerRole || !memberRole) {
    throw new Error("failed to seed roles")
  }

  const [adminGroup, readGroup, quotesGroup] = await db
    .insert(permissionGroups)
    .values([
      {
        organizationId: org.id,
        key: "org.admin",
        name: "Organization admin",
        description: "Manage org, members, and roles",
        permissions: ["org:manage", "members:manage", "roles:manage"],
      },
      {
        organizationId: org.id,
        key: "org.read",
        name: "Organization read",
        permissions: ["org:read"],
      },
      {
        organizationId: org.id,
        key: "quotes.manager",
        name: "Quotes manager",
        permissions: ["quotes:read", "quotes:write", "quotes:send"],
      },
    ])
    .returning()

  if (!adminGroup || !readGroup || !quotesGroup) {
    throw new Error("failed to seed permission groups")
  }

  await db.insert(rolePermissionGroups).values([
    { roleId: ownerRole.id, permissionGroupId: adminGroup.id },
    { roleId: ownerRole.id, permissionGroupId: readGroup.id },
    { roleId: ownerRole.id, permissionGroupId: quotesGroup.id },
    { roleId: memberRole.id, permissionGroupId: readGroup.id },
  ])

  if (!input.userId) {
    return {
      organizationId: org.id,
      memberId: null,
      ownerRoleId: ownerRole.id,
    }
  }

  const [member] = await db
    .insert(members)
    .values({
      organizationId: org.id,
      userId: input.userId,
      roleId: ownerRole.id,
    })
    .returning()

  if (!member) throw new Error("failed to create owner membership")

  return {
    organizationId: org.id,
    memberId: member.id,
    ownerRoleId: ownerRole.id,
  }
}
