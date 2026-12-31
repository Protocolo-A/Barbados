'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CalendarDays,
  CreditCard,
  DollarSign,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Scissors,
  ShoppingBag,
  Smartphone,
  Users,
  MessageCircle,
  Trash2,
  Pencil,
  X,
  TrendingUp,
  TrendingDown,
  Wallet,
  Sparkles as SparklesIcon,
  UserCog,
  Image as ImageIcon,
  Upload,
  Video,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ChatPanel from './ChatPanel';
import NotificationCenter from './NotificationCenter';
import PushManager from './PushManager';
import ProfilePanel from './ProfilePanel';

const money = (v) =>
  new Intl.NumberFormat('es-SV', { style: 'currency', currency: 'USD' }).format(
    Number(v || 0)
  );
const fmtDate = (v) =>
  new Date(v).toLocaleString('es-SV', { dateStyle: 'medium', timeStyle: 'short' });

const isVideoUrl = (url) =>
  typeof url === 'string' && /\.(mp4|webm|ogg)(\?.*)?$/i.test(url.trim());

function parseGalleryUrls(imageUrl, galleryText) {
  const raw = [
    String(imageUrl || '').trim(),
    ...String(galleryText || '')
      .split(/[\n,]+/)
      .map((u) => u.trim()),
  ].filter(Boolean);

  const unique = [];
  for (const u of raw) {
    if (!unique.includes(u)) unique.push(u);
  }
  return unique.slice(0, 12);
}

function Avatar({ person, className = 'profile-avatar' }) {
  if (person?.avatarUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={person.avatarUrl}
        alt={person.name || 'Perfil'}
        className={className}
        style={{ objectFit: 'cover' }}
      />
    );
  }
  return (
    <div className={className}>
      {(person?.name || 'U').slice(0, 1).toUpperCase()}
    </div>
  );
}

