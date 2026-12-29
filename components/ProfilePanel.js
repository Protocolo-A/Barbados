'use client';
import { useEffect, useRef, useState } from 'react';
import { Camera, Trash2, Save, UserCheck } from 'lucide-react';

async function readJsonSafe(response) {
  const raw = await response.text();
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function ProfilePanel({ user, onProfileUpdated }) {
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch('/api/profile')
      .then((r) => (r.ok ? readJsonSafe(r) : null))
      .then((d) => {
        if (!active || !d?.profile) return;
        setName(d.profile.name || '');
        setPhone(d.profile.phone || '');
        setAvatarUrl(d.profile.avatarUrl || '');
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleUploadAvatar(file) {
    if (!file) return;
    setUploading(true);
    setError('');
    setMessage('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await fetch('/api/profile/avatar', { method: 'POST', body: fd });
      const d = await readJsonSafe(r);
      if (!r.ok) throw new Error(d?.error || 'No se pudo subir la foto.');
      setAvatarUrl(d.url || '');
      setMessage('Foto de perfil actualizada.');
      onProfileUpdated?.(d.profile);
    } catch (e) {
      setError(e.message || 'Sin conexión con el servidor.');
    } finally {
      setUploading(false);
    }
  }

  async function handleRemoveAvatar() {
    if (!avatarUrl || !confirm('¿Eliminar tu foto de perfil?')) return;
    setUploading(true);
    setError('');
    setMessage('');
    try {
      const r = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: null }),
      });
      const d = await readJsonSafe(r);
      if (!r.ok) throw new Error(d?.error || 'No se pudo borrar la foto.');
      setAvatarUrl('');
      setMessage('Foto de perfil eliminada.');
      onProfileUpdated?.(d.profile);
    } catch (e) {
      setError(e.message || 'Sin conexión con el servidor.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const r = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() || null }),
      });
      const d = await readJsonSafe(r);
      if (!r.ok) throw new Error(d?.error || 'No se pudo guardar.');
      setMessage('Información actualizada.');
      onProfileUpdated?.(d.profile);
    } catch (e) {
      setError(e.message || 'Sin conexión con el servidor.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    if (!confirm('¿Desactivar y borrar los datos de perfil de esta cuenta?')) return;
    setError('');
    try {
      const r = await fetch('/api/profile', { method: 'DELETE' });
      const d = await readJsonSafe(r);
      if (!r.ok) throw new Error(d?.error || 'No se pudo eliminar la cuenta.');
      window.location.href = '/login';
    } catch (e) {
      setError(e.message || 'Sin conexión con el servidor.');
    }
  }

  return (
    <section className="panel-card" style={{ maxWidth: 620 }}>
      <div className="section-headline">
        <div>
          <h2>Mi perfil</h2>
          <p className="muted">Disponible para Cliente, Barbero y Administrador.</p>
        </div>
        <span className="status confirmed">
          <UserCheck size={12} style={{ marginRight: 4 }} />
          {user.role}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={name || 'Foto de perfil'}
            className="profile-avatar"
            style={{ width: 72, height: 72, objectFit: 'cover' }}
          />
        ) : (
          <div className="profile-avatar" style={{ width: 72, height: 72, fontSize: 24 }}>
            {(name || user.name || 'U').slice(0, 1).toUpperCase()}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => {
              if (e.target.files?.[0]) handleUploadAvatar(e.target.files[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
          >
            <Camera size={14} />
            {uploading ? 'Subiendo…' : 'Subir foto'}
          </button>
          {avatarUrl && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={uploading}
              onClick={handleRemoveAvatar}
            >
              <Trash2 size={14} />
              Borrar foto
            </button>
          )}
        </div>
      </div>

      <form className="edit-form" onSubmit={handleSave}>
        <label>
          Nombre completo
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={80}
          />
        </label>
        <label>
          Teléfono
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+503 7000-0000"
            maxLength={30}
          />
        </label>
        <label>
          Correo
          <input value={user.email || ''} disabled />
        </label>

        {message && <p className="success-message">{message}</p>}
        {error && <p className="form-error">{error}</p>}

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 8 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} />
            {saving ? 'Guardando…' : 'Actualizar información'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ color: 'var(--red)', borderColor: 'rgba(189,80,74,.35)' }}
            onClick={handleDeleteAccount}
          >
            <Trash2 size={15} />
            Eliminar cuenta
          </button>
        </div>
      </form>
    </section>
  );
}