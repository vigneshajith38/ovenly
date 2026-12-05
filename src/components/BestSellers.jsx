import React, { useState, useEffect } from 'react';
import { FaStar } from 'react-icons/fa';
import { ShoppingBag, ChevronLeft, ChevronRight } from 'lucide-react';
import { DoodleHeart, DoodleSparkle, DoodleFlower } from './Doodles';
import { useCart } from '../context/CartContext';
import { supabase } from '../lib/supabase';
import { products as fallbackProducts } from '../data/products';
import './BestSellers.css';

const BestSellers = () => {
  const { addToCart } = useCart();
  const [bestSellers, setBestSellers] = useState(() => fallbackProducts.slice(0, 3));
  const [activeImageIndexes, setActiveImageIndexes] = useState({});
  
  useEffect(() => {
    const fetchBestSellers = async () => {
      if (!supabase) {
        setBestSellers(fallbackProducts.slice(0, 3));
        return;
      }
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('is_published', true)
          .order('display_order', { ascending: true })
          .limit(3);
          
        if (!error && data && data.length > 0) {
          setBestSellers(data.map(p => {
          let meta = {};
          if (p.description) {
            const metaMatch = p.description.match(/<!--META:([\s\S]*?)-->/);
            if (metaMatch) {
              try { meta = JSON.parse(metaMatch[1]); } catch (e) {}
            }
          }

          let quantityVariants = [];
          if (Array.isArray(p.quantity_variants) && p.quantity_variants.length > 0) {
            quantityVariants = p.quantity_variants;
          } else if (Array.isArray(meta.variants) && meta.variants.length > 0) {
            quantityVariants = meta.variants;
          } else if (p.description) {
            const match = p.description.match(/<!--VARIANTS:([\s\S]*?)-->/);
            if (match) {
              try {
                quantityVariants = JSON.parse(match[1]);
              } catch (e) {
                console.error(e);
              }
            }
          }
          const cleanDescription = (p.description || '')
            .replace(/<!--META:[\s\S]*?-->/g, '')
            .replace(/<!--VARIANTS:[\s\S]*?-->/g, '')
            .trim();

          const images = (() => {
            if (Array.isArray(p.images) && p.images.length > 0) return p.images.filter(Boolean);
            if (Array.isArray(meta.images) && meta.images.length > 0) return meta.images.filter(Boolean);
            return p.image_path ? [p.image_path] : [];
          })();

          return {
            ...p,
            description: cleanDescription,
            quantityVariants,
            image: images[0] || p.image_path,
            images,
            available: p.is_available
          };
        }));
        }
      } catch (err) {
        console.error('Error fetching bestsellers:', err);
        setBestSellers(fallbackProducts.slice(0, 3));
      }
    };
    fetchBestSellers();
  }, []);
  
  if (bestSellers.length === 0) return null;

  const colors = ['var(--color-blush-pink)', 'var(--color-butter-yellow)', 'var(--color-sage-green)'];

  return (
    <section className="bestsellers-section">
      <div className="container">
        <div className="bestsellers-header">
          <div className="header-decor-left">
            <DoodleSparkle className="bs-doodle-sparkle" />
          </div>
          <div className="header-text-container">
            <span className="handwritten bs-subtitle">Little bites of happiness</span>
            <h2 className="bs-title">Our ♡ Best Sellers</h2>
            <div className="bs-underline">
              <svg viewBox="0 0 200 10" preserveAspectRatio="none">
                <path d="M5,5 Q100,0 195,5" stroke="var(--color-forest)" strokeWidth="3" fill="none" strokeLinecap="round" />
              </svg>
            </div>
          </div>
          <div className="header-decor-right">
            <DoodleHeart className="bs-doodle-heart" />
            <DoodleFlower className="bs-doodle-flower" />
          </div>
        </div>

        <div className="bestsellers-grid">
          {bestSellers.map((product, idx) => {
            const productImages = Array.isArray(product.images) && product.images.length > 0
              ? product.images
              : (product.image ? [product.image] : []);
            const activeIdx = activeImageIndexes[product.id] || 0;
            const currentSrc = productImages[activeIdx] || product.image;

            const changeImg = (e, delta) => {
              e.stopPropagation();
              if (productImages.length <= 1) return;
              setActiveImageIndexes(prev => ({
                ...prev,
                [product.id]: (activeIdx + delta + productImages.length) % productImages.length
              }));
            };

            return (
              <div 
                key={product.id} 
                className="bs-card" 
                style={{ backgroundColor: colors[idx % colors.length] }}
              >
                <div className="bs-card-image-wrapper">
                  <img src={currentSrc} alt={product.name} className="bs-card-image" />
                  {productImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="bs-carousel-btn bs-carousel-prev"
                        onClick={(e) => changeImg(e, -1)}
                        aria-label="Previous photo"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        className="bs-carousel-btn bs-carousel-next"
                        onClick={(e) => changeImg(e, 1)}
                        aria-label="Next photo"
                      >
                        <ChevronRight size={16} />
                      </button>
                      <div className="bs-carousel-dots">
                        {productImages.map((_, i) => (
                          <button
                            key={i}
                            type="button"
                            className={`bs-carousel-dot ${i === activeIdx ? 'active' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveImageIndexes(prev => ({ ...prev, [product.id]: i }));
                            }}
                            aria-label={`Photo ${i + 1}`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                  <div className="bs-card-badge">
                    <FaStar className="star-icon" /> 4.9
                  </div>
                </div>
              <div className="bs-card-content">
                <h3 className="bs-card-title">{product.name}</h3>
                <p className="bs-card-price">₹{product.price}</p>
                <button 
                  onClick={() => addToCart(product, 1, product.customisationOptions?.[0] || '')}
                  className="btn btn-primary bs-whatsapp-btn"
                >
                  <ShoppingBag size={18} style={{ marginRight: '8px' }} />
                  Add to Cart
                </button>
              </div>
              <DoodleHeart className="bs-card-doodle" />
            </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default BestSellers;
