'use client';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ShoppingBag, Plus, Minus, CheckCircle2 } from 'lucide-react';

const money = (v) =>
  new Intl.NumberFormat('es-SV', { style: 'currency', currency: 'USD' }).format(
    Number(v || 0)
  );

const safeImageSrc = (url) => {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (trimmed.startsWith('/') || /^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
};

export default function StoreFront() {
  const search = useSearchParams();
  const [category, setCategory] = useState(search.get('categoria') || 'BARBER');
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setCategory(search.get('categoria') || 'BARBER');
  }, [search]);

  useEffect(() => {
    fetch(`/api/products?category=${category}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .catch(() => setProducts([]));
  }, [category]);

  const selected = useMemo(
    () => products.filter((p) => cart[p.id] > 0),
    [products, cart]
  );
  const total = selected.reduce(
    (sum, p) => sum + Number(p.price) * cart[p.id],
    0
  );

  async function checkout() {
    setLoading(true);
    setMessage('');
    try {
      const r = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: selected.map((p) => ({
            productId: p.id,
            quantity: cart[p.id],
          })),
        }),
      });
      const d = await r.json();
      if (r.status === 401) {
        location.href = '/login';
        return;
      }
      if (!r.ok) throw new Error(d.error || 'No se pudo crear el pedido.');
      const pay = await fetch('/api/payments/wompi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: d.order.id }),
      });
      const pd = await pay.json();
      if (!pay.ok) throw new Error(pd.error || 'No se pudo iniciar el pago.');
      location.href = pd.checkoutUrl;
    } catch (e) {
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container section store-layout">
      <div className="section-heading">
        <div>
          <span className="eyebrow">BARBADOS SHOP</span>
          <h1>Compra con estilo.</h1>
          <p className="muted">
            Productos profesionales y artículos seleccionados para tu día a día.
          </p>
        </div>
      </div>

      <div className="store-tabs">
        <button
          className={category === 'BARBER' ? 'active' : ''}
          onClick={() => setCategory('BARBER')}
        >
          Cuidado barber
        </button>
        <button
          className={category === 'FASHION' ? 'active' : ''}
          onClick={() => setCategory('FASHION')}
        >
          Camisas, relojes y perfumes
        </button>
      </div>

      <div className="store-grid">
        <div className="product-grid">
          {products.length ? (
            products.map((p) => {
              const imgSrc = safeImageSrc(p.imageUrl);
              return (
                <article className="product-card" key={p.id}>
                  <div className="product-photo">
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={p.name}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/logo-1.jpeg';
                        }}
                      />
                    ) : (
                      <ShoppingBag size={34} />
                    )}
                  </div>
                  <div className="product-info">
                    <span className="pill-label">
                      {p.category === 'BARBER'
                        ? 'BARBER SHOP'
                        : 'MODA & ACCESORIOS'}
                    </span>
                    <h3>{p.name}</h3>
                    <p>{p.description}</p>
                    <div className="row-between">
                      <strong>{money(p.price)}</strong>
                      <div className="quantity-control">
                        <button
                          onClick={() =>
                            setCart((c) => ({
                              ...c,
                              [p.id]: Math.max(0, (c[p.id] || 0) - 1),
                            }))
                          }
                        >
                          <Minus size={14} />
                        </button>
                        <b>{cart[p.id] || 0}</b>
                        <button
                          disabled={p.stock <= 0}
                          onClick={() =>
                            setCart((c) => ({
                              ...c,
                              [p.id]: Math.min(p.stock, (c[p.id] || 0) + 1),
                            }))
                          }
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                    <small className="muted">
                      {p.stock > 0 ? `${p.stock} disponibles` : 'Agotado'}
                    </small>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="empty-state">
              Aún no hay productos publicados en esta categoría.
            </div>
          )}
        </div>

        <aside className="cart-card">
          <div className="row-between">
            <h3>Tu carrito</h3>
            <ShoppingBag />
          </div>
          {selected.length ? (
            selected.map((p) => (
              <div className="cart-line" key={p.id}>
                <span>
                  {p.name} × {cart[p.id]}
                </span>
                <b>{money(p.price * cart[p.id])}</b>
              </div>
            ))
          ) : (
            <p className="muted">Añade productos para ver tu compra.</p>
          )}
          <div className="cart-total">
            <span>Total</span>
            <strong>{money(total)}</strong>
          </div>
          {message && <p className="form-error">{message}</p>}
          <button
            className="btn btn-primary btn-full"
            disabled={!selected.length || loading}
            onClick={checkout}
          >
            {loading ? 'Preparando pago…' : 'Continuar al pago seguro'}
          </button>
          <small className="muted">
            El pago se completa en la plataforma segura de Wompi.
          </small>
        </aside>
      </div>
    </div>
  );
}