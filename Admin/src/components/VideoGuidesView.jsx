import React, { useEffect, useState } from 'react';
import { apiClient } from '../services/client.js';
import { uploadApi } from '../services/uploadApi.js';

const endpoint = '/admin/video-guides';
const emptyForm = { title: '', description: '', videoUrl: '', thumbnailUrl: '', sortOrder: 0, isPublished: false };
const inputClass = 'w-full rounded-lg border border-slate-700 bg-[#121e19] p-3 text-sm text-white';
const buttonClass = 'rounded-lg border border-slate-700 px-3 py-2 text-sm hover:bg-slate-800 disabled:opacity-50';

export function VideoGuidesView() {
  const [guides, setGuides] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [fileInputVersion, setFileInputVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(endpoint, { page, limit: 20 });
      setGuides(response.data || []);
      setTotalPages(Math.max(1, response.meta?.totalPages || response.pagination?.totalPages || 1));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page]);

  const upload = async (file, kind) => {
    const response = await apiClient.post(endpoint + '/upload-url', {
      kind, fileName: file.name, contentType: file.type,
    });
    const result = response.data;
    await uploadApi.uploadBinary(result.uploadUrl, file, result.contentType || file.type);
    return result;
  };

  const reset = () => {
    setEditingId(null);
    setForm(emptyForm);
    setVideoFile(null);
    setThumbnailFile(null);
    setFileInputVersion(version => version + 1);
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = { ...form, thumbnailUrl: form.thumbnailUrl || null, sortOrder: Number(form.sortOrder) };
      if (videoFile) {
        const result = await upload(videoFile, 'VIDEO');
        payload.videoUrl = result.fileUrl;
        payload.videoStorageKey = result.storageKey;
      }
      if (thumbnailFile) {
        const result = await upload(thumbnailFile, 'THUMBNAIL');
        payload.thumbnailUrl = result.fileUrl;
        payload.thumbnailStorageKey = result.storageKey;
      }
      if (!payload.videoUrl) throw new Error('Select a video file or enter a video URL.');
      if (editingId) await apiClient.patch(endpoint + '/' + editingId, payload);
      else await apiClient.post(endpoint, payload);
      reset();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (guide) => {
    setBusy(true);
    setError('');
    try {
      await apiClient.post(endpoint + '/' + guide.id + (guide.isPublished ? '/unpublish' : '/publish'), {});
      await load();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const remove = async (guide) => {
    if (!window.confirm('Delete video guide "' + guide.title + '"?')) return;
    setBusy(true);
    setError('');
    try {
      await apiClient.delete(endpoint + '/' + guide.id);
      if (editingId === guide.id) reset();
      await load();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const edit = (guide) => {
    setEditingId(guide.id);
    setVideoFile(null);
    setThumbnailFile(null);
    setFileInputVersion(version => version + 1);
    setForm({
      title: guide.title, description: guide.description || '', videoUrl: guide.videoUrl,
      thumbnailUrl: guide.thumbnailUrl || '', sortOrder: guide.sortOrder, isPublished: guide.isPublished,
      videoStorageKey: guide.videoStorageKey, thumbnailStorageKey: guide.thumbnailStorageKey,
    });
  };

  return (
    <div className="space-y-5">
      <header><h1 className="text-2xl font-bold">Video Guides</h1><p className="text-sm text-slate-400">Manage Quick Video Guides on the customer homepage.</p></header>
      {error && <p role="alert" className="rounded-lg bg-red-950 p-3 text-sm text-red-200">{error}</p>}
      <form key={fileInputVersion} onSubmit={save} className="space-y-4 rounded-xl border border-slate-700 bg-[#0e1713] p-5">
        <h2 className="font-semibold">{editingId ? 'Edit guide' : 'Add video guide'}</h2>
        <fieldset disabled={busy} className="grid gap-4 md:grid-cols-2">
          <label className="text-sm">Title<input className={inputClass} value={form.title} required minLength={2} maxLength={150} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
          <label className="text-sm">Sort order<input className={inputClass} type="number" min="0" max="100000" value={form.sortOrder} onChange={e => setForm({ ...form, sortOrder: e.target.value })} /></label>
          <label className="text-sm md:col-span-2">Description<textarea className={inputClass} value={form.description} maxLength={5000} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
          <label className="text-sm">Video file<input className={inputClass} type="file" accept="video/mp4,video/webm" onChange={e => setVideoFile(e.target.files?.[0] || null)} /></label>
          <label className="text-sm">Video URL<input className={inputClass} type="url" value={form.videoUrl} onChange={e => setForm({ ...form, videoUrl: e.target.value, videoStorageKey: null })} /></label>
          <label className="text-sm">Thumbnail file<input className={inputClass} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setThumbnailFile(e.target.files?.[0] || null)} /></label>
          <label className="text-sm">Thumbnail URL<input className={inputClass} type="url" value={form.thumbnailUrl} onChange={e => setForm({ ...form, thumbnailUrl: e.target.value, thumbnailStorageKey: null })} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isPublished} onChange={e => setForm({ ...form, isPublished: e.target.checked })} /> Publish on homepage</label>
        </fieldset>
        <div className="flex gap-3"><button disabled={busy} className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-black">{busy ? 'Working…' : 'Save guide'}</button><button type="button" disabled={busy} onClick={reset} className={buttonClass}>Reset</button></div>
      </form>
      {loading ? <p role="status">Loading guides…</p> : guides.length === 0 ? <p className="text-slate-400">No video guides yet.</p> : (
        <div className="grid gap-4 md:grid-cols-2">
          {guides.map(guide => (
            <article key={guide.id} className="rounded-xl border border-slate-700 bg-[#0e1713] p-4 space-y-3">
              <video className="w-full aspect-video rounded-lg bg-black" controls preload="none" src={guide.videoUrl} poster={guide.thumbnailUrl || undefined} />
              <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{guide.title}</h3><span className="text-xs text-slate-400">{guide.isPublished ? 'Published' : 'Draft'}</span></div>
              <p className="text-sm text-slate-400">{guide.description}</p>
              <div className="flex flex-wrap gap-2"><button disabled={busy} onClick={() => edit(guide)} className={buttonClass}>Edit</button><button disabled={busy} onClick={() => changeStatus(guide)} className={buttonClass}>{guide.isPublished ? 'Unpublish' : 'Publish'}</button><button disabled={busy} onClick={() => remove(guide)} className={buttonClass}>Delete</button></div>
            </article>
          ))}
        </div>
      )}
      {totalPages > 1 && <div className="flex items-center gap-3"><button disabled={page <= 1 || loading} className={buttonClass} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {totalPages}</span><button disabled={page >= totalPages || loading} className={buttonClass} onClick={() => setPage(page + 1)}>Next</button></div>}
    </div>
  );
}