export default function PanelApp({ user }) {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(user);
  const [tab, setTab] = useState('overview');
  const [period, setPeriod] = useState('month');
  const [event, setEvent] = useState('');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [statsTick, setStatsTick] = useState(0);

  const nav =
    currentUser.role === 'ADMIN'
      ? [
          ['overview', 'Resumen', LayoutDashboard],
          ['appointments', 'Citas', CalendarDays],
          ['products', 'Productos', Package],
          ['services', 'Servicios', Scissors],
          ['media', 'Multimedia', ImageIcon],
          ['orders', 'Pedidos', ShoppingBag],
          ['users', 'Usuarios', Users],
          ['expenses', 'Egresos', Wallet],
          ['chats', 'Conversaciones', MessageCircle],
          ['devices', 'Dispositivos', Smartphone],
          ...(currentUser.isOwner
            ? [['payments', 'Pasarela de pago', CreditCard]]
            : []),
          ['events', 'Festividades', SparklesIcon],
          ['profile', 'Mi perfil', UserCog],
        ]
      : currentUser.role === 'BARBER'
        ? [
            ['appointments', 'Mis citas', CalendarDays],
            ['chats', 'Conversaciones', MessageCircle],
            ['profile', 'Mi perfil', UserCog],
          ]
        : [
            ['appointments', 'Mis citas', CalendarDays],
            ['orders', 'Mis pedidos', ShoppingBag],
            ['chats', 'Conversaciones', MessageCircle],
            ['profile', 'Mi perfil', UserCog],
          ];

  useEffect(() => {
    if (currentUser.role !== 'ADMIN' || tab !== 'overview') return;
    const controller = new AbortController();

    const fetchStats = () => {
      fetch(
        `/api/dashboard?period=${period}&event=${encodeURIComponent(event)}`,
        { signal: controller.signal }
      )
        .then(async (r) => {
          const d = await r.json().catch(() => ({}));
          if (controller.signal.aborted) return;
          if (r.ok) {
            setStats(d);
          } else {
            setNotice(d.error || 'No se pudieron cargar las estadÃ­sticas.');
          }
          setLoading(false);
        })
        .catch((err) => {
          if (err?.name === 'AbortError' || controller.signal.aborted) return;
          setNotice('No se pudieron cargar las estadÃ­sticas.');
          setLoading(false);
        });
    };

    fetchStats();
    const timer = setInterval(fetchStats, 15000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [currentUser.role, tab, period, event, statsTick]);

  async function logout() {
    setMobileMenuOpen(false);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  return (
    <div className={`dashboard-frame ${mobileMenuOpen ? 'menu-open' : ''}`}>
      {mobileMenuOpen && (
        <button
          type="button"
          className="mobile-backdrop"
          aria-label="Cerrar menÃº"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside className={`dashboard-sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <Link
          href="/"
          className="brand panel-brand"
          onClick={() => setMobileMenuOpen(false)}
        >
          <span
            className="brand-mark"
            style={{
              width: 38,
              height: 38,
              overflow: 'hidden',
              borderRadius: '999px',
              padding: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={process.env.NEXT_PUBLIC_LOGO_URL || '/logo-1.jpeg'}
              alt="Barbados Control Center"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          </span>
          <span>
            BARBADOS
            <small>CONTROL CENTER</small>
          </span>
        </Link>

        <div className="profile-mini">
          <Avatar person={currentUser} />
          <div>
            <b>{currentUser.name}</b>
            <small>
              {currentUser.role === 'ADMIN'
                ? 'Administrador'
                : currentUser.role === 'BARBER'
                  ? 'Barbero'
                  : 'Cliente'}
            </small>
          </div>
        </div>

        <nav className="panel-nav">
          {nav.map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              className={tab === id ? 'active' : ''}
              onClick={() => {
                setTab(id);
                setNotice('');
                setMobileMenuOpen(false);
              }}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <Link
            href="/"
            className="sidebar-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            Ir al inicio
          </Link>
          <button type="button" onClick={logout}>
            <LogOut size={17} /> Cerrar sesiÃ³n
          </button>
          <small>Barbados | Â· v1.0</small>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              aria-label="Abrir menÃº"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              <Menu size={18} />
            </button>
            <div>
              <span className="eyebrow">
                PANEL{' '}
                {currentUser.role === 'ADMIN'
                  ? 'ADMINISTRADOR'
                  : currentUser.role === 'BARBER'
                    ? 'BARBERO'
                    : 'CLIENTE'}
              </span>
              <h1>{nav.find((x) => x[0] === tab)?.[1] || 'Panel'}</h1>
            </div>
          </div>

          <div className="top-actions">
            <Link href="/" className="btn btn-ghost btn-sm">
              Inicio
            </Link>
            <PushManager />
            <NotificationCenter />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={logout}
              title="Cerrar sesiÃ³n"
            >
              <LogOut size={16} />
              <span className="hide-mobile">Salir</span>
            </button>
            <button
              type="button"
              className="top-user"
              onClick={() => {
                setTab('profile');
                setNotice('');
                setMobileMenuOpen(false);
              }}
              title="Ir a mi perfil"
            >
              <Avatar person={currentUser} className="profile-avatar small" />
              <b>{(currentUser.name || 'Usuario').split(' ')[0]}</b>
            </button>
          </div>
        </header>

        {notice && (
          <div className="notice-bar">
            {notice}
            <button type="button" onClick={() => setNotice('')}>
              <X size={15} />
            </button>
          </div>
        )}

        <div className="dashboard-content">
          {tab === 'overview' && currentUser.role === 'ADMIN' && (
            <Overview
              stats={stats}
              period={period}
              setPeriod={setPeriod}
              event={event}
              setEvent={setEvent}
              reload={() => {
                setLoading(true);
                setStatsTick((t) => t + 1);
              }}
              loading={loading}
            />
          )}
          {tab === 'appointments' && (
            <Appointments user={currentUser} setNotice={setNotice} />
          )}
          {tab === 'products' && currentUser.role === 'ADMIN' && (
            <Products setNotice={setNotice} />
          )}
          {tab === 'services' && currentUser.role === 'ADMIN' && (
            <Services setNotice={setNotice} />
          )}
          {tab === 'media' && currentUser.role === 'ADMIN' && (
            <MediaManager setNotice={setNotice} />
          )}
          {tab === 'orders' && currentUser.role !== 'BARBER' && (
            <Orders user={currentUser} setNotice={setNotice} />
          )}
          {tab === 'users' && currentUser.role === 'ADMIN' && (
            <UsersManager setNotice={setNotice} />
          )}
          {tab === 'expenses' && currentUser.role === 'ADMIN' && (
            <Expenses setNotice={setNotice} />
          )}
          {tab === 'chats' && <ChatPanel user={currentUser} />}
          {tab === 'devices' && currentUser.role === 'ADMIN' && (
            <Devices setNotice={setNotice} />
          )}
          {tab === 'payments' && currentUser.isOwner && (
            <PaymentSettings setNotice={setNotice} />
          )}
          {tab === 'events' && currentUser.role === 'ADMIN' && (
            <EventManager setNotice={setNotice} />
          )}
          {tab === 'profile' && (
            <ProfilePanel
              user={currentUser}
              onProfileUpdated={(updated) => {
                if (updated) {
                  setCurrentUser((prev) => ({ ...prev, ...updated }));
                }
              }}
            />
          )}
          {tab === 'overview' && currentUser.role !== 'ADMIN' && (
            <PersonalOverview user={currentUser} setTab={setTab} />
          )}
        </div>
      </main>
    </div>
  );
}

function Overview({ stats, period, setPeriod, event, setEvent, reload, loading }) {
  const m = stats?.metrics || {};
  return (
    <>
      <div className="toolbar">
        <p className="muted">
          Resultados de Barbados por perÃ­odo. Las ganancias son ventas menos costo de producto; el neto resta los egresos registrados.
        </p>
        <div className="toolbar-selects">
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="day">Hoy</option>
            <option value="week">Esta semana</option>
            <option value="month">Este mes</option>
            <option value="year">Este aÃ±o</option>
            <option value="all">HistÃ³rico</option>
          </select>
          <select value={event} onChange={(e) => setEvent(e.target.value)}>
            <option value="">Todos los eventos</option>
            {(stats?.eventNames || []).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="metric-grid">
        <Metric title="Ingresos brutos" value={money(m.gross)} icon={DollarSign} hint="Ventas pagadas" />
        <Metric title="Costo de productos" value={money(m.productCost)} icon={Package} hint="Costo de mercancÃ­a vendida" />
        <Metric title="Ganancia antes de gastos" value={money(m.profit)} icon={TrendingUp} hint="Ingresos menos costo" positive />
        <Metric title="Egresos" value={money(m.expenses)} icon={TrendingDown} hint="Gastos registrados" />
        <Metric title="Resultado neto" value={money(m.net)} icon={Wallet} hint="Ganancia menos egresos" positive={m.net >= 0} />
        <Metric title="Citas" value={m.appointments || 0} icon={CalendarDays} hint="Solicitudes del perÃ­odo" />
      </div>

      <div className="overview-grid">
        <section className="panel-card chart-card">
          <div className="row-between">
            <div>
              <h3>Ingresos por dÃ­a</h3>
              <p className="muted">ActualizaciÃ³n automÃ¡tica de pagos confirmados cada 15 segundos</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reload} disabled={loading}>
              {loading ? 'Actualizandoâ€¦' : 'Actualizar'}
            </button>
          </div>
          <div className="chart-area">
            {stats?.trend?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.trend}>
                  <defs>
                    <linearGradient id="barbadosIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#c99b5a" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#c99b5a" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9e5df" />
                  <XAxis dataKey="date" tickFormatter={(v) => v.slice(5)} tick={{ fontSize: 11, fill: '#78736c' }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => `$${v}`} tick={{ fontSize: 11, fill: '#78736c' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v) => money(v)} labelFormatter={(v) => `Fecha: ${v}`} />
                  <Area type="monotone" dataKey="total" stroke="#a87534" fill="url(#barbadosIncome)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state">AÃºn no hay ventas pagadas para este perÃ­odo.</div>
            )}
          </div>
        </section>

        <section className="panel-card quick-card">
          <h3>Actividad del negocio</h3>
          <div className="quick-stat"><span><CalendarDays /> Citas del perÃ­odo</span><b>{m.appointments || 0}</b></div>
          <div className="quick-stat"><span><ShoppingBag /> Pedidos creados</span><b>{m.orders || 0}</b></div>
          <div className="quick-stat"><span><Package /> Productos activos</span><b>{m.products || 0}</b></div>
          <div className="quick-stat"><span><Users /> Usuarios activos</span><b>{m.users || 0}</b></div>
        </section>
      </div>

      <section className="panel-card">
        <div className="row-between">
          <h3>Inventario bajo</h3>
          <span className="pill-label warning">Revisar stock</span>
        </div>
        {stats?.lowStock?.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Producto</th><th>Existencias</th></tr></thead>
              <tbody>
                {stats.lowStock.map((p) => (
                  <tr key={p.id}><td>{p.name}</td><td><b className="stock-low">{p.stock}</b></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">No hay productos con stock igual o inferior a cinco.</p>
        )}
      </section>
    </>
  );
}

function Metric({ title, value, icon: Icon, hint, positive }) {
  return (
    <div className="metric-card">
      <div className="metric-top"><span>{title}</span><i><Icon size={18} /></i></div>
      <strong className={positive === false ? 'negative' : ''}>{value}</strong>
      <small>{hint}</small>
    </div>
  );
}

function PersonalOverview({ user, setTab }) {
  return (
    <>
      <div className="welcome-card">
        <span className="eyebrow">BIENVENIDO A BARBADOS</span>
        <h2>Hola, {(user.name || 'Usuario').split(' ')[0]}.</h2>
        <p>Administra tus citas, pedidos y conversaciones desde un solo lugar.</p>
        <div className="welcome-actions">
          <button type="button" className="btn btn-primary" onClick={() => setTab('appointments')}>Ver mis citas</button>
          {user.role === 'CLIENT' && <Link href="/tienda" className="btn btn-outline">Ir a la tienda</Link>}
        </div>
      </div>
      <div className="personal-grid">
        <div className="personal-card" onClick={() => setTab('appointments')}><CalendarDays /><b>Mis citas</b><span>Consultar y gestionar reservas</span></div>
        {user.role === 'CLIENT' && <div className="personal-card" onClick={() => setTab('orders')}><ShoppingBag /><b>Mis pedidos</b><span>Revisar compras y pagos</span></div>}
        <div className="personal-card" onClick={() => setTab('chats')}><MessageCircle /><b>Mensajes</b><span>Hablar con el equipo Barbados</span></div>
        <div className="personal-card" onClick={() => setTab('profile')}><UserCog /><b>Mi perfil</b><span>Foto, telÃ©fono y datos de cuenta</span></div>
      </div>
    </>
  );
}

function Appointments({ user, setNotice }) {
  const [items, setItems] = useState([]);
  const [services, setServices] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [tick, setTick] = useState(0);
  const [form, setForm] = useState({ serviceId: '', barberId: '', date: '', time: '10:00' });

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/appointments', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || controller.signal.aborted) return;
        const next = d.appointments || [];
        setItems(next);
        setSelectedIds((prev) => prev.filter((id) => next.some((a) => a.id === id)));
      })
      .catch(() => {});

    if (user.role === 'CLIENT') {
      fetch('/api/services', { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!d || controller.signal.aborted) return;
          setServices(d.services || []);
          if (d.services?.[0]) {
            setForm((f) => (f.serviceId ? f : { ...f, serviceId: d.services[0].id }));
          }
        })
        .catch(() => {});
    }

    if (user.role === 'CLIENT' || user.role === 'ADMIN') {
      fetch('/api/barbers', { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!d || controller.signal.aborted) return;
          setBarbers(d.barbers || []);
        })
        .catch(() => {});
    }

    return () => controller.abort();
  }, [user.role, tick]);

  async function update(id, data) {
    const r = await fetch(`/api/appointments/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const d = await r.json();
    if (!r.ok) setNotice(d.error || 'No se pudo actualizar.');
    else {
      setNotice('Cita actualizada.');
      setTick((t) => t + 1);
    }
  }

  async function removeOne(id) {
    if (!window.confirm('Â¿Borrar esta cita definitivamente de la base de datos?')) return;
    const r = await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      setNotice(d.error || 'No se pudo borrar la cita.');
      return;
    }
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    setNotice('Cita eliminada.');
    setTick((t) => t + 1);
  }

  async function bulkDelete(mode) {
    const msg =
      mode === 'SELECTED'
        ? `Â¿Borrar ${selectedIds.length} cita(s) seleccionada(s) definitivamente?`
        : mode === 'CLEAN_CLOSED'
          ? 'Â¿Limpiar todas las citas canceladas y completadas?'
          : 'Â¿Borrar TODAS las citas de la base de datos?';
    if (!window.confirm(msg)) return;
    const r = await fetch('/api/appointments/bulk-delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, ids: selectedIds }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      setNotice(d.error || 'No se pudieron borrar las citas.');
      return;
    }
    setSelectedIds([]);
    setNotice(`Se eliminaron ${d.count ?? 0} cita(s).`);
    setTick((t) => t + 1);
  }

  function toggleSelect(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  const allSelected = items.length > 0 && items.every((a) => selectedIds.includes(a.id));

  async function book(e) {
    e.preventDefault();
    const startsAt = new Date(`${form.date}T${form.time}:00`).toISOString();
    const r = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, startsAt }),
    });
    const d = await r.json();
    if (!r.ok) {
      setNotice(d.error || 'No se pudo reservar.');
      return;
    }
    setNotice('Cita solicitada.');
    setTick((t) => t + 1);
  }

  return (
    <>
      <div className="section-headline">
        <div>
          <h2>{user.role === 'CLIENT' ? 'Reserva un servicio' : 'Agenda de citas'}</h2>
          <p className="muted">
            {user.role === 'BARBER'
              ? 'Gestiona las citas asignadas a tu agenda.'
              : 'Consulta los horarios y estados de las reservas.'}
          </p>
        </div>
        {user.role === 'ADMIN' && (
          <div className="actions-cell">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={!selectedIds.length}
              onClick={() => bulkDelete('SELECTED')}
            >
              Borrar seleccionadas ({selectedIds.length})
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => bulkDelete('CLEAN_CLOSED')}
            >
              Limpiar cerradas
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => bulkDelete('ALL')}
            >
              Limpiar todas
            </button>
          </div>
        )}
      </div>
      {user.role === 'CLIENT' && (
        <form className="inline-form booking-inline" onSubmit={book}>
          <select
            required
            value={form.serviceId}
            onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
          >
            <option value="">Servicio</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} Â· {money(s.price)}
              </option>
            ))}
          </select>
          <select
            value={form.barberId}
            onChange={(e) => setForm({ ...form, barberId: e.target.value })}
          >
            <option value="">Cualquier barbero</option>
            {barbers.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            min={new Date().toISOString().slice(0, 10)}
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            required
          />
          <select value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })}>
            {['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'].map(
              (t) => (
                <option key={t}>{t}</option>
              )
            )}
          </select>
          <button className="btn btn-primary">Reservar</button>
        </form>
      )}
      <div className="table-wrap panel-card">
        <table>
          <thead>
            <tr>
              {user.role === 'ADMIN' && (
                <th>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={() =>
                      setSelectedIds(allSelected ? [] : items.map((a) => a.id))
                    }
                    aria-label="Seleccionar todas"
                  />
                </th>
              )}
              <th>Servicio / cliente</th>
              <th>Fecha</th>
              <th>Barbero</th>
              <th>Estado</th>
              <th>Importe</th>
              <th>AcciÃ³n</th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => (
              <tr key={a.id}>
                {user.role === 'ADMIN' && (
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(a.id)}
                      onChange={() => toggleSelect(a.id)}
                      aria-label={`Seleccionar cita ${a.id}`}
                    />
                  </td>
                )}
                <td>
                  <b>{a.service?.name}</b>
                  <small>{a.client?.name}</small>
                </td>
                <td>{fmtDate(a.startsAt)}</td>
                <td>{a.barber?.name || 'Sin asignar'}</td>
                <td>
                  <span className={`status ${a.status.toLowerCase()}`}>{a.status}</span>
                </td>
                <td>{money(a.price)}</td>
                <td className="actions-cell">
                  {user.role === 'ADMIN' && (
                    <>
                      <select
                        defaultValue={a.status}
                        onChange={(e) => update(a.id, { status: e.target.value })}
                      >
                        <option value="PENDING">Pendiente</option>
                        <option value="CONFIRMED">Confirmada</option>
                        <option value="COMPLETED">Completada</option>
                        <option value="CANCELLED">Cancelada</option>
                      </select>
                      <select
                        aria-label="Asignar barbero"
                        value={a.barberId || ''}
                        onChange={(e) =>
                          update(a.id, { barberId: e.target.value || null })
                        }
                      >
                        <option value="">Sin asignar</option>
                        {barbers.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="icon-btn danger"
                        title="Borrar cita"
                        onClick={() => removeOne(a.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                  {user.role === 'BARBER' && (
                    <select
                      aria-label="Estado de cita"
                      defaultValue={a.status}
                      onChange={(e) => update(a.id, { status: e.target.value })}
                    >
                      <option value="PENDING">Pendiente</option>
                      <option value="CONFIRMED">Confirmada</option>
                      <option value="COMPLETED">Completada</option>
                    </select>
                  )}
                  {user.role === 'CLIENT' && a.status !== 'CANCELLED' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        disabled={a.payment?.status === 'PAID'}
                        onClick={async () => {
                          const r = await fetch('/api/payments/wompi', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ appointmentId: a.id }),
                          });
                          const d = await r.json();
                          if (r.ok) location.href = d.checkoutUrl;
                          else setNotice(d.error || 'No se pudo iniciar el pago.');
                        }}
                      >
                        {a.payment?.status === 'PAID' ? 'Pagado' : 'Pagar'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => update(a.id, { status: 'CANCELLED' })}
                      >
                        Cancelar
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <div className="empty-state">No hay citas registradas.</div>}
      </div>
    </>
  );
}

