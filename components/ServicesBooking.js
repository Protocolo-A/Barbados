'use client';
import { useEffect, useState } from 'react';
import { Clock3, Scissors } from 'lucide-react';

const money = (v) =>
  new Intl.NumberFormat('es-SV', { style: 'currency', currency: 'USD' }).format(Number(v || 0));

function normalizeImageUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (raw.startsWith('/') || /^https?:\/\//i.test(raw)) return raw;
  return '';
}

export default function ServicesBooking() {
  const [services, setServices] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [brokenImages, setBrokenImages] = useState({});
  const [form, setForm] = useState({ serviceId: '', barberId: '', date: '', time: '10:00' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch('/api/services', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/barbers', { cache: 'no-store' }).then((r) => r.json()),
    ])
      .then(([s, b]) => {
        const list = Array.isArray(s?.services) ? s.services : [];
        setServices(list);
        setBarbers(Array.isArray(b?.barbers) ? b.barbers : []);
        if (list.length) {
          setForm((f) => ({ ...f, serviceId: f.serviceId || list[0].id }));
        }
      })
      .catch(() => {});
  }, []);

  async function reserve(e) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const startsAt = new Date(`${form.date}T${form.time}:00`).toISOString();
      const r = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: form.serviceId,
          barberId: form.barberId || null,
          startsAt,
        }),
      });
      const d = await r.json();
      if (r.status === 401) {
        location.href = '/login';
        return;
      }
      if (!r.ok) throw new Error(d.error || 'No se pudo reservar.');
      setMessage('¡Solicitud enviada! Revisa el panel para consultar el estado y pagar tu servicio.');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">RESERVAS</span>
          <h1>Tu próximo corte empieza aquí.</h1>
          <p className="muted">Selecciona el servicio y solicita el horario que prefieras.</p>
        </div>
      </div>

      <div className="booking-layout">
        <div className="service-grid">
          {services.map((s) => {
            const imgSrc = normalizeImageUrl(s.imageUrl);
            const hasPhoto = Boolean(imgSrc) && !brokenImages[s.id];

            return (
              <article
                className={`service-card ${form.serviceId === s.id ? 'selected' : ''}`}
                key={s.id}
                onClick={() => setForm((f) => ({ ...f, serviceId: s.id }))}
              >
                {hasPhoto ? (
                  <div
                    className="service-media"
                    style={{
                      width: '100%',
                      height: 132,
                      borderRadius: 12,
                      overflow: 'hidden',
                      marginBottom: 12,
                      background: 'rgba(0,0,0,0.04)',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgSrc}
                      alt={s.name}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: 'center',
                        display: 'block',
                      }}
                      onError={() => setBrokenImages((prev) => ({ ...prev, [s.id]: true }))}
                    />
                  </div>
                ) : (
                  <span className="service-icon">
                    <Scissors />
                  </span>
                )}

                <h3>{s.name}</h3>
                {s.description ? <p>{s.description}</p> : null}

                <div className="row-between">
                  <strong>{money(s.price)}</strong>
                  <small>
                    <Clock3 size={14} />
                    {s.durationMin} min
                  </small>
                </div>
              </article>
            );
          })}
        </div>

        <form className="booking-card" onSubmit={reserve}>
          <h2>Solicitar cita</h2>
          <label>
            Barbero
            <select value={form.barberId} onChange={(e) => setForm({ ...form, barberId: e.target.value })}>
              <option value="">Cualquiera disponible</option>
              {barbers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Fecha
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </label>
          <label>
            Hora
            <select value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })}>
              {[
                '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
                '12:00', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00',
                '16:30', '17:00', '17:30',
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          {message && (
            <p className={message.startsWith('¡') ? 'success-message' : 'form-error'}>{message}</p>
          )}
          <button className="btn btn-primary btn-full" disabled={busy || !form.serviceId}>
            {busy ? 'Enviando…' : 'Solicitar cita'}
          </button>
          <small className="muted">
            La reserva queda pendiente hasta la confirmación del equipo.
          </small>
        </form>
      </div>
    </div>
  );
}