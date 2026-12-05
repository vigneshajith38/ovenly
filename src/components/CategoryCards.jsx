import React from 'react';
import { Link } from 'react-router-dom';
import './CategoryCards.css';

const CategoryCards = () => {
  const categories = [
    { name: 'Christmas Bakes', id: 'christmas-bakes', bg: 'linear-gradient(145deg, #fff5f5 0%, #ffe4e6 100%)', rotate: '-1.5deg', icon: '🎄', highlighted: true },
    { name: 'Cookies', id: 'cookie-tins', bg: 'var(--color-blush-pink)', rotate: '-2deg', icon: '🍪' },
    { name: 'Cupcakes', id: 'cupcakes', bg: 'var(--color-sage-green)', rotate: '1deg', icon: '🧁' },
    { name: 'Brownies', id: 'brownies', bg: 'var(--color-butter-yellow)', rotate: '-1deg', icon: '🍫' },
    { name: 'Healthy Bakes', id: 'healthy-bakes', bg: 'var(--color-pale-peach)', rotate: '2deg', icon: '🌱' },
  ];

  return (
    <section className="category-section">
      <div className="container">
        <div className="category-row-wrapper">
          <div className="category-row">
            {categories.map((cat, idx) => (
              <Link 
                key={idx} 
                to={`/shop?category=${cat.id}`}
                className={`category-card ${cat.highlighted ? 'category-card-highlighted' : ''}`} 
                style={{ 
                  background: cat.bg,
                  transform: `rotate(${cat.rotate})`,
                  textDecoration: 'none',
                  color: 'inherit'
                }}
              >
                {cat.highlighted && (
                  <span className="category-highlight-badge">✨ Festive</span>
                )}
                <div className="category-icon">{cat.icon}</div>
                <h3 className="handwritten">{cat.name}</h3>
              </Link>
            ))}
          </div>

          {/* Transparent Mobile Scroll Hint */}
          <div className="category-scroll-hint">
            <span className="scroll-hint-pill">
              ✨ scroll to see more <span className="scroll-hint-arrow">→</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CategoryCards;