function Products({ setNotice }) {
  const [items, setItems] = useState([]);
  const [tick, setTick] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'BARBER',
    sku: '',
    price: '',
    cost: '',
    stock: '',
    imageUrl: '',
  });
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/products?category=', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || controller.signal.aborted) return;
        setItems(d.products || []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [tick]);

  async function uploadFile(file) {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'products');
      const r = await fetch('/api/admin/media', { method: 'POST', body: fd });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setNotice(d.error || `Error ${r.status} al subir la imagen.`);
        return;
      }
      setForm((f) => ({ ...f, imageUrl: d.url || '' }));
      setNotice('Imagen subida correctamente.');
    } catch {
      setNotice('Error al subir la imagen.');
    } finally {
      setUploading(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    const r = await fetch(editing ? `/api/products/${editing}` : '/api/products', {
      method: editing ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        price: Number(form.price),
        cost: Number(form.cost),
        stock: Number(form.stock),
      }),
    });
    const d = await r.json();
    if (!r.ok) {
      setNotice(d.error || 'No se pudo guardar.');
      return;
    }
    setNotice('Producto guardado.');
    setEditing(null);
    setForm({
      name: '',
      description: '',
      category: 'BARBER',
      sku: '',
      price: '',
      cost: '',
      stock: '',
      imageUrl: '',
    });
    setTick((t) => t + 1);
  }

  function edit(p) {
    setEditing(p.id);
    setForm({
      name: p.name,
      description: p.description || '',
      category: p.category,
      sku: p.sku || '',
      price: p.price,
      cost: p.cost,
      stock: p.stock,
      imageUrl: p.imageUrl || '',
    });
  }

  async function archive(id) {
    if (!window.confirm('Â¿Archivar este producto?')) return;
    const r = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    if (r.ok) {
      setNotice('Producto archivado.');
      setTick((t) => t + 1);
    }
  }

  return (
    <>
      <div className="section-headline">
        <div>
          <h2>CatÃ¡logo de productos</h2>
          <p className="muted">BarberÃ­a y moda se mantienen en categorÃ­as independientes.</p>
        </div>
      </div>
      <div className="management-layout">
        <form className="panel-card edit-form" onSubmit={save}>
          <h3>{editing ? 'Editar producto' : 'Nuevo producto'}</h3>
          <label>
            Nombre
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <label>
            DescripciÃ³n
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <label>
            CategorÃ­a
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="BARBER">Productos de barberÃ­a</option>
              <option value="FASHION">Camisas, relojes, perfumes</option>
            </select>
          </label>
          <div className="two-fields">
            <label>
              Precio ($)
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
              />
            </label>
            <label>
              Costo ($)
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: e.target.value })}
                required
              />
            </label>
          </div>
          <div className="two-fields">
            <label>
              Stock
              <input
                type="number"
                min="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                required
              />
            </label>
            <label>
              SKU
              <input
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
              />
            </label>
          </div>
          <label>
            URL de imagen (navegador o local)
            <input
              type="text"
              placeholder="https://... o /products/foto.jpg"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            />
          </label>
          <label
            className="btn btn-ghost btn-sm"
            style={{
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              width: 'fit-content',
            }}
          >
            <Upload size={14} />
            {uploading ? 'Subiendoâ€¦' : 'Subir desde dispositivo'}
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                uploadFile(f);
              }}
            />
          </label>
          {form.imageUrl && (
            <div
              style={{
                marginTop: 8,
                borderRadius: 10,
                overflow: 'hidden',
                maxHeight: 140,
                border: '1px solid #e9e5df',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={form.imageUrl}
                alt="Vista previa"
                style={{ width: '100%', height: 140, objectFit: 'cover', display: 'block' }}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/logo-1.jpeg';
                }}
              />
            </div>
          )}
          <button className="btn btn-primary btn-full">
            {editing ? 'Guardar cambios' : 'Crear producto'}
          </button>
          {editing && (
            <button
              type="button"
              className="btn btn-ghost btn-full"
              onClick={() => {
                setEditing(null);
                setForm({
                  name: '',
                  description: '',
                  category: 'BARBER',
                  sku: '',
                  price: '',
                  cost: '',
                  stock: '',
                  imageUrl: '',
                });
              }}
            >
              Cancelar ediciÃ³n
            </button>
          )}
        </form>
        <div className="table-wrap panel-card">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>CategorÃ­a</th>
                <th>Precio</th>
                <th>Costo</th>
                <th>FÃ­sico</th>
                <th>Reservado</th>
                <th>Disponible</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td>
                    <b>{p.name}</b>
                    <small>{p.sku}</small>
                  </td>
                  <td>{p.category === 'BARBER' ? 'Barber' : 'Moda'}</td>
                  <td>{money(p.price)}</td>
                  <td>{money(p.cost)}</td>
                  <td>{p.stock}</td>
                  <td>{p.reservedStock || 0}</td>
                  <td>{p.availableStock ?? p.stock}</td>
                  <td className="actions-cell">
                    <button type="button" className="icon-btn" onClick={() => edit(p)}>
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => archive(p.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!items.length && <div className="empty-state">No hay productos.</div>}
        </div>
      </div>
    </>
  );
}

