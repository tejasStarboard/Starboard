import type { PathologyRateListId } from "./details-schema"

export type PathologyTest = {
  id: string
  code: string
  name: string
  department: string
  cpt: string
  specimen: string
  container: string
  tat: string
  listPrice: number
  fulfillment: "in_house" | "send_out"
}

export type PathologyPanel = {
  id: string
  code: string
  name: string
  memberTestIds: string[]
  packagePrice: number
}

export type PathologySurcharge = {
  id: string
  code: string
  name: string
  listPrice: number
}

export type PathologyRateList = {
  id: PathologyRateListId
  label: string
  /** Percent off list/package price. Client list uses line overrides instead. */
  discountPct: number
}

export const PATHOLOGY_TESTS: PathologyTest[] = [
  {
    id: "cbc",
    code: "CBC",
    name: "Complete blood count",
    department: "Hematology",
    cpt: "85025",
    specimen: "Whole blood",
    container: "EDTA",
    tat: "4h",
    listPrice: 25,
    fulfillment: "in_house",
  },
  {
    id: "lipid",
    code: "LIPID",
    name: "Lipid panel",
    department: "Chemistry",
    cpt: "80061",
    specimen: "Serum",
    container: "SST",
    tat: "8h",
    listPrice: 40,
    fulfillment: "in_house",
  },
  {
    id: "hba1c",
    code: "HBA1C",
    name: "Hemoglobin A1c",
    department: "Chemistry",
    cpt: "83036",
    specimen: "Whole blood",
    container: "EDTA",
    tat: "8h",
    listPrice: 30,
    fulfillment: "in_house",
  },
  {
    id: "tsh",
    code: "TSH",
    name: "Thyroid stimulating hormone",
    department: "Immunoassay",
    cpt: "84443",
    specimen: "Serum",
    container: "SST",
    tat: "24h",
    listPrice: 35,
    fulfillment: "in_house",
  },
  {
    id: "pap",
    code: "PAP",
    name: "Pap smear",
    department: "Cytology",
    cpt: "88175",
    specimen: "Cervical cells",
    container: "ThinPrep",
    tat: "72h",
    listPrice: 55,
    fulfillment: "send_out",
  },
]

export const PATHOLOGY_PANELS: PathologyPanel[] = [
  {
    id: "cbc-panel",
    code: "CBC-P",
    name: "CBC panel",
    memberTestIds: ["cbc"],
    packagePrice: 25,
  },
  {
    id: "wellness-panel",
    code: "WELL",
    name: "Wellness panel",
    memberTestIds: ["cbc", "lipid", "hba1c", "tsh"],
    packagePrice: 110,
  },
]

export const PATHOLOGY_SURCHARGES: PathologySurcharge[] = [
  { id: "stat", code: "STAT", name: "STAT fee", listPrice: 40 },
  { id: "after-hours", code: "AH", name: "After-hours", listPrice: 30 },
  {
    id: "extra-site",
    code: "SITE",
    name: "Extra anatomic site",
    listPrice: 20,
  },
  { id: "courier", code: "COUR", name: "Courier", listPrice: 15 },
]

export const PATHOLOGY_RATE_LIST_CATALOG: PathologyRateList[] = [
  { id: "walk_in", label: "Walk-in", discountPct: 0 },
  { id: "referral", label: "Referral", discountPct: 10 },
  { id: "corporate", label: "Corporate", discountPct: 15 },
  { id: "client", label: "Client-specific", discountPct: 0 },
]

export function findPathologyTest(id: string): PathologyTest | undefined {
  return PATHOLOGY_TESTS.find((item) => item.id === id)
}

export function findPathologyPanel(id: string): PathologyPanel | undefined {
  return PATHOLOGY_PANELS.find((item) => item.id === id)
}

export function findPathologySurcharge(
  id: string
): PathologySurcharge | undefined {
  return PATHOLOGY_SURCHARGES.find((item) => item.id === id)
}

export function findPathologyRateList(
  id: string
): PathologyRateList | undefined {
  return PATHOLOGY_RATE_LIST_CATALOG.find((item) => item.id === id)
}
