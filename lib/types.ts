export interface BomSummary {
  id: string
  name: string
  filename: string
  uploadedAt: string
  /** Optimistic concurrency token; required on every BOM write. */
  version: number
  updatedAt?: string
  lineCount: number
  overallRiskScore: number
  atRiskCount: number
  unknownCount?: number
  /** Subset of `unknownCount` still awaiting enrichment. */
  pendingCount?: number
  riskBand?: string
  /** ERP preset used at import, when the file came from an ERP export. */
  sourceErp?: string | null
  /** Confirmed header → Prokuro field mapping from import. */
  columnMapping?: Record<string, string> | null
}

export interface FlaggedLineItem {
  bomId: string
  bomName: string
  bomVersion: number
  line: AnalyzedLine
}

export interface RiskMix {
  red: number
  yellow: number
  green: number
  /** Enrichment answered and found no catalog match. */
  noMatch: number
  /** Enrichment has not answered yet. */
  pending: number
}

/** Scored lines only. */
export interface Situation {
  outOfStock: number
  /** Factory lead over 26 weeks. */
  longLead: number
  nrnd: number
  /** EOL and discontinued. */
  discontinued: number
  noAlternate: number
  duty: number
  entityList: number
}

/** Scored lines by factory lead. */
export interface LeadTimes {
  upTo4Weeks: number
  upTo12Weeks: number
  upTo26Weeks: number
  upTo52Weeks: number
  over52Weeks: number
  unpublished: number
}

export interface LineTally {
  mix: RiskMix
  situation: Situation
  lead: LeadTimes
}

export interface BoardTally extends LineTally {
  bomId: string
  bomName: string
  /** Sum of in-stock extended list prices. Absent when no line priced. */
  listPrice?: number | null
  /** In-stock lines with no usable price. Counted, never shown as $0. */
  listPriceUnpriced?: number
  /** Earliest `YYYY-MM-DD` on the board. */
  needBy?: string | null
  /** Lines whose lead misses their own need-by. */
  missesNeedBy?: number
}

export interface FlaggedLines {
  accountId: string
  items: FlaggedLineItem[]
  /** Flagged lines before the server cap. */
  total: number
  /** Every stored line in the account, not only `items`. */
  account: LineTally
  boards: BoardTally[]
}

export type LifecycleStatus = 'active' | 'nrnd' | 'eol' | 'discontinued' | 'unknown'
export type LeadTimeTrend = 'improving' | 'stable' | 'worsening'

export interface ColumnMapping {
  canonical: string
  label: string
  detectedFrom: string | null
  confirmed: boolean
}

export interface SellerOffer {
  name: string
  inventory_level: number
}

export type WarningCode = 'LOW_MAPPING_CONFIDENCE' | 'DIST_SKU_SUSPECT' | 'MISSING_MPN' | 'ROW_LIMIT_EXCEEDED'

export interface ParseWarning {
  code: WarningCode
  row_index: number
  column: string | null
}

export interface BomLine {
  row_index: number
  mpn: string | null
  manufacturer: string | null
  quantity: number | null
  refdes: string | null
  description: string | null
  footprint: string | null
  country_of_origin?: string | null
  aml_candidates: string[]
  extras: Record<string, string>
}

export interface ParseStats {
  total_rows: number
  parsed_rows: number
  skipped_rows: number
}

export interface ParseResult {
  source_filename: string
  sheet_name: string | null
  header_row_index: number
  column_mapping: Record<string, string>
  mapping_confidence: number
  lines: BomLine[]
  warnings: ParseWarning[]
  stats: ParseStats
}

export interface AnalyzeSummary {
  total: number
  in_stock: number
  out_of_stock: number
  eol_or_nrnd: number
  no_match: number
  error_count?: number
  long_lead: number
  red_count?: number
  yellow_count?: number
  green_count?: number
  unknown_count?: number
}

export type RiskLevel = 'red' | 'yellow' | 'green' | 'unknown'

