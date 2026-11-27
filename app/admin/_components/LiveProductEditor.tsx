'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSellerProfile } from './SellerSessionBoundary'
import { productEditorTarget, readCanonicalEdit, saveCanonicalEdit, canonicalEditorDraftKey, parseCanonicalEditorLocal, canonicalEditorImages } from '@/lib/seller-workspace/canonical-editor'
import type { LinkedListing } from '@/lib/seller-workspace/product-draft-link'
import { sellerColors, sellerGenders, type CategoryDTO, type PlusDTO, type SubCategoryDTO, type SellerColor, type SellerGender } from '@/lib/api/contracts/seller'
import { SellerOnboardingFrame } from './SellerOnboardingFrame'
import styles from './LiveProducts.module.css'

type SizeRow = { size: string; stock: string }
type Variant = { color: SellerColor; sizes: SizeRow[]; images: File[] }
type SpecificationRow = { key: string; value: string }
type Detail = {
  canonical?: LinkedListing
  productId?: number
  productName?: string
  originalPrice?: number
  discountPrice?: number
  subCategoryName?: string
  gender?: SellerGender
  description?: string
  colorAndSizes?: { color?: SellerColor; sizeStockMap?: Record<string, number>; imageUrls?: string[] }[]
  pluses?: { id?: number; header?: string }[]
  specifications?: Record<string, string>
}
const blankVariant = (): Variant => ({ color: 'GOLD', sizes: [{ size: '', stock: '1' }], images: [] })
const positiveInt = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) > 0

