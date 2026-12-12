import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { analyzeDraft, analyzeSavedReport, createReport } from '../api/api.js';
import AiResult from '../components/AiResult.jsx';
import LocationPicker from '../components/LocationPicker.jsx';
import { CATEGORIES, validateImage } from '../utils/constants.js';

export default function ReportForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', category: '', locationName: '' });
  const [coords, setCoords] = useState(null);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [runAi, setRunAi] = useState(true);
  const [draftAi, setDraftAi] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [loading, setLoading] = useState(false);
  const [geoMsg, setGeoMsg] = useState('');

  useEffect(() => {
    if (!image) return undefined;
    const url = URL.createObjectURL(image);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function onImage(e) {
    const file = e.target.files?.[0] || null;
    const problem = validateImage(file);
    setErrors((prev) => ({ ...prev, image: problem }));
    if (problem) { e.target.value = ''; setImage(null); setPreview(''); return; }
    setImage(file);
    if (!file) setPreview('');
  }

  function useMyLocation() {
    setGeoMsg('');
    if (!navigator.geolocation) { setGeoMsg('Your browser does not support location.'); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setGeoMsg('Could not get your location. You can click the map instead.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function buildFormData(withReportFields) {
    const fd = new FormData();
    fd.append('title', form.title.trim());
    fd.append('description', form.description.trim());
    if (image) fd.append('image', image);
    if (withReportFields) {
      fd.append('category', form.category);
      if (form.locationName.trim()) fd.append('locationName', form.locationName.trim());
      if (coords) { fd.append('latitude', String(coords.lat)); fd.append('longitude', String(coords.lng)); }
    }
    return fd;
  }

  async function onAnalyze() {
    setAiError('');
    if (!form.title.trim() && !form.description.trim() && !image) {
      setAiError('Add a title, description or photo first.');
      return;
    }
    setAiBusy(true);
    try {
      const data = await analyzeDraft(buildFormData(false));
      setDraftAi(data.analysis);
    } catch (err) {
      setAiError(err.message);
    } finally {
      setAiBusy(false);
    }
  }

  function validate() {
    const e = {};
    if (!form.title.trim()) e.title = 'Please enter a title.';
    if (!form.description.trim()) e.description = 'Please describe the problem.';
    if (!form.category) e.category = 'Please choose a category.';
    const imgProblem = validateImage(image);
    if (imgProblem) e.image = imgProblem;
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(ev) {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const created = await createReport(buildFormData(true));
      let duplicates = created.potentialDuplicates || [];
      let aiFailed = false;
      if (runAi) {
        try {
          const ai = await analyzeSavedReport(created.report.id);
          if (ai.potentialDuplicates) duplicates = ai.potentialDuplicates;
        } catch {
          aiFailed = true; // the report is saved; AI can be re-run from the report page
        }
      }
      navigate(`/reports/${created.report.id}`, { state: { duplicates, aiFailed, justCreated: true } });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="container narrow">
        <div className="page-head">
          <div>
            <h1>Report a problem</h1>
            <p>Tell us what is wrong and where. A photo helps a lot.</p>
          </div>
          <Link to="/dashboard" className="btn btn-outline">Cancel</Link>
        </div>

        <form className="panel" onSubmit={onSubmit} noValidate>
          {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}

          <div className="field">
            <label htmlFor="title">Title</label>
            <input id="title" name="title" value={form.title} onChange={onChange} maxLength={150} />
            {errors.title && <div className="error-text">{errors.title}</div>}
          </div>

          <div className="field">
            <label htmlFor="description">Description</label>
            <textarea id="description" name="description" rows={4} value={form.description} onChange={onChange} />
            {errors.description && <div className="error-text">{errors.description}</div>}
          </div>

          <div className="field">
            <label htmlFor="category">Category</label>
            <select id="category" name="category" value={form.category} onChange={onChange}>
              <option value="">Select a category…</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            {errors.category && <div className="error-text">{errors.category}</div>}
          </div>

          <div className="field">
            <label htmlFor="image">Photo (JPEG, PNG or WEBP, max 5 MB)</label>
            <input id="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={onImage} />
            {errors.image && <div className="error-text">{errors.image}</div>}
            {preview && image && <img className="preview" src={preview} alt="Selected issue" />}
          </div>

          <div className="field">
            <label htmlFor="locationName">Location description (optional)</label>
            <input id="locationName" name="locationName" value={form.locationName} onChange={onChange} placeholder="e.g. Zindabazar, near the bus stop" />
          </div>

          <div className="field">
            <label>Pin the location on the map (optional)</label>
            <div className="row-gap">
              <button type="button" className="btn btn-outline btn-sm" onClick={useMyLocation}>📍 Use my location</button>
              {coords && <button type="button" className="btn btn-outline btn-sm" onClick={() => setCoords(null)}>Clear pin</button>}
              {coords && <span className="muted small">{coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}</span>}
            </div>
            {geoMsg && <div className="error-text">{geoMsg}</div>}
            <LocationPicker value={coords} onChange={setCoords} />
          </div>

          <div className="ai-actions">
            <button type="button" className="btn btn-outline" onClick={onAnalyze} disabled={aiBusy}>
              {aiBusy ? 'Analyzing…' : '🤖 Preview AI analysis'}
            </button>
            {aiError && <span className="error-text">{aiError}</span>}
          </div>
          {draftAi && (
            <>
              <AiResult analysis={draftAi} title="AI suggestion (not saved yet)" />
              {draftAi.category !== form.category && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setForm({ ...form, category: draftAi.category })}>
                  Use suggested category: {draftAi.category}
                </button>
              )}
            </>
          )}

          <label className="check">
            <input type="checkbox" checked={runAi} onChange={(e) => setRunAi(e.target.checked)} />
            Run AI analysis after submitting (sets severity and priority; the AI may adjust the category)
          </label>

          <button className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Submitting…' : 'Submit report'}
          </button>
        </form>
      </div>
    </div>
  );
}