export interface AnalyzedLine {
  row_index: number
  mpn: string | null
  manufacturer: string | null
  quantity: number | null
  /** Buyer need-by date for this MPN (`YYYY-MM-DD`). */
  need_by?: string | null
  refdes: string | null
  description: string | null
  /** PCB footprint from the BOM. Older analyses omit it. */
  footprint?: string | null
  aml_candidates: string[]
  availability_status: string
  lifecycle_status: string
  match_status: string
  factory_lead_days: number | null
  total_avail: number
  /** List-price breaks. Omitted on older records. An empty list was fetched and has no list price. */
  price_breaks?: { quantity: number; unit_price: number }[] | null
  /** Optional — gateway may omit when no seller offers are present. */
  top_sellers?: SellerOffer[]
  risk_level?: RiskLevel
  category?: string | null
  hts_code?: string | null
  country_of_origin?: string | null
  tariff_confidence?: string | null
  base_duty_pct?: number | null
  section_301_pct?: number | null
  total_duty_pct?: number | null
  tariff_notes?: string | null
  rate_basis?: string | null
  is_stale?: boolean | null
  tariff_disclaimer?: string | null
  entity_list_match?: boolean | null
  entity_list_notes?: string | null
  agent_brief?: string | null
  brief?: LineBriefFields | null
  risk_reasons?: string[]
}

export interface LineBriefFields {
  headline: string
  why?: string | null
  next_action?: string | null
  alternate?: string | null
  cost_note?: string | null
}

export interface AnalyzeResult {
  upload_id: string
  source_filename: string
  sheet_name: string | null
  mapping_confidence: number
  summary: AnalyzeSummary
  lines: AnalyzedLine[]
  top_risks?: AnalyzedLine[]
  warnings: unknown[]
  stats: Record<string, unknown>
  analyzed_at: string
}

export type KnownProviderId =
  | 'digikey'
  | 'mouser'
  | 'newark'
  | 'arrow'
  | 'rs'
  | 'tme'
  | 'tti'
  | 'lcsc'
  | 'ti'
  | 'sager'
  | 'onlinecomponents'
  | 'future'
  | 'avnet'
  | 'microchip'
  | 'rochester'
  | 'analogdevices'
  | 'unikeyic'
  | 'worldway'

export type PurchaseProviderId = KnownProviderId | (string & {})

export type PurchaseStatus =
  | 'quoted'
  | 'partial'
  | 'unavailable'
  | 'submitted'
  | 'not_configured'
  | 'requires_distributor_credit'
  | 'requires_subscription'
  | 'cap_exceeded'
  | 'error'

export interface PurchaseLine {
  mpn: string
  quantity: number
  manufacturer?: string
  need_by?: string
  unit_price?: number
  extended_price?: number
  currency?: string
  lead_time_days?: number
}

export interface QuoteLineResult {
  mpn: string
  quantity: number
  provider_part_id?: string | null
  matched_mpn?: string | null
  unit_price?: number | null
  extended_price?: number | null
  currency?: string | null
  available_quantity?: number | null
  lead_time_days?: number | null
  error?: string | null
}

export interface QuoteRequest {
  provider: PurchaseProviderId
  lines: PurchaseLine[]
}

export interface QuoteResponse {
  provider: PurchaseProviderId
  status: PurchaseStatus
  lines?: QuoteLineResult[]
  currency?: string | null
  subtotal?: number | null
  message?: string | null
}

export interface SuggestPartsRequest {
  provider: PurchaseProviderId
  lines: { mpn: string; manufacturer?: string; description?: string; quantity: number }[]
}

export interface PartSuggestion {
  mpn: string
  manufacturer?: string | null
  for_mpn?: string | null
  reason: string
  quantity: number
  unit_price?: number | null
  currency?: string | null
  available_quantity?: number | null
}

export interface SuggestPartsResponse {
  status: 'ok' | 'disabled' | 'unverified' | 'error'
  suggestions: PartSuggestion[]
  message?: string | null
}

export interface ShippingAddress {
  name?: string | null
  company?: string | null
  line1: string
  line2?: string | null
  city: string
  region?: string | null
  postal_code: string
  country: string
}

