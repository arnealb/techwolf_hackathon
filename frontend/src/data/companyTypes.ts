export interface CompanyType {
  id: string;
  label: string;
}

/** Extensible list — add new entries here as needed. */
export const COMPANY_TYPES: CompanyType[] = [
  { id: "startup", label: "Startup" },
  { id: "scaleup", label: "Scale-up" },
  { id: "midsized", label: "Mid-sized company" },
  { id: "large", label: "Large corporation" },
  { id: "research", label: "Research / R&D" },
  { id: "nonprofit", label: "Non-profit" },
  { id: "government", label: "Government / public sector" },
  { id: "other", label: "Other" },
];

export interface CompanyPreference {
  typeId: string;
  clarification: string;
}
