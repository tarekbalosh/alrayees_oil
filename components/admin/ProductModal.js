'use client';

import { useState } from 'react';
import {
  categories,
  PRODUCT_STATUSES,
  validateProductForm,
  slugify,
  kgToMt,
  mtToKg,
} from '../../lib/admin';
import { PACK_SIZES_LITERS } from '../../data/pricing.js';
import { STORE_CURRENCY } from '../../config/currency.js';

const PRESET_IMAGES = [
  { label: 'Palm Oil', url: '/assets/images/palm.jpg' },
  { label: 'Soybean Oil', url: '/assets/images/soya_2.jpg' },
  { label: 'Sunflower Oil', url: '/assets/images/sun_flower.jpg' },
  { label: 'Olive Oil', url: '/assets/images/olives.jpg' },
  { label: 'Wheat', url: '/assets/images/wheat_2.jpg' },
  { label: 'Sugar', url: '/assets/images/sugar.jpg' },
  { label: 'Salt', url: '/assets/images/salt.jpg' },
  { label: 'Fertilizers', url: '/assets/images/chemical_fertilizers_2.jpg' },
  { label: 'Metal Scrap', url: '/assets/images/metal_scrap_placeholder.svg' },
];

export default function ProductModal({ product, existingSlugs, onSave, onClose }) {
  const isEdit = !!product;
  const [form, setForm] = useState(() => {
    if (!product) {
      return {
        name: '',
        slug: '',
        category: 'vegetable-oils',
        unit: 'L',
        price: '',
        minQty: '1',
        minQtyMt: '1',
        stock: '100',
        lowStockThreshold: '25',
        status: 'active',
        scientific: '',
        description: '',
        image: '/assets/images/palm.jpg',
        packaging: '20L Cans, 200L Drums, Bulk',
        certification: '',
      };
    }
    const isPack = product.unit === 'L';
    return {
      name: product.name || '',
      slug: product.slug || '',
      category: product.category || 'vegetable-oils',
      unit: product.unit || 'MT',
      price: String(product.price ?? ''),
      minQty: String(product.minQty ?? 1),
      minQtyMt: String(product.minQtyKg ? kgToMt(product.minQtyKg) : 1),
      stock: String(isPack ? (product.stock ?? 0) : kgToMt(product.stock ?? 0)),
      lowStockThreshold: String(isPack ? (product.lowStockThreshold ?? 20) : kgToMt(product.lowStockThreshold ?? 20000)),
      status: product.status || 'active',
      scientific: product.scientific || '',
      description: product.description || '',
      image: product.image || '/assets/images/palm.jpg',
      packaging: Array.isArray(product.packaging) ? product.packaging.join(', ') : '',
      certification: product.certification || '',
    };
  });
  const [errors, setErrors] = useState({});

  const set = (key) => (e) => {
    const val = e.target.value;
    setForm((prev) => {
      const next = { ...prev, [key]: val };
      if (!isEdit && key === 'name' && !prev._slugEdited) {
        next.slug = slugify(val);
      }
      if (key === 'category' && !isEdit) {
        next.unit = val === 'vegetable-oils' ? 'L' : 'MT';
      }
      return next;
    });
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const check = validateProductForm(form, existingSlugs, isEdit ? product.slug : null);
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }
    const isPack = form.unit === 'L';
    const stockVal = isPack ? Math.round(Number(form.stock)) : mtToKg(Number(form.stock));
    const thresholdVal = isPack ? Math.round(Number(form.lowStockThreshold)) : mtToKg(Number(form.lowStockThreshold));

    const payload = {
      slug: check.slug,
      name: form.name.trim(),
      category: form.category,
      unit: form.unit,
      price: Math.round(Number(form.price) * 100) / 100,
      packSizes: isPack ? PACK_SIZES_LITERS : [],
      minQty: isPack ? Math.round(Number(form.minQty)) : null,
      minQtyKg: isPack ? null : mtToKg(Number(form.minQtyMt)),
      stock: Math.max(0, stockVal),
      lowStockThreshold: Math.max(0, thresholdVal),
      status: stockVal === 0 ? 'out_of_stock' : form.status,
      scientific: form.scientific.trim(),
      description: form.description.trim() || `${form.name.trim()} supplied by Al Rayees SDN BHD for international export.`,
      image: form.image.trim() || '/assets/images/palm.jpg',
      imageAlt: form.name.trim(),
      packaging: form.packaging.split(',').map((s) => s.trim()).filter(Boolean),
      applications: product?.applications || ['International Export', 'Bulk Supply'],
      specs: product?.specs || [
        { label: 'Unit', value: isPack ? 'Containers (L)' : 'Metric Ton (MT)' },
        { label: 'Status', value: 'Export Ready' },
      ],
      certification: form.certification.trim(),
    };
    onSave(payload, !isEdit);
  };

  const isPack = form.unit === 'L';

  return (
    <div className="adm-backdrop" role="dialog" aria-modal="true" aria-label={isEdit ? 'Edit product' : 'Add product'}>
      <div className="adm-modal">
        <div className="adm-modal-head">
          <h2>{isEdit ? `Edit: ${product.name}` : 'Add New Product'}</h2>
          <button type="button" className="adm-close" aria-label="Close" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="adm-form-grid">
            <div className="adm-field">
              <label htmlFor="p-name">Product Name *</label>
              <input id="p-name" className="adm-input" value={form.name} onChange={set('name')} placeholder="e.g. Refined Coconut Oil" />
              {errors.name ? <p className="adm-err">{errors.name}</p> : null}
            </div>

            <div className="adm-field">
              <label htmlFor="p-slug">URL Slug *</label>
              <input
                id="p-slug"
                className="adm-input adm-mono"
                value={form.slug}
                disabled={isEdit}
                onChange={(e) => {
                  setForm((f) => ({ ...f, slug: slugify(e.target.value), _slugEdited: true }));
                  if (errors.slug) setErrors((x) => ({ ...x, slug: undefined }));
                }}
                placeholder="refined-coconut-oil"
              />
              {errors.slug ? <p className="adm-err">{errors.slug}</p> : null}
            </div>

            <div className="adm-field">
              <label htmlFor="p-cat">Category *</label>
              <select id="p-cat" className="adm-select" value={form.category} onChange={set('category')}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>

            <div className="adm-field">
              <label htmlFor="p-unit">Selling Unit *</label>
              <select id="p-unit" className="adm-select" value={form.unit} onChange={set('unit')}>
                <option value="L">Containers / Liter (2, 5, 16, 18, 20 L)</option>
                <option value="MT">Weight / Metric Ton (MT &amp; kg)</option>
              </select>
            </div>

            <div className="adm-field">
              <label htmlFor="p-price">Price ({STORE_CURRENCY} per {isPack ? 'Liter' : 'MT'}) *</label>
              <input id="p-price" type="number" step="0.01" min="0" className="adm-input" value={form.price} onChange={set('price')} placeholder={isPack ? '1.10' : '730'} />
              {errors.price ? <p className="adm-err">{errors.price}</p> : null}
            </div>

            <div className="adm-field">
              <label htmlFor="p-min">Minimum Order ({isPack ? 'Containers' : 'MT'}) *</label>
              <input
                id="p-min"
                type="number"
                step={isPack ? '1' : '0.1'}
                min="0"
                className="adm-input"
                value={isPack ? form.minQty : form.minQtyMt}
                onChange={set(isPack ? 'minQty' : 'minQtyMt')}
              />
              {errors.minQty ? <p className="adm-err">{errors.minQty}</p> : null}
              {errors.minQtyMt ? <p className="adm-err">{errors.minQtyMt}</p> : null}
            </div>

            <div className="adm-field">
              <label htmlFor="p-stock">Available Stock ({isPack ? 'Containers' : 'MT'}) *</label>
              <input id="p-stock" type="number" step={isPack ? '1' : '0.5'} min="0" className="adm-input" value={form.stock} onChange={set('stock')} />
              {errors.stock ? <p className="adm-err">{errors.stock}</p> : null}
            </div>

            <div className="adm-field">
              <label htmlFor="p-thresh">Low-Stock Alert ({isPack ? 'Containers' : 'MT'}) *</label>
              <input id="p-thresh" type="number" step={isPack ? '1' : '0.5'} min="0" className="adm-input" value={form.lowStockThreshold} onChange={set('lowStockThreshold')} />
              {errors.lowStockThreshold ? <p className="adm-err">{errors.lowStockThreshold}</p> : null}
            </div>

            <div className="adm-field">
              <label htmlFor="p-status">Visibility Status</label>
              <select id="p-status" className="adm-select" value={form.status} onChange={set('status')}>
                {PRODUCT_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>

            <div className="adm-field">
              <label htmlFor="p-cert">Certification / Standard</label>
              <input id="p-cert" className="adm-input" value={form.certification} onChange={set('certification')} placeholder="e.g. ISO 9001 / Halal" />
            </div>

            <div className="adm-field adm-span-2">
              <label htmlFor="p-sci">Scientific / Grade Subtitle</label>
              <input id="p-sci" className="adm-input" value={form.scientific} onChange={set('scientific')} placeholder="e.g. Refined, Bleached & Deodorized (RBD)" />
            </div>

            <div className="adm-field">
              <label htmlFor="p-img">Image URL</label>
              <input id="p-img" className="adm-input" value={form.image} onChange={set('image')} />
              <select
                aria-label="Choose preset image"
                className="adm-select"
                style={{ marginTop: '0.35rem' }}
                value=""
                onChange={(e) => e.target.value && setForm((f) => ({ ...f, image: e.target.value }))}
              >
                <option value="">Or pick an existing product image…</option>
                {PRESET_IMAGES.map((img) => <option key={img.url} value={img.url}>{img.label}</option>)}
              </select>
            </div>

            <div className="adm-field">
              <label>Preview</label>
              <img src={form.image || '/assets/images/palm.jpg'} alt="Preview" className="adm-img-preview" />
            </div>

            <div className="adm-field adm-span-2">
              <label htmlFor="p-pack">Packaging (comma-separated)</label>
              <input id="p-pack" className="adm-input" value={form.packaging} onChange={set('packaging')} />
            </div>

            <div className="adm-field adm-span-2">
              <label htmlFor="p-desc">Description</label>
              <textarea id="p-desc" rows="3" className="adm-textarea" value={form.description} onChange={set('description')} />
            </div>
          </div>

          <div className="adm-modal-foot">
            <button type="button" className="adm-btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="adm-btn adm-btn--primary">{isEdit ? 'Save Changes' : 'Create Product'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
