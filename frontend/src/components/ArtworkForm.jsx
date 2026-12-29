import { useEffect, useRef, useState } from "react";

const API_BASE = "http://localhost:3000";

const emptyForm = {
  title: "",
  artist: "",
  year: "",
  period: "Renaissance Tinggi",
  description: "",
  image: "",
  isMasterpiece: false,
};

const PERIOD_OPTIONS = [
  "Renaissance Awal",
  "Renaissance Tinggi",
  "Manierisme",
  "Renaissance Utara",
];

const validate = (values) => {
  const errors = {};
  if (!values.title.trim() || values.title.trim().length < 3) {
    errors.title = "Judul karya minimal 3 karakter.";
  }
  if (!values.artist.trim() || values.artist.trim().length < 2) {
    errors.artist = "Nama seniman minimal 2 karakter.";
  }
  const yearNum = Number(values.year);
  if (!values.year || isNaN(yearNum) || yearNum < 1200 || yearNum > 2100) {
    errors.year = "Tahun harus berupa angka antara 1200 dan 2100.";
  }
  if (!PERIOD_OPTIONS.includes(values.period)) {
    errors.period = "Pilih salah satu periode seni yang valid.";
  }
  if (values.description.trim().length < 10) {
    errors.description = "Deskripsi wajib diisi (minimal 10 karakter).";
  }
  if (values.image.trim() && !/^https?:\/\/\S+$/i.test(values.image.trim())) {
    errors.image = "URL gambar harus diawali http:// atau https://.";
  }
  return errors;
};

