import { useState } from "react";

function Header({ onOpenForm, user, onOpenAuth, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  const handleOpenForm = () => {
    onOpenForm();
    closeMenu();
  };

  const handleOpenAuth = (mode) => {
    onOpenAuth(mode);
    closeMenu();
  };

  const handleLogout = () => {
    onLogout();
    closeMenu();
  };

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <a className="wordmark" href="#" aria-label="Renaissance Gallery, kembali ke atas">
          Renaissance <em>Gallery</em>
        </a>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="menu-toggle__bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>

        <nav
          id="main-nav"
          className={`site-nav${menuOpen ? " is-open" : ""}`}
          aria-label="Navigasi utama"
        >
          <ul>
            <li>
              <a href="#koleksi" onClick={closeMenu}>
                Koleksi
              </a>
            </li>
            <li>
              <a href="#statistik" onClick={closeMenu}>
                Statistik
              </a>
            </li>
            <li>
              <button
                type="button"
                className="btn btn--primary btn--small"
                onClick={handleOpenForm}
              >
                Tambah Koleksi
              </button>
            </li>
            {user ? (
              <>
                <li className="site-nav__user">
                  <span>Halo, {user.name || user.email}</span>
                </li>
                <li>
                  <button
                    type="button"
                    className="btn btn--outline btn--small"
                    onClick={handleLogout}
                  >
                    Keluar
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <button
                    type="button"
                    className="btn btn--outline btn--small"
                    onClick={() => handleOpenAuth("login")}
                  >
                    Masuk
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="btn btn--outline btn--small"
                    onClick={() => handleOpenAuth("register")}
                  >
                    Daftar
                  </button>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}

export default Header;
