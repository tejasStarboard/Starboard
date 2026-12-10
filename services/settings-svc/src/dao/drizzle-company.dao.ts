import { organizations } from "@workspace/db/auth-schema"
import type { Db } from "@workspace/db"
import { eq } from "drizzle-orm"

import type {
  CompanyDao,
  CompanyRecord,
  CompanyUpdate,
} from "./company.dao"

const companyColumns = {
  id: organizations.id,
  name: organizations.name,
  slug: organizations.slug,
  legalName: organizations.legalName,
  website: organizations.website,
  phone: organizations.phone,
  taxId: organizations.taxId,
  addressLine1: organizations.addressLine1,
  addressLine2: organizations.addressLine2,
  zip: organizations.zip,
  city: organizations.city,
  state: organizations.state,
  country: organizations.country,
  logo: organizations.logo,
} as const

function mapRow(row: {
  id: string
  name: string
  slug: string
  legalName: string | null
  website: string | null
  phone: string | null
  taxId: string | null
  addressLine1: string | null
  addressLine2: string | null
  zip: string | null
  city: string | null
  state: string | null
  country: string | null
  logo: string | null
}): CompanyRecord {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    legalName: row.legalName,
    website: row.website,
    phone: row.phone,
    taxId: row.taxId,
    addressLine1: row.addressLine1,
    addressLine2: row.addressLine2,
    zip: row.zip,
    city: row.city,
    state: row.state,
    country: row.country,
    logo: row.logo,
  }
}

export class DrizzleCompanyDao implements CompanyDao {
  constructor(private readonly db: Db) {}

  async getById(organizationId: string): Promise<CompanyRecord | null> {
    const [row] = await this.db
      .select(companyColumns)
      .from(organizations)
      .where(eq(organizations.id, organizationId))
      .limit(1)
    return row ? mapRow(row) : null
  }

  async update(
    organizationId: string,
    patch: CompanyUpdate
  ): Promise<CompanyRecord | null> {
    const [row] = await this.db
      .update(organizations)
      .set({
        ...patch,
        updatedAt: new Date(),
      })
      .where(eq(organizations.id, organizationId))
      .returning(companyColumns)
    return row ? mapRow(row) : null
  }

  async setLogo(
    organizationId: string,
    logo: string | null
  ): Promise<CompanyRecord | null> {
    const [row] = await this.db
      .update(organizations)
      .set({
        logo,
        updatedAt: new Date(),
      })
      .where(eq(organizations.id, organizationId))
      .returning(companyColumns)
    return row ? mapRow(row) : null
  }
}
