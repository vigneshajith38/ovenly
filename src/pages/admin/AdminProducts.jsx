import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Plus, Edit2, Trash2, Check, X, Upload, Sparkles, ChevronLeft, ChevronRight, ImagePlus } from 'lucide-react';

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState(null);
  
  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('cookie-tins');
  const [dietaryType, setDietaryType] = useState('eggless'); // 'eggless' | 'contains_egg' | 'choice'
  const [pieceCount, setPieceCount] = useState('');
  const [minOrder, setMinOrder] = useState(1);
  const [hasFlourChoice, setHasFlourChoice] = useState(false);
  const [isCustomAssorted, setIsCustomAssorted] = useState(false);
  const [assortedCapacity, setAssortedCapacity] = useState(3);
  const [assortedFlavoursInput, setAssortedFlavoursInput] = useState(
    'Signature Chocolate Chip, Double Chocolate Fudge, Red Velvet White Choc, Biscoff Lotus Swirl, Nutty Walnut Crunch, Salted Caramel Crisp'
  );
  const [isPublished, setIsPublished] = useState(true);
  const [isAvailable, setIsAvailable] = useState(true);
  const [quantityVariants, setQuantityVariants] = useState([]);
  const [photos, setPhotos] = useState([]); // Array of { id, url, file }
  const [saving, setSaving] = useState(false);
  const [showSqlHelper, setShowSqlHelper] = useState(true);
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    if (!supabase) return setLoading(false);
    
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });
      
    if (error) {
      console.error(error);
    } else {
      setProducts(data || []);
    }
    setLoading(false);
  };

  const openModal = (product = null) => {
    if (product) {
      const isBrownieProd = Boolean(
        (product.category && product.category.toLowerCase().includes('brownie')) || 
        (product.name && product.name.toLowerCase().includes('brownie'))
      );
      const isPackOf4 = Boolean(
        product.name && (product.name.toLowerCase().includes('pack of 4') || product.name.toLowerCase().includes('box of 4'))
      );
      const isPackOf1 = Boolean(
        product.name && (
          product.name.toLowerCase().includes('pack of 1') ||
          product.name.toLowerCase().includes('box of 1') ||
          product.name.toLowerCase().includes('single') ||
          product.name.toLowerCase().includes('1 piece') ||
          product.name.toLowerCase().includes('piece of 1')
        )
      );

      // Parse metadata from description (pieces, flourChoice, variants)
      let meta = {};
      if (product.description) {
        const metaMatch = product.description.match(/<!--META:([\s\S]*?)-->/);
        if (metaMatch) {
          try { meta = JSON.parse(metaMatch[1]); } catch (e) {}
        }
      }

      // Parse quantity variants from column, meta tag, or variants tag
      let variants = [];
      if (Array.isArray(product.quantity_variants) && product.quantity_variants.length > 0) {
        variants = product.quantity_variants;
      } else if (Array.isArray(meta.variants) && meta.variants.length > 0) {
        variants = meta.variants;
      } else if (product.description) {
        const match = product.description.match(/<!--VARIANTS:([\s\S]*?)-->/);
        if (match) {
          try {
            variants = JSON.parse(match[1]);
          } catch (e) {
            console.error('Failed to parse variants in admin', e);
          }
        }
      }
      setQuantityVariants(variants);

      // Clean description of any embedded metadata comments
      const cleanDesc = (product.description || '')
        .replace(/<!--META:[\s\S]*?-->/g, '')
        .replace(/<!--VARIANTS:[\s\S]*?-->/g, '')
        .trim();

      setCurrentProduct(product);
      setName(product.name);
      setDescription(cleanDesc);
      setPrice(product.price);
      setCategory(product.category || (isBrownieProd ? 'brownies' : 'cookie-tins'));
      const isCupcakeProd = Boolean(
        (product.category && product.category.toLowerCase().includes('cupcake')) || 
        (product.name && product.name.toLowerCase().includes('cupcake'))
      );
      const initialMinOrder = product.min_order || meta.minOrder || (isCupcakeProd ? 3 : 1);
      setMinOrder(initialMinOrder);

      setDietaryType(product.dietary_type || 'eggless');
      setPieceCount(product.piece_count || meta.pieceCount || (isPackOf4 ? '4 Pieces (Pack of 4)' : (isPackOf1 ? '1 Piece (Pack of 1)' : (product.name?.includes('500g') ? '9 Pieces (500g Slab)' : ''))));
      setHasFlourChoice(meta.hasFlourChoice !== undefined ? Boolean(meta.hasFlourChoice) : Boolean(isBrownieProd || product.has_flour_choice));
      setIsCustomAssorted(Boolean(product.is_custom_assorted));
      setAssortedCapacity(product.assorted_capacity || (isPackOf4 ? 4 : (isPackOf1 ? 1 : (isBrownieProd ? 1 : 3))));
      
      const defaultFlavours = isBrownieProd
        ? 'Nutella, chocolate ganache, biscoff'
        : 'Signature Chocolate Chip, Double Chocolate Fudge, Red Velvet White Choc, Biscoff Lotus Swirl, Nutty Walnut Crunch, Salted Caramel Crisp';

      const isCookieDefault = Array.isArray(product.assorted_flavours) && product.assorted_flavours.includes('Signature Chocolate Chip');

      const flavours = Array.isArray(product.assorted_flavours) && !(isBrownieProd && isCookieDefault)
        ? product.assorted_flavours.join(', ')
        : defaultFlavours;
      setAssortedFlavoursInput(flavours);

      setIsPublished(product.is_published);
      setIsAvailable(product.is_available);

      const initialUrls = (() => {
        if (Array.isArray(product.images) && product.images.length > 0) {
          return product.images.filter(Boolean);
        }
        if (Array.isArray(meta.images) && meta.images.length > 0) {
          return meta.images.filter(Boolean);
        }
        return product.image_path ? [product.image_path] : [];
      })();
      const uniqueUrls = [...new Set(initialUrls)];
      setPhotos(
        uniqueUrls.map((url, idx) => ({
          id: `existing-${idx}-${Date.now()}`,
          url,
          file: null
        }))
      );
    } else {
      setCurrentProduct(null);
      setName('');
      setDescription('');
      setPrice('');
      setCategory('cookie-tins');
      setDietaryType('eggless');
      setPieceCount('');
      setMinOrder(1);
      setHasFlourChoice(false);
      setIsCustomAssorted(false);
      setAssortedCapacity(1);
      setAssortedFlavoursInput('Signature Chocolate Chip, Double Chocolate Fudge, Red Velvet White Choc, Biscoff Lotus Swirl, Nutty Walnut Crunch, Salted Caramel Crisp');
      setQuantityVariants([]);
      setIsPublished(true);
      setIsAvailable(true);
      setPhotos([]);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    photos.forEach(p => {
      if (p.file && p.url) {
        try { URL.revokeObjectURL(p.url); } catch (_) {}
      }
    });
    setPhotos([]);
    setIsModalOpen(false);
    setCurrentProduct(null);
  };

  const handlePhotoChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const newEntries = files.map((file, idx) => ({
      id: `new-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 8)}`,
      url: URL.createObjectURL(file),
      file
    }));

    setPhotos(prev => [...prev, ...newEntries]);
    e.target.value = '';
  };

  const handleRemovePhoto = (id) => {
    setPhotos(prev => {
      const target = prev.find(p => p.id === id);
      if (target && target.file && target.url) {
        try { URL.revokeObjectURL(target.url); } catch (_) {}
      }
      return prev.filter(p => p.id !== id);
    });
  };

  const handleMovePhoto = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= photos.length) return;
    setPhotos(prev => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(newIndex, 0, moved);
      return next;
    });
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const finalImages = [];

      for (const item of photos) {
        if (item.file) {
          const fileExt = item.file.name.split('.').pop();
          const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
          const filePath = `public/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from('product-images')
            .upload(filePath, item.file);

          if (uploadError) throw uploadError;

          const { data: { publicUrl } } = supabase.storage
            .from('product-images')
            .getPublicUrl(filePath);

          finalImages.push(publicUrl);
        } else if (item.url) {
          finalImages.push(item.url);
        }
      }

      const image_path = finalImages[0] || '';

      const flavoursArray = assortedFlavoursInput
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      const validVariants = quantityVariants
        .filter(v => v.label && v.label.trim() && v.price !== '')
        .map(v => ({ label: v.label.trim(), price: parseFloat(v.price) }));

      const cleanDesc = (description || '')
        .replace(/<!--META:[\s\S]*?-->/g, '')
        .replace(/<!--VARIANTS:[\s\S]*?-->/g, '')
        .trim();

      const parsedMinOrder = Math.max(1, parseInt(minOrder, 10) || 1);

      const metaObj = {
        variants: validVariants,
        pieceCount: pieceCount || '',
        hasFlourChoice: Boolean(hasFlourChoice),
        minOrder: parsedMinOrder,
        images: finalImages
      };

      const finalDescription = (validVariants.length > 0 || pieceCount || hasFlourChoice || parsedMinOrder > 1 || finalImages.length > 1)
        ? `${cleanDesc}\n\n<!--META:${JSON.stringify(metaObj)}-->\n<!--VARIANTS:${JSON.stringify(validVariants)}-->`
        : cleanDesc;

      const basePrice = price && !isNaN(parseFloat(price)) 
        ? parseFloat(price) 
        : (validVariants.length > 0 ? validVariants[0].price : 0);

      // ONLY send columns that actually exist in Supabase products table
      const productData = {
        name,
        description: finalDescription,
        price: basePrice,
        category,
        is_published: isPublished,
        is_available: isAvailable,
        image_path,
        images: finalImages,
        min_order: parsedMinOrder,
        is_custom_assorted: Boolean(isCustomAssorted),
        assorted_capacity: isCustomAssorted ? (parseInt(assortedCapacity, 10) || 1) : null,
        assorted_flavours: isCustomAssorted ? flavoursArray : []
      };

      let saveError = null;

      if (currentProduct) {
        const res = await supabase
          .from('products')
          .update(productData)
          .eq('id', currentProduct.id);
        saveError = res.error;
      } else {
        const res = await supabase
          .from('products')
          .insert([productData]);
        saveError = res.error;
      }

      // If assorted, min_order, or images columns ever fail, fallback smoothly without popup
      if (saveError && (saveError.message?.includes('assorted') || saveError.message?.includes('column') || saveError.message?.includes('min_order') || saveError.message?.includes('images'))) {
        console.warn('Retrying save without optional columns:', saveError.message);
        delete productData.is_custom_assorted;
        delete productData.assorted_capacity;
        delete productData.assorted_flavours;
        delete productData.min_order;
        delete productData.images;

        const retryRes = currentProduct 
          ? await supabase.from('products').update(productData).eq('id', currentProduct.id)
          : await supabase.from('products').insert([productData]);
        saveError = retryRes.error;
      }

      if (saveError) throw saveError;

      await fetchProducts();
      closeModal();
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Failed to save product: ' + (error.message || error));
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    
    try {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
      await fetchProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Failed to delete product');
    }
  };

  if (loading) return <div>Loading products...</div>;

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Products & Bakes</h1>
          <p style={{ color: '#666', fontSize: '0.9rem', margin: '4px 0 0' }}>
            Manage menu bakes, categories, and custom Assorted Tin options.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            type="button"
            className="btn btn-outline" 
            style={{ fontSize: '0.85rem' }} 
            onClick={() => setShowSqlHelper(!showSqlHelper)}
          >
            ⚡ Supabase SQL Setup
          </button>
          <button className="btn btn-primary" onClick={() => openModal()}>
            <Plus size={20} style={{ marginRight: '8px' }} /> Add Product
          </button>
        </div>
      </div>

      {showSqlHelper && (
        <div style={{ background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: '12px', padding: '16px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h3 style={{ margin: '0 0 6px', color: '#92400e', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>⚡</span> Supabase Setup for Custom Assorted Tins
              </h3>
              <p style={{ margin: '0 0 10px', fontSize: '0.88rem', color: '#78350f' }}>
                If you see <em>"Could not find the 'assorted_capacity' column"</em>, copy the SQL below, paste it into your <strong>Supabase SQL Editor</strong>, and click <strong>Run</strong>:
              </p>
            </div>
            <button 
              className="btn btn-outline" 
              style={{ padding: '4px 10px', fontSize: '0.8rem', borderColor: '#d97706', color: '#92400e' }}
              onClick={() => setShowSqlHelper(false)}
            >
              ✕ Hide
            </button>
          </div>
          
          <div>
            <pre style={{ background: '#1e293b', color: '#f8fafc', padding: '12px', borderRadius: '8px', fontSize: '0.82rem', overflowX: 'auto', margin: '0 0 10px', whiteSpace: 'pre-wrap' }}>
{`ALTER TABLE products 
ADD COLUMN IF NOT EXISTS is_custom_assorted BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS assorted_capacity INTEGER DEFAULT 3,
ADD COLUMN IF NOT EXISTS assorted_flavours JSONB DEFAULT '["Signature Chocolate Chip", "Double Chocolate Fudge", "Red Velvet White Choc", "Biscoff Lotus Swirl", "Nutty Walnut Crunch", "Salted Caramel Crisp"]'::jsonb,
ADD COLUMN IF NOT EXISTS piece_count TEXT,
ADD COLUMN IF NOT EXISTS min_order INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS has_flour_choice BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS flour_options JSONB DEFAULT '["Classic Maida", "Healthy Ragi"]'::jsonb,
ADD COLUMN IF NOT EXISTS quantity_variants JSONB,
ADD COLUMN IF NOT EXISTS images JSONB DEFAULT '[]'::jsonb;`}
            </pre>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button 
                type="button"
                className="btn btn-primary" 
                style={{ padding: '7px 16px', fontSize: '0.85rem' }}
                onClick={() => {
                  navigator.clipboard.writeText(`ALTER TABLE products \nADD COLUMN IF NOT EXISTS is_custom_assorted BOOLEAN DEFAULT false,\nADD COLUMN IF NOT EXISTS assorted_capacity INTEGER DEFAULT 3,\nADD COLUMN IF NOT EXISTS assorted_flavours JSONB DEFAULT '["Signature Chocolate Chip", "Double Chocolate Fudge", "Red Velvet White Choc", "Biscoff Lotus Swirl", "Nutty Walnut Crunch", "Salted Caramel Crisp"]'::jsonb,\nADD COLUMN IF NOT EXISTS piece_count TEXT,\nADD COLUMN IF NOT EXISTS min_order INTEGER DEFAULT 1,\nADD COLUMN IF NOT EXISTS has_flour_choice BOOLEAN DEFAULT false,\nADD COLUMN IF NOT EXISTS flour_options JSONB DEFAULT '["Classic Maida", "Healthy Ragi"]'::jsonb,\nADD COLUMN IF NOT EXISTS quantity_variants JSONB,\nADD COLUMN IF NOT EXISTS images JSONB DEFAULT '[]'::jsonb;`);
                  setCopiedSql(true);
                  setTimeout(() => setCopiedSql(false), 2500);
                }}
              >
                {copiedSql ? '✓ Copied SQL to Clipboard!' : '📋 Copy SQL to Clipboard'}
              </button>
              <a 
                href="https://supabase.com/dashboard/project/nvonwgztqmpvxwkicajo/sql/new" 
                target="_blank" 
                rel="noopener noreferrer"
                className="btn btn-outline"
                style={{ padding: '7px 16px', fontSize: '0.85rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                Open Supabase SQL Editor ➔
              </a>
            </div>
          </div>
        </div>
      )}

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Image</th>
              <th>Name</th>
              <th>Assorted Tin</th>
              <th>Price</th>
              <th>Status</th>
              <th>Availability</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map(product => {
              const productMeta = (() => {
                if (product.description) {
                  const match = product.description.match(/<!--META:([\s\S]*?)-->/);
                  if (match) {
                    try { return JSON.parse(match[1]); } catch (e) {}
                  }
                }
                return {};
              })();

              const minOrderQty = product.min_order || productMeta.minOrder || (
                (product.category && product.category.toLowerCase().includes('cupcake')) ||
                (product.name && product.name.toLowerCase().includes('cupcake')) ? 3 : 1
              );

              const productVariants = (() => {
                if (Array.isArray(product.quantity_variants) && product.quantity_variants.length > 0) return product.quantity_variants;
                if (product.description) {
                  const match = product.description.match(/<!--VARIANTS:([\s\S]*?)-->/);
                  if (match) {
                    try { return JSON.parse(match[1]); } catch (e) {}
                  }
                }
                return [];
              })();

              const productImages = (() => {
                if (Array.isArray(product.images) && product.images.length > 0) return product.images;
                if (Array.isArray(productMeta.images) && productMeta.images.length > 0) return productMeta.images;
                return product.image_path ? [product.image_path] : [];
              })();

              return (
                <tr key={product.id}>
                  <td>
                    {productImages[0] ? (
                      <div style={{ position: 'relative', width: '50px', height: '50px' }}>
                        <img src={productImages[0]} alt={product.name} style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '8px' }} />
                        {productImages.length > 1 && (
                          <span
                            title={`${productImages.length} photos`}
                            style={{
                              position: 'absolute',
                              bottom: '-4px',
                              right: '-6px',
                              background: 'var(--color-forest)',
                              color: 'white',
                              fontSize: '0.68rem',
                              fontWeight: '700',
                              padding: '1px 5px',
                              borderRadius: '10px',
                              border: '1.5px solid white',
                              lineHeight: '1.2'
                            }}
                          >
                            +{productImages.length - 1}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div style={{ width: '50px', height: '50px', background: '#eee', borderRadius: '8px' }}></div>
                    )}
                  </td>
                  <td>
                    <strong>{product.name}</strong>
                    {minOrderQty > 1 && (
                      <span style={{ display: 'inline-block', fontSize: '0.72rem', color: '#92400e', background: '#fef3c7', padding: '1px 6px', borderRadius: '4px', marginTop: '3px', fontWeight: '600', border: '1px solid #fde68a' }}>
                        🧁 Min: {minOrderQty} pcs
                      </span>
                    )}
                    {product.piece_count && (
                      <span style={{ display: 'block', fontSize: '0.75rem', color: '#666', marginTop: '2px' }}>
                        📦 {product.piece_count}
                      </span>
                    )}
                    {product.has_flour_choice && (
                      <span style={{ display: 'inline-block', fontSize: '0.7rem', color: 'var(--color-forest)', background: '#edf7ee', padding: '1px 6px', borderRadius: '4px', marginTop: '3px', fontWeight: '600' }}>
                        🌾 Maida / Ragi
                      </span>
                    )}
                    {product.is_custom_assorted && (
                      <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-caramel)', fontWeight: 'bold', marginTop: '2px' }}>
                        ✨ Custom Assorted ({product.assorted_capacity || 1} {(product.category === 'brownies' || product.category === 'healthy-bakes') ? (product.assorted_capacity === 1 ? 'Piece' : 'Pieces') : 'Flavours'})
                      </span>
                    )}
                  </td>
                  <td>
                    {product.is_custom_assorted ? (
                      <span className="badge success" style={{ background: '#fdf4eb', color: 'var(--color-caramel)', border: '1px solid #fed7aa' }}>
                        ✨ Custom Mix ({product.assorted_capacity || 1} {(product.category === 'brownies' || product.category === 'healthy-bakes') ? (product.assorted_capacity === 1 ? 'Piece' : 'Pieces') : 'Flavours'})
                      </span>
                    ) : (
                      <span style={{ color: '#888', fontSize: '0.85rem' }}>Standard</span>
                    )}
                  </td>
                  <td>
                    <strong>₹{product.price}</strong>
                    {productVariants.length > 0 && (
                      <div style={{ marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span style={{ fontSize: '0.7rem', color: 'var(--color-forest)', fontWeight: 'bold' }}>
                          {productVariants.length} Quantities:
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
                          {productVariants.map((v, i) => (
                            <span key={i} style={{ fontSize: '0.68rem', background: '#f1f5f9', color: '#334155', padding: '1px 5px', borderRadius: '4px', border: '1px solid #cbd5e1' }}>
                              {v.label}: ₹{v.price}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </td>
                <td>
                  <span className={`badge ${product.is_published ? 'success' : 'warning'}`}>
                    {product.is_published ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td>
                  <span className={`badge ${product.is_available ? 'success' : 'error'}`}>
                    {product.is_available ? 'Available' : 'Sold Out'}
                  </span>
                </td>
                <td>
                  <div className="admin-actions">
                    <button className="btn btn-outline" style={{ padding: '6px 10px' }} onClick={() => openModal(product)}>
                      <Edit2 size={16} />
                    </button>
                    <button className="btn btn-outline" style={{ padding: '6px 10px', color: '#c62828', borderColor: '#c62828' }} onClick={() => deleteProduct(product.id)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
            {products.length === 0 && (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '30px' }}>No products found. Create one!</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="admin-modal-overlay">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h2>{currentProduct ? 'Edit Product' : 'Add Product'}</h2>
              <button className="close-btn" onClick={closeModal}><X size={24} /></button>
            </div>
            
            <form onSubmit={saveProduct}>
              <div className="form-group">
                <label>Product Name *</label>
                <input type="text" required value={name} onChange={e => setName(e.target.value)} />
              </div>
              
              <div className="form-group">
                <label>Description</label>
                <textarea rows="3" value={description} onChange={e => setDescription(e.target.value)} />
              </div>

              {/* Price & Category */}
              {/* Price, Category & Piece Count */}
              <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
                <div className="form-group" style={{ flex: 1, minWidth: '130px' }}>
                  <label>Price (₹) *</label>
                  <input type="number" required min="1" step="0.01" value={price} onChange={e => setPrice(e.target.value)} />
                </div>
                
                <div className="form-group" style={{ flex: 1, minWidth: '150px' }}>
                  <label>Category</label>
                  <select 
                    value={category} 
                    onChange={e => {
                      const val = e.target.value;
                      setCategory(val);
                      if (val === 'brownies') {
                        setHasFlourChoice(true);
                        if (!pieceCount) setPieceCount('9 Pieces (500g Slab)');
                      } else {
                        setHasFlourChoice(false);
                      }
                      if (val === 'cupcakes') {
                        if (!minOrder || minOrder === 1) setMinOrder(3);
                      }
                    }} 
                    style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #ddd' }}
                  >
                    <option value="cookie-tins">Cookie Tins</option>
                    <option value="brownies">Brownies</option>
                    <option value="healthy-bakes">Healthy Bakes 🌱</option>
                    <option value="cupcakes">Cupcakes</option>
                    <option value="christmas-bakes">Christmas Bakes 🎄</option>
                    <option value="specials">Specials</option>
                  </select>
                </div>

                <div className="form-group" style={{ flex: 1, minWidth: '130px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span>🧁</span> Min. Order Qty
                  </label>
                  <input 
                    type="number" 
                    min="1" 
                    step="1" 
                    value={minOrder} 
                    onChange={e => setMinOrder(Math.max(1, parseInt(e.target.value, 10) || 1))} 
                    placeholder="e.g. 3" 
                  />
                  <small style={{ fontSize: '0.72rem', color: '#666', marginTop: '3px', display: 'block' }}>
                    Min. pieces required (e.g. 3 for cupcakes)
                  </small>
                </div>

                <div className="form-group" style={{ flex: 1.2, minWidth: '180px' }}>
                  <label>Piece Count / Pack Size</label>
                  <input 
                    type="text" 
                    placeholder="e.g. 1 Piece (Pack of 1), 4 Pieces, 9 Pieces (500g Slab)" 
                    value={pieceCount} 
                    onChange={e => setPieceCount(e.target.value)} 
                  />
                </div>
              </div>

              {/* Multiple Quantities / Pack Sizes & Prices */}
              <div style={{ background: '#f8fafc', border: '1.5px dashed #cbd5e1', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px', gap: '10px' }}>
                  <div>
                    <label style={{ fontWeight: 'bold', color: 'var(--color-dark-chocolate)', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>📦</span> Multiple Quantities & Prices (Optional)
                    </label>
                    <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                      Sell this bake in different quantities (e.g. 100g, 250g, 500g or 1 pc, 4 pcs) with different prices.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ fontSize: '0.8rem', padding: '5px 12px', background: 'white', whiteSpace: 'nowrap' }}
                    onClick={() => setQuantityVariants([...quantityVariants, { label: '', price: '' }])}
                  >
                    <Plus size={14} style={{ marginRight: '4px' }} /> Add Quantity
                  </button>
                </div>

                {/* Quick Presets */}
                {quantityVariants.length === 0 && (
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', margin: '8px 0', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Quick Presets:</span>
                    <button
                      type="button"
                      style={{ fontSize: '0.75rem', padding: '3px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: 'white', cursor: 'pointer' }}
                      onClick={() => setQuantityVariants([
                        { label: '100g', price: price ? Math.round(Number(price) * 0.45) : '' },
                        { label: '250g', price: price ? Math.round(Number(price)) : '' },
                        { label: '500g', price: price ? Math.round(Number(price) * 1.9) : '' }
                      ])}
                    >
                      + 100g / 250g / 500g
                    </button>
                    <button
                      type="button"
                      style={{ fontSize: '0.75rem', padding: '3px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: 'white', cursor: 'pointer' }}
                      onClick={() => setQuantityVariants([
                        { label: 'Pack of 1', price: price ? Math.round(Number(price) * 0.3) : '' },
                        { label: 'Pack of 4', price: price ? Math.round(Number(price)) : '' },
                        { label: 'Pack of 6', price: price ? Math.round(Number(price) * 1.45) : '' }
                      ])}
                    >
                      + Pack of 1 / 4 / 6
                    </button>
                    <button
                      type="button"
                      style={{ fontSize: '0.75rem', padding: '3px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: 'white', cursor: 'pointer' }}
                      onClick={() => setQuantityVariants([
                        { label: '250g', price: '' },
                        { label: '500g', price: '' },
                        { label: '1kg', price: '' }
                      ])}
                    >
                      + 250g / 500g / 1kg
                    </button>
                  </div>
                )}

                {quantityVariants.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                    {quantityVariants.map((v, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.8rem', color: '#64748b', width: '22px' }}>#{idx + 1}</span>
                        <input
                          type="text"
                          placeholder="Quantity (e.g. 100g, 250g, Pack of 4)"
                          value={v.label}
                          onChange={e => {
                            const next = [...quantityVariants];
                            next[idx] = { ...next[idx], label: e.target.value };
                            setQuantityVariants(next);
                          }}
                          style={{ flex: 1.5, padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                        />
                        <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                          <span style={{ padding: '0 6px', color: '#64748b', fontSize: '0.85rem' }}>₹</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Price"
                            value={v.price}
                            onChange={e => {
                              const next = [...quantityVariants];
                              next[idx] = { ...next[idx], price: e.target.value };
                              setQuantityVariants(next);
                            }}
                            style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setQuantityVariants(quantityVariants.filter((_, i) => i !== idx))}
                          style={{ background: '#fee2e2', border: 'none', color: '#ef4444', borderRadius: '6px', width: '28px', height: '28px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                          title="Remove quantity option"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        💡 Customers can click any quantity to see its price and order that exact size!
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantityVariants([])}
                        style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '0.75rem', cursor: 'pointer', textDecoration: 'underline' }}
                      >
                        Clear all variants
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Flour Choice Checkbox (Maida vs Ragi) */}
              <div className="checkbox-group" style={{ marginBottom: '16px', background: '#f5f9f6', padding: '10px 14px', borderRadius: '8px', border: '1px solid #d4edd6' }}>
                <input 
                  type="checkbox" 
                  id="hasFlourChoice" 
                  checked={hasFlourChoice} 
                  onChange={e => setHasFlourChoice(e.target.checked)} 
                />
                <label htmlFor="hasFlourChoice" style={{ fontWeight: '600', color: 'var(--color-forest)', cursor: 'pointer' }}>
                  🌾 Flour Base Selection: Allow customer to choose between <strong>Classic Maida</strong> or <strong>Healthy Ragi</strong>
                </label>
              </div>

              {/* Custom Assorted Configuration */}
              <div style={{ background: '#fcf8f2', border: '1px solid #f0e4d0', borderRadius: '12px', padding: '15px', marginBottom: '20px' }}>
                <div className="checkbox-group" style={{ marginBottom: isCustomAssorted ? '12px' : '0' }}>
                  <input 
                    type="checkbox" 
                    id="isCustomAssorted" 
                    checked={isCustomAssorted} 
                    onChange={e => {
                      const checked = e.target.checked;
                      setIsCustomAssorted(checked);
                      if (checked && (category === 'brownies' || category === 'healthy-bakes')) {
                        setAssortedCapacity(category === 'healthy-bakes' ? 1 : 4);
                        setAssortedFlavoursInput('Nutella, chocolate ganache, biscoff');
                      }
                    }} 
                  />
                  <label htmlFor="isCustomAssorted" style={{ fontWeight: 'bold', color: 'var(--color-dark-chocolate)' }}>
                    ✨ Custom Assorted Box / Tin (Allow customers to customize which flavours go into their box)
                  </label>
                </div>

                {isCustomAssorted && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                    <div className="form-group" style={{ marginBottom: '5px' }}>
                      <label style={{ fontSize: '0.85rem' }}>
                        Capacity (Number of pieces/flavours, e.g. 1 for Single Piece / Pack of 1, 4 for Box of 4, 3 for Cookie Tin)
                      </label>
                      <input 
                        type="number" 
                        min="1" 
                        max="24"
                        value={assortedCapacity} 
                        onChange={e => setAssortedCapacity(e.target.value)} 
                        style={{ width: '120px' }}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: '0' }}>
                      <label style={{ fontSize: '0.85rem' }}>Available Flavours to Choose From (Comma-separated)</label>
                      <textarea 
                        rows="2"
                        value={assortedFlavoursInput} 
                        onChange={e => setAssortedFlavoursInput(e.target.value)}
                        placeholder="Nutella, chocolate ganache, biscoff"
                      />
                    </div>
                  </div>
                )}
              </div>
              
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ margin: 0 }}>Product Photos ({photos.length})</label>
                  <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                    Select 2 or more • First photo is cover image
                  </span>
                </div>

                <div className="admin-photos-grid">
                  {photos.map((item, idx) => (
                    <div key={item.id} className="admin-photo-card">
                      <img src={item.url} alt={`Product ${idx + 1}`} className="admin-photo-thumb" />
                      {idx === 0 && (
                        <span className="admin-photo-cover-badge">Cover</span>
                      )}
                      <button
                        type="button"
                        className="admin-photo-remove-btn"
                        onClick={() => handleRemovePhoto(item.id)}
                        title="Remove photo"
                        aria-label="Remove photo"
                      >
                        <X size={13} />
                      </button>
                      {photos.length > 1 && (
                        <div className="admin-photo-reorder">
                          <button
                            type="button"
                            onClick={() => handleMovePhoto(idx, -1)}
                            disabled={idx === 0}
                            title="Move left"
                            aria-label="Move left"
                          >
                            <ChevronLeft size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMovePhoto(idx, 1)}
                            disabled={idx === photos.length - 1}
                            title="Move right"
                            aria-label="Move right"
                          >
                            <ChevronRight size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}

                  <label className="admin-photo-upload-tile" htmlFor="product-photos-input">
                    <ImagePlus size={22} />
                    <span>{photos.length === 0 ? 'Upload Photos' : 'Add More'}</span>
                    <input
                      id="product-photos-input"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handlePhotoChange}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
              </div>
              
              <div style={{ display: 'flex', gap: '20px', marginBottom: '25px' }}>
                <div className="checkbox-group">
                  <input type="checkbox" id="isPublished" checked={isPublished} onChange={e => setIsPublished(e.target.checked)} />
                  <label htmlFor="isPublished">Publish (Visible in shop)</label>
                </div>
                
                <div className="checkbox-group">
                  <input type="checkbox" id="isAvailable" checked={isAvailable} onChange={e => setIsAvailable(e.target.checked)} />
                  <label htmlFor="isAvailable">Available (In stock)</label>
                </div>
              </div>
              
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={saving}>
                {saving ? 'Saving...' : 'Save Product'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
