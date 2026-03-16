import React, { useMemo, useState, useEffect, useRef } from 'react';
import { ShoppingCart, Menu, X, ArrowRight, ArrowLeft, Instagram, Facebook, Twitter, Mail, Phone, MapPin, Star, PlayCircle, Glasses, User } from 'lucide-react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import productsCsv from '../wc-product-export-14-3-2026-1773494510353.csv?raw';

import Papa from 'papaparse';

const parseCSV = (text) => {
  try {
    const result = Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
    });
    return result.data;
  } catch (error) {
    console.error('Failed to parse CSV', error);
    return [];
  }
};

const parseCategories = (raw) => {
  if (!raw) return [];

  return raw
    .split(',')
    .map((fragment) => fragment.trim())
    .filter(Boolean)
    .map((fragment) => {
      const [main, sub] = fragment.split('>').map((s) => s.trim()).filter(Boolean);
      return { main: main || '', sub: sub || '' };
    });
};

const normalizeProduct = (row) => {
  const images = (row.Images || '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);

  const price = row['Sale price'] || row['Regular price'] || '';
  const categories = parseCategories(row.Categories);
  const uniqueMains = Array.from(new Set(categories.map((c) => c.main).filter(Boolean)));

  return {
    id: row.ID || row.SKU || row.Name,
    name: row.Name || 'Untitled product',
    sku: row.SKU,
    type: row.Type,
    price: price ? `₹${price}` : '—',
    rawPrice: price,
    categories,
    categoryLabel: uniqueMains.join(', '),
    image: images[0] || '',
    description: row['Short description'] || row.Description || '',
    visible: (row['Visibility in catalog'] || '').toLowerCase().includes('visible'),
    tags: (row.Tags || '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
  };
};

const buildCategoryTree = (products) => {
  const tree = {};

  products.forEach((product) => {
    const seen = new Set();
    product.categories.forEach(({ main, sub }) => {
      if (!main) return;
      const key = `${main}||${sub}`;
      if (seen.has(key)) return;
      seen.add(key);

      if (!tree[main]) {
        tree[main] = { count: 0, subs: {} };
      }
      tree[main].count += 1;
      if (sub) {
        tree[main].subs[sub] = (tree[main].subs[sub] || 0) + 1;
      }
    });
  });

  return tree;
};

const defaultHeroImages = [
  {
    url: 'https://images.unsplash.com/photo-1509695507497-903c140c43b0?q=80&w=2070&auto=format&fit=crop',
    text: 'Classic & Modern Glasses for Every Face.',
  },
  {
    url: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?q=80&w=2070&auto=format&fit=crop',
    text: 'See the World Through Perfect Clarity.',
  },
  {
    url: 'https://images.unsplash.com/photo-1509695507497-903c140c43b0?q=80&w=2070&auto=format&fit=crop',
    text: 'Designer Eyewear Collections.',
  },
  {
    url: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?q=80&w=2070&auto=format&fit=crop',
    text: 'Step Out in Style.',
  }
];

const Logo = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    style={{
      border: 'none',
      background: 'transparent',
      padding: 0,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center'
    }}
  >
    <img
      src="/logo.png"
      alt="Chasma Gallery Logo"
      style={{
        height: '56px',
        width: '280px',
        objectFit: 'contain',
        borderRadius: '16px'
      }}
    />
  </button>
);

const App = () => {
  const [page, setPage] = useState('home');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);
  const [selectedMainCategory, setSelectedMainCategory] = useState(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cart, setCart] = useState([]);
  const [sortOption, setSortOption] = useState('default');
  const [productQty, setProductQty] = useState(1);
  const [productTab, setProductTab] = useState('info');

  const addToCart = (product, e, qty = 1) => {
    if (e) e.stopPropagation();
    setCart(prev => {
      const existing = prev.find(p => p.id === product.id);
      if (existing) {
        return prev.map(p => p.id === product.id ? { ...p, quantity: p.quantity + qty } : p);
      }
      return [...prev, { ...product, quantity: qty }];
    });
    setPage('cart');
  };

  const products = useMemo(() => {
    const rows = parseCSV(productsCsv);
    return rows
      .map(normalizeProduct)
      .filter((product) => product.visible && product.name && product.image);
  }, []);

  const categoryTree = useMemo(() => buildCategoryTree(products), [products]);

  const categoryList = useMemo(
    () =>
      Object.entries(categoryTree).map(([main, data]) => ({
        main,
        count: data.count,
        subs: Object.entries(data.subs).map(([sub, count]) => ({ sub, count })),
      })),
    [categoryTree]
  );

  const brands = useMemo(
    () => [
      { name: 'Ray-Ban' },
      { name: 'Oakley' },
      { name: 'Gucci' },
      { name: 'Prada' },
      { name: 'Vogue' },
      { name: 'Armani' },
    ],
    []
  );

  const reviews = useMemo(
    () => [
      { name: 'Sarah J.', text: "The clearest vision I've had in years! The frames are stunning.", stars: 5 },
      { name: 'Michael K.', text: 'Amazing collection of sunglasses. Found exactly what I was looking for.', stars: 5 },
      { name: 'David L.', text: 'Customer service was top-notch. Highly recommend ChasmaGallery.', stars: 4 },
      { name: 'Emma W.', text: 'Best contact lens prices and quick shipping. My go-to store.', stars: 5 },
    ],
    []
  );

  const filteredProducts = useMemo(() => {
    let result = products;
    if (selectedMainCategory) {
      result = products.filter((product) => {
        const hasMain = product.categories.some((c) => c.main === selectedMainCategory);
        if (!hasMain) return false;
        if (!selectedSubCategory) return true;
        return product.categories.some(
          (c) => c.main === selectedMainCategory && c.sub === selectedSubCategory
        );
      });
    }

    if (sortOption !== 'default') {
      result = [...result].sort((a, b) => {
        const pA = parseFloat(String(a.rawPrice).replace(/[^\d.-]/g, '')) || 0;
        const pB = parseFloat(String(b.rawPrice).replace(/[^\d.-]/g, '')) || 0;
        if (sortOption === 'low-high') return pA - pB;
        if (sortOption === 'high-low') return pB - pA;
        if (sortOption === 'a-z') return a.name.localeCompare(b.name);
        if (sortOption === 'z-a') return b.name.localeCompare(a.name);
        return 0;
      });
    }

    return result;
  }, [products, selectedMainCategory, selectedSubCategory, sortOption]);

  const [shopPage, setShopPage] = useState(1);
  const productsPerPage = 12;
  const totalShopPages = Math.max(1, Math.ceil(filteredProducts.length / productsPerPage));
  const pagedProducts = useMemo(() => {
    const start = (shopPage - 1) * productsPerPage;
    return filteredProducts.slice(start, start + productsPerPage);
  }, [filteredProducts, shopPage]);

  const glassesProducts = useMemo(() => {
    const filtered = products.filter(p => {
      const label = p.categoryLabel.toLowerCase();
      return label.includes('eyewear') || label.includes('glasses') || label.includes('sunglasses') || label.includes('spectacles') || label.includes('frames');
    });
    return filtered.length > 0 ? filtered : products;
  }, [products]);

  const featuredProducts = useMemo(() => {
    const featured = glassesProducts.slice(0, 10);
    const scott = glassesProducts.find(p => p.name && p.name.includes('Scott SC5728'));
    
    if (scott) {
      return [scott, ...featured.slice(1)];
    }
    return featured;
  }, [glassesProducts]);
  const latestProducts = useMemo(() => {
    const slice = glassesProducts.slice(10, 20);
    return slice.length ? slice : featuredProducts;
  }, [glassesProducts, featuredProducts]);
  const popularProducts = useMemo(() => {
    const slice = glassesProducts.slice(20, 30);
    return slice.length ? slice : featuredProducts;
  }, [glassesProducts, featuredProducts]);

  const featuredSliderProducts = useMemo(() => [...featuredProducts, ...featuredProducts], [featuredProducts]);
  const latestSliderProducts = useMemo(() => [...latestProducts, ...latestProducts], [latestProducts]);
  const popularSliderProducts = useMemo(() => [...popularProducts, ...popularProducts], [popularProducts]);

  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return [];
    return products
      .filter(p => p.id !== selectedProduct.id && p.categories.some(c => selectedProduct.categories.some(sc => sc.main === c.main)))
      .slice(0, 4);
  }, [selectedProduct, products]);

  const galleryRef = useRef(null);
  const reviewsRef = useRef(null);

  const scrollReviews = (dir) => {
    if (reviewsRef.current) {
      const scrollAmount = reviewsRef.current.offsetWidth * 0.9;
      reviewsRef.current.scrollBy({ left: dir * scrollAmount, behavior: 'smooth' });
    }
  };

  const changeHeroIndex = (direction) => {
    setHeroIndex((prev) => {
      const next = prev + direction;
      if (next < 0) return defaultHeroImages.length - 1;
      return next % defaultHeroImages.length;
    });
  };

  useEffect(() => {
    const interval = setInterval(() => changeHeroIndex(1), 5200);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const slider = galleryRef.current;
    if (!slider) return;

    let accumulatedScroll = 0;
    const step = 0.5;
    let animationId;

    const smoothScroll = () => {
      if (!slider) return;
      accumulatedScroll += step;
      if (accumulatedScroll >= 1) {
        slider.scrollLeft += Math.floor(accumulatedScroll);
        accumulatedScroll -= Math.floor(accumulatedScroll);
      }
      if (slider.scrollLeft >= slider.scrollWidth - slider.clientWidth) {
        slider.scrollLeft = 0;
      }
      animationId = requestAnimationFrame(smoothScroll);
    };

    animationId = requestAnimationFrame(smoothScroll);
    return () => cancelAnimationFrame(animationId);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page, selectedMainCategory, selectedSubCategory]);

  const goTo = (target) => {
    setPage(target);
    setIsMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (target !== 'shop') {
      setSelectedMainCategory(null);
      setSelectedSubCategory(null);
    }
  };

  const handleProductClick = (product) => {
    setSelectedProduct(product);
    setProductQty(1);
    setProductTab('info');
    setPage('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategoryClick = (main, sub) => {
    setShopPage(1);

    if (main && main !== selectedMainCategory) {
      setSelectedMainCategory(main);
      setSelectedSubCategory(sub || null);
      setPage('shop');
      return;
    }

    if (main === selectedMainCategory && sub && sub !== selectedSubCategory) {
      setSelectedSubCategory(sub);
      setPage('shop');
      return;
    }

    if (main === selectedMainCategory && !sub) {
      setSelectedSubCategory(null);
      setPage('shop');
      return;
    }

    setSelectedMainCategory(main);
    setSelectedSubCategory(sub || null);
    setPage('shop');
  };

  const renderNavLinks = (isMobile = false) => (
    <>
      <button type="button" className={`nav-link ${page === 'home' ? 'active' : ''}`} onClick={() => goTo('home')}>
        Home
      </button>
      <button type="button" className={`nav-link ${page === 'shop' ? 'active' : ''}`} onClick={() => goTo('shop')}>
        Shop
      </button>
      <button type="button" className={`nav-link ${page === 'aboutus' ? 'active' : ''}`} onClick={() => goTo('aboutus')}>
        About Us
      </button>
      <button type="button" className={`nav-link ${page === 'contactus' ? 'active' : ''}`} onClick={() => goTo('contactus')}>
        Contact Us
      </button>
      {isMobile && (
        <button type="button" className="nav-link" onClick={() => setIsMenuOpen(false)} style={{ marginTop: '1rem', color: '#ff6b6b' }}>
          Close
        </button>
      )}
    </>
  );

  return (
    <div className="landing-page">
      <div className="liquid-bg">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
      </div>

      {/* Navbar */}
      <nav className="glass navbar-desktop-layout" style={{ position: 'sticky', top: 0, width: '100%', maxWidth: 'none', zIndex: 1000, padding: '0.75rem 2%', display: 'flex', justifyContent: 'flex-start', alignItems: 'center', borderRadius: '0 0 1.5rem 1.5rem', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="mobile-menu-icon" style={{ display: 'none', cursor: 'pointer' }} onClick={() => setIsMenuOpen(!isMenuOpen)}>
          {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
        </div>
        
        <Logo onClick={() => goTo('home')} className="navbar-logo" />

        <div className="nav-links" style={{ display: 'none', position: 'absolute', left: '50%', transform: 'translateX(-50%)', gap: '2.5rem' }}>
          {renderNavLinks()}
        </div>

        {/* Responsive Navbar Fix with CSS below */}
        <style dangerouslySetInnerHTML={{
          __html: `
          @media (min-width: 769px) {
            .nav-links { display: flex !important; }
            .mobile-menu-icon { display: none !important; }
            .navbar-logo { order: unset; flex: unset; text-align: unset; }
            .mobile-user-icon { display: none !important; }
            .desktop-menu-toggle { display: flex !important; }
            .navbar-right-buttons { margin-left: auto !important; }
            nav.navbar-desktop-layout { justify-content: flex-start !important; }
          }
          .nav-link { 
            background: none; 
            border: none; 
            color: var(--text-main); 
            font-size: 1.05rem; 
            font-weight: 500; 
            cursor: pointer; 
            padding-bottom: 0.3rem;
            position: relative;
            text-transform: capitalize;
            letter-spacing: 0.5px;
            transition: all 0.3s ease;
          }
          .nav-link::after {
            content: '';
            position: absolute;
            width: 100%;
            height: 12px;
            bottom: -5px;
            left: 0;
            background: radial-gradient(ellipse at center, rgba(96, 165, 250, 0.65) 0%, transparent 70%);
            opacity: 0;
            transition: opacity 0.4s ease;
            pointer-events: none;
          }
          .nav-link:hover::after, .nav-link.active::after { opacity: 1; }
          .nav-link:hover, .nav-link.active { color: var(--text-main); font-weight: 600; text-shadow: 0 0 8px rgba(255,255,255,0.3); }
          .hero-slide { 
            position: absolute; 
            inset: 0; 
            background-size: cover; 
            background-position: center;
            transform: scale(1.1);
            animation: kenburns 20s infinite alternate;
          }
          @keyframes kenburns {
            from { transform: scale(1); }
            to { transform: scale(1.1); }
          }
          .hero-overlay { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(0,0,0,0.3), rgba(0,0,0,0.6)); }
          .category-card:hover img { transform: scale(1.1); }
          .product-card { transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); cursor: pointer; }
          .product-card img { transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
          .product-card:hover img { transform: scale(1.08); }
          .product-card:hover { border-color: var(--primary); }
          .brand-carousel { display: flex; animation: slide 30s linear infinite; }
          @keyframes slide {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
          .video-card:hover .play-icon { transform: scale(1.2) translate(-40%, -40%); opacity: 1; }
          
          /* Premium Glass Button effect */
          .glass-btn-professional {
            position: relative;
            overflow: hidden;
            background: rgba(255, 255, 255, 0.05) !important;
            backdrop-filter: blur(16px) saturate(180%);
            -webkit-backdrop-filter: blur(16px) saturate(180%);
            border: 1px solid rgba(255, 255, 255, 0.2) !important;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
            transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          }
          .glass-btn-professional:hover {
            background: rgba(255, 255, 255, 0.15) !important;
            border-color: rgba(255, 255, 255, 0.4) !important;
            box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3), 0 0 15px rgba(255,255,255,0.1);
          }
          .glass-btn-professional::after {
            content: '';
            position: absolute;
            top: 0;
            left: -150%;
            width: 50%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
            transform: skewX(-25deg);
            transition: left 0.6s ease;
          }
          .glass-btn-professional:hover::after {
            left: 150%;
          }
          
          /* Liquid glass button effect */
          .liquid-btn {
            position: relative;
            overflow: hidden;
            background: rgba(37, 99, 235, 0.8) !important;
            backdrop-filter: blur(8px);
            border: 1px solid rgba(255,255,255,0.3) !important;
          }
          .liquid-btn::after {
            content: '';
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: radial-gradient(circle, rgba(96, 165, 250, 0.3) 0%, transparent 70%);
            transform: translate(-50%, -50%);
            transition: all 0.5s ease;
            pointer-events: none;
          }
          .liquid-btn:hover::after {
            transform: translate(0, 0);
          }
          
          /* ===== COMPREHENSIVE MOBILE RESPONSIVENESS ===== */
          @media (max-width: 768px) {
            /* Mobile navbar layout */
            nav.navbar-desktop-layout {
              padding: 0.4rem 3% !important;
              justify-content: space-between !important;
            }
            
            .mobile-menu-icon { display: flex !important; }
            .navbar-logo { order: 2; flex: 1; text-align: center; }
            .mobile-user-icon { display: flex !important; }
            .desktop-menu-toggle { display: none !important; }
            .navbar-right-buttons { margin-left: 0 !important; }
            .navbar-right-buttons > div:first-child { display: none !important; }
            
            /* Hero */
            .landing-page section[style*="height: 100vh"] h1 { font-size: clamp(1.8rem, 6vw, 2.5rem) !important; }
            
            /* Features grid */
            .section-padding { padding: 50px 4% !important; }
            .features-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 1rem !important; }
            .features-grid > div { padding: 1.2rem !important; }
            .features-grid h3 { font-size: 1rem !important; }
            .features-grid p { font-size: 0.8rem !important; }
            
            /* Category cards */
            .category-card { height: 200px !important; }
            
            /* Product slider cards – show 2 per view on mobile */
            .product-card { min-width: calc(50% - 0.5rem) !important; max-width: calc(50% - 0.5rem) !important; background: rgba(30,35,55,0.95) !important; border: 1px solid rgba(255,255,255,0.06) !important; }
            .product-card h4 { font-size: 0.9rem !important; }
            .product-card .card-desc { font-size: 0.75rem !important; }
            .product-card .card-img-wrap { height: 140px !important; background: rgba(255,255,255,0.06) !important; border-radius: 0.8rem !important; position: relative; }
            .product-card .card-img-wrap img { object-fit: contain !important; padding: 0.5rem !important; }
            .product-card .card-heart { display: flex !important; }
            .product-card .card-desktop-row { display: none !important; }
            .product-card .card-mobile-price { display: flex !important; }
            .product-card .card-view-btn { display: block !important; }
            .product-track { padding: 0.8rem 1rem 1.5rem 1rem !important; gap: 0.6rem !important; }
            .product-slider-title { font-size: 1.5rem !important; }
            .product-slider-header { padding: 0 1rem !important; margin-bottom: 1.5rem !important; }
            
            /* Trending shapes */
            .trending-circle { width: 110px !important; height: 110px !important; }
            
            /* Promo split sections */
            .promo-split-grid { grid-template-columns: 1fr !important; }
            .promo-grid-left { min-height: 300px !important; }
            .promo-cards-grid { grid-template-columns: 1fr !important; }
            .promo-gradient-overlay {
              background: linear-gradient(to bottom, transparent 40%, rgba(13,13,13,1)) !important;
              left: 0 !important; width: 100% !important; bottom: 0 !important; top: auto !important; height: 50% !important;
              right: auto !important;
            }
            
            /* Banner */
            .section-padding div[style*="clipPath"] { padding: 5rem 5% 5rem !important; flex-direction: column !important; text-align: center; }
            .section-padding div[style*="clipPath"] h2 { font-size: clamp(2rem, 5vw, 3rem) !important; }
            .section-padding div[style*="clipPath"] div[style*="flex: '1 1 400px'"] { height: 250px !important; }
            
            /* Reviews grid */
            .reviews-grid { grid-template-columns: 1fr !important; }
            
            /* Video grid */
            .video-grid { grid-template-columns: 1fr !important; padding: 0 4% !important; }
            .video-card { height: 400px !important; }
            
            /* Newsletter */
            .newsletter-box { padding: 2.5rem 1.5rem !important; }
            .newsletter-box h2 { font-size: 1.8rem !important; }
            
            /* Footer */
            footer.glass { padding: 3rem 4% 2rem !important; border-radius: 1.5rem 1.5rem 0 0 !important; }
            
            /* Shop page */
            .shop-grid { grid-template-columns: 1fr !important; }
            .shop-grid aside { position: relative !important; top: auto !important; }
            .product-grid { grid-template-columns: 1fr !important; }
            
            /* Product detail page */
            .product-detail-grid { grid-template-columns: 1fr !important; padding: 1.5rem !important; gap: 2rem !important; }
            .product-detail-grid > div:first-child { height: auto !important; }
            .product-detail-grid h2 { font-size: 1.8rem !important; }
            .product-detail-grid h3 { font-size: 1.6rem !important; }
            
            /* Cart page */
            .section-padding h2 { font-size: 2rem !important; }
            
            /* Trending shapes smaller on mobile */
            .section-padding div[style*="repeat(auto-fit, minmax(130px"] { gap: 1.2rem !important; }
            
            /* Hero section */
            section[style*="height: 100vh"] { height: 70vh !important; }
          }
          
          @media (max-width: 480px) {
            .section-padding { padding: 40px 3% !important; }
            .product-card { min-width: calc(50% - 0.4rem) !important; max-width: calc(50% - 0.4rem) !important; padding: 0.6rem !important; }
            .product-card .card-img-wrap { height: 120px !important; }
            .product-card h4 { font-size: 0.8rem !important; }
            .product-track { padding: 0.5rem 0.8rem 1rem 0.8rem !important; gap: 0.5rem !important; }
            .video-card { height: 350px !important; }
            .promo-grid-left { min-height: 250px !important; }
            footer .footer-grid { gap: 2rem !important; }
          }
          
          @media (min-width: 769px) and (max-width: 1024px) {
            .promo-split-grid { grid-template-columns: 1fr 1fr !important; }
            .reviews-grid { grid-template-columns: repeat(2, 1fr) !important; }
            .video-grid { grid-template-columns: repeat(2, 1fr) !important; }
          }
        `}} />

        <div className="navbar-right-buttons" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginLeft: 'auto' }}>
          <div style={{ cursor: 'pointer', position: 'relative' }} onClick={() => goTo('cart')}>
            <ShoppingCart size={24} />
            {cart.length > 0 && (
              <span style={{ position: 'absolute', top: -5, right: -10, background: 'var(--primary)', color: 'white', borderRadius: '50%', padding: '2px 6px', fontSize: '0.7rem' }}>
                {cart.reduce((a, b) => a + b.quantity, 0)}
              </span>
            )}
          </div>
          <div className="mobile-user-icon" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            <User size={26} />
          </div>
          <div className="desktop-menu-toggle" onClick={() => setIsMenuOpen(!isMenuOpen)} style={{ cursor: 'pointer' }}>
            {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="glass mobile-menu-container"
            style={{ position: 'fixed', top: '70px', left: '4%', right: '4%', padding: '2rem', zIndex: 999, borderRadius: '1rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center' }}
          >
            {renderNavLinks(true)}
            
            {/* Cart option in mobile menu */}
            <div style={{ width: '100%', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1.5rem', display: 'flex', justifyContent: 'center' }}>
              <button onClick={() => { goTo('cart'); setIsMenuOpen(false); }} style={{ background: 'rgba(96, 165, 250, 0.2)', border: '1px solid rgba(96, 165, 250, 0.5)', color: 'var(--primary)', padding: '0.75rem 1.5rem', borderRadius: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem', fontWeight: '600' }}>
                <ShoppingCart size={20} />
                Cart ({cart.reduce((a, b) => a + b.quantity, 0)})
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {page === 'home' && (
        <>
          {/* Hero Section */}
          <section style={{ height: '100vh', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 0, width: '100vw', marginLeft: 'calc(50% - 50vw)' }}>
            <AnimatePresence initial={false} mode="popLayout">
              <motion.div
                key={heroIndex}
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 1.2, ease: [0.43, 0.13, 0.23, 0.96] }}
                style={{ position: 'absolute', inset: 0 }}
              >
                <div className="hero-slide" style={{ backgroundImage: `url(${defaultHeroImages[heroIndex].url})` }}></div>
                <div className="hero-overlay"></div>

                {/* Hero nav arrows (manual gallery spotlight) */}
                <button
                  type="button"
                  onClick={() => changeHeroIndex(-1)}
                  style={{
                    position: 'absolute',
                    left: '1.5rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'rgba(0,0,0,0.35)',
                    border: 'none',
                    borderRadius: '999px',
                    padding: '0.8rem',
                    cursor: 'pointer',
                    color: 'white',
                    zIndex: 2,
                  }}
                >
                  <ArrowLeft size={22} />
                </button>
                <button
                  type="button"
                  onClick={() => changeHeroIndex(1)}
                  style={{
                    position: 'absolute',
                    right: '1.5rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'rgba(0,0,0,0.35)',
                    border: 'none',
                    borderRadius: '999px',
                    padding: '0.8rem',
                    cursor: 'pointer',
                    color: 'white',
                    zIndex: 2,
                  }}
                >
                  <ArrowRight size={22} />
                </button>
              </motion.div>
            </AnimatePresence>

            <div style={{ position: 'relative', zIndex: 1, maxWidth: '800px' }}>
              <motion.h1
                key={`text-${heroIndex}`}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.8 }}
                style={{ fontSize: 'clamp(2.5rem, 8vw, 4.5rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '1.5rem', lineHeight: 1.1 }}
              >
                {defaultHeroImages[heroIndex].text}
              </motion.h1>
              <motion.button
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="glass-btn-professional"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => goTo('shop')}
                style={{ padding: '1.2rem 2.5rem', fontWeight: 600, fontSize: '1.1rem', borderRadius: '50px', color: 'white', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                See Collection <ArrowRight size={20} style={{ marginLeft: '8px' }} />
              </motion.button>
            </div>
          </section>

          {/* Features Section */}
          <motion.section
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="section-padding" style={{ background: 'var(--bg-glass)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <div className="features-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem', textAlign: 'center', maxWidth: '1200px', margin: '0 auto' }}>
              {[
                { title: 'Free Shipping', desc: 'On all orders over ₹999', icon: '🚚' },
                { title: '14-Day Returns', desc: 'Hassle-free return policy', icon: '🔁' },
                { title: '1 Year Warranty', desc: 'On all frames and lenses', icon: '🛡️' },
                { title: 'Certified Opticians', desc: 'Expert advice available', icon: '⚕️' },
              ].map((feature, idx) => (
                <motion.div whileHover={{ y: -5 }} key={idx} className="glass" style={{ padding: '2rem', borderRadius: '1.5rem', background: 'rgba(255,255,255,0.02)' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>{feature.icon}</div>
                  <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>{feature.title}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>{feature.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.section>

          {/* Brands Section */}
          <motion.section
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="section-padding" style={{ background: 'var(--accent-light)', overflow: 'hidden' }}>
            <h2 style={{ textAlign: 'center', marginBottom: '3rem' }}>We sell trusted brands</h2>
            <div style={{ position: 'relative', width: '200%' }}>
              <div className="brand-carousel" style={{ display: 'flex', gap: '4rem', animationDuration: '20s' }}>
                {[...brands, ...brands].map((brand, idx) => (
                  <div key={idx} className="glass" style={{ minWidth: '200px', height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '1rem', fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                    {brand.name}
                  </div>
                ))}
              </div>
              <style dangerouslySetInnerHTML={{
                __html: `
            @media (max-width: 768px) {
              .brand-carousel div { min-width: 150px !important; }
            }
          `}} />
            </div>
          </motion.section>

          {/* Trending Shapes Section */}
          <motion.section
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="section-padding" style={{ background: 'var(--bg-main)' }}>
            <h2 style={{ textAlign: 'center', fontSize: '2.5rem', marginBottom: '3.5rem' }}>Trending Shapes</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '2rem', textAlign: 'center', maxWidth: '1100px', margin: '0 auto', padding: '0 1rem' }}>
              {[
                { name: "Rectangle", img: "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=400&q=80" },
                { name: "Cateye", img: "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&w=400&q=80" },
                { name: "Aviator", img: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=400&q=80" },
                { name: "Geometric", img: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=400&q=80" },
                { name: "Round", img: "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=400&q=80" },
                { name: "Clubmaster", img: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=400&q=80" }
              ].map((shape, idx) => (
                <motion.div
                  whileHover={{ scale: 1.08 }}
                  key={idx}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }}
                  onClick={() => goTo('shop')}
                >
                  <div className="trending-circle" style={{ width: '150px', height: '150px', borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '1.2rem', overflow: 'hidden', boxShadow: '0 4px 15px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <img src={shape.img} alt={shape.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <h4 style={{ fontWeight: 700, fontSize: '1.15rem', color: 'var(--text-main)' }}>{shape.name}</h4>
                </motion.div>
              ))}
            </div>
          </motion.section>

          {/* Product Categories */}
          <motion.section
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="section-padding" style={{ background: 'rgba(0,0,0,0.3)' }}>
            <h2 style={{ textAlign: 'center', fontSize: '2.5rem', marginBottom: '3rem' }}>Shop by Category</h2>
            <div className="product-category-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', width: '100vw', marginLeft: 'calc(50% - 50vw)', padding: '0 5%' }}>
              <style dangerouslySetInnerHTML={{
                __html: `
            @media (max-width: 768px) {
              .product-category-grid {
                grid-template-columns: repeat(2, 1fr) !important;
                gap: 0.6rem !important;
                padding: 0 1rem !important;
              }
              .glass.category-card {
                height: 48vw !important;
                max-height: 200px;
                border-radius: 1.5rem !important;
                padding: 4px !important;
                background: var(--bg-main) !important;
                box-shadow: none !important;
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
                border: 2.5px solid rgba(255, 255, 255, 0.15) !important;
                transition: border-color 0.3s ease, box-shadow 0.3s ease !important;
              }
              .glass.category-card:hover {
                border-color: #90caff !important;
                box-shadow: 0 0 20px rgba(144, 202, 255, 0.4) !important;
              }

              .glass.category-card .cat-inner {
                border-radius: 1.25rem !important;
                width: 100%;
                height: 100%;
                overflow: hidden !important;
                border: 1px solid rgba(255,255,255,0.05);
              }
              .glass.category-card h3 {
                font-size: 1.15rem !important;
                margin-bottom: 0 !important;
                font-weight: 700 !important;
              }
              .glass.category-card .cat-gradient {
                background: linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.5) 50%, transparent 100%) !important;
                padding: 1.5rem 0.3rem 0.6rem !important;
                display: flex !important;
                align-items: center !important;
                text-align: center !important;
              }
              .glass.category-card .cat-sub {
                display: block !important;
                font-style: italic !important;
                font-weight: 500 !important;
                color: #e0e0e0 !important;
              }
              .desktop-only-sub {
                display: none !important;
              }
            }
          `}} />
              {[
                { name: "Contacts", sub: "Clear Vision", img: "https://images.unsplash.com/photo-1473496169904-658ba7c44d8a?q=80&w=2070&auto=format&fit=crop" },
                { name: "Eyewear", sub: "Bestsellers", img: "https://images.unsplash.com/photo-1582142407894-ec85a1260a46?q=80&w=2070&auto=format&fit=crop" },
                { name: "Sunglasses", sub: "Eye + Sun", img: "https://images.unsplash.com/photo-1473496169904-658ba7c44d8a?q=80&w=2070&auto=format&fit=crop" },
                { name: "Accessories", sub: "Essentials", img: "https://images.unsplash.com/photo-1582142407894-ec85a1260a46?q=80&w=2070&auto=format&fit=crop" }
              ].map((cat, idx) => (
                <motion.div
                  key={idx}
                  whileHover={{ y: -10 }}
                  className="glass category-card"
                  style={{ position: 'relative', height: '260px', borderRadius: '1.5rem', cursor: 'pointer' }}
                  onClick={() => handleCategoryClick(cat.name)}
                >
                  <div className="cat-inner" style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', borderRadius: '1.5rem' }}>
                    <img src={cat.img} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }} alt={cat.name} />
                    <div className="cat-gradient" style={{ position: 'absolute', bottom: 0, width: '100%', padding: '1.5rem', background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)', color: 'white', display: 'flex', flexDirection: 'column' }}>
                      <h3 style={{ fontSize: '1.4rem', margin: 0 }}>{cat.name}</h3>
                      <span className="cat-sub" style={{ fontSize: '0.8rem', marginTop: '2px', display: 'none' }}>{cat.sub}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.section>

          {/* Product Sliders */}
          {[
            { title: 'Featured Products', items: featuredSliderProducts },
            { title: 'Latest Releases', items: latestSliderProducts },
          ].map(({ title, items }) => (
            <div key={title} style={{ display: 'contents' }}>
              <motion.section
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="section-padding" style={{ padding: '2.5rem 0' }}>
                <div style={{ width: '100vw', marginLeft: 'calc(50% - 50vw)', padding: 0 }}>
                  <div className="product-slider-header" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '2.5rem', padding: '0 1.5rem', width: '100%' }}>
                    <h2 className="product-slider-title" style={{ fontSize: '2.2rem' }}>{title}</h2>
                  </div>

                  <div className="product-slider" style={{ position: 'relative', overflow: 'hidden', width: '100%' }}>
                    <div
                      className="product-track"
                      style={{
                        display: 'flex',
                        gap: '1rem',
                        overflowX: 'auto',
                        padding: '1rem 2rem 2rem 2rem',
                        scrollPaddingLeft: '2rem',
                        scrollSnapType: 'x mandatory',
                        WebkitOverflowScrolling: 'touch',
                        scrollBehavior: 'smooth',
                      }}
                    >
                      {items.map((product, idx) => (
                        <motion.div
                          key={`${product.id}-${idx}`}
                          className="glass product-card"
                          onClick={() => handleProductClick(product)}
                          style={{
                            padding: '0.9rem',
                            borderRadius: '1.3rem',
                            minWidth: '200px',
                            flex: '0 0 auto',
                            scrollSnapAlign: 'start',
                          }}
                        >
                          <div className="card-img-wrap" style={{ height: '200px', borderRadius: '1rem', overflow: 'hidden', marginBottom: '0.85rem', position: 'relative' }}>
                            <img src={product.image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={product.name} />
                            <div className="card-heart" style={{ display: 'none', position: 'absolute', top: '0.5rem', right: '0.5rem', width: '30px', height: '30px', borderRadius: '50%', background: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', cursor: 'pointer', backdropFilter: 'blur(4px)', color: '#ff4d4d' }} onClick={(e) => e.stopPropagation()}>❤️</div>
                          </div>
                          <h4 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{product.name}</h4>
                          <p className="card-desc" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{product.categoryLabel || 'with Free lenses'}</p>

                          {/* Desktop price row */}
                          <div className="card-desktop-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                            <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>{product.price}</span>
                            <button className="glass" onClick={(e) => addToCart(product, e)} style={{ padding: '0.5rem 0.8rem', borderRadius: '0.8rem', background: 'var(--accent-light)', color: 'var(--primary)', fontSize: '0.8rem', fontWeight: 'bold' }}>Add</button>
                          </div>

                          {/* Mobile price row */}
                          <div className="card-mobile-price" style={{ display: 'none', flexDirection: 'column', gap: '0.3rem', marginTop: '0.8rem' }}>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem' }}>
                              <span style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-main)' }}>{product.price}</span>
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>with lenses</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)', fontSize: '0.75rem' }}>₹4999</span>
                              <span style={{ color: '#22c55e', fontSize: '0.7rem', fontWeight: 600 }}>(30% OFF)</span>
                            </div>
                          </div>

                          {/* Mobile View button */}
                          <button className="card-view-btn" onClick={(e) => { e.stopPropagation(); handleProductClick(product); }} style={{ display: 'none', width: '100%', marginTop: '0.8rem', padding: '0.55rem', borderRadius: '0.6rem', border: '1px solid rgba(255,255,255,0.15)', background: 'transparent', color: 'var(--text-main)', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', textAlign: 'center' }}>View</button>
                        </motion.div>
                      ))}
                    </div>
                    <style dangerouslySetInnerHTML={{
                      __html: `
                  .product-track::-webkit-scrollbar { display: none; }
                  .product-track { -ms-overflow-style: none; scrollbar-width: none; }
                  @media (max-width: 1024px) { .product-track { gap: 1.5rem; } }
                  @media (max-width: 768px) { .product-track { gap: 1rem; } }
              `}} />
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'center', margin: '2rem 0' }}>
                    <button type="button" onClick={() => goTo('shop')} style={{ color: 'var(--primary)', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem' }}>View All</button>
                  </div>
                </div>
              </motion.section>

              {title === 'Featured Products' && (
                <motion.section
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="section-padding" style={{ padding: '0 0 4rem 0' }}
                >
                  <div className="free-lens-banner" style={{ width: '100vw', marginLeft: 'calc(50% - 50vw)', background: 'linear-gradient(135deg, #001228 0%, #001e3d 30%, #002a55 50%, #001e3d 70%, #001228 100%)', color: 'white', position: 'relative', overflow: 'hidden', padding: '6rem 5%', display: 'flex', alignItems: 'center', justifyContent: 'center', clipPath: 'polygon(0% 0%, 10% 2.88%, 20% 5.12%, 30% 6.72%, 40% 7.68%, 50% 8%, 60% 7.68%, 70% 6.72%, 80% 5.12%, 90% 2.88%, 100% 0%, 100% 100%, 90% 97.12%, 80% 94.88%, 70% 93.28%, 60% 92.32%, 50% 92%, 40% 92.32%, 30% 93.28%, 20% 94.88%, 10% 97.12%, 0% 100%)' }}>
                    {/* Background glow effects */}
                    <div style={{ position: 'absolute', top: '-30%', left: '50%', transform: 'translateX(-50%)', width: '600px', height: '600px', background: 'radial-gradient(ellipse, rgba(30, 100, 200, 0.15) 0%, rgba(30, 100, 200, 0.05) 40%, transparent 70%)', zIndex: 0, pointerEvents: 'none' }}></div>

                    <div className="free-lens-content" style={{ zIndex: 2, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                      <h2 className="free-lens-heading" style={{ fontWeight: 900, lineHeight: 1.05, textTransform: 'uppercase', marginBottom: '0.8rem', display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
                        <span className="free-lens-top" style={{ display: 'block', color: '#ffffff', fontSize: 'clamp(2.8rem, 5.5vw, 4.5rem)', letterSpacing: '6px' }}>FREE LENS</span>
                        <span className="free-lens-bottom" style={{ display: 'block', color: '#ffffff', fontSize: 'clamp(2.8rem, 5.5vw, 4.5rem)', letterSpacing: '2px' }}>REPLACEMENT</span>
                      </h2>
                      <p className="free-lens-subtitle" style={{ fontSize: '1rem', marginBottom: '1.8rem', opacity: 0.75, fontWeight: 500, letterSpacing: '2.5px', textTransform: 'uppercase' }}>Any Frame | Any Power | Any Reason</p>
                      <button className="glass-btn-professional free-lens-btn" style={{ background: 'transparent', color: 'white', padding: '0.85rem 2.2rem', borderRadius: '4px', fontWeight: 700, fontSize: '0.95rem', border: '2px solid rgba(255,255,255,0.85)', cursor: 'pointer', marginBottom: '1.8rem', letterSpacing: '0.5px', transition: 'all 0.3s ease' }}>Find Nearby Stores</button>
                      <p className="free-lens-disclaimer" style={{ fontSize: '0.7rem', opacity: 0.45, textTransform: 'uppercase', letterSpacing: '1.5px', lineHeight: 1.4, fontWeight: 400, maxWidth: '500px' }}>₹199/- FITTING CHARGES APPLY | APPLICABLE ON PREMIUM ANTI-GLARE LENSES</p>
                    </div>

                    <style dangerouslySetInnerHTML={{
                      __html: `
                      .free-lens-banner .glass-btn-professional:hover {
                        background: rgba(255,255,255,0.15) !important;
                      }
                    `}} />
                  </div>
                </motion.section>
              )}
            </div>
          ))}

          <style dangerouslySetInnerHTML={{
            __html: `
            .promo-split-grid {
              display: grid;
              grid-template-columns: 1fr 1.2fr;
            }
            @media (max-width: 960px) {
              .promo-split-grid {
                grid-template-columns: 1fr;
              }
              .promo-gradient-overlay {
                background: linear-gradient(to bottom, transparent, rgba(13,13,13,1)) !important;
                left: 0 !important; width: 100% !important; bottom: 0 !important; top: auto !important; height: 30% !important;
              }
              .promo-grid-left {
                min-height: 400px;
              }
              .promo-cards-grid {
                grid-template-columns: 1fr !important;
              }
            }
            @media (max-width: 768px) {
              .free-lens-banner {
                padding: 2.5rem 1.2rem 2rem !important;
                align-items: center !important;
                justify-content: center !important;
                height: auto !important;
                margin-bottom: 2rem !important;
              }
              .free-lens-content {
                width: 100% !important;
                display: flex !important;
                flex-direction: column !important;
                justify-content: center !important;
                align-items: center !important;
                text-align: center !important;
              }
              .free-lens-heading {
                margin-bottom: 0.2rem !important;
              }
              .free-lens-top {
                font-size: 1.5rem !important;
                letter-spacing: 3px !important;
              }
              .free-lens-bottom {
                font-size: 1.25rem !important;
                letter-spacing: 1px !important;
              }
              .free-lens-subtitle {
                font-size: 0.6rem !important;
                margin-bottom: 0.8rem !important;
                white-space: nowrap !important;
                letter-spacing: 1px !important;
              }
              .free-lens-btn {
                padding: 0.4rem 1rem !important;
                font-size: 0.7rem !important;
                margin-bottom: 0.5rem !important;
                width: fit-content !important;
                border-width: 1.5px !important;
              }
              .free-lens-disclaimer {
                font-size: 0.45rem !important;
                line-height: 1.2 !important;
                letter-spacing: 0.3px !important;
                max-width: 100% !important;
              }

              .promo-btn {
                align-self: center !important;
              }
              .promo-title, .promo-desc {
                text-align: center !important;
              }
            }
          `}} />

          {/* Promo Section 1: Sunglasses */}
          <motion.section
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            style={{ padding: '0 5% 4rem' }}
          >
            <div className="promo-split-grid" style={{ maxWidth: '1400px', margin: '0 auto', gap: '0', background: 'rgba(255,255,255,0.03)', borderRadius: '1.5rem', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.05)', boxShadow: '0 10px 40px rgba(0,0,0,0.5)' }}>

              <div className="promo-grid-left" style={{ position: 'relative', height: '100%' }}>
                <img src="https://images.unsplash.com/photo-1511499767150-a48a237f0083?q=80&w=1200&auto=format&fit=crop" style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Sunglasses" />
                <div className="promo-gradient-overlay" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, transparent, rgba(13,13,13,1))' }}></div>
              </div>

              <div style={{ padding: '4rem 3rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: '#0d0d0d' }}>
                <h2 className="promo-title" style={{ fontSize: 'clamp(2rem, 3vw, 2.5rem)', fontWeight: 800, marginBottom: '1rem', lineHeight: 1.2, color: 'white', textAlign: 'center' }}>Sunglasses with lenses to suit your taste</h2>
                <p className="promo-desc" style={{ color: '#aaaaaa', fontSize: '1.1rem', marginBottom: '2.5rem', lineHeight: 1.6 }}>You've found your perfect frame, but you'd like different lenses? No problem! Many of our sunglasses can be fitted with custom lenses. Even without a prescription!</p>

                <button className="glass-btn-professional promo-btn" style={{ alignSelf: 'flex-start', background: '#d34a1c', color: 'white', padding: '1rem 2.5rem', borderRadius: '50px', fontWeight: 'bold', fontSize: '1rem', border: 'none', cursor: 'pointer', marginBottom: '3rem', boxShadow: '0 4px 15px rgba(211,74,28,0.3)' }} onClick={() => goTo('shop')}>Try it now</button>

                <div className="promo-cards-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                  {glassesProducts.slice(0, 2).map((product, idx) => (
                    <motion.div whileHover={{ scale: 1.03 }} key={idx} className="glass" style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '1rem', padding: '1.5rem', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.08)' }} onClick={() => handleProductClick(product)}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <div style={{ padding: '0.2rem 0.6rem', background: 'rgba(255,255,255,0.1)', display: 'inline-block', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold', color: '#e0e0e0' }}>👓 Glazable</div>
                        <div style={{ color: '#ff4d4d', fill: 'transparent', cursor: 'pointer', fontSize: '1.2rem' }}>❤️</div>
                      </div>
                      <div style={{ height: '100px', marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <img src={product.image} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} alt={product.name} />
                      </div>
                      <h4 style={{ fontSize: '1rem', fontWeight: 700, textAlign: 'center', marginBottom: '0.2rem', color: 'white' }}>{product.categoryLabel || 'Eyewear'}</h4>
                      <p style={{ fontSize: '0.8rem', color: '#aaa', textAlign: 'center', marginBottom: '1rem' }}>{product.name}</p>
                      <div style={{ textAlign: 'center', fontWeight: 'bold', color: 'white', fontSize: '1.1rem' }}>{product.price}</div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.section>

          {/* Popular Frames Section */}
          <motion.section
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="section-padding" style={{ padding: '2.5rem 0' }}>
            <div style={{ width: '100vw', marginLeft: 'calc(50% - 50vw)', padding: 0 }}>
              <div className="product-slider-header" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '2.5rem', padding: '0 1.5rem', width: '100%' }}>
                <h2 className="product-slider-title" style={{ fontSize: '2.2rem' }}>Popular Frames</h2>
              </div>

              <div className="product-slider" style={{ position: 'relative', overflow: 'hidden', width: '100%' }}>
                <div
                  className="product-track"
                  style={{
                    display: 'flex',
                    gap: '1rem',
                    overflowX: 'auto',
                    padding: '1rem 2rem 2rem 2rem',
                    scrollPaddingLeft: '2rem',
                    scrollSnapType: 'x mandatory',
                    WebkitOverflowScrolling: 'touch',
                    scrollBehavior: 'smooth',
                  }}
                >
                  {popularSliderProducts.map((product, idx) => (
                    <motion.div
                      key={`${product.id}-${idx}`}
                      className="glass product-card"
                      onClick={() => handleProductClick(product)}
                      style={{
                        padding: '0.9rem',
                        borderRadius: '1.3rem',
                        minWidth: '200px',
                        flex: '0 0 auto',
                        scrollSnapAlign: 'start',
                      }}
                    >
                      <div className="card-img-wrap" style={{ height: '200px', borderRadius: '1rem', overflow: 'hidden', marginBottom: '0.85rem', position: 'relative' }}>
                        <img src={product.image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={product.name} />
                        <div className="card-heart" style={{ display: 'none', position: 'absolute', top: '0.5rem', right: '0.5rem', width: '30px', height: '30px', borderRadius: '50%', background: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', cursor: 'pointer', backdropFilter: 'blur(4px)', color: '#ff4d4d' }} onClick={(e) => e.stopPropagation()}>❤️</div>
                      </div>
                      <h4 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{product.name}</h4>
                      <p className="card-desc" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{product.categoryLabel || 'with Free lenses'}</p>

                      {/* Desktop price row */}
                      <div className="card-desktop-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>{product.price}</span>
                        <button className="glass" onClick={(e) => addToCart(product, e)} style={{ padding: '0.5rem 0.8rem', borderRadius: '0.8rem', background: 'var(--accent-light)', color: 'var(--primary)', fontSize: '0.8rem', fontWeight: 'bold' }}>Add</button>
                      </div>

                      {/* Mobile price row */}
                      <div className="card-mobile-price" style={{ display: 'none', flexDirection: 'column', gap: '0.3rem', marginTop: '0.8rem' }}>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem' }}>
                          <span style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-main)' }}>{product.price}</span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>with lenses</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)', fontSize: '0.75rem' }}>₹4999</span>
                          <span style={{ color: '#22c55e', fontSize: '0.7rem', fontWeight: 600 }}>(30% OFF)</span>
                        </div>
                      </div>

                      {/* Mobile View button */}
                      <button className="card-view-btn" onClick={(e) => { e.stopPropagation(); handleProductClick(product); }} style={{ display: 'none', width: '100%', marginTop: '0.8rem', padding: '0.55rem', borderRadius: '0.6rem', border: '1px solid rgba(255,255,255,0.15)', background: 'transparent', color: 'var(--text-main)', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', textAlign: 'center' }}>View</button>
                    </motion.div>
                  ))}
                </div>
                <style dangerouslySetInnerHTML={{
                  __html: `
                .product-track::-webkit-scrollbar { display: none; }
                .product-track { -ms-overflow-style: none; scrollbar-width: none; }
                @media (max-width: 1024px) { .product-track { gap: 1.5rem; } }
                @media (max-width: 768px) { .product-track { gap: 1rem; } }
            `}} />
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'center', margin: '2rem 0' }}>
                <button type="button" onClick={() => goTo('shop')} style={{ color: 'var(--primary)', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem' }}>View All</button>
              </div>
            </div>
          </motion.section>

          {/* Promo Section 2: Sports Eyewear */}
          <motion.section
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
            style={{ padding: '0 5% 4rem' }}
          >
            <div className="promo-split-grid" style={{ maxWidth: '1400px', margin: '0 auto', gap: '0', background: 'rgba(255,255,255,0.03)', borderRadius: '1.5rem', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.05)', boxShadow: '0 10px 40px rgba(0,0,0,0.5)' }}>

              <div className="promo-grid-left" style={{ position: 'relative', height: '100%', background: 'linear-gradient(to bottom, #aaccff, #7baecc)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', padding: '4rem 2rem' }}>
                <div style={{ position: 'absolute', top: '2rem', left: '2rem', background: '#0a4f8f', color: 'white', padding: '1rem', borderRadius: '50%', width: '90px', height: '90px', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: '0.85rem', fontWeight: 'bold', zIndex: 4, boxShadow: '0 10px 20px rgba(0,0,0,0.3)' }}>Only til<br />15.03.</div>
                <img src="https://tse2.mm.bing.net/th/id/OIP.4rSVfjsI_WGTfPMcvQ1IMgHaE8?rs=1&pid=ImgDetMain&o=7&rm=3" style={{ width: '85%', height: 'auto', objectFit: 'contain', zIndex: 2, filter: 'drop-shadow(0 20px 20px rgba(0,0,0,0.4))' }} alt="Sports Eyewear" />
                <div style={{ zIndex: 3, textAlign: 'center', color: 'white', marginTop: '2.5rem', textShadow: '0 2px 5px rgba(0,0,0,0.3)' }}>
                  <p style={{ fontSize: '1.4rem', fontWeight: '500', marginBottom: '0.2rem', letterSpacing: '2px' }}>End of season</p>
                  <h3 style={{ fontSize: 'clamp(2.5rem, 4vw, 3.5rem)', fontWeight: 900, lineHeight: 1.1, marginBottom: '0.5rem' }}>Up to<br /><span style={{ fontSize: '1.2em' }}>50% OFF</span></h3>
                  <p style={{ letterSpacing: '2px', textTransform: 'uppercase', fontWeight: 'bold' }}>on Sports Eyewear</p>
                </div>
                <div className="promo-gradient-overlay" style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '30%', background: 'linear-gradient(to right, transparent, rgba(13,13,13,1))', zIndex: 3 }}></div>
              </div>

              <div style={{ padding: '4rem 3rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: '#0d0d0d' }}>
                <h2 className="promo-title" style={{ fontSize: 'clamp(2rem, 3vw, 2.5rem)', fontWeight: 800, marginBottom: '2.5rem', lineHeight: 1.2, color: 'white', textAlign: 'center' }}>Big discounts at the end of the season</h2>

                <button className="glass-btn-professional promo-btn" style={{ alignSelf: 'flex-start', background: '#d34a1c', color: 'white', padding: '1rem 2.5rem', borderRadius: '50px', fontWeight: 'bold', fontSize: '1rem', border: 'none', cursor: 'pointer', marginBottom: '3rem', boxShadow: '0 4px 15px rgba(211,74,28,0.3)' }} onClick={() => goTo('shop')}>Discover all sports eyewear</button>

                <div className="promo-cards-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                  {glassesProducts.slice(2, 4).map((product, idx) => (
                    <motion.div whileHover={{ scale: 1.03 }} key={idx} className="glass" style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '1rem', padding: '1.5rem', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.08)' }} onClick={() => handleProductClick(product)}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <div style={{ padding: '0.2rem 0.6rem', color: '#10b981', background: 'rgba(16,185,129,0.1)', display: 'inline-block', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold' }}>🏷️ On Sale</div>
                        <div style={{ color: '#ff4d4d', fill: 'transparent', cursor: 'pointer', fontSize: '1.2rem' }}>❤️</div>
                      </div>
                      <div style={{ height: '100px', marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <img src={product.image} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} alt={product.name} />
                      </div>
                      <h4 style={{ fontSize: '1rem', fontWeight: 700, textAlign: 'center', marginBottom: '0.2rem', color: 'white' }}>{product.categoryLabel || 'Eyewear'}</h4>
                      <p style={{ fontSize: '0.8rem', color: '#aaa', textAlign: 'center', marginBottom: '1rem' }}>{product.name}</p>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                        <div style={{ textAlign: 'center', fontWeight: 'bold', color: '#d34a1c', fontSize: '1.1rem' }}>{product.price}</div>
                        <div style={{ textDecoration: 'line-through', color: '#666', fontSize: '0.8rem' }}>₹4,999</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.section>

          {/* Gallery Spotlight Section */}
          <motion.section
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            style={{ background: 'var(--bg-main)', width: '100vw', marginLeft: 'calc(50% - 50vw)', padding: '4rem 0', overflow: 'hidden' }}>
            <h2 style={{ textAlign: 'center', marginBottom: '3rem', fontSize: '2.5rem' }}>Gallery Spotlight</h2>
            <div style={{ width: '100%' }}>
              <style dangerouslySetInnerHTML={{
                __html: `
            .video-grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 1.5rem;
              width: 100%;
              max-width: 1400px;
              margin: 0 auto;
              padding: 0 2rem;
            }
            .video-card { 
              width: 100%;
              height: 600px !important;
              transition: transform 0.4s ease;
            }
            .video-card iframe { transition: transform 0.4s ease; border: none; pointer-events: none; }
            .video-card:hover { transform: translateY(-10px); }
            @media (max-width: 1024px) { 
              .video-grid { grid-template-columns: repeat(2, 1fr); }
              .video-card { height: 500px !important; } 
            }
            @media (max-width: 768px) { 
              .video-grid { 
                display: flex;
                overflow-x: auto;
                scroll-snap-type: x mandatory;
                padding-left: 1rem;
                padding-right: 1rem;
                padding-bottom: 1rem;
                scrollbar-width: none; /* Firefox */
                -ms-overflow-style: none; /* IE and Edge */
              }
              .video-grid::-webkit-scrollbar {
                display: none;
              }
              .video-card { 
                height: 450px !important; 
                min-width: 85%;
                scroll-snap-align: center;
              } 
            }
          `}} />
              <div className="video-grid">
                {[
                  'vrKBtuBgXJc',
                  'nn7jQhVfPEs',
                  'vrKBtuBgXJc'
                ].map((id, idx) => (
                  <div key={idx} className="glass video-card" style={{ position: 'relative', borderRadius: '1.5rem', overflow: 'hidden', background: 'var(--accent-light)' }}>
                    <iframe
                      src={`https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&showinfo=0&rel=0&iv_load_policy=3&playsinline=1`}
                      allow="autoplay; encrypted-media"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.9, position: 'absolute', top: 0, left: 0 }}
                      title={`Short ${idx}`}
                    />
                    <div style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'auto' }}></div>
                  </div>
                ))}
              </div>
            </div>
          </motion.section>

          {/* Reviews */}
          <motion.section
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="section-padding">
            <h2 style={{ textAlign: 'center', fontSize: '2.5rem', marginBottom: '3rem' }}>What Our Customers Say</h2>
            <div className="reviews-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem' }}>
              <style dangerouslySetInnerHTML={{
                __html: `
             @media (max-width: 1024px) { .reviews-grid { grid-template-columns: repeat(2, 1fr) !important; } }
             @media (max-width: 768px) { 
               .reviews-grid { 
                 display: flex !important; 
                 overflow-x: auto !important; 
                 scroll-snap-type: x mandatory !important; 
                 flex-wrap: nowrap !important;
                 padding-bottom: 1rem !important;
                 scrollbar-width: none;
               } 
               .reviews-grid::-webkit-scrollbar {
                 display: none;
               }
               .reviews-grid > div {
                 flex: 0 0 calc(100% - 2rem) !important;
                 scroll-snap-align: center !important;
               }
             }
          `}} />
              {reviews.map((rev, idx) => (
                <motion.div key={idx} className="glass" style={{ padding: '2rem', borderRadius: '1.5rem' }}>
                  <div style={{ display: 'flex', gap: '0.2rem', marginBottom: '1rem', color: '#fbbf24' }}>
                    {[...Array(5)].map((_, i) => <Star key={i} size={16} fill={i < rev.stars ? "#fbbf24" : "none"} />)}
                  </div>
                  <p style={{ marginBottom: '1.5rem', fontStyle: 'italic', color: 'var(--text-main)' }}>"{rev.text}"</p>
                  <p style={{ fontWeight: 700 }}>{rev.name}</p>
                </motion.div>
              ))}
            </div>
          </motion.section>

        </>
      )}

      {page === 'shop' && (
        <section className="section-padding" style={{ background: 'rgba(0,0,0,0.3)' }}>
          <div className="shop-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 300px) 1fr', gap: '2rem' }}>
            <style dangerouslySetInnerHTML={{
              __html: `
                @media (max-width: 960px) {
                  .shop-grid { grid-template-columns: 1fr !important; }
                  .shop-grid aside { position: static !important; margin-bottom: 2rem; }
                }
              `
            }} />
            <aside style={{ position: 'sticky', top: '100px', alignSelf: 'flex-start' }}>
              <div style={{ marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>Categories</h2>
                <p style={{ color: 'var(--text-muted)' }}>Filter products by category.</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => handleCategoryClick(null)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.8rem 1rem',
                    borderRadius: '0.75rem',
                    border: '1px solid rgba(255,255,255,0.1)',
                    background: selectedMainCategory ? 'transparent' : 'rgba(255,255,255,0.1)',
                    color: 'var(--text-main)',
                    cursor: 'pointer',
                  }}
                >
                  <span>All products</span>
                  <span style={{ color: 'var(--text-muted)' }}>{filteredProducts.length}</span>
                </button>

                {categoryList.map((cat) => {
                  const isMainSelected = cat.main === selectedMainCategory;
                  return (
                    <div key={cat.main}>
                      <button
                        type="button"
                        onClick={() => handleCategoryClick(cat.main)}
                        style={{
                          width: '100%',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.75rem 1rem',
                          borderRadius: '0.75rem',
                          border: '1px solid rgba(255,255,255,0.1)',
                          background: isMainSelected ? 'rgba(37, 99, 235, 0.25)' : 'transparent',
                          color: 'var(--text-main)',
                          cursor: 'pointer',
                        }}
                      >
                        <span>{cat.main}</span>
                        <span style={{ color: 'var(--text-muted)' }}>{cat.count}</span>
                      </button>

                      {isMainSelected && cat.subs.length > 0 && (
                        <div style={{ marginTop: '0.5rem', paddingLeft: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          {cat.subs.map((sub) => (
                            <button
                              key={sub.sub}
                              type="button"
                              onClick={() => handleCategoryClick(cat.main, sub.sub)}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '0.55rem 0.9rem',
                                borderRadius: '0.75rem',
                                border: '1px solid rgba(255,255,255,0.08)',
                                background:
                                  selectedSubCategory === sub.sub && isMainSelected
                                    ? 'rgba(37, 99, 235, 0.2)'
                                    : 'transparent',
                                color: 'var(--text-main)',
                                cursor: 'pointer',
                              }}
                            >
                              <span style={{ fontSize: '0.95rem' }}>{sub.sub}</span>
                              <span style={{ color: 'var(--text-muted)' }}>{sub.count}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </aside>

            <main>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>
                    {selectedMainCategory || 'All Products'}
                  </h1>
                  <p style={{ color: 'var(--text-muted)' }}>
                    {selectedSubCategory
                      ? `Showing ${filteredProducts.length} items in ${selectedSubCategory}`
                      : `Showing ${filteredProducts.length} items`}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select
                    className="glass"
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value)}
                    style={{
                      padding: '0.75rem 1.2rem',
                      borderRadius: '1rem',
                      color: 'var(--text-main)',
                      outline: 'none',
                      cursor: 'pointer',
                      border: '1px solid rgba(255,255,255,0.1)'
                    }}
                  >
                    <option value="default" style={{ color: 'black' }}>Sort by: Default</option>
                    <option value="low-high" style={{ color: 'black' }}>Price: Low to High</option>
                    <option value="high-low" style={{ color: 'black' }}>Price: High to Low</option>
                    <option value="a-z" style={{ color: 'black' }}>Name: A to Z</option>
                    <option value="z-a" style={{ color: 'black' }}>Name: Z to A</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => goTo('home')}
                    style={{
                      padding: '0.75rem 1.2rem',
                      borderRadius: '1rem',
                      border: 'none',
                      background: 'rgba(255,255,255,0.08)',
                      color: 'var(--text-main)',
                      cursor: 'pointer',
                    }}
                  >
                    Back to Home
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem' }} className="product-grid">
                <style dangerouslySetInnerHTML={{
                  __html: `
                    @media (max-width: 1024px) { .product-grid { grid-template-columns: repeat(2, 1fr) !important; } }
                    @media (max-width: 768px) { 
                      .product-grid { 
                        grid-template-columns: repeat(2, 1fr) !important; 
                        gap: 1rem !important; 
                      } 
                      .shop-product-card {
                        background: #1c2135 !important;
                        border-radius: 12px !important;
                        padding: 0 !important;
                        border: 1px solid rgba(255,255,255,0.05) !important;
                        display: flex !important;
                        flex-direction: column;
                        overflow: hidden;
                        min-width: 0 !important;
                        max-width: none !important;
                        width: 100% !important;
                        box-sizing: border-box !important;
                      }
                      .shop-card-img-wrapper {
                        background: white;
                        margin: 10px;
                        border-radius: 8px;
                        height: 110px;
                        position: relative;
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        padding: 0.5rem;
                      }
                      .shop-card-img {
                        width: 100%;
                        height: 100%;
                        object-fit: contain;
                      }
                      .shop-heart {
                        position: absolute;
                        top: 6px;
                        right: 6px;
                        color: #ff3366;
                        background: radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 60%);
                        border-radius: 50%;
                        width: 24px;
                        height: 24px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-size: 14px;
                        box-shadow: 0 2px 5px rgba(0,0,0,0.1);
                      }
                      .shop-card-content {
                        padding: 0 10px 10px;
                        display: flex;
                        flex-direction: column;
                        flex-grow: 1;
                      }
                      .shop-card-title {
                        font-family: ui-serif, Georgia, Cambria, "Times New Roman", Times, serif;
                        font-size: 0.95rem;
                        font-weight: 700;
                        color: white;
                        margin-bottom: 0.2rem;
                        line-height: 1.2;
                        display: -webkit-box;
                        -webkit-line-clamp: 2;
                        -webkit-box-orient: vertical;
                        overflow: hidden;
                      }
                      .shop-card-subtitle {
                        font-size: 0.8rem;
                        color: #9ca3af;
                        margin-bottom: 0.8rem;
                      }
                      .shop-card-price-row {
                        display: flex;
                        align-items: baseline;
                        gap: 0.3rem;
                        margin-bottom: 0.2rem;
                      }
                      .shop-card-price {
                        font-size: 1.2rem;
                        font-weight: 800;
                        color: white;
                      }
                      .shop-card-price-suffix {
                        font-size: 0.7rem;
                        color: #9ca3af;
                      }
                      .shop-card-discount-row {
                        display: flex;
                        align-items: center;
                        gap: 0.4rem;
                        margin-bottom: 1rem;
                      }
                      .shop-card-old-price {
                        font-size: 0.8rem;
                        color: #6b7280;
                        text-decoration: line-through;
                      }
                      .shop-card-discount {
                        font-size: 0.8rem;
                        color: #10b981;
                        font-weight: 700;
                      }
                      .shop-card-view-btn {
                        margin-top: auto;
                        width: 100%;
                        padding: 0.6rem 0;
                        border-radius: 8px;
                        border: 1px solid rgba(255,255,255,0.15);
                        background: transparent;
                        color: white;
                        font-weight: 700;
                        font-size: 0.95rem;
                        cursor: pointer;
                        transition: background 0.2s;
                      }
                      .desktop-shop-content { display: none !important; }
                      .mobile-shop-content { display: flex !important; flex-direction: column; flex-grow: 1; }
                    }
                    @media (min-width: 769px) {
                      .desktop-shop-content { display: block; }
                      .mobile-shop-content { display: none !important; }
                    }
                  `
                }} />

                {pagedProducts.length === 0 ? (
                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted)' }}>
                    No products found for this category.
                  </div>
                ) : (
                  pagedProducts.map((product) => (
                    <motion.div
                      key={product.id}
                      className="glass product-card shop-product-card"
                      style={{ padding: '1rem', borderRadius: '1.5rem', cursor: 'pointer' }}
                      onClick={() => handleProductClick(product)}
                    >
                      {/* Desktop Content */}
                      <div className="desktop-shop-content">
                        <div style={{ height: '260px', borderRadius: '1rem', overflow: 'hidden', marginBottom: '1rem' }}>
                          <img
                            src={product.image}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            alt={product.name}
                          />
                        </div>
                        <h4 style={{ fontSize: '1.2rem', fontWeight: 600 }}>{product.name}</h4>
                        <p style={{ color: 'var(--text-muted)', marginBottom: '0.75rem' }}>{product.categoryLabel}</p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                          <span style={{ fontWeight: 700, fontSize: '1.2rem' }}>{product.price}</span>
                          <button
                            type="button"
                            onClick={(e) => addToCart(product, e)}
                            className="glass"
                            style={{ padding: '0.5rem 1rem', borderRadius: '0.8rem', background: 'var(--accent-light)', color: 'var(--primary)', fontWeight: 'bold' }}
                          >
                            Add to Cart
                          </button>
                        </div>
                      </div>

                      {/* Mobile Content */}
                      <div className="mobile-shop-content">
                        <div className="shop-card-img-wrapper">
                          <img src={product.image} className="shop-card-img" alt={product.name} />
                          <div className="shop-heart">❤️</div>
                        </div>
                        <div className="shop-card-content">
                          <h4 className="shop-card-title">{product.name}</h4>
                          <p className="shop-card-subtitle">{product.categoryLabel}</p>
                          <div className="shop-card-price-row">
                            <span className="shop-card-price">{product.price}</span>
                            <span className="shop-card-price-suffix">with lenses</span>
                          </div>
                          <div className="shop-card-discount-row">
                            <span className="shop-card-old-price">₹4999</span>
                            <span className="shop-card-discount">(30% OFF)</span>
                          </div>
                          <button className="shop-card-view-btn">View</button>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>

              {/* Pagination */}
              {totalShopPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '2.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setShopPage((prev) => Math.max(1, prev - 1))}
                    disabled={shopPage === 1}
                    style={{
                      padding: '0.75rem 1rem',
                      borderRadius: '999px',
                      border: '1px solid rgba(255,255,255,0.15)',
                      background: shopPage === 1 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.12)',
                      color: 'var(--text-main)',
                      cursor: shopPage === 1 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Prev
                  </button>

                  {Array.from({ length: totalShopPages }, (_, idx) => idx + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setShopPage(pageNum)}
                      style={{
                        padding: '0.7rem 0.9rem',
                        borderRadius: '999px',
                        border: pageNum === shopPage ? '1px solid var(--primary)' : '1px solid rgba(255,255,255,0.15)',
                        background: pageNum === shopPage ? 'rgba(37, 99, 235, 0.25)' : 'transparent',
                        color: 'var(--text-main)',
                        cursor: 'pointer',
                      }}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setShopPage((prev) => Math.min(totalShopPages, prev + 1))}
                    disabled={shopPage === totalShopPages}
                    style={{
                      padding: '0.75rem 1rem',
                      borderRadius: '999px',
                      border: '1px solid rgba(255,255,255,0.15)',
                      background: shopPage === totalShopPages ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.12)',
                      color: 'var(--text-main)',
                      cursor: shopPage === totalShopPages ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Next
                  </button>
                </div>
              )}
            </main>
          </div>
        </section>
      )}

      {page === 'cart' && (
        <section className="section-padding">
          <style dangerouslySetInnerHTML={{
            __html: `
              @media (max-width: 768px) {
                .cart-container {
                  grid-template-columns: 1fr !important;
                }
                .cart-header {
                  flex-direction: column;
                  align-items: flex-start;
                  gap: 1.5rem;
                }
                .continue-shopping-btn {
                  width: 100%;
                }
                .cart-item-image {
                  width: 80px !important;
                  height: 80px !important;
                }
                .cart-item {
                  flex-direction: column;
                  gap: 1rem !important;
                }
                .qty-control {
                  width: 36px !important;
                  height: 36px !important;
                  font-size: 0.9rem !important;
                }
                .qty-display {
                  min-width: 32px !important;
                  font-size: 1rem !important;
                }
                .remove-btn {
                  position: absolute;
                  top: 0.75rem;
                  right: 0.75rem;
                }
                .cart-item-wrapper {
                  position: relative;
                }
                .info-icons {
                  flex-direction: column !important;
                  gap: 0.75rem !important;
                }
                .cart-header > div > p {
                  display: none !important;
                }
              }
              @media (max-width: 480px) {
                .cart-header h2 {
                  font-size: 1.8rem !important;
                }
                .cart-item-image {
                  width: 70px !important;
                  height: 70px !important;
                }
                .qty-control {
                  width: 32px !important;
                  height: 32px !important;
                  font-size: 0.85rem !important;
                }
              }
            `
          }} />
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            {/* Header */}
            <div className="cart-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem', gap: '0' }}>
              <div>
                <h2 style={{ fontSize: 'clamp(1.8rem, 5vw, 3rem)', marginBottom: '0.5rem', background: 'linear-gradient(135deg, var(--primary), #60a5fa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Shopping Cart</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>Review and manage your items</p>
              </div>
              <button className="continue-shopping-btn" onClick={() => goTo('shop')} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)', background: 'rgba(96, 165, 250, 0.1)', padding: '0.75rem 1.5rem', borderRadius: '999px', border: '1px solid var(--primary)', fontSize: '1rem', fontWeight: 600, transition: 'all 0.3s ease', whiteSpace: 'nowrap' }} onMouseOver={(e) => { e.target.style.background = 'rgba(96, 165, 250, 0.2)'; e.target.style.transform = 'scale(1.05)'; }} onMouseOut={(e) => { e.target.style.background = 'rgba(96, 165, 250, 0.1)'; e.target.style.transform = 'scale(1)'; }}>
                <ArrowLeft size={18} /> Continue Shopping
              </button>
            </div>

            {cart.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2rem', padding: 'clamp(2rem, 5vw, 4rem) 1rem' }}>
                <div className="glass" style={{ padding: 'clamp(2rem, 5vw, 4rem) clamp(1.5rem, 5vw, 3rem)', borderRadius: '2rem', textAlign: 'center', maxWidth: '600px', background: 'rgba(96, 165, 250, 0.05)' }}>
                  <ShoppingCart size={64} style={{ margin: '0 auto 1.5rem', color: 'var(--primary)', opacity: 0.6 }} />
                  <h3 style={{ fontSize: 'clamp(1.3rem, 4vw, 1.8rem)', marginBottom: '0.5rem', color: 'var(--text-main)' }}>Your cart is empty</h3>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '1.05rem' }}>Explore our collection and find the perfect eyewear for you</p>
                  <button onClick={() => goTo('shop')} className="glass liquid-btn" style={{ padding: '0.75rem 2rem', borderRadius: '999px', background: 'linear-gradient(135deg, var(--primary), #3b82f6)', color: 'white', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer', border: 'none', transition: 'all 0.3s ease', width: '100%', maxWidth: '300px' }} onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'} onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}>
                    Browse Products
                  </button>
                </div>
                
                {/* Featured products suggestion */}
                {featuredProducts.length > 0 && (
                  <div style={{ width: '100%', marginTop: '2rem', padding: '0 1rem' }}>
                    <h3 style={{ marginBottom: '1.5rem', fontSize: 'clamp(1.2rem, 3vw, 1.5rem)', color: 'var(--text-main)' }}>Recommended For You</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(clamp(150px, 40vw, 250px), 1fr))', gap: '1.5rem' }}>
                      {featuredProducts.slice(0, 4).map(product => (
                        <div key={product.id} onClick={() => handleProductClick(product)} className="glass" style={{ padding: '1rem', borderRadius: '1.5rem', cursor: 'pointer', overflow: 'hidden', transition: 'all 0.3s ease', border: '1px solid rgba(96, 165, 250, 0.2)' }} onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.borderColor = 'var(--primary)'; }} onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'rgba(96, 165, 250, 0.2)'; }}>
                          <img src={product.image} style={{ width: '100%', height: 'clamp(150px, 40vw, 200px)', objectFit: 'cover', borderRadius: '1rem', marginBottom: '1rem' }} alt={product.name} />
                          <h4 style={{ fontSize: 'clamp(0.85rem, 2vw, 1rem)', fontWeight: 600, marginBottom: '0.5rem' }}>{product.name}</h4>
                          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '1rem' }}>{product.categoryLabel}</p>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontWeight: 700, color: 'var(--primary)', fontSize: 'clamp(0.9rem, 2vw, 1rem)' }}>{product.price}</span>
                            <button onClick={(e) => addToCart(product, e)} style={{ background: 'var(--primary)', color: 'white', padding: '0.4rem 0.8rem', borderRadius: '0.5rem', fontWeight: 600, fontSize: '0.75rem', border: 'none', cursor: 'pointer', transition: 'all 0.3s ease', flex: 1, maxWidth: '80px' }} onMouseOver={(e) => e.target.style.background = 'var(--primary-hover)'} onMouseOut={(e) => e.target.style.background = 'var(--primary)'}>Add</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="cart-container" style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '2rem', alignItems: 'start' }}>
                {/* Cart Items Section */}
                <div className="glass" style={{ padding: 'clamp(1.5rem, 3vw, 2rem)', borderRadius: '1.5rem', background: 'rgba(15, 23, 42, 0.95)' }}>
                  <h3 style={{ fontSize: 'clamp(1.1rem, 3vw, 1.3rem)', marginBottom: '1.5rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ShoppingCart size={24} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                    Items ({cart.reduce((a, b) => a + b.quantity, 0)})
                  </h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '600px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                    {cart.map((item) => {
                      const itemPrice = parseFloat(String(item.rawPrice).replace(/[^\d.-]/g, '')) || 0;
                      const itemTotal = itemPrice * item.quantity;
                      return (
                        <div key={item.id} className="cart-item-wrapper" style={{ position: 'relative' }}>
                          <div className="cart-item glass" style={{ padding: 'clamp(1rem, 3vw, 1.5rem)', borderRadius: '1rem', display: 'flex', gap: 'clamp(0.75rem, 3vw, 1.5rem)', alignItems: 'flex-start', border: '1px solid rgba(96, 165, 250, 0.15)', transition: 'all 0.3s ease', background: 'rgba(30, 41, 59, 0.8)' }}>
                            {/* Image */}
                            <img src={item.image} className="cart-item-image" style={{ width: '100px', height: '100px', objectFit: 'cover', borderRadius: '0.75rem', flexShrink: 0 }} alt={item.name} />
                            
                            {/* Details */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <h4 style={{ fontSize: 'clamp(0.95rem, 2vw, 1.05rem)', fontWeight: 600, marginBottom: '0.25rem', wordBreak: 'break-word' }}>{item.name}</h4>
                              <p style={{ color: 'var(--text-muted)', fontSize: 'clamp(0.75rem, 2vw, 0.85rem)', marginBottom: '0.75rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.categoryLabel}</p>
                              
                              {/* Quantity Control */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>Qty:</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', background: 'rgba(255,255,255,0.05)', borderRadius: '0.5rem', padding: '0.25rem', border: '1px solid rgba(96, 165, 250, 0.2)' }}>
                                  <button className="qty-control" onClick={() => setCart(prev => prev.map(p => p.id === item.id ? { ...p, quantity: Math.max(1, p.quantity - 1) } : p))} style={{ width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(96, 165, 250, 0.3)', border: 'none', borderRadius: '4px', color: 'var(--primary)', cursor: 'pointer', fontSize: '1rem', fontWeight: 'bold', transition: 'all 0.2s ease' }} onMouseOver={(e) => e.target.style.background = 'rgba(96, 165, 250, 0.5)'} onMouseOut={(e) => e.target.style.background = 'rgba(96, 165, 250, 0.3)'}>−</button>
                                  <span className="qty-display" style={{ minWidth: '24px', textAlign: 'center', fontWeight: 600 }}>{item.quantity}</span>
                                  <button className="qty-control" onClick={() => setCart(prev => prev.map(p => p.id === item.id ? { ...p, quantity: p.quantity + 1 } : p))} style={{ width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(96, 165, 250, 0.3)', border: 'none', borderRadius: '4px', color: 'var(--primary)', cursor: 'pointer', fontSize: '1rem', fontWeight: 'bold', transition: 'all 0.2s ease' }} onMouseOver={(e) => e.target.style.background = 'rgba(96, 165, 250, 0.5)'} onMouseOut={(e) => e.target.style.background = 'rgba(96, 165, 250, 0.3)'}>+</button>
                                </div>
                              </div>
                              
                              {/* Price Info */}
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                                <div style={{ fontSize: 'clamp(0.8rem, 2vw, 0.9rem)', color: 'var(--text-muted)' }}>
                                  ₹{itemPrice.toFixed(0)} <span style={{ color: 'var(--text-muted)', marginLeft: '0.25rem' }}>×</span> <span style={{ marginLeft: '0.25rem', fontWeight: 600, color: 'var(--text-main)' }}>{item.quantity}</span>
                                </div>
                                <span style={{ fontSize: 'clamp(1rem, 2vw, 1.1rem)', fontWeight: 700, color: 'var(--primary)' }}>₹{itemTotal.toFixed(0)}</span>
                              </div>
                            </div>
                            
                            {/* Remove Button */}
                            <button className="remove-btn" onClick={() => setCart(prev => prev.filter(p => p.id !== item.id))} style={{ width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '0.5rem', color: '#ef4444', cursor: 'pointer', flexShrink: 0, transition: 'all 0.2s ease', fontSize: '1.2rem' }} onMouseOver={(e) => { e.target.style.background = 'rgba(239, 68, 68, 0.3)'; e.target.style.borderColor = 'rgba(239, 68, 68, 0.5)'; }} onMouseOut={(e) => { e.target.style.background = 'rgba(239, 68, 68, 0.2)'; e.target.style.borderColor = 'rgba(239, 68, 68, 0.3)'; }}>×</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Order Summary Section */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {/* Summary Card */}
                  <div className="glass" style={{ padding: 'clamp(1.5rem, 3vw, 2rem)', borderRadius: '1.5rem', background: 'linear-gradient(135deg, rgba(96, 165, 250, 0.1), rgba(37, 99, 235, 0.1))', border: '1px solid rgba(96, 165, 250, 0.2)' }}>
                    <h3 style={{ fontSize: 'clamp(1.05rem, 3vw, 1.2rem)', marginBottom: '1.5rem', color: 'var(--text-main)' }}>Order Summary</h3>
                    
                    {(() => {
                      const subtotal = cart.reduce((sum, item) => {
                        const price = parseFloat(String(item.rawPrice).replace(/[^\d.-]/g, '')) || 0;
                        return sum + (price * item.quantity);
                      }, 0);
                      const tax = subtotal * 0.08;
                      const shipping = subtotal > 2000 ? 0 : 150;
                      const total = subtotal + tax + shipping;
                      
                      return (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', fontSize: 'clamp(0.85rem, 2vw, 0.95rem)' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
                            <span style={{ fontWeight: 600 }}>₹{subtotal.toFixed(0)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', fontSize: 'clamp(0.85rem, 2vw, 0.95rem)' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Tax (8%)</span>
                            <span style={{ fontWeight: 600 }}>₹{tax.toFixed(0)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', paddingBottom: '1.5rem', borderBottom: '1px solid rgba(96, 165, 250, 0.3)', fontSize: 'clamp(0.85rem, 2vw, 0.95rem)' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Shipping {shipping === 0 && <span style={{ color: 'var(--primary)', fontSize: '0.75rem', marginLeft: '0.5rem' }}>(FREE)</span>}</span>
                            <span style={{ fontWeight: 600 }}>₹{shipping.toFixed(0)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', fontSize: 'clamp(0.95rem, 2vw, 1.1rem)' }}>
                            <span style={{ fontWeight: 600 }}>Total</span>
                            <span style={{ fontSize: 'clamp(1.4rem, 4vw, 1.8rem)', fontWeight: 800, color: 'var(--primary)', background: 'linear-gradient(135deg, var(--primary), #3b82f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>₹{total.toFixed(0)}</span>
                          </div>
                          
                          {shipping === 0 && (
                            <div style={{ background: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.3)', borderRadius: '0.75rem', padding: '0.75rem', marginBottom: '1.5rem', fontSize: '0.8rem', color: '#22c55e', textAlign: 'center' }}>
                            ✓ Free shipping applied (Order over ₹2000)
                            </div>
                          )}
                          
                          <button className="glass liquid-btn" style={{ width: '100%', padding: 'clamp(0.75rem, 2vw, 1rem)', borderRadius: '0.75rem', background: 'linear-gradient(135deg, var(--primary), #3b82f6)', color: 'white', fontWeight: 'bold', fontSize: 'clamp(0.9rem, 2vw, 1rem)', border: 'none', cursor: 'pointer', transition: 'all 0.3s ease' }} onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'} onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}>
                            Proceed to Checkout
                          </button>
                        </>
                      );
                    })()}
                  </div>

                  {/* Info Cards */}
                  <div className="info-icons glass" style={{ padding: 'clamp(1.25rem, 3vw, 1.5rem)', borderRadius: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', background: 'rgba(30, 41, 59, 0.8)', border: '1px solid rgba(96, 165, 250, 0.15)' }}>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                      <div style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'rgba(96, 165, 250, 0.2)', color: 'var(--primary)', flexShrink: 0, fontSize: '1.2rem' }}>✓</div>
                      <div>
                        <h4 style={{ fontSize: 'clamp(0.85rem, 2vw, 0.95rem)', fontWeight: 600, marginBottom: '0.2rem' }}>Secure Checkout</h4>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>SSL encrypted payment</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                      <div style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'rgba(96, 165, 250, 0.2)', color: 'var(--primary)', flexShrink: 0, fontSize: '1.2rem' }}>🚚</div>
                      <div>
                        <h4 style={{ fontSize: 'clamp(0.85rem, 2vw, 0.95rem)', fontWeight: 600, marginBottom: '0.2rem' }}>Fast Delivery</h4>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Delhi NCR: 1-2 days</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                      <div style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'rgba(96, 165, 250, 0.2)', color: 'var(--primary)', flexShrink: 0, fontSize: '1.2rem' }}>↩</div>
                      <div>
                        <h4 style={{ fontSize: 'clamp(0.85rem, 2vw, 0.95rem)', fontWeight: 600, marginBottom: '0.2rem' }}>Easy Returns</h4>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>30-day return policy</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {page === 'aboutus' && (
        <section className="section-padding">
          <div className="glass" style={{ maxWidth: '800px', margin: '0 auto', padding: '4rem 2rem', borderRadius: '2rem' }}>
            <h2 style={{ fontSize: '3rem', marginBottom: '1rem', color: 'var(--primary)' }}>About Us</h2>
            <p style={{ fontSize: '1.2rem', color: 'var(--text-main)', marginBottom: '2rem', lineHeight: 1.8 }}>
              At ChasmaGallery, we believe that perfect vision should not come at the cost of perfect style. Founded with a vision to revolutionize the eyewear industry in India, we bring you the finest collection of frames, sunglasses, and contact lenses.
            </p>
            <p style={{ fontSize: '1.2rem', color: 'var(--text-muted)', lineHeight: 1.8 }}>
              Our mission is to provide affordable, high-quality eye care products without compromising on design. Every piece we offer is a blend of comfort, durability, and contemporary fashion. See the world clearly, and look great doing it.
            </p>
          </div>
        </section>
      )}

      {page === 'contactus' && (
        <section className="section-padding">
          <div className="glass" style={{ maxWidth: '800px', margin: '0 auto', padding: '4rem 2rem', borderRadius: '2rem' }}>
            <h2 style={{ fontSize: '3rem', marginBottom: '2rem', color: 'var(--primary)' }}>Contact Us</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <input type="text" placeholder="Your Name" className="glass" style={{ padding: '1rem', borderRadius: '1rem', border: '1px solid rgba(255,255,255,0.2)', color: 'var(--text-main)' }} />
              <input type="email" placeholder="Your Email" className="glass" style={{ padding: '1rem', borderRadius: '1rem', border: '1px solid rgba(255,255,255,0.2)', color: 'var(--text-main)' }} />
              <textarea placeholder="Your Message" className="glass" style={{ padding: '1rem', borderRadius: '1rem', border: '1px solid rgba(255,255,255,0.2)', minHeight: '150px', color: 'var(--text-main)' }}></textarea>
              <button className="glass liquid-btn" style={{ padding: '1rem', borderRadius: '1rem', background: 'var(--primary)', color: 'white', fontWeight: 'bold', fontSize: '1.1rem' }}>Send Message</button>
            </div>
          </div>
        </section>
      )}

      {page === 'product' && selectedProduct && (
        <section className="section-padding">
          <div className="glass product-detail-grid" style={{ maxWidth: '1100px', margin: '0 auto', padding: '3rem', borderRadius: '2rem', display: 'flex', flexWrap: 'wrap', gap: '3rem' }}>

            {/* Top Section - Image & Quick Details */}
            <div style={{ flex: '1 1 500px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ borderRadius: '1.5rem', overflow: 'hidden', padding: '1rem', background: 'rgba(255,255,255,0.05)' }}>
                <img src={selectedProduct.image} style={{ width: '100%', height: 'auto', objectFit: 'contain' }} alt={selectedProduct.name} />
              </div>
              <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>↻ Click & drag image to rotate (360° View Demo)</p>
            </div>

            <div style={{ flex: '1 1 400px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' }}>
              <h2 style={{ fontSize: '2.5rem', marginBottom: '0.2rem', textTransform: 'uppercase', letterSpacing: '1px' }}>{selectedProduct.brand || 'CHASMAGALLERY'}</h2>
              <h3 style={{ fontSize: '1.4rem', color: 'var(--text-muted)', marginBottom: '1rem', fontWeight: 400 }}>{selectedProduct.name}</h3>

              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', gap: '0.2rem', color: '#fbbf24' }}>
                  {[...Array(5)].map((_, i) => <Star key={i} size={16} fill={i < 4 ? "#fbbf24" : "none"} />)}
                </div>
                <span className="nav-link" style={{ marginLeft: '1rem', cursor: 'pointer', fontSize: '0.9rem', color: 'var(--primary)', borderBottom: '1px solid var(--primary)' }} onClick={() => setProductTab('reviews')}>Write a Review</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '2rem' }}>
                <h3 style={{ fontSize: '2.2rem', fontWeight: 800 }}>{selectedProduct.price}</h3>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', letterSpacing: '0.5px' }}>WITH LENSES ?</span>
              </div>

              <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <label style={{ color: 'var(--text-muted)' }}>Color :</label>
                <select className="glass" style={{ padding: '0.5rem 1rem', borderRadius: '0.5rem', color: 'var(--text-main)', border: '1px solid rgba(255,255,255,0.2)', outline: 'none', background: 'var(--bg-glass)' }}>
                  <option style={{ color: 'black' }}>Shiny Turquoise</option>
                  <option style={{ color: 'black' }}>Matte Black</option>
                  <option style={{ color: 'black' }}>Tortoise Shell</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', marginBottom: '2.5rem', color: 'var(--text-muted)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', cursor: 'pointer', color: 'var(--primary)' }}>
                  <span style={{ display: 'grid', placeItems: 'center', width: '20px', height: '20px', background: 'var(--primary)', color: 'white', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold' }}>✓</span> Prescription Lenses
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', cursor: 'pointer' }}>
                  <span style={{ display: 'grid', placeItems: 'center', width: '20px', height: '20px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', fontSize: '12px' }}></span> Fashion - No RX
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', cursor: 'pointer' }}>
                  <span style={{ display: 'grid', placeItems: 'center', width: '20px', height: '20px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', fontSize: '12px' }}></span> Frame Only
                </label>
              </div>

              <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', paddingTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                  <label style={{ color: 'var(--text-muted)' }}>Qty:</label>
                  <select className="glass" value={productQty} onChange={(e) => setProductQty(Number(e.target.value))} style={{ padding: '0.6rem 1rem', borderRadius: '0.5rem', color: 'var(--text-main)', border: '1px solid rgba(255,255,255,0.2)', outline: 'none', background: 'var(--bg-glass)' }}>
                    {[1, 2, 3, 4, 5].map(n => <option key={n} value={n} style={{ color: 'black' }}>{n}</option>)}
                  </select>
                </div>
                <button className="glass liquid-btn" onClick={() => addToCart(selectedProduct, null, productQty)} style={{ flex: 1, padding: '1.2rem', borderRadius: '8px', background: '#34d399', color: 'black', fontWeight: 800, fontSize: '1.1rem', letterSpacing: '1px', border: 'none' }}>
                  ADD TO CART
                </button>
              </div>
            </div>

            {/* Bottom Section - Tabs & Details */}
            <div style={{ width: '100%', marginTop: '1.5rem' }}>
              <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.2)', marginBottom: '2rem' }}>
                {['info', 'lens', 'reviews'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setProductTab(tab)}
                    style={{
                      flex: 1,
                      padding: '1.2rem',
                      background: 'none',
                      border: 'none',
                      color: productTab === tab ? 'var(--primary)' : 'var(--text-muted)',
                      borderBottom: productTab === tab ? '2px solid var(--primary)' : '2px solid transparent',
                      fontWeight: productTab === tab ? 700 : 500,
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    {tab === 'info' ? 'Product Info' : tab === 'lens' ? 'Lens Options' : 'Product Reviews'}
                  </button>
                ))}
              </div>

              <div style={{ minHeight: '300px' }}>
                {productTab === 'info' && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '4rem' }}>
                    <div style={{ color: 'var(--text-muted)', lineHeight: 1.8 }}>
                      <h3 style={{ fontSize: '1.5rem', color: 'var(--text-main)', marginBottom: '1rem', textTransform: 'uppercase' }}>{selectedProduct.brand || 'CHASMAGALLERY'} - {selectedProduct.name}</h3>
                      <p style={{ marginBottom: '1.5rem' }}>
                        {selectedProduct.description || "Find your inner animal spirit and be the professor of the forest. Channel your owl spirit and be the goddess of wisdom with these elegantly crafted frames."}
                      </p>
                      <ul style={{ paddingLeft: '1.5rem', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--primary)' }}>
                        <li><span style={{ color: 'var(--text-muted)' }}>Rectangle acetate frame</span></li>
                        <li><span style={{ color: 'var(--text-muted)' }}>Spring hinges</span></li>
                        <li><span style={{ color: 'var(--text-muted)' }}>Premium logo on temples</span></li>
                        <li><span style={{ color: 'var(--text-muted)' }}>Branded case and cleaning cloth included</span></li>
                      </ul>
                      <p>
                        These designer frames create new trends by representing the unusual. Utilizing different prints and premium materials to channel a youthful spirit and elevate everyday vision.
                      </p>
                    </div>

                    <div>
                      <h4 style={{ fontSize: '1.1rem', color: 'var(--text-main)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>MEASUREMENTS <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', cursor: 'help' }}>?</span></h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: '2.5rem' }}>
                        <p>Lens width: 54 mm | Lens height: 30 mm</p>
                        <p>Bridge width: 17 mm</p>
                        <p>Temple width: 140 mm</p>
                      </div>

                      <h4 style={{ fontSize: '1.1rem', color: 'var(--text-main)', marginBottom: '1rem' }}>HAVE A FRAME THAT FITS?</h4>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                        All frames are marked with the eye width, bridge width, and temple length in millimeters. Locate the measurements & find a frame with the same or similar measurements.
                      </p>
                      <button className="glass" style={{ padding: '0.8rem 1.5rem', background: '#2d3748', border: 'none', color: 'white', fontSize: '0.85rem', letterSpacing: '1px', fontWeight: 600 }}>VIEW DIAGRAM</button>
                    </div>
                  </div>
                )}

                {productTab === 'lens' && (
                  <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem 0' }}>
                    <h3 style={{ fontSize: '1.5rem', color: 'var(--text-main)', marginBottom: '1rem' }}>Custom Lens Configuration</h3>
                    <p>Select your preferred lens type, coatings, and prescription details after clicking "Add to Cart".</p>
                  </div>
                )}

                {productTab === 'reviews' && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                    <div className="glass" style={{ padding: '2rem', borderRadius: '1rem' }}>
                      <div style={{ display: 'flex', gap: '0.2rem', marginBottom: '1rem', color: '#fbbf24' }}>
                        {[...Array(5)].map((_, i) => <Star key={i} size={16} fill="#fbbf24" />)}
                      </div>
                      <h4 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>Exceeded Expectations!</h4>
                      <p style={{ fontStyle: 'italic', marginBottom: '1rem', fontSize: '0.95rem', color: 'var(--text-muted)' }}>"Absolutely love this! The fit is perfect and it feels super premium. Def worth the price. The turquoise color really pops in the sunlight."</p>
                      <p style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-main)' }}>- Jamie L. <span style={{ color: 'var(--primary)', fontWeight: 'normal', fontSize: '0.8rem', marginLeft: '0.5rem' }}>Verified Buyer</span></p>
                    </div>
                    <div className="glass" style={{ padding: '2rem', borderRadius: '1rem' }}>
                      <div style={{ display: 'flex', gap: '0.2rem', marginBottom: '1rem', color: '#fbbf24' }}>
                        {[...Array(5)].map((_, i) => <Star key={i} size={16} fill={i < 4 ? "#fbbf24" : "none"} />)}
                      </div>
                      <h4 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>Great, but slightly tight</h4>
                      <p style={{ fontStyle: 'italic', marginBottom: '1rem', fontSize: '0.95rem', color: 'var(--text-muted)' }}>"Fast shipping and nice quality. Slightly tighter behind the ears than expected but very stylish. Would definitely buy from ChasmaGallery again."</p>
                      <p style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-main)' }}>- Alex R. <span style={{ color: 'var(--primary)', fontWeight: 'normal', fontSize: '0.8rem', marginLeft: '0.5rem' }}>Verified Buyer</span></p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {relatedProducts && relatedProducts.length > 0 && (
              <div style={{ width: '100%', marginTop: '1rem', paddingTop: '3rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <style dangerouslySetInnerHTML={{
                  __html: `
                    @media (max-width: 768px) {
                      .related-products-grid {
                        display: flex !important;
                        overflow-x: auto !important;
                        scroll-snap-type: x mandatory !important;
                        flex-wrap: nowrap !important;
                        gap: 1rem !important;
                        padding-bottom: 1rem !important;
                        scrollbar-width: none;
                      }
                      .related-products-grid::-webkit-scrollbar {
                        display: none;
                      }
                      .related-product-card {
                        flex: 0 0 calc(50% - 0.5rem) !important;
                        scroll-snap-align: start !important;
                        min-width: 160px;
                        background: #1c2135 !important;
                        border-radius: 12px !important;
                        padding: 0 !important;
                        border: 1px solid rgba(255,255,255,0.05) !important;
                        display: flex !important;
                        flex-direction: column;
                        overflow: hidden;
                      }
                      .related-card-img-wrapper {
                        background: white;
                        margin: 10px;
                        border-radius: 8px;
                        height: 110px;
                        position: relative;
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        padding: 0.5rem;
                      }
                      .related-card-img {
                        width: 100%;
                        height: 100%;
                        object-fit: contain;
                      }
                      .related-heart {
                        position: absolute;
                        top: 6px;
                        right: 6px;
                        color: #ff3366;
                        background: radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 60%);
                        border-radius: 50%;
                        width: 24px;
                        height: 24px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-size: 14px;
                        box-shadow: 0 2px 5px rgba(0,0,0,0.1);
                      }
                      .related-card-content {
                        padding: 0 10px 10px;
                        display: flex;
                        flex-direction: column;
                        flex-grow: 1;
                      }
                      .related-card-title {
                        font-family: ui-serif, Georgia, Cambria, "Times New Roman", Times, serif;
                        font-size: 0.95rem;
                        font-weight: 700;
                        color: white;
                        margin-bottom: 0.2rem;
                        line-height: 1.2;
                        display: -webkit-box;
                        -webkit-line-clamp: 2;
                        -webkit-box-orient: vertical;
                        overflow: hidden;
                      }
                      .related-card-subtitle {
                        font-size: 0.8rem;
                        color: #9ca3af;
                        margin-bottom: 0.8rem;
                      }
                      .related-card-price-row {
                        display: flex;
                        align-items: baseline;
                        gap: 0.3rem;
                        margin-bottom: 0.2rem;
                      }
                      .related-card-price {
                        font-size: 1.2rem;
                        font-weight: 800;
                        color: white;
                      }
                      .related-card-price-suffix {
                        font-size: 0.7rem;
                        color: #9ca3af;
                      }
                      .related-card-discount-row {
                        display: flex;
                        align-items: center;
                        gap: 0.4rem;
                        margin-bottom: 1rem;
                      }
                      .related-card-old-price {
                        font-size: 0.8rem;
                        color: #6b7280;
                        text-decoration: line-through;
                      }
                      .related-card-discount {
                        font-size: 0.8rem;
                        color: #10b981;
                        font-weight: 700;
                      }
                      .related-card-view-btn {
                        margin-top: auto;
                        width: 100%;
                        padding: 0.6rem 0;
                        border-radius: 8px;
                        border: 1px solid rgba(255,255,255,0.15);
                        background: transparent;
                        color: white;
                        font-weight: 700;
                        font-size: 0.95rem;
                        cursor: pointer;
                        transition: background 0.2s;
                      }
                      .desktop-related-content { display: none !important; }
                      .mobile-related-content { display: flex !important; flex-direction: column; flex-grow: 1; }
                    }
                    @media (min-width: 769px) {
                      .desktop-related-content { display: block; }
                      .mobile-related-content { display: none !important; }
                    }
                  `
                }} />
                <h3 style={{ fontSize: '1.8rem', marginBottom: '2rem' }}>You Might Also Like</h3>
                <div className="related-products-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1.5rem' }}>
                  {relatedProducts.map(product => (
                    <motion.div
                      key={product.id}
                      className="glass product-card related-product-card"
                      onClick={() => handleProductClick(product)}
                      style={{ padding: '1rem', borderRadius: '1rem', cursor: 'pointer' }}
                    >
                      {/* Desktop Content */}
                      <div className="desktop-related-content">
                        <div style={{ height: '180px', borderRadius: '0.8rem', overflow: 'hidden', marginBottom: '1rem' }}>
                          <img src={product.image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={product.name} />
                        </div>
                        <h4 style={{ fontSize: '1rem', fontWeight: 600 }}>{product.name}</h4>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.75rem' }}>{product.categoryLabel}</p>
                        <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>{product.price}</span>
                      </div>

                      {/* Mobile Content */}
                      <div className="mobile-related-content">
                        <div className="related-card-img-wrapper">
                          <img src={product.image} className="related-card-img" alt={product.name} />
                          <div className="related-heart">❤️</div>
                        </div>
                        <div className="related-card-content">
                          <h4 className="related-card-title">{product.name}</h4>
                          <p className="related-card-subtitle">{product.categoryLabel}</p>
                          <div className="related-card-price-row">
                            <span className="related-card-price">{product.price}</span>
                            <span className="related-card-price-suffix">with lenses</span>
                          </div>
                          <div className="related-card-discount-row">
                            <span className="related-card-old-price">₹4999</span>
                            <span className="related-card-discount">(30% OFF)</span>
                          </div>
                          <button className="related-card-view-btn">View</button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="section-padding" style={{ display: 'flex', justifyContent: 'center' }}>
        <div className="glass newsletter-box" style={{ maxWidth: '900px', width: '100%', padding: '4rem 2rem', borderRadius: '2rem', textAlign: 'center', background: 'linear-gradient(135deg, var(--bg-main), var(--accent-light))' }}>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Stay Clear, Stay Stylish</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2.5rem' }}>Subscribe to our newsletter for exclusive offers and vision tips.</p>
          <div style={{ display: 'flex', gap: '1rem', maxWidth: '500px', margin: '0 auto', flexWrap: 'wrap', justifyContent: 'center' }}>
            <input type="email" placeholder="Enter your email" className="glass" style={{ flex: 1, padding: '1rem 1.5rem', borderRadius: '1rem', minWidth: '200px', color: 'var(--text-main)' }} />
            <button style={{ padding: '1rem 2rem', background: 'var(--primary)', color: 'white', borderRadius: '1rem', fontWeight: 600, border: 'none', cursor: 'pointer', fontSize: '1rem' }}>Subscribe</button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="glass" style={{ padding: '4rem 2% 2rem', borderTopLeftRadius: '3rem', borderTopRightRadius: '3rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '3rem', marginBottom: '4rem' }}>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '1.5rem' }}>ChasmaGallery</div>
            <p style={{ color: 'var(--text-muted)' }}>Quality eyewear for the modern vision. Perfect clarity, perfect style.</p>
          </div>
          <div>
            <h4 style={{ marginBottom: '1.5rem' }}>Shop</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', color: 'var(--text-muted)' }}>
              <a href="#">Eyewear</a>
              <a href="#">Sunglasses</a>
              <a href="#">Contact Lenses</a>
              <a href="#">Accessories</a>
            </div>
          </div>
          <div>
            <h4 style={{ marginBottom: '1.5rem' }}>Company</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', color: 'var(--text-muted)' }}>
              <a href="#">About Us</a>
              <a href="#">Contact Us</a>
              <a href="#">Careers</a>
              <a href="#">Store Locator</a>
            </div>
          </div>
          <div>
            <h4 style={{ marginBottom: '1.5rem' }}>Contact Info</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', color: 'var(--text-muted)' }}>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}><MapPin size={18} /> 123 Vision St, Clear City</div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}><Phone size={18} /> +1 (555) 000-0000</div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}><Mail size={18} /> hello@chasmagallery.com</div>
            </div>
          </div>
        </div>
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          <p>© 2026 ChasmaGallery. All rights reserved.</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', marginTop: '1rem' }}>
            <Instagram size={20} />
            <Facebook size={20} />
            <Twitter size={20} />
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