function Field({ id, label, error, full = false, children }) {
  return (
    <div className={`field${full ? " field--full" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p className="field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

function ArtworkForm({ initialData, onSubmit, onClose, serverError, token, onUnauthorized }) {
  const [values, setValues] = useState(
    initialData
      ? {
          title: initialData.title || "",
          artist: initialData.artist || "",
          year: initialData.year ? String(initialData.year) : "",
          period: initialData.period || "Renaissance Tinggi",
          description: initialData.description || "",
          image: initialData.image || "",
          isMasterpiece: Boolean(initialData.isMasterpiece),
        }
      : emptyForm,
  );
  const [errors, setErrors] = useState({});
  const [aiNotes, setAiNotes] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiInfo, setAiInfo] = useState("");
  const [aiFallbacks, setAiFallbacks] = useState([]);
  const panelRef = useRef(null);
  const titleRef = useRef(null);

  useEffect(() => {
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setValues((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name]) {
      setErrors((current) => ({ ...current, [name]: undefined }));
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const foundErrors = validate(values);
    setErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) return;
    onSubmit(values, initialData?.id);
  };

  // Human-in-the-loop: AI hanya mengisi field form sebagai draf.
  // Tidak ada data yang disimpan sampai pengguna menekan tombol simpan di atas.
  const handleGenerateDraft = async () => {
    setAiError("");
    setAiInfo("");
    setAiFallbacks([]);

    const notes = aiNotes.trim();
    if (notes.length < 10) {
      setAiError("Tulis catatan karya minimal 10 karakter.");
      return;
    }
    if (!token) {
      onUnauthorized?.();
      return;
    }

    setAiLoading(true);
    try {
      const response = await fetch(`${API_BASE}/ai/artwork-draft`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ notes }),
      });

      if (response.status === 401) {
        onUnauthorized?.();
        return;
      }

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        const msg = Array.isArray(result.message)
          ? result.message.join(", ")
          : result.message || "Gagal membuat draf dengan AI.";
        setAiError(msg);
        return;
      }

      const draft = result.draft || {};
      setValues((current) => ({
        ...current,
        title: draft.title ?? current.title,
        artist: draft.artist ?? current.artist,
        year: draft.year ? String(draft.year) : current.year,
        period: PERIOD_OPTIONS.includes(draft.period)
          ? draft.period
          : current.period,
        description: draft.description ?? current.description,
        image: draft.image ?? current.image,
        isMasterpiece: Boolean(draft.isMasterpiece),
      }));
      setErrors({});
      setAiFallbacks(Array.isArray(result.meta?.fallbacks) ? result.meta.fallbacks : []);
      setAiInfo(
        "Draf AI sudah mengisi form. Periksa dan ubah bila perlu, lalu tekan tombol simpan untuk menyimpan.",
      );
    } catch {
      setAiError("Tidak dapat terhubung ke server. Pastikan backend berjalan.");
    } finally {
      setAiLoading(false);
    }
  };

  const aria = (name) => ({
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });
  const hasErrors = Object.values(errors).some(Boolean);

  return (
    <div className="form-panel" ref={panelRef}>
      <div className="section-head">
        <p className="kicker">
          {initialData ? "Sunting Koleksi" : "Koleksi Baru"}
        </p>
        <h2>{initialData ? "Ubah Karya Seni" : "Tambah Karya Baru"}</h2>
      </div>
      <p className="form-panel__intro">
        {initialData
          ? "Perbarui rincian karya seni berikut."
          : "Isi data lukisan yang ingin kamu masukkan. Data akan langsung tersimpan di backend NestJS."}
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="ai-assist">
          <div className="ai-assist__head">
            <p className="kicker">Bantuan AI</p>
            <h3>Buat draf dari catatan</h3>
          </div>
          <p className="ai-assist__hint" id="ai-notes-hint">
            Tulis catatan bebas tentang karya seni. AI akan mengisi field di
            bawah sebagai <strong>draf</strong>; belum ada yang tersimpan
            sebelum kamu menekan tombol simpan.
          </p>
          <label htmlFor="ai-notes">Catatan karya</label>
          <textarea
            id="ai-notes"
            rows="3"
            value={aiNotes}
            onChange={(event) => {
              setAiNotes(event.target.value);
              if (aiError) setAiError("");
            }}
            placeholder="mis. Mona Lisa karya Leonardo da Vinci, sekitar tahun 1503, potret wanita dengan senyum misterius, mahakarya Renaissance Tinggi."
            maxLength={1500}
            aria-describedby="ai-notes-hint"
            disabled={aiLoading}
          />
          <div className="form-actions ai-assist__actions">
            <button
              type="button"
              className="btn btn--primary btn--small"
              onClick={handleGenerateDraft}
              disabled={aiLoading}
            >
              {aiLoading ? "Membuat draf..." : "Buat Draf dengan AI"}
            </button>
          </div>
          {aiError && (
            <p className="form-alert" role="alert">
              {aiError}
            </p>
          )}
          {aiInfo && (
            <p className="form-info" role="status">
              {aiInfo}
              {aiFallbacks.length > 0 && (
                <span>
                  {" "}Sebagian field memakai nilai bawaan karena balasan AI
                  tidak sesuai format: {aiFallbacks.join(", ")}.
                </span>
              )}
            </p>
          )}
        </div>

        <div className="form-grid">
          <Field id="title" label="Judul Karya" error={errors.title}>
            <input
              id="title"
              name="title"
              type="text"
              ref={titleRef}
              value={values.title}
              onChange={handleChange}
              placeholder="mis. Annunciation"
              autoComplete="off"
              required
              {...aria("title")}
            />
          </Field>

          <Field id="artist" label="Seniman" error={errors.artist}>
            <input
              id="artist"
              name="artist"
              type="text"
              value={values.artist}
              onChange={handleChange}
              placeholder="mis. Leonardo da Vinci"
              autoComplete="off"
              required
              {...aria("artist")}
            />
          </Field>

          <Field id="year" label="Tahun Pembuatan" error={errors.year}>
            <input
              id="year"
              name="year"
              type="number"
              value={values.year}
              onChange={handleChange}
              placeholder="mis. 1503"
              autoComplete="off"
              required
              {...aria("year")}
            />
          </Field>

          <Field id="period" label="Periode Seni" error={errors.period}>
            <select
              id="period"
              name="period"
              value={values.period}
              onChange={handleChange}
              required
              {...aria("period")}
            >
              {PERIOD_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          <Field
            id="image"
            label="URL Gambar (opsional)"
            error={errors.image}
            full
          >
            <input
              id="image"
              name="image"
              type="url"
              value={values.image}
              onChange={handleChange}
              placeholder="https://..."
              autoComplete="off"
              {...aria("image")}
            />
          </Field>

          <Field
            id="description"
            label="Deskripsi"
            error={errors.description}
            full
          >
            <textarea
              id="description"
              name="description"
              rows="4"
              value={values.description}
              onChange={handleChange}
              placeholder="Ceritakan secara singkat subjek atau arti penting karya ini (minimal 10 karakter)."
              required
              {...aria("description")}
            />
          </Field>

          <div className="field field--full">
            <label style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
              <input
                type="checkbox"
                name="isMasterpiece"
                checked={values.isMasterpiece}
                onChange={handleChange}
              />
              Tandai sebagai Karya Utama (Masterpiece)
            </label>
          </div>
        </div>

        {serverError && (
          <p className="form-alert" role="alert">
            {serverError}
          </p>
        )}

        {hasErrors && (
          <p className="form-alert" role="alert">
            Periksa kembali isian yang ditandai sebelum menyimpan.
          </p>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn--primary">
            {initialData ? "Simpan Perubahan" : "Tambah Karya"}
          </button>
          <button type="button" className="btn btn--outline" onClick={onClose}>
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}

export default ArtworkForm;