export function LiveProductEditor({ productId }: { productId?: string }) {
  const router = useRouter()
  const editing = Boolean(productId)
  const actor = useSellerProfile()
  const target = productEditorTarget(productId)
  const canonicalId = target.source === 'listing' ? target.id : null
  const canonical = canonicalId !== null
  const changedFields = useRef(new Set<string>())
  const saving = useRef(false)
  const contextVersion = useRef(0)
  const editVersion = useRef(0)
  const [loadedActor, setLoadedActor] = useState<number | null>(null)
  const [savedMessage, setSavedMessage] = useState('')
  const [categories, setCategories] = useState<CategoryDTO[]>([])
  const [subcategories, setSubcategories] = useState<SubCategoryDTO[]>([])
  const [plusCatalog, setPlusCatalog] = useState<PlusDTO[]>([])
  const [plusesAvailable, setPlusesAvailable] = useState(false)
  const [selectedPluses, setSelectedPluses] = useState<number[]>([])
  const [detail, setDetail] = useState<Detail | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [subCategoryId, setSubCategoryId] = useState('')
  const [gender, setGender] = useState<SellerGender | ''>('UNISEX')
  const [originalPrice, setOriginalPrice] = useState('')
  const [discountedPrice, setDiscountedPrice] = useState('')
  const [specifications, setSpecifications] = useState<SpecificationRow[]>([])
  const [variants, setVariants] = useState<Variant[]>([blankVariant()])

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const version = ++contextVersion.current
    async function load() {
      try {
        if (target.source === 'invalid') throw new Error('Invalid product identity.')
        const [catalogResponse, detailResponse, listing] = await Promise.all([
          fetch('/api/seller/catalog', { cache: 'no-store', signal: controller.signal }),
          productId && !canonical ? fetch(`/api/seller/products/${encodeURIComponent(productId)}`, { cache: 'no-store', signal: controller.signal }) : Promise.resolve(null),
          canonicalId && actor?.id ? readCanonicalEdit(actor.id, canonicalId, controller.signal) : Promise.resolve(null),
        ])
        const catalog = await catalogResponse.json()
        if (!catalogResponse.ok) throw new Error(catalog.error || 'Categories could not be loaded.')
        if (canonical && (!listing || !actor?.id)) throw new Error('A verified seller and listing are required.')
        const loaded: Detail | null = listing ? { canonical: listing, productId: listing.id, productName: listing.name,
          description: listing.description, originalPrice: listing.originalPrice,
          gender: sellerGenders.includes(listing.gender as SellerGender) ? listing.gender as SellerGender : undefined }
          : detailResponse ? (await detailResponse.json()).product : null
        if (detailResponse && !detailResponse.ok) throw new Error('Product detail could not be loaded or is not owned by this seller.')
        if (!active) return
        setLoadError('')
        setBusy(false); saving.current = false
        changedFields.current.clear()
        setLoadedActor(actor?.id ?? null)
        setCategories(Array.isArray(catalog.categories) ? catalog.categories : [])
        setSubcategories(Array.isArray(catalog.subcategories) ? catalog.subcategories : [])
        setPlusCatalog(Array.isArray(catalog.pluses) ? catalog.pluses.filter((item: PlusDTO) => positiveInt(item?.id)) : [])
        setPlusesAvailable(catalog.plusesAvailable === true)
        if (loaded) {
          setDetail(loaded)
          setName(loaded.productName ?? '')
          setDescription(loaded.description ?? '')
          setGender(listing ? loaded.gender ?? '' : loaded.gender ?? 'UNISEX')
          setOriginalPrice(loaded.originalPrice === undefined ? '' : String(loaded.originalPrice))
          setDiscountedPrice(loaded.discountPrice === undefined ? '' : String(loaded.discountPrice))
          const matches = (Array.isArray(catalog.subcategories) ? catalog.subcategories : []).filter((item: SubCategoryDTO) => item.name === loaded.subCategoryName)
          if (listing) { setCategoryId(listing.categoryId ? String(listing.categoryId) : ''); setSubCategoryId(listing.subCategoryId ? String(listing.subCategoryId) : '') }
          else if (matches.length === 1) { setSubCategoryId(String(matches[0].id)); setCategoryId(String(matches[0].categoryId ?? '')) }
          if (listing) setVariants([blankVariant()])
          if (loaded.colorAndSizes?.length) {
            setVariants(loaded.colorAndSizes.map((item) => {
              const sizes = Object.entries(item.sizeStockMap ?? {}).map(([size, stock]) => ({ size, stock: String(stock) }))
              return { color: item.color ?? 'GOLD', sizes: sizes.length ? sizes : [{ size: '', stock: '0' }], images: [] }
            }))
          }
          setSpecifications(Object.entries(loaded.specifications ?? {}).map(([key, value]) => ({ key, value })))
          setSelectedPluses([...new Set((loaded.pluses ?? []).map((item) => item.id).filter(positiveInt))])
          if (listing && actor?.id) {
            let local: ReturnType<typeof parseCanonicalEditorLocal> = null
            try { local = parseCanonicalEditorLocal(sessionStorage.getItem(canonicalEditorDraftKey(actor.id, listing.id)) || '') }
            catch { setSavedMessage('Optional local choices could not be restored. Server fields remain available.') }
            if (local) {
              setDiscountedPrice(local.discountedPrice); setSpecifications(local.specifications); setSelectedPluses(local.pluses)
              const restored = local.variants.filter(row => sellerColors.includes(row.color as SellerColor)).map(row => ({ color: row.color as SellerColor, sizes: row.sizes, images: [] as File[] }))
              if (restored.length) setVariants(restored)
            }
          }
        }
      } catch (cause) { if (active) setLoadError(cause instanceof Error ? cause.message : 'Could not load product form.') }
      finally { if (active) setLoading(false) }
    }
    void load()
    return () => { active = false; controller.abort(); contextVersion.current = version + 1 }
  }, [productId, canonicalId, canonical, actor?.id, target.source])

  function updateVariant(index: number, patch: Partial<Variant>) { setVariants((current) => current.map((item, i) => i === index ? { ...item, ...patch } : item)) }
  function updateSize(variantIndex: number, sizeIndex: number, patch: Partial<SizeRow>) {
    setVariants((current) => current.map((item, i) => i === variantIndex
      ? { ...item, sizes: item.sizes.map((size, j) => j === sizeIndex ? { ...size, ...patch } : size) }
      : item))
  }
  function updateSpecification(index: number, patch: Partial<SpecificationRow>) {
    setSpecifications((current) => current.map((item, i) => i === index ? { ...item, ...patch } : item))
  }
  function togglePlus(id: number) {
    setSelectedPluses((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  async function submitCanonical() {
    if (!canonicalId || !actor?.id || loadedActor !== actor.id || detail?.canonical?.id !== canonicalId || detail.canonical.sellerId !== actor.id) { setError('Reload the verified listing before saving.'); return }
    const context = contextVersion.current, revision = editVersion.current
    saving.current = true; setBusy(true); setError(''); setSavedMessage('')
    try {
      let localWarning = ''
      try {
        sessionStorage.setItem(canonicalEditorDraftKey(actor.id, canonicalId), JSON.stringify({ discountedPrice, specifications,
          pluses: selectedPluses, variants: variants.map(row => ({ color: row.color, sizes: row.sizes })) }))
      } catch { localWarning = ' Optional local choices could not be persisted in browser storage.' }
      const saved = await saveCanonicalEdit(actor.id, canonicalId, { name, description, originalPrice, gender, categoryId, subCategoryId },
        [...changedFields.current], { categories, subcategories })
      if (context !== contextVersion.current) return
      setDetail({ ...detail, canonical: saved, productName: saved.name, description: saved.description, originalPrice: saved.originalPrice })
      if (revision === editVersion.current) {
        changedFields.current.clear()
        setName(saved.name); setDescription(saved.description); setOriginalPrice(String(saved.originalPrice))
        setCategoryId(saved.categoryId ? String(saved.categoryId) : ''); setSubCategoryId(saved.subCategoryId ? String(saved.subCategoryId) : '')
        setGender(sellerGenders.includes(saved.gender as SellerGender) ? saved.gender as SellerGender : '')
      }
      setSavedMessage('The service confirmed the submitted fields on readback. No publish or moderation submission was requested.' + localWarning
        + (revision !== editVersion.current ? ' Changes made while saving are still unsaved.' : ''))
    } catch (cause) { if (context === contextVersion.current) setError(cause instanceof Error ? cause.message : 'The listing save could not be confirmed. Reload before retrying.') }
    finally { if (context === contextVersion.current) { saving.current = false; setBusy(false) } }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || saving.current) return
    if (canonical) { await submitCanonical(); return }
    setError('')
    if (!name.trim() || !subCategoryId || !Number.isSafeInteger(Number(subCategoryId)) || originalPrice === '' || discountedPrice === '') { setError('Enter a name, subcategory, and both prices.'); return }
    if (!Number.isFinite(Number(originalPrice)) || !Number.isFinite(Number(discountedPrice)) || Number(originalPrice) < 0 || Number(discountedPrice) < 0) { setError('Prices must be non-negative numbers.'); return }
    if (!variants.length || variants.some((item) => !item.sizes.length)) { setError('Every color needs at least one size.'); return }
    if (new Set(variants.map((item) => item.color)).size !== variants.length) { setError('Use each color once.'); return }

    const sizeMaps: Record<string, number>[] = []
    for (const variant of variants) {
      const sizes = variant.sizes.map((item) => ({ size: item.size.trim(), stock: Number(item.stock) }))
      if (sizes.some((item) => !item.size || !Number.isSafeInteger(item.stock) || item.stock < 0)) { setError('Every size needs a name and a whole, non-negative stock.'); return }
      if (new Set(sizes.map((item) => item.size)).size !== sizes.length) { setError('Use each size once per color.'); return }
      if (!variant.images.length) { setError('Every color needs at least one replacement image.'); return }
      sizeMaps.push(Object.fromEntries(sizes.map((item) => [item.size, item.stock])))
    }
    if (variants.some((item) => item.images.some((image) => image.size > 1_000_000))) { setError('Each image must be under 1 MB.'); return }
    const imageCount = variants.reduce((sum, item) => sum + item.images.length, 0)
    if (imageCount > 10 || variants.reduce((sum, item) => sum + item.images.reduce((size, file) => size + file.size, 0), 0) > 1_000_000) { setError('Use up to 10 images totaling under 1 MB.'); return }

    const specificationMap: Record<string, string> = {}
    for (const row of specifications) {
      const key = row.key.trim()
      if (!key && !row.value.trim()) continue
      if (!key) { setError('Every specification needs a key.'); return }
      if (key.length > 100 || row.value.length > 500) { setError('Specification keys and values are too long.'); return }
      if (Object.prototype.hasOwnProperty.call(specificationMap, key)) { setError('Specification keys must be unique.'); return }
      specificationMap[key] = row.value
    }

    const request = {
      name: name.trim(),
      description,
      gender,
      subCategoryId: Number(subCategoryId),
      originalPrice: Number(originalPrice),
      discountedPrice: Number(discountedPrice),
      pluses: [...new Set(selectedPluses)],
      specifications: specificationMap,
      colorAndSizeRequests: variants.map((item, index) => ({
        color: item.color,
        photoCount: item.images.length,
        stock: Object.values(sizeMaps[index]).reduce((sum, stock) => sum + stock, 0),
        sizeStockMap: sizeMaps[index],
      })),
    }
    const form = new FormData()
    if (editing) form.append('request', new Blob([JSON.stringify(request)], { type: 'application/json' }))
    else form.append('productRequest', JSON.stringify(request))
    for (const variant of variants) for (const file of variant.images) form.append('images', file)
    setBusy(true)
    try {
      const response = await fetch(editing ? `/api/seller/products/${productId}` : '/api/seller/products', { method: editing ? 'PUT' : 'POST', body: form })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Product request failed.')
      router.push('/admin/products')
      router.refresh()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Product request failed.') }
    finally { setBusy(false) }
  }

  const existingImages = canonical ? canonicalEditorImages(detail?.canonical) : detail?.colorAndSizes?.flatMap(item => item.imageUrls ?? []) || []
  const genderOptions = canonical && !detail?.canonical?.gender ? ['', ...sellerGenders] : sellerGenders
  const selectedSubcategories = subcategories.filter((item) => String(item.categoryId) === categoryId)
  const plusOptions = [
    ...plusCatalog.map((item) => ({ id: item.id as number, label: item.header || `Plus ${item.id}` })),
    ...selectedPluses.filter((id) => !plusCatalog.some((item) => item.id === id)).map((id) => ({ id, label: `Plus ${id}` })),
  ]

  return <SellerOnboardingFrame current={0} completed={[]} businessName="" dashboard activeSection="Products"><main className={styles.page}>
    <div className={styles.heading}><div><h1>{editing ? 'Edit product' : 'Add product'}</h1><p>Save the fields supported by the seller product service. Creation does not confirm publication status.</p></div><Link href="/admin/products">Back to products</Link></div>
    {loading || canonical && loadedActor !== actor?.id && !loadError ? <p>Loading product form…</p> : loadError ? <div role="alert" className={styles.error}>{loadError}</div> : <form className={styles.form} onSubmit={submit} onChangeCapture={() => { editVersion.current++ }}>
      {error && <div role="alert" className={styles.error}>{error}</div>}
      <p className={styles.note}>{canonical ? 'This editor saves name, description, selling price and explicitly changed category/gender fields. Discount, specifications, plus items and color/stock choices are local drafts. Selected files stay in this page and are not uploaded. ' + savedMessage : 'SKU, publication status, scheduling, certificates, and multiple warehouses are unavailable in this product service.'}</p>
      <label>Product name<input required maxLength={300} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label>Description<textarea maxLength={5000} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
      <div className={styles.grid}><label>Category<select required={!canonical} value={categoryId} onChange={(event) => { changedFields.current.add('category'); setCategoryId(event.target.value); setSubCategoryId('') }}><option value="">Choose category</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Subcategory<select required={!canonical} value={subCategoryId} onChange={(event) => { changedFields.current.add('category'); setSubCategoryId(event.target.value) }}><option value="">Choose subcategory</option>{selectedSubcategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>
      <div className={styles.grid}><label>Gender<select value={gender} onChange={(event) => { changedFields.current.add('gender'); setGender(event.target.value as SellerGender | '') }}>{genderOptions.map((item) => <option key={item} value={item}>{item || 'Not provided'}</option>)}</select></label><label>Original price<input required type="number" min="0" step="0.01" value={originalPrice} onChange={(event) => setOriginalPrice(event.target.value)} /></label><label>Discounted price<input required={!canonical} type="number" min="0" step="0.01" value={discountedPrice} onChange={(event) => setDiscountedPrice(event.target.value)} /></label></div>

      <h2>Specifications</h2><p className={styles.note}>Optional key/value pairs accepted by the product service. Existing pairs are loaded for editing.</p>
      {specifications.map((row, index) => <div className={styles.sizeRow} key={index}><label>Key<input maxLength={100} value={row.key} onChange={(event) => updateSpecification(index, { key: event.target.value })} /></label><label>Value<input maxLength={500} value={row.value} onChange={(event) => updateSpecification(index, { value: event.target.value })} /></label><button className={styles.secondary} type="button" onClick={() => setSpecifications((current) => current.filter((_, i) => i !== index))}>Remove</button></div>)}
      <button className={styles.secondary} type="button" disabled={specifications.length >= 50} onClick={() => setSpecifications((current) => [...current, { key: '', value: '' }])}>Add specification</button>

      <h2>Plus items</h2>
      {!plusesAvailable ? <p className={styles.note}>The plus catalog could not be loaded. Existing plus IDs are preserved unless removed below.</p>
        : plusCatalog.length === 0 ? <p className={styles.note}>No plus items are available from the API.</p> : null}
      {plusOptions.length ? <div className={styles.checks}>{plusOptions.map((item) => <label key={item.id}><input type="checkbox" checked={selectedPluses.includes(item.id)} onChange={() => togglePlus(item.id)} />{item.label}</label>)}</div> : null}

      <h2>Colors, sizes, stock and images</h2><p className={styles.note}>Each color supports multiple sizes. Upload images in the order of the color rows; photo counts are derived from the selected files. On edit, select replacement images for every color; the API requires images on update and existing image preservation is not confirmed.</p>
      {existingImages.length > 0 && <div className={styles.existing}>{existingImages.map((url) => <img key={url} src={url} alt="Existing product" />)}</div>}
      {variants.map((variant, index) => <div className={styles.variant} key={index}><h2>Color {index + 1}</h2><div className={styles.grid}><label>Color<select value={variant.color} onChange={(event) => updateVariant(index, { color: event.target.value as SellerColor })}>{sellerColors.map((color) => <option key={color} value={color}>{color}</option>)}</select></label></div>
        <h3>Sizes and stock</h3>
        {variant.sizes.map((size, sizeIndex) => <div className={styles.sizeRow} key={sizeIndex}><label>Size<input required={!canonical} value={size.size} onChange={(event) => updateSize(index, sizeIndex, { size: event.target.value })} /></label><label>Stock<input required={!canonical} type="number" min="0" step="1" value={size.stock} onChange={(event) => updateSize(index, sizeIndex, { stock: event.target.value })} /></label>{variant.sizes.length > 1 && <button className={styles.secondary} type="button" onClick={() => updateVariant(index, { sizes: variant.sizes.filter((_, i) => i !== sizeIndex) })}>Remove size</button>}</div>)}
        <button className={styles.secondary} type="button" onClick={() => updateVariant(index, { sizes: [...variant.sizes, { size: '', stock: '0' }] })}>Add size</button>
        <label>Images<input required={!canonical} type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={(event) => updateVariant(index, { images: Array.from(event.target.files ?? []) })} /></label>
        {variants.length > 1 && <button className={styles.secondary} type="button" onClick={() => setVariants((current) => current.filter((_, i) => i !== index))}>Remove color</button>}
      </div>)}
      <button className={styles.secondary} type="button" disabled={variants.length >= 10} onClick={() => setVariants((current) => [...current, blankVariant()])}>Add color</button>
      <div className={styles.footer}><button className={styles.primary} disabled={busy} type="submit">{busy ? 'Saving…' : editing ? 'Save changes' : 'Create product'}</button><Link href="/admin/products">Cancel</Link></div>
    </form>}
  </main></SellerOnboardingFrame>
}
