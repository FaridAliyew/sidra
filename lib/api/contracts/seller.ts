/** Source: docs/openapi/seller.json#/components/schemas. Optional properties match OpenAPI. */
export interface SellerResponseDTO {
  id?: number | null
  fullName?: string | null
  brandName?: string | null
  brandEmail?: string | null
  brandVOEN?: string | null
  fatherName?: string | null
  finCode?: string | null
  brandPhone?: string | null
}

export interface UpdateSellerRequestDto {
  fullName: string
  brandName: string
  brandEmail: string
  brandVOEN: string
  fatherName: string
  finCode: string
  brandPhone: string
}

export interface SellerLoginRequest { email?: string; password?: string }
export interface SellerRegisterRequest { fullName?: string; email?: string; password?: string }
export interface SellerTokenResponse { accessToken?: string; refreshToken?: string }

export interface CategoryDTO { id?: number; name?: string }
export interface SubCategoryDTO { id?: number; name?: string; categoryId?: number; specifications?: string[] }

export const sellerGenders = ['MALE', 'FEMALE', 'UNISEX'] as const
export type SellerGender = typeof sellerGenders[number]
export const sellerColors = [
  'RED','GREEN','BLUE','YELLOW','BLACK','WHITE','ORANGE','PURPLE','PINK','BROWN','GRAY','CYAN',
  'MAGENTA','NAVY','TEAL','LIME','OLIVE','MAROON','SILVER','GOLD','BEIGE','TURQUOISE','VIOLET',
  'INDIGO','IVORY','CHARCOAL','CORAL','CRIMSON','SALMON','KHAKI','TAN','PLUM','MINT','PEACH',
  'LAVENDER','BRONZE','COPPER','AMBER','EMERALD','RUBY','SAPPHIRE','MUSTARD','CHOCOLATE','SNOW',
  'SLATE','SEPIA','SKY','AZURE','SAND','ICE','ALMOND',
] as const
export type SellerColor = typeof sellerColors[number]

export interface ColorAndSizeRequestDTO {
  color?: SellerColor
  photoCount?: number
  stock?: number
  sizeStockMap?: Record<string, number>
}

export interface ProductRequestDTO {
  name: string
  originalPrice?: number
  discountedPrice?: number
  subCategoryId?: number
  colorAndSizeRequests?: ColorAndSizeRequestDTO[]
  gender?: SellerGender
  description?: string
  pluses?: number[]
  specifications?: Record<string, string>
}

/** Source: docs/openapi/seller.json#/components/schemas/Plus */
export interface PlusDTO {
  id?: number
  header?: string
  description?: string
  iconUrl?: string
}

/** Seller /product/seller list item; it does not contain SKU, status or stock. */
export interface ProductListItemDTO {
  imageUrl?: string
  isFavorite?: boolean
  id?: number
  name?: string
  description?: string
  rating?: number
  ratingCount?: number
  originalPrice?: number
  discountedPrice?: number
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const isInt = (value: unknown): value is number => Number.isSafeInteger(value)
const optional = (value: unknown, check: (value: unknown) => boolean) => value === undefined || check(value)
const string = (value: unknown) => typeof value === 'string'
const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value)

/** Null and unknown enum values are rejected instead of silently converted to UI defaults. */
export function isSellerResponseDTO(value: unknown): value is SellerResponseDTO {
  return isRecord(value) && optional(value.id, (item) => item === null || isInt(item)) &&
    ['fullName','brandName','brandEmail','brandVOEN','fatherName','finCode','brandPhone']
      .every((key) => optional(value[key], (item) => item === null || string(item)))
}

export function isProductListItemDTO(value: unknown): value is ProductListItemDTO {
  if (!isRecord(value)) return false
  return optional(value.id, isInt) &&
    ['imageUrl','name','description'].every((key) => optional(value[key], string)) &&
    ['rating','originalPrice','discountedPrice'].every((key) => optional(value[key], number)) &&
    optional(value.ratingCount, isInt) && optional(value.isFavorite, (item) => typeof item === 'boolean')
}

export function isPlusDTO(value: unknown): value is PlusDTO {
  return isRecord(value) && optional(value.id, (item) => isInt(item) && (item as number) > 0) &&
    ['header','description','iconUrl'].every((key) => optional(value[key], string))
}

export function isProductRequestDTO(value: unknown): value is ProductRequestDTO {
  if (!isRecord(value) || !string(value.name)) return false
  if (!optional(value.gender, (item) => sellerGenders.includes(item as SellerGender))) return false
  if (!optional(value.subCategoryId, isInt)) return false
  if (!['originalPrice','discountedPrice'].every((key) => optional(value[key], (item) => number(item) && (item as number) >= 0))) return false
  if (!optional(value.description, string)) return false
  if (!optional(value.pluses, (item) => Array.isArray(item) && item.every(isInt))) return false
  if (!optional(value.specifications, (item) => isRecord(item) && Object.values(item).every(string))) return false
  return optional(value.colorAndSizeRequests, (item) => Array.isArray(item) && item.every((entry) =>
    isRecord(entry) && optional(entry.color, (color) => sellerColors.includes(color as SellerColor)) &&
    optional(entry.photoCount, isInt) && optional(entry.stock, isInt) &&
    optional(entry.sizeStockMap, (map) => isRecord(map) && Object.values(map).every(isInt))))
}
