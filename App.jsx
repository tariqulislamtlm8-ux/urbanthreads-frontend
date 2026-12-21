import { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80';

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSize, setSelectedSize] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState(null);

  const showNotice = (text, type = 'success') => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/products`);
      const data = await res.json();
      setProducts(data);
      setLoading(false);
    } catch (error) {
      console.error('Backend connection error:', error);
      setLoading(false);
    }
  };

  const verifyStripePayment = async (sessionId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/confirm-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });
      const result = await res.json();
      if (res.ok) {
        showNotice(result.message, 'success');
      } else {
        showNotice(result.message || 'Payment verification failed.', 'error');
      }
      window.history.replaceState({}, document.title, window.location.pathname);
      fetchProducts();
    } catch (error) {
      console.error('Verification error:', error);
    }
  };

  useEffect(() => {
    fetchProducts();

    const query = new URLSearchParams(window.location.search);
    const paymentStatus = query.get('payment');
    const sessionId = query.get('session_id');

    if (paymentStatus === 'success' && sessionId) {
      verifyStripePayment(sessionId);
    } else if (paymentStatus === 'cancelled') {
      showNotice('Payment was cancelled.', 'error');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const openCheckoutModal = (product) => {
    setSelectedProduct(product);
    setQuantity(1);
    setCustomerName('');
    setAddress('');
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    if (!customerName.trim() || !address.trim() || quantity < 1) {
      return showNotice('Please fill in all fields properly.', 'error');
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/create-checkout-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: selectedProduct._id,
          customerName,
          address,
          quantity: Number(quantity),
          clientUrl: window.location.origin,
        }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        showNotice(data.message || 'Unable to create Stripe session.', 'error');
      }
    } catch (error) {
      showNotice('Server connection error! Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const sizes = ['All', ...new Set(products.map((p) => p.size))];

  const filteredProducts = products.filter((pant) => {
    const matchesSearch =
      pant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pant.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSize = selectedSize === 'All' || pant.size === selectedSize;
    return matchesSearch && matchesSize;
  });

  const getProductImage = (image) => {
    if (!image) return FALLBACK_IMAGE;
    if (image.startsWith('http://') || image.startsWith('https://')) return image;
    return `${API_BASE_URL}${image}`;
  };

  return (
    <div style={{ fontFamily: "'Inter', 'Segoe UI', sans-serif", background: '#f8fafc', minHeight: '100vh', color: '#0f172a' }}>
      <header style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', padding: '16px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 10, flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '22px', fontWeight: '800', letterSpacing: '-0.5px', color: '#0f172a' }}>
            URBAN<span style={{ color: '#4f46e5' }}>THREADS</span>
          </span>
          <span style={{ fontSize: '12px', background: '#eef2ff', color: '#4f46e5', padding: '3px 8px', borderRadius: '999px', fontWeight: '600' }}>
            {products.length} Styles Available
          </span>
        </div>
        <div style={{ fontSize: '14px', color: '#64748b' }}>
          Free Express Shipping on Orders Over $50
        </div>
      </header>

      {notification && (
        <div style={{
          maxWidth: '600px',
          margin: '20px auto 0',
          padding: '14px 20px',
          borderRadius: '8px',
          background: notification.type === 'success' ? '#dcfce7' : '#fee2e2',
          color: notification.type === 'success' ? '#166534' : '#991b1b',
          border: `1px solid ${notification.type === 'success' ? '#86efac' : '#fca5a5'}`,
          textAlign: 'center',
          fontWeight: '500'
        }}>
          {notification.text}
        </div>
      )}

      <section style={{ textAlign: 'center', padding: '44px 20px 20px', maxWidth: '760px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '36px', fontWeight: '800', margin: '0 0 12px', color: '#0f172a' }}>
          Modern Fits for Everyday Comfort
        </h1>
        <p style={{ fontSize: '16px', color: '#475569', margin: '0 0 28px', lineHeight: '1.6' }}>
          Explore our curated catalog of slim-fit chinos, selvedge denim, tailored trousers, and utility joggers.
        </p>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Search pants, chinos, denim..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ padding: '10px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', width: '280px', fontSize: '14px', outline: 'none' }}
          />
          <select
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            style={{ padding: '10px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', background: '#ffffff', cursor: 'pointer' }}
          >
            {sizes.map((sz) => (
              <option key={sz} value={sz}>
                {sz === 'All' ? 'All Sizes' : `Size: ${sz}`}
              </option>
            ))}
          </select>
        </div>
      </section>

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px 20px 60px' }}>
        {loading ? (
          <p style={{ textAlign: 'center', color: '#64748b', fontSize: '16px' }}>Loading collection...</p>
        ) : filteredProducts.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#64748b', fontSize: '16px' }}>No trousers match your filter.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: '24px' }}>
            {filteredProducts.map((pant) => (
              <div key={pant._id} style={{ background: '#ffffff', borderRadius: '14px', overflow: 'hidden', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)', display: 'flex', flexDirection: 'column' }}>
                <div style={{ position: 'relative', height: '220px', background: '#f1f5f9' }}>
                  <img
                    src={getProductImage(pant.image)}
                    alt={pant.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <span style={{ position: 'absolute', top: '12px', right: '12px', background: 'rgba(15, 23, 42, 0.8)', color: '#fff', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '600' }}>
                    Size: {pant.size}
                  </span>
                </div>

                <div style={{ padding: '18px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
                      <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '700', color: '#0f172a' }}>{pant.name}</h3>
                      <span style={{ fontSize: '17px', fontWeight: '800', color: '#4f46e5' }}>${pant.price}</span>
                    </div>
                    <p style={{ color: '#64748b', fontSize: '13.5px', lineHeight: '1.5', margin: '0 0 14px' }}>
                      {pant.description}
                    </p>
                  </div>

                  <div>
                    <div style={{ fontSize: '12.5px', marginBottom: '12px', color: pant.stock > 0 ? '#16a34a' : '#dc2626', fontWeight: '600' }}>
                      {pant.stock > 0 ? `● In Stock (${pant.stock} available)` : '● Out of Stock'}
                    </div>

                    <button
                      onClick={() => openCheckoutModal(pant)}
                      disabled={pant.stock === 0}
                      style={{
                        width: '100%',
                        padding: '11px',
                        background: pant.stock === 0 ? '#cbd5e1' : '#635bff',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: pant.stock === 0 ? 'not-allowed' : 'pointer',
                        fontSize: '14px',
                        fontWeight: '600',
                      }}
                    >
                      {pant.stock === 0 ? 'Out of Stock' : 'Buy Now (Stripe)'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {selectedProduct && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 50 }}>
          <div style={{ background: '#ffffff', borderRadius: '14px', maxWidth: '420px', width: '100%', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700' }}>
                Checkout with Stripe
              </h3>
              <button onClick={() => setSelectedProduct(null)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>
                ×
              </button>
            </div>

            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>
              <div style={{ fontWeight: '600' }}>{selectedProduct.name} (Size: {selectedProduct.size})</div>
              <div style={{ color: '#64748b', marginTop: '4px' }}>Unit Price: ${selectedProduct.price}</div>
            </div>

            <form onSubmit={handleCheckoutSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="John Doe"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>
                  Shipping Address
                </label>
                <input
                  type="text"
                  required
                  placeholder="123 Main St, New York, NY"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>
                  Quantity (Max: {selectedProduct.stock})
                </label>
                <input
                  type="number"
                  min="1"
                  max={selectedProduct.stock}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid #e2e8f0', marginTop: '4px', fontWeight: '700' }}>
                <span>Total Amount:</span>
                <span style={{ fontSize: '18px', color: '#4f46e5' }}>${(selectedProduct.price * Number(quantity || 1)).toFixed(2)}</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: '#635bff',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '700',
                  fontSize: '15px',
                  cursor: 'pointer'
                }}
              >
                {submitting ? 'Redirecting to Stripe...' : 'Proceed to Payment'}
              </button>
            </form>
          </div>
        </div>
      )}

      <footer style={{ textAlign: 'center', padding: '24px', borderTop: '1px solid #e2e8f0', color: '#64748b', fontSize: '13px', background: '#ffffff' }}>
        © 2026 UrbanThreads Apparel. Built with React, Node.js & Stripe.
      </footer>
    </div>
  );
}

export default App;