export interface OrderLineSnapshot {
  mpn: string
  quantity: number
  manufacturer?: string | null
  need_by?: string | null
  unit_price?: number | null
  extended_price?: number | null
  currency?: string | null
  lead_time_days?: number | null
}

export interface PlaceOrderRequest {
  provider: PurchaseProviderId
  lines: PurchaseLine[]
  purchase_order_number?: string
  ship_to?: ShippingAddress
}

export interface PlaceOrderResponse {
  provider: PurchaseProviderId
  status: PurchaseStatus
  distributor_order_id?: string | null
  message?: string | null
  order_id?: string | null
  submitted_at?: string | null
  purchase_order_number?: string | null
  ship_to?: ShippingAddress | null
  lines?: OrderLineSnapshot[]
  tracking_number?: string | null
  carrier?: string | null
  estimated_delivery?: string | null
}

/** Account-scoped confirmation from `GET /v1/purchase/orders`. */
export interface OrderRecord {
  order_id: string
  account_id: string
  response: PlaceOrderResponse
}

export interface SourcingRunRequest {
  lines: {
    mpn: string
    quantity: number
    manufacturer?: string
    description?: string
    /** Package or body size. Omitted when the buyer did not set one. */
    fit?: string
    alternates?: { mpn: string; approved: boolean }[]
  }[]
}

export type SourcingRunStatus = 'running' | 'done' | 'failed'

export type SourcingStage = 'pricing' | 'second_source' | 'alternates' | 'finishing'

export type SourcingLineStatus =
  | 'ready'
  | 'short'
  | 'out_of_stock'
  | 'no_price'
  | 'not_found'
  | 'ambiguous'
  | 'unchecked'
  | 'invalid'
  | 'does_not_fit'

export type PartLifecycle = 'active' | 'not_for_new_designs' | 'last_time_buy' | 'not_carried' | 'obsolete'

export type SourcingNote =
  | { kind: 'price_break'; from: number; to: number; saves: number }
  | { kind: 'minimum_order'; from: number; to: number }
  | { kind: 'compared_sources'; sources: number; saves: number }
  | { kind: 'split'; sources: number }
  | { kind: 'shortfall'; available: number; missing: number }
  | { kind: 'lead_time'; days: number }
  | { kind: 'matched_as'; mpn: string }
  | { kind: 'partial_check' }
  | { kind: 'lifecycle'; status: PartLifecycle }
  | { kind: 'does_not_fit'; asked: string; listed: string }
  | { kind: 'no_fit'; asked: string }
  | { kind: 'package_unpublished'; asked: string }
  | { kind: 'non_authorized_source' }

export interface SourcingAllocation {
  provider: PurchaseProviderId
  sku?: string | null
  quantity: number
  unit_price: number
  total: number
  packaging?: string | null
  authorized?: boolean
}

export interface SourcingBuy {
  mpn: string
  quantity: number
  unit_price: number
  total: number
  in_stock: number
  sources: number
  packaging?: string | null
  allocations?: SourcingAllocation[]
}

export interface SourcingAlternate {
  mpn: string
  approved: boolean
  reason: 'replaces_unavailable' | 'cheaper'
  buy: SourcingBuy
  saves?: number | null
  manufacturer?: string | null
  description?: string | null
  /** Found by a size search, rather than named on the AML or in the brief. */
  discovered?: boolean
  case_label?: string | null
}

export interface SourcingPlanLine {
  mpn: string
  requested: number
  status: SourcingLineStatus
  buy?: SourcingBuy | null
  notes: SourcingNote[]
  manufacturer?: string | null
  description?: string | null
  case_label?: string | null
  /** Package the buyer asked to check. Empty when they set none. */
  fit?: string | null
  alternate?: SourcingAlternate | null
}

export interface SourcingPlan {
  currency: string
  total: number
  saved: number
  counts: Record<SourcingLineStatus | 'swaps', number>
  sources_checked: number
  lines: SourcingPlanLine[]
}

export interface SourcingRun {
  id: string
  status: SourcingRunStatus
  progress: { stage: SourcingStage; done: number; total: number }
  plan?: SourcingPlan | null
  message?: string | null
}
