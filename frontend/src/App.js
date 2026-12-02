import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import "@/i18n";
import { LANGS } from "@/i18n";
import Home from "@/pages/Home";
import Loader from "@/components/Loader";
import "@/App.css";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error) {
    console.error(error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#F7F2E9",
            color: "#4B3026",
            fontFamily: "Manrope, sans-serif",
            padding: "2rem",
            textAlign: "center",
          }}
        >
          <div>
            <p style={{ fontFamily: '"Cormorant Garamond", serif', fontSize: "2rem", marginBottom: "0.5rem" }}>
              Galista Café
            </p>
            <p style={{ color: "#6E5B53" }}>Une erreur est survenue. Merci de recharger la page.</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function LangRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    let saved = null;
    try {
      saved = localStorage.getItem("galista-lang");
    } catch (e) {
      saved = null;
    }
    const browser = (navigator.language || "fr").slice(0, 2).toLowerCase();
    // Les robots (Google, Bing...) vont toujours sur la version française.
    const isBot = /bot|crawl|spider|slurp|lighthouse/i.test(navigator.userAgent || "");
    const lng = LANGS.includes(saved) ? saved : !isBot && LANGS.includes(browser) ? browser : "fr";
    navigate(`/${lng}`, { replace: true });
  }, [navigate]);
  return null;
}

function App() {
  // Écran de chargement 3D : affiché ~2 s, une seule fois par session.
  const [booting, setBooting] = useState(() => {
    try {
      return !sessionStorage.getItem("galista-loader-seen");
    } catch (e) {
      return true;
    }
  });

  useEffect(() => {
    if (!booting) {
      // Retour sur le site (loader déjà vu) : toujours tout en haut.
      window.scrollTo({ top: 0, behavior: "instant" });
      return undefined;
    }
    // Le site démarre toujours en haut de page (pas de restauration de scroll).
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => {
      try {
        sessionStorage.setItem("galista-loader-seen", "1");
      } catch (e) {
        /* storage unavailable */
      }
      // Remontée sous le loader : invisible pour l'utilisateur.
      window.scrollTo(0, 0);
      setBooting(false);
    }, reduced ? 500 : 2000);
    return () => clearTimeout(timer);
  }, [booting]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AnimatePresence>{booting && <Loader key="loader" />}</AnimatePresence>
        <Routes>
          <Route path="/" element={<LangRedirect />} />
          <Route path="/:lang" element={<Home />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