function Services({ setNotice }) {
  const [items, setItems] = useState([]);
  const [tick, setTick] = useState(0);
  const [editing, setEditing] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    durationMin: '30',
    imageUrl: '',
    galleryText: '',
  });

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/services', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || controller.signal.aborted) return;
        setItems(d.services || []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [tick]);

  const previewGallery = parseGalleryUrls(form.imageUrl, form.galleryText);

  async function uploadFile(file, asCover = false) {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'services');
      const r = await fetch('/api/admin/media', { method: 'POST', body: fd });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setNotice(d.error || `Error ${r.status} al subir la imagen.`);
        return;
      }
      const url = d.url || '';
      if (!url) return;
      setForm((f) => {
        if (asCover || !f.imageUrl.trim()) {
          const prevGallery = parseGalleryUrls('', f.galleryText);
          const nextGallery = f.imageUrl.trim()
            ? [f.imageUrl.trim(), ...prevGallery.filter((x) => x !== f.imageUrl.trim())]
            : prevGallery;
          return {
            ...f,
            imageUrl: url,
            galleryText: nextGallery.join('\n'),
          };
        }
        const current = parseGalleryUrls('', f.galleryText);
        if (current.includes(url) || f.imageUrl.trim() === url) return f;
        return {
          ...f,
          galleryText: [...current, url].join('\n'),
        };
      });
      setNotice(asCover ? 'Portada subida correctamente.' : 'Foto agregada a la galerÃ­a del corte.');
    } catch {
      setNotice('Error al subir la imagen.');
    } finally {
      setUploading(false);
    }
  }

  async function uploadMultipleFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setUploading(true);
    const uploaded = [];
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folder', 'services');
        const r = await fetch('/api/admin/media', { method: 'POST', body: fd });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.url) uploaded.push(d.url);
      }
      if (!uploaded.length) {
        setNotice('No se pudieron subir las fotos de la galerÃ­a.');
        return;
      }
      setForm((f) => {
        const baseCover = f.imageUrl.trim() || uploaded[0];
        const existing = parseGalleryUrls('', f.galleryText);
        const merged = [...existing];
        for (const u of uploaded) {
          if (u !== baseCover && !merged.includes(u)) merged.push(u);
        }
        return {
          ...f,
          imageUrl: baseCover,
          galleryText: merged.join('\n'),
        };
      });
      setNotice(`Se agregaron ${uploaded.length} foto(s) a la galerÃ­a del corte.`);
    } catch {
      setNotice('Error al subir las fotos de la galerÃ­a.');
    } finally {
      setUploading(false);
    }
  }

  function setCoverFromPreview(url) {
    const all = parseGalleryUrls(form.imageUrl, form.galleryText);
    const rest = all.filter((u) => u !== url);
    setForm((f) => ({
      ...f,
      imageUrl: url,
      galleryText: rest.join('\n'),
    }));
  }

  function removeFromPreview(url) {
    const all = parseGalleryUrls(form.imageUrl, form.galleryText).filter((u) => u !== url);
    setForm((f) => ({
      ...f,
      imageUrl: all[0] || '',
      galleryText: all.slice(1).join('\n'),
    }));
  }

  async function save(e) {
    e.preventDefault();
    const galleryUrls = parseGalleryUrls(form.imageUrl, form.galleryText);
    const r = await fetch(editing ? `/api/services/${editing}` : '/api/services', {
      method: editing ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name,
        description: form.description,
        price: Number(form.price),
        durationMin: Number(form.durationMin),
        imageUrl: form.imageUrl.trim() || galleryUrls[0] || '',
        galleryUrls,
      }),
    });
    const d = await r.json();
    if (!r.ok) {
      setNotice(d.error || 'No se pudo guardar.');
      return;
    }
    setForm({
      name: '',
      description: '',
      price: '',
      durationMin: '30',
      imageUrl: '',
      galleryText: '',
    });
    setEditing(null);
    setNotice('Servicio guardado.');
    setTick((t) => t + 1);
  }

  function edit(s) {
    const gallery =
      Array.isArray(s.galleryUrls) && s.galleryUrls.length > 0
        ? s.galleryUrls
        : s.imageUrl
          ? [s.imageUrl]
          : [];
    const cover = s.imageUrl || gallery[0] || '';
    const extra = gallery.filter((u) => u !== cover);
    setEditing(s.id);
    setForm({
      name: s.name,
      description: s.description || '',
      price: s.price,
      durationMin: String(s.durationMin),
      imageUrl: cover,
      galleryText: extra.join('\n'),
    });
  }

  async function archive(id) {
    if (!window.confirm('Â¿Archivar servicio?')) return;
    await fetch(`/api/services/${id}`, { method: 'DELETE' });
    setTick((t) => t + 1);
  }

  return (
    <>
      <div className="section-headline">
        <div>
          <h2>Servicios de barberÃ­a</h2>
          <p className="muted">
            Precios, duraciÃ³n, portada y gama de fotos del corte (frente, perfil, acabado) para reservas.
          </p>
        </div>
      </div>
      <div className="management-layout">
        <form className="panel-card edit-form" onSubmit={save}>
          <h3>{editing ? 'Actualizar servicio' : 'Nuevo servicio'}</h3>
          <label>
            Nombre
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <label>
            DescripciÃ³n
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <label>
            Precio
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
          </label>
          <label>
            DuraciÃ³n (minutos)
            <input
              type="number"
              min="5"
              max="480"
              value={form.durationMin}
              onChange={(e) => setForm({ ...form, durationMin: e.target.value })}
              required
            />
          </label>
          <label>
            URL de imagen principal (opcional)
            <input
              type="text"
              placeholder="https://... o /media/corte.jpg"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            />
          </label>
          <label>
            GalerÃ­a del corte (una URL por lÃ­nea o separadas por coma)
            <textarea
              rows={3}
              placeholder={'https://.../frente.jpg\nhttps://.../perfil.jpg\nhttps://.../acabado.jpg'}
              value={form.galleryText}
              onChange={(e) => setForm({ ...form, galleryText: e.target.value })}
            />
          </label>
          <div className="actions-cell" style={{ gap: 8, flexWrap: 'wrap' }}>
            <label
              className="btn btn-ghost btn-sm"
              style={{
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                width: 'fit-content',
              }}
            >
              <Upload size={14} />
              {uploading ? 'Subiendoâ€¦' : 'Subir portada'}
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                disabled={uploading}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  uploadFile(f, true);
                }}
              />
            </label>
            <label
              className="btn btn-ghost btn-sm"
              style={{
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                width: 'fit-content',
              }}
            >
              <Upload size={14} />
              {uploading ? 'Subiendoâ€¦' : 'Agregar fotos al corte'}
              <input
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                disabled={uploading}
                onChange={(e) => {
                  const files = e.target.files;
                  uploadMultipleFiles(files);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          {previewGallery.length > 0 && (
            <div style={{ marginTop: 8 }}>
              <small className="muted" style={{ display: 'block', marginBottom: 6 }}>
                Vista previa completa ({previewGallery.length} {previewGallery.length === 1 ? 'foto' : 'fotos'}) â€” toca una para portada:
              </small>
              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  overflowX: 'auto',
                  paddingBottom: 4,
                }}
              >
                {previewGallery.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    style={{
                      position: 'relative',
                      width: 88,
                      height: 68,
                      flexShrink: 0,
                      borderRadius: 10,
                      overflow: 'hidden',
                      background: '#f4f1ea',
                      border: idx === 0 ? '2px solid #a87534' : '1px solid #e9e5df',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Vista ${idx + 1}`}
                      onClick={() => setCoverFromPreview(url)}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        display: 'block',
                        cursor: 'pointer',
                      }}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/logo-1.jpeg';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => removeFromPreview(url)}
                      aria-label={`Quitar foto ${idx + 1}`}
                      style={{
                        position: 'absolute',
                        top: 2,
                        right: 2,
                        width: 18,
                        height: 18,
                        borderRadius: '999px',
                        border: 'none',
                        background: 'rgba(0,0,0,0.65)',
                        color: '#fff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      <X size={11} />
                    </button>
                    {idx === 0 && (
                      <span
                        style={{
                          position: 'absolute',
                          bottom: 0,
                          left: 0,
                          right: 0,
                          background: 'rgba(0,0,0,0.7)',
                          color: '#fff',
                          fontSize: 10,
                          textAlign: 'center',
                          lineHeight: 1.3,
                        }}
                      >
                        Portada
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          <button className="btn btn-primary btn-full">
            {editing ? 'Guardar cambios' : 'Crear servicio'}
          </button>
          {editing && (
            <button
              type="button"
              className="btn btn-ghost btn-full"
              onClick={() => {
                setEditing(null);
                setForm({
                  name: '',
                  description: '',
                  price: '',
                  durationMin: '30',
                  imageUrl: '',
                  galleryText: '',
                });
              }}
            >
              Cancelar
            </button>
          )}
        </form>
        <div className="service-admin-list">
          {items.map((s) => {
            const gallery =
              Array.isArray(s.galleryUrls) && s.galleryUrls.length > 0
                ? s.galleryUrls
                : s.imageUrl
                  ? [s.imageUrl]
                  : [];
            const cover = gallery[0] || s.imageUrl || '';

            return (
              <div className="panel-card service-admin-item" key={s.id}>
                {cover && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={cover}
                    alt={s.name}
                    style={{
                      width: 68,
                      height: 56,
                      borderRadius: 10,
                      background: '#f4f1ea',
                      objectFit: 'contain',
                      flexShrink: 0,
                    }}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/logo-1.jpeg';
                    }}
                  />
                )}
                <div>
                  <b>{s.name}</b>
                  <p>{s.description}</p>
                  <small>
                    {s.durationMin} min
                    {gallery.length > 1 ? ` Â· ${gallery.length} vistas del corte` : ''}
                  </small>
                </div>
                <strong>{money(s.price)}</strong>
                <button type="button" className="icon-btn" onClick={() => edit(s)} title="Editar">
                  <Pencil size={16} />
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => archive(s.id)}
                  title="Archivar"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}
          {!items.length && <div className="empty-state panel-card">No hay servicios activos.</div>}
        </div>
      </div>
    </>
  );
}

const MEDIA_SLOTS = [
  {
    key: 'home_hero',
    label: 'Portada principal (Inicio)',
    hint: 'Acepta imagen (.jpg/.png/.webp) o video (.mp4/.webm).',
    acceptVideo: true,
  },
  {
    key: 'store_barber_hero',
    label: 'Banner Tienda Barber',
    hint: 'Se muestra en /tienda?categoria=BARBER.',
    acceptVideo: false,
  },
  {
    key: 'store_fashion_hero',
    label: 'Banner Tienda Moda',
    hint: 'Se muestra en /tienda?categoria=FASHION.',
    acceptVideo: false,
  },
  {
    key: 'services_hero',
    label: 'Banner Servicios',
    hint: 'Se muestra en /servicios.',
    acceptVideo: false,
  },
  {
    key: 'home_card_services',
    label: 'Tarjeta 1 Inicio · Reserva tu próximo servicio',
    hint: 'Acepta imagen (.jpg/.png/.webp) o video (.mp4/.webm).',
    acceptVideo: true,
  },
  {
    key: 'home_card_barber',
    label: 'Tarjeta 2 Inicio · Productos para tu mejor versión',
    hint: 'Acepta imagen (.jpg/.png/.webp) o video (.mp4/.webm).',
    acceptVideo: true,
  },
  {
    key: 'home_card_fashion',
    label: 'Tarjeta 3 Inicio · Detalles que hacen la diferencia',
    hint: 'Acepta imagen (.jpg/.png/.webp) o video (.mp4/.webm).',
    acceptVideo: true,
  },
  {
    key: 'home_booking_banner',
    label: 'Banner inferior Inicio · Un buen corte empieza con una cita',
    hint: 'Acepta imagen (.jpg/.png/.webp) o video (.mp4/.webm).',
    acceptVideo: true,
  },
];

function MediaManager({ setNotice }) {
  const [values, setValues] = useState({
    home_hero: '',
    store_barber_hero: '',
    store_fashion_hero: '',
    services_hero: '',
    home_card_services: '',
    home_card_barber: '',
    home_card_fashion: '',
    home_booking_banner: '',
  });
  const [busySlot, setBusySlot] = useState('');
  const [savingAll, setSavingAll] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/media', { signal: controller.signal, cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (controller.signal.aborted) return;
        if (!r.ok) {
          setNotice(d.error || `Error ${r.status} al cargar multimedia.`);
          return;
        }
        if (d?.media) {
          setValues((prev) => ({ ...prev, ...d.media }));
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [setNotice]);

  async function saveUrl(slot, silent = false) {
    const url = (values[slot] || '').trim();
    if (!url) {
      if (!silent) setNotice('Escribe una URL o ruta antes de guardar.');
      return false;
    }
    setBusySlot(slot);
    try {
      const r = await fetch('/api/admin/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slot, url }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (!silent) setNotice(d.error || `Error ${r.status} al guardar.`);
        return false;
      }
      if (d.url) {
        setValues((prev) => ({ ...prev, [slot]: d.url }));
      }
      if (!silent) setNotice('Pantalla actualizada.');
      return true;
    } catch {
      if (!silent) setNotice('Error de red al guardar el recurso.');
      return false;
    } finally {
      setBusySlot('');
    }
  }

  async function saveAll() {
    setSavingAll(true);
    const ok = [];
    const fail = [];
    for (const slot of MEDIA_SLOTS) {
      const url = (values[slot.key] || '').trim();
      if (!url) continue;
      const saved = await saveUrl(slot.key, true);
      if (saved) ok.push(slot.label);
      else fail.push(slot.label);
    }
    setSavingAll(false);
    if (!ok.length && !fail.length) {
      setNotice('No hay URLs escritas para guardar.');
      return;
    }
    setNotice(
      fail.length
        ? `Guardado: ${ok.join(', ') || 'ninguno'}. FallÃ³: ${fail.join(', ')}.`
        : `Guardado todo (${ok.join(', ')}).`
    );
  }

  async function uploadToSlot(slot, file) {
    if (!file) return;
    setBusySlot(slot);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('slot', slot);
      const r = await fetch('/api/admin/media', { method: 'POST', body: fd });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setNotice(d.error || `Error ${r.status} al subir el archivo.`);
        return;
      }
      if (d.url) {
        setValues((prev) => ({ ...prev, [slot]: `${d.url}?v=${Date.now()}` }));
      }
      setNotice('Archivo subido y aplicado.');
    } catch {
      setNotice('Error de red al subir el archivo.');
    } finally {
      setBusySlot('');
    }
  }

  return (
    <>
      <div className="section-headline">
        <div>
          <h2>Multimedia de pantallas</h2>
          <p className="muted">
            Cambia las imÃ¡genes o videos de portada desde tu dispositivo o pegando una URL directa del navegador.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={savingAll || Boolean(busySlot)}
          onClick={saveAll}
        >
          {savingAll ? 'Guardando todoâ€¦' : 'Guardar todo'}
        </button>
      </div>
      <div
        className="management-layout"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}
      >
        {MEDIA_SLOTS.map((slot) => {
          const url = values[slot.key] || '';
          const showVideo = slot.acceptVideo && isVideoUrl(url);
          const isBusy = busySlot === slot.key || savingAll;

          return (
            <div className="panel-card edit-form" key={slot.key}>
              <div className="row-between">
                <h3>{slot.label}</h3>
                {slot.acceptVideo ? <Video size={18} /> : <ImageIcon size={18} />}
              </div>
              <p className="muted">{slot.hint}</p>

              <div
                style={{
                  borderRadius: 12,
                  overflow: 'hidden',
                  height: 150,
                  background: '#161412',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {url ? (
                  showVideo ? (
                    <video
                      src={url}
                      autoPlay
                      muted
                      loop
                      playsInline
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={url}
                      alt={slot.label}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/logo-1.jpeg';
                      }}
                    />
                  )
                ) : (
                  <small style={{ color: '#9ca3af' }}>Sin recurso asignado</small>
                )}
              </div>

              <label>
                URL del navegador o ruta local
                <input
                  type="text"
                  placeholder={slot.acceptVideo ? 'https://.../video.mp4 o .jpg' : 'https://.../imagen.jpg'}
                  value={url}
                  onChange={(e) => setValues((prev) => ({ ...prev, [slot.key]: e.target.value }))}
                />
              </label>

              <div className="actions-cell" style={{ gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={isBusy}
                  onClick={() => saveUrl(slot.key)}
                >
                  {busySlot === slot.key ? 'Guardandoâ€¦' : 'Guardar URL'}
                </button>
                <label
                  className="btn btn-ghost btn-sm"
                  style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Upload size={14} />
                  Subir archivo
                  <input
                    type="file"
                    accept={slot.acceptVideo ? 'image/*,video/mp4,video/webm' : 'image/*'}
                    style={{ display: 'none' }}
                    disabled={isBusy}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      uploadToSlot(slot.key, f);
                    }}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function Orders({ user, setNotice }) {
  const [items, setItems] = useState([]);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/orders', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || controller.signal.aborted) return;
        setItems(d.orders || []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [tick]);

  async function changeStatus(id, status) {
    const r = await fetch(`/api/orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const d = await r.json();
    if (!r.ok) setNotice(d.error || 'No se pudo actualizar el pedido.');
    else {
      setNotice('Estado del pedido actualizado.');
      setTick((t) => t + 1);
    }
  }

  return (
    <>
      <div className="section-headline">
        <div>
          <h2>Pedidos y pagos</h2>
          <p className="muted">Solo los pagos confirmados por el webhook se consideran pagados.</p>
        </div>
      </div>
      <div className="table-wrap panel-card">
        <table>
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Cliente</th>
              <th>Fecha</th>
              <th>Detalle</th>
              <th>Total</th>
              <th>Pago</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {items.map((o) => (
              <tr key={o.id}>
                <td>#{o.id.slice(0, 8)}</td>
                <td>{o.user?.name}</td>
                <td>{fmtDate(o.createdAt)}</td>
                <td>
                  {o.items.map((i) => (
                    <div key={i.id}>
                      {i.quantity} Ã— {i.product?.name}
                    </div>
                  ))}
                </td>
                <td>
                  <b>{money(o.total)}</b>
                </td>
                <td>
                  <span className={`status ${o.paymentStatus.toLowerCase()}`}>
                    {o.paymentStatus}
                  </span>
                  {o.paymentStatus === 'PENDING' && user.role === 'CLIENT' && (
                    <button
                      type="button"
                      className="small-link pay-link-btn"
                      onClick={async () => {
                        const r = await fetch('/api/payments/wompi', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ orderId: o.id }),
                        });
                        const d = await r.json();
                        if (r.ok) location.href = d.checkoutUrl;
                        else setNotice(d.error || 'No se pudo iniciar el pago.');
                      }}
                    >
                      Continuar al pago
                    </button>
                  )}
                </td>
                <td>
                  {o.paymentStatus === 'PAID' ? (
                    <select
                      value={o.status}
                      onChange={(e) => changeStatus(o.id, e.target.value)}
                    >
                      <option value="PAID">Pagado</option>
                      <option value="PROCESSING">En preparaciÃ³n</option>
                      <option value="COMPLETED">Completado</option>
                    </select>
                  ) : (
                    <span className={`status ${o.status.toLowerCase()}`}>{o.status}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <div className="empty-state">TodavÃ­a no hay pedidos.</div>}
      </div>
    </>
  );
}

function UsersManager({ setNotice }) {
  const [items, setItems] = useState([]);
  const [tick, setTick] = useState(0);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'BARBER',
  });

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/users', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || controller.signal.aborted) return;
        setItems(d.users || []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [tick]);

  async function save(e) {
    e.preventDefault();
    const isEdit = Boolean(editing);
    const body = isEdit
      ? {
          name: form.name,
          phone: form.phone || null,
          role: form.role,
          ...(form.password ? { password: form.password } : {}),
        }
      : form;
    const r = await fetch(isEdit ? `/api/users/${editing}` : '/api/users', {
      method: isEdit ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      setNotice(d.error || 'No se pudo guardar el usuario.');
      return;
    }
    setForm({ name: '', email: '', password: '', phone: '', role: 'BARBER' });
    setEditing(null);
    setNotice(isEdit ? 'Usuario actualizado.' : 'Usuario creado.');
    setTick((t) => t + 1);
  }

  function edit(u) {
    setEditing(u.id);
    setForm({
      name: u.name,
      email: u.email,
      password: '',
      phone: u.phone || '',
      role: u.role,
    });
  }

  async function updateRole(id, role) {
    const r = await fetch(`/api/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      setNotice(d.error || 'No se pudo cambiar el rol.');
      setTick((t) => t + 1);
      return;
    }
    setNotice('Rol actualizado.');
    setTick((t) => t + 1);
  }

  async function toggle(id, active) {
    const r = await fetch(`/api/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !active }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      setNotice(d.error || 'No se pudo cambiar el estado.');
      return;
    }
    setNotice(!active ? 'Usuario activado.' : 'Usuario desactivado.');
    setTick((t) => t + 1);
  }

  async function removeUser(u, hard = true) {
    const msg = hard
      ? `Â¿Eliminar definitivamente a ${u.name} (${u.role})?`
      : `Â¿Desactivar a ${u.name} (${u.role})?`;
    if (!window.confirm(msg)) return;

    const qs = new URLSearchParams({ role: u.role });
    if (hard) qs.set('hard', 'true');

    const r = await fetch(`/api/users/${u.id}?${qs.toString()}`, { method: 'DELETE' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      setNotice(d.error || 'No se pudo eliminar el usuario.');
      return;
    }
    setNotice(hard ? `Usuario ${u.role} eliminado.` : `Usuario ${u.role} desactivado.`);
    setTick((t) => t + 1);
  }

  const visibleItems = items.filter((u) => roleFilter === 'ALL' || u.role === roleFilter);

  return (
    <>
      <div className="section-headline">
        <div>
          <h2>Usuarios y empleados</h2>
          <p className="muted">
            El administrador crea las cuentas internas, actualiza perfiles, filtra por rol y elimina usuarios.
          </p>
        </div>
        <div className="toolbar-selects">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filtrar usuarios por rol"
          >
            <option value="ALL">Todos los roles ({items.length})</option>
            <option value="BARBER">Barberos (BARBER)</option>
            <option value="CLIENT">Clientes (CLIENT)</option>
            <option value="ADMIN">Administradores (ADMIN)</option>
          </select>
        </div>
      </div>
      <div className="management-layout">
        <form className="panel-card edit-form" onSubmit={save}>
          <h3>{editing ? 'Editar cuenta' : 'Crear cuenta'}</h3>
          <label>
            Nombre
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <label>
            Correo
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              disabled={Boolean(editing)}
            />
          </label>
          <label>
            {editing ? 'Nueva contraseÃ±a (opcional)' : 'ContraseÃ±a temporal'}
            <input
              type="password"
              minLength="10"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required={!editing}
            />
          </label>
          <label>
            TelÃ©fono
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </label>
          <label>
            Rol
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="BARBER">Barbero</option>
              <option value="CLIENT">Cliente</option>
              <option value="ADMIN">Administrador</option>
            </select>
          </label>
          <button className="btn btn-primary btn-full">
            {editing ? 'Guardar cambios' : 'Crear usuario'}
          </button>
          {editing && (
            <button
              type="button"
              className="btn btn-ghost btn-full"
              onClick={() => {
                setEditing(null);
                setForm({ name: '', email: '', password: '', phone: '', role: 'BARBER' });
              }}
            >
              Cancelar ediciÃ³n
            </button>
          )}
        </form>
        <div className="table-wrap panel-card">
          <table>
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.map((u) => (
                <tr key={u.id}>
                  <td>
                    <b>{u.name}</b>
                    <small>{u.phone}</small>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <select
                      value={u.role}
                      onChange={(e) => updateRole(u.id, e.target.value)}
                    >
                      <option value="ADMIN">Admin</option>
                      <option value="BARBER">Barbero</option>
                      <option value="CLIENT">Cliente</option>
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`status-button ${u.active ? 'enabled' : 'disabled'}`}
                      onClick={() => toggle(u.id, u.active)}
                    >
                      {u.active ? 'Activo' : 'Desactivado'}
                    </button>
                  </td>
                  <td>
                    <div className="actions-cell">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => edit(u)}
                        title="Editar usuario"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => removeUser(u, true)}
                        title={`Eliminar ${u.role}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function Expenses({ setNotice }) {
  const [items, setItems] = useState([]);
  const [tick, setTick] = useState(0);
  const [form, setForm] = useState({
    description: '',
    category: 'OperaciÃ³n',
    amount: '',
    eventName: '',
  });

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/expenses', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || controller.signal.aborted) return;
        setItems(d.expenses || []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [tick]);

  async function save(e) {
    e.preventDefault();
    const r = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, amount: Number(form.amount) }),
    });
    const d = await r.json();
    if (!r.ok) {
      setNotice(d.error || 'No se pudo registrar.');
      return;
    }
    setForm({ description: '', category: 'OperaciÃ³n', amount: '', eventName: '' });
    setNotice('Egreso registrado.');
    setTick((t) => t + 1);
  }

  async function del(id) {
    if (!window.confirm('Â¿Eliminar este egreso?')) return;
    await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
    setTick((t) => t + 1);
  }

  return (
    <>
      <div className="section-headline">
        <div>
          <h2>Control de egresos</h2>
          <p className="muted">Registra alquiler, suministros, salarios, compras y otros gastos.</p>
        </div>
      </div>
      <div className="management-layout">
        <form className="panel-card edit-form" onSubmit={save}>
          <h3>Registrar egreso</h3>
          <label>
            DescripciÃ³n
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </label>
          <label>
            CategorÃ­a
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {[
                'OperaciÃ³n',
                'Alquiler',
                'Salarios',
                'Suministros',
                'Marketing',
                'Mantenimiento',
                'Servicios bÃ¡sicos',
                'Impuestos',
                'Otros',
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Monto ($)
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              required
            />
          </label>
          <label>
            Festividad / evento (opcional)
            <input
              value={form.eventName}
              onChange={(e) => setForm({ ...form, eventName: e.target.value })}
            />
          </label>
          <button className="btn btn-primary btn-full">Guardar egreso</button>
        </form>
        <div className="table-wrap panel-card">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>DescripciÃ³n</th>
                <th>Evento</th>
                <th>Monto</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((x) => (
                <tr key={x.id}>
                  <td>{new Date(x.incurredAt).toLocaleDateString('es-SV')}</td>
                  <td>
                    {x.description}
                    <small>{x.category}</small>
                  </td>
                  <td>{x.eventName || 'â€”'}</td>
                  <td>
                    <b>{money(x.amount)}</b>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => del(x.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!items.length && <div className="empty-state">No hay egresos registrados.</div>}
        </div>
      </div>
    </>
  );
}

function Devices({ setNotice }) {
  const [items, setItems] = useState([]);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/devices', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || controller.signal.aborted) return;
        setItems(d.devices || []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [tick]);

  async function toggle(d) {
    const r = await fetch(`/api/devices/${d.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trusted: !d.trusted }),
    });
    if (!r.ok) setNotice('No se pudo cambiar el dispositivo.');
    setTick((t) => t + 1);
  }

  async function del(d) {
    if (!window.confirm('Â¿Eliminar registro del dispositivo?')) return;
    await fetch(`/api/devices/${d.id}`, { method: 'DELETE' });
    setTick((t) => t + 1);
  }

  return (
    <>
      <div className="section-headline">
        <div>
          <h2>Dispositivos y accesos</h2>
          <p className="muted">Control de sesiones y equipos.</p>
        </div>
      </div>
      <div className="table-wrap panel-card">
        <table>
          <thead>
            <tr>
              <th>Dispositivo</th>
              <th>Cuenta</th>
              <th>IP observada</th>
              <th>Ãšltimo acceso</th>
              <th>Confianza</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((d) => (
              <tr key={d.id}>
                <td>
                  <b>{d.label}</b>
                  <small>{d.userAgent?.slice(0, 100)}</small>
                </td>
                <td>
                  {d.user?.name || 'Visitante / sin cuenta'}
                  <small>{d.user?.email || 'No autenticado'}</small>
                </td>
                <td>{d.ipAddress || 'No disponible'}</td>
                <td>{fmtDate(d.lastSeen)}</td>
                <td>
                  <button
                    type="button"
                    className={`status-button ${d.trusted ? 'enabled' : 'disabled'}`}
                    onClick={() => toggle(d)}
                  >
                    {d.trusted ? 'Confiable' : 'No verificado'}
                  </button>
                </td>
                <td>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => del(d)}
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && (
          <div className="empty-state">TodavÃ­a no hay dispositivos registrados.</div>
        )}
      </div>
    </>
  );
}

