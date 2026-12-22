import React, { useEffect, useState } from 'react';
import { apiClient } from '../services/client.js';

const ENDPOINT = '/admin/vehicle-categories';
const emptyForm = {
  code: '',
  name: '',
  description: '',
  iconUrl: '',
  sortOrder: 0,
  isActive: true,
};

const inputClass =
  'w-full rounded-lg border border-slate-700 bg-[#121e19] p-3 text-sm text-white focus:border-emerald-500 focus:outline-none';
const buttonClass =
  'rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800 disabled:opacity-50';

export function VehicleCategoriesView() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadCategories = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(ENDPOINT);
      setCategories(response.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load vehicle categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');

    try {
      const normalizedCode = form.code
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        iconUrl: form.iconUrl.trim() || null,
        sortOrder: Number(form.sortOrder) || 0,
        isActive: Boolean(form.isActive),
      };

      if (editingId) {
        await apiClient.patch(`${ENDPOINT}/${editingId}`, payload);
        setSuccess(`Category "${payload.name}" updated successfully.`);
      } else {
        if (!normalizedCode) {
          throw new Error('Please enter a valid category code (e.g. EV_BIKE, CAMPER_VAN).');
        }
        await apiClient.post(ENDPOINT, { ...payload, code: normalizedCode });
        setSuccess(`Category "${payload.name}" (${normalizedCode}) added successfully.`);
      }

      resetForm();
      await loadCategories();
    } catch (err) {
      setError(err.message || 'Failed to save category.');
    } finally {
      setBusy(false);
    }
  };

  const handleEdit = (cat) => {
    setEditingId(cat.id);
    setForm({
      code: cat.code || '',
      name: cat.name || '',
      description: cat.description || '',
      iconUrl: cat.iconUrl || '',
      sortOrder: cat.sortOrder ?? 0,
      isActive: Boolean(cat.isActive),
    });
    setError('');
    setSuccess('');
  };

  const handleToggleActive = async (cat) => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await apiClient.patch(`${ENDPOINT}/${cat.id}`, { isActive: !cat.isActive });
      setSuccess(`"${cat.name}" marked as ${!cat.isActive ? 'Active' : 'Inactive'}.`);
      await loadCategories();
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete vehicle category "${cat.name}" (${cat.code})?`)) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await apiClient.delete(`${ENDPOINT}/${cat.id}`);
      if (editingId === cat.id) resetForm();
      setSuccess(`Category "${cat.name}" deleted.`);
      await loadCategories();
    } catch (err) {
      setError(err.message || 'Cannot delete this category.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 p-6 text-white">
      <header>
        <h1 className="text-2xl font-bold">Vehicle Categories</h1>
        <p className="text-sm text-slate-400">
          Add, edit, activate, or remove vehicle categories across CountryDrive. New categories are automatically registered in PostgreSQL.
        </p>
      </header>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          {success}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-800 bg-[#0d1713] p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{editingId ? 'Edit Category' : 'Add New Category'}</h2>
          {editingId && (
            <button type="button" onClick={resetForm} className={buttonClass}>
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <label className="block space-y-1 text-xs text-slate-300">
            <span>Display Name *</span>
            <input
              type="text"
              required
              placeholder="e.g. Electric Bike"
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  name,
                  code: editingId
                    ? prev.code
                    : name
                        .toUpperCase()
                        .replace(/[^A-Z0-9]+/g, '_')
                        .replace(/^_+|_+$/g, ''),
                }));
              }}
              className={inputClass}
            />
          </label>

          <label className="block space-y-1 text-xs text-slate-300">
            <span>Category Code *</span>
            <input
              type="text"
              required
              disabled={Boolean(editingId)}
              placeholder="e.g. ELECTRIC_BIKE"
              value={form.code}
              onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
              className={`${inputClass} disabled:opacity-60`}
            />
          </label>

          <label className="block space-y-1 text-xs text-slate-300">
            <span>Sort Order</span>
            <input
              type="number"
              min="0"
              value={form.sortOrder}
              onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: e.target.value }))}
              className={inputClass}
            />
          </label>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block space-y-1 text-xs text-slate-300">
            <span>Description</span>
            <input
              type="text"
              placeholder="Short description shown to users/hosts"
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              className={inputClass}
            />
          </label>

          <label className="block space-y-1 text-xs text-slate-300">
            <span>Icon URL (optional)</span>
            <input
              type="url"
              placeholder="https://..."
              value={form.iconUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, iconUrl: e.target.value }))}
              className={inputClass}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
            />
            <span>Active (visible to hosts &amp; customers)</span>
          </label>

          <div className="flex gap-2">
            <button type="button" onClick={resetForm} className={buttonClass} disabled={busy}>
              Reset
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {busy ? 'Saving…' : editingId ? 'Update Category' : 'Add Category'}
            </button>
          </div>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-800 bg-[#0d1713] p-5">
        <h2 className="mb-4 text-lg font-semibold">Existing Categories ({categories.length})</h2>
        {loading ? (
          <p className="text-sm text-slate-400">Loading categories…</p>
        ) : categories.length === 0 ? (
          <p className="text-sm text-slate-400">No categories configured yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-2 pr-4">Order</th>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Description</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td className="py-3 pr-4 text-slate-400">{cat.sortOrder}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-emerald-400">{cat.code}</td>
                    <td className="py-3 pr-4 font-medium text-white">{cat.name}</td>
                    <td className="py-3 pr-4 text-slate-400">{cat.description || '—'}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          cat.isActive
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-700/50 text-slate-400'
                        }`}
                      >
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button type="button" onClick={() => handleEdit(cat)} disabled={busy} className={buttonClass}>
                          Edit
                        </button>
                        <button type="button" onClick={() => handleToggleActive(cat)} disabled={busy} className={buttonClass}>
                          {cat.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          disabled={busy}
                          className="rounded-lg border border-rose-500/40 px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
