import { useEffect, useState } from "react";
import Header from "./components/Header";
import GalleryStats from "./components/GalleryStats";
import ArtworkList from "./components/ArtworkList";
import ArtworkForm from "./components/ArtworkForm";
import AuthForm from "./components/AuthForm";

const API_BASE = "http://localhost:3000";
const API_URL = `${API_BASE}/artworks`;

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("gallery_user") || "null");
  } catch {
    return null;
  }
}

function App() {
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingArtwork, setEditingArtwork] = useState(null);
  const [notice, setNotice] = useState("");
  const [serverError, setServerError] = useState("");
  const [token, setToken] = useState(() => localStorage.getItem("gallery_token") || "");
  const [user, setUser] = useState(readStoredUser);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");

  const fetchArtworks = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error("Gagal mengambil data karya seni dari backend");
      }
      const data = await response.json();
      setArtworks(data);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArtworks();
  }, []);

  // Validasi token tersimpan saat aplikasi dibuka.
  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        if (response.status === 401) {
          clearSession();
        } else if (response.ok) {
          const profile = await response.json();
          setUser(profile);
          localStorage.setItem("gallery_user", JSON.stringify(profile));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const clearSession = () => {
    localStorage.removeItem("gallery_token");
    localStorage.removeItem("gallery_user");
    setToken("");
    setUser(null);
  };

  const handleLogout = () => {
    clearSession();
    setIsFormOpen(false);
    setServerError("");
    setNotice("Kamu telah keluar dari akun.");
  };

  const openAuth = (mode = "login") => {
    setAuthMode(mode);
    setAuthOpen(true);
    setIsFormOpen(false);
    setServerError("");
  };

  const handleAuthSuccess = (data) => {
    localStorage.setItem("gallery_token", data.accessToken);
    localStorage.setItem("gallery_user", JSON.stringify(data.user));
    setToken(data.accessToken);
    setUser(data.user);
    setAuthOpen(false);
    setServerError("");
    setNotice(`Selamat datang, ${data.user.name || data.user.email}!`);
  };

  const handleUnauthorized = () => {
    clearSession();
    setAuthOpen(true);
    setAuthMode("login");
    setNotice("Silakan masuk kembali untuk melanjutkan.");
  };

  const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  });

  const handleFormSubmit = async (values, id) => {
    setServerError("");
    if (!token) {
      openAuth("login");
      return;
    }

    const payload = {
      title: values.title.trim(),
      artist: values.artist.trim(),
      year: Number(values.year),
      period: values.period.trim(),
      description: values.description.trim(),
      image: values.image.trim() || undefined,
      isMasterpiece: Boolean(values.isMasterpiece),
    };

    try {
      if (id) {
        const response = await fetch(`${API_URL}/${id}`, {
          method: "PATCH",
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });
        if (response.status === 401) {
          handleUnauthorized();
          return;
        }
        const result = await response.json();

        if (!response.ok) {
          const msg = Array.isArray(result.message)
            ? result.message.join(", ")
            : result.message || "Gagal memperbarui karya seni";
          setServerError(msg);
          return;
        }

        setArtworks((current) =>
          current.map((item) => (item.id === id ? result : item)),
        );
        setNotice(`“${result.title}” berhasil diperbarui.`);
      } else {
        const response = await fetch(API_URL, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });
        if (response.status === 401) {
          handleUnauthorized();
          return;
        }
        const result = await response.json();

        if (!response.ok) {
          const msg = Array.isArray(result.message)
            ? result.message.join(", ")
            : result.message || "Gagal menambahkan karya seni";
          setServerError(msg);
          return;
        }

        setArtworks((current) => [result, ...current]);
        setNotice(`“${result.title}” berhasil ditambahkan ke koleksi.`);
      }

      setIsFormOpen(false);
      setEditingArtwork(null);
      setServerError("");
    } catch (err) {
      setServerError(err.message);
    }
  };

  const handleDeleteArtwork = async (id) => {
    if (!token) {
      openAuth("login");
      return;
    }
    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        handleUnauthorized();
        return;
      }
      const result = await response.json();

      if (!response.ok) {
        setServerError(result.message || "Gagal menghapus karya seni");
        return;
      }

      setArtworks((current) => current.filter((artwork) => artwork.id !== id));
      setNotice(result.message || "Karya seni berhasil dihapus.");
    } catch (err) {
      setServerError(err.message);
    }
  };

  const handleOpenCreate = () => {
    if (!token) {
      setNotice("Masuk atau daftar terlebih dahulu untuk menambah karya seni.");
      openAuth("login");
      return;
    }
    setEditingArtwork(null);
    setServerError("");
    setIsFormOpen(true);
  };

  const handleOpenEdit = (artwork) => {
    if (!token) {
      openAuth("login");
      return;
    }
    setEditingArtwork(artwork);
    setServerError("");
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingArtwork(null);
    setServerError("");
  };

  return (
    <>
      <a className="skip-link" href="#koleksi">
        Lewati ke koleksi
      </a>

      <Header
        onOpenForm={handleOpenCreate}
        user={user}
        onOpenAuth={openAuth}
        onLogout={handleLogout}
      />

      <main>
        <section className="hero">
          <div className="container hero__inner">
            <p className="kicker">Katalog Digital · Abad XV–XVI</p>
            <h1>
              Renaissance <em>Gallery</em>
            </h1>
            <p className="hero__lead">
              Jelajahi lukisan-lukisan agung dari Florence, Roma, dan Milan,
              lalu kelola koleksi ini dengan backend NestJS dan frontend React.
            </p>
            <div className="hero__actions">
              <a className="btn btn--primary" href="#koleksi">
                Jelajahi Koleksi
              </a>
              <button
                type="button"
                className="btn btn--outline"
                onClick={handleOpenCreate}
              >
                Tambah Koleksi
              </button>
            </div>
          </div>
        </section>

        <section id="statistik" className="section container">
          <GalleryStats artworks={artworks} />
        </section>

        {authOpen && (
          <section id="akun" className="section container">
            <AuthForm
              mode={authMode}
              onModeChange={setAuthMode}
              onSuccess={handleAuthSuccess}
              onClose={() => setAuthOpen(false)}
            />
          </section>
        )}

        {isFormOpen && (
          <section id="tambah" className="section container">
            <ArtworkForm
              initialData={editingArtwork}
              onSubmit={handleFormSubmit}
              onClose={handleCloseForm}
              serverError={serverError}
              token={token}
              onUnauthorized={handleUnauthorized}
            />
          </section>
        )}

        <section id="koleksi" className="section container">
          <div className="section-head">
            <p className="kicker">Koleksi</p>
            <h2>Karya Seni</h2>
          </div>

          <div className="notice-slot" role="status">
            {notice && <p className="notice">{notice}</p>}
          </div>

          <ArtworkList
            artworks={artworks}
            loading={loading}
            onDeleteArtwork={handleDeleteArtwork}
            onEditArtwork={handleOpenEdit}
          />
        </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <p>Renaissance Gallery · Tugas BAB 9 NestJS MVC & Fullstack</p>
          <p>Gambar contoh bersumber dari Wikimedia Commons.</p>
        </div>
      </footer>
    </>
  );
}

export default App;