function PaymentSettings({ setNotice }) {
  const [config, setConfig] = useState({ configured: false, enabled: false, source: '' });
  const [tick, setTick] = useState(0);
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/settings/payments', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || controller.signal.aborted) return;
        setConfig(d);
        setEnabled(Boolean(d.enabled));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [tick]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      const body = { enabled };
      if (clientId.trim()) body.clientId = clientId.trim();
      if (clientSecret.trim()) body.clientSecret = clientSecret.trim();
      const r = await fetch('/api/settings/payments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'No se pudo guardar.');
      setClientId('');
      setClientSecret('');
      setNotice('ConfiguraciÃ³n de Wompi guardada y validada.');
      setTick((t) => t + 1);
    } catch (err) {
      setNotice(err.message || 'Error al guardar la pasarela.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="panel-card edit-form" style={{ maxWidth: 520 }} onSubmit={save}>
      <h3>Pasarela de pago (Wompi)</h3>
      <p className="muted">Estado: {config.configured ? 'Configurada' : 'Pendiente'}</p>
      <label className="toggle-line">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />{' '}
        Habilitar pagos en lÃ­nea
      </label>
      <label>
        Client ID
        <input
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          placeholder="Dejar vacÃ­o para conservar"
        />
      </label>
      <label>
        Client Secret
        <input
          type="password"
          value={clientSecret}
          onChange={(e) => setClientSecret(e.target.value)}
          placeholder="Dejar vacÃ­o para conservar"
        />
      </label>
      <button className="btn btn-primary" disabled={saving}>
        {saving ? 'Guardandoâ€¦' : 'Guardar configuraciÃ³n'}
      </button>
    </form>
  );
}

function EventManager({ setNotice }) {
  const [events, setEvents] = useState([]);
  const [tick, setTick] = useState(0);
  const [name, setName] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/events', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || controller.signal.aborted) return;
        setEvents(d.events || []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [tick]);

  async function create(e) {
    e.preventDefault();
    if (!name.trim()) return;
    const r = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim() }),
    });
    const d = await r.json();
    if (!r.ok) {
      setNotice(d.error || 'No se pudo crear.');
      return;
    }
    setName('');
    setNotice('Festividad creada.');
    setTick((t) => t + 1);
  }

  return (
    <div className="panel-card" style={{ maxWidth: 640 }}>
      <h3>Festividades y eventos</h3>
      <form className="inline-form" onSubmit={create} style={{ marginTop: 12, marginBottom: 16 }}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej. Navidad, Independenciaâ€¦"
          required
        />
        <button className="btn btn-primary">Agregar</button>
      </form>
      <div className="event-list">
        {events.map((ev) => (
          <div className="event-row" key={ev.id || ev.name}>
            <div>
              <b>{ev.name}</b>
            </div>
          </div>
        ))}
        {!events.length && <div className="empty-state">No hay eventos registrados.</div>}
      </div>
    </div>
  );
}
