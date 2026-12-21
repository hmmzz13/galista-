import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, X, ZoomIn } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CATEGORIES } from "@/data/menu";
import { formatPrice } from "@/i18n";
import { BeanMark } from "@/components/Nav";
import { Reveal } from "@/components/SectionHeading";

// Photo d'un plat : d'abord /photos/<id>.jpg (photos officielles de
// l'établissement, listées dans photos/manifest.json), puis l'illustration
// du produit, puis celle de la catégorie. Si tout échoue, un marqueur discret.
// Le manifeste est une toute petite requête partagée : elle évite des
// dizaines de 404 au chargement du menu (un essai par plat sinon).
let officialPhotos = null;
function loadOfficialPhotos() {
  if (!officialPhotos) {
    officialPhotos = fetch("/photos/manifest.json")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((m) => new Set(m.items || []))
      .catch(() => new Set());
  }
  return officialPhotos;
}

function ProductImage({ id, itemPhoto, catPhoto, alt }) {
  const { t } = useTranslation();
  const [officialOk, setOfficialOk] = useState(null); // null = manifeste en cours
  const [step, setStep] = useState(0);
  const [zoom, setZoom] = useState(false);

  useEffect(() => {
    let alive = true;
    loadOfficialPhotos().then((set) => {
      if (alive) setOfficialOk(set.has(id));
    });
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (!zoom) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setZoom(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  const sources = [officialOk ? `/photos/${id}.jpg` : null, itemPhoto, catPhoto].filter(Boolean);

  if (officialOk === null) {
    return <div className="h-full w-full bg-beige" />;
  }
  if (step >= sources.length) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-beige">
        <BeanMark className="h-6 w-6 text-brun/30" />
      </div>
    );
  }
  const src = sources[step];
  return (
    <>
      <button
        type="button"
        onClick={() => setZoom(true)}
        aria-label={`${alt} — ${t("galerie.open")}`}
        title={t("galerie.open")}
        data-testid={`menu-photo-zoom-${id}`}
        className="group relative block h-full w-full cursor-zoom-in"
      >
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setStep((s) => s + 1)}
          className="h-full w-full object-cover"
        />
        <span className="absolute inset-0 flex items-center justify-center bg-brunprofond/45 opacity-0 transition-opacity duration-300 group-focus-visible:opacity-100 group-hover:opacity-100">
          <ZoomIn className="h-5 w-5 text-creme" />
        </span>
      </button>
      {createPortal(
        <AnimatePresence>
          {zoom && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 z-[80] flex items-center justify-center bg-brunprofond/95 p-5 md:p-10"
              onClick={() => setZoom(false)}
              data-testid="menu-lightbox"
              role="dialog"
              aria-modal="true"
              aria-label={alt}
            >
              <button
                onClick={() => setZoom(false)}
                data-testid="menu-lightbox-close"
                aria-label={t("galerie.close")}
                className="absolute right-5 top-5 rounded-full border border-creme/30 p-2.5 text-creme transition-colors hover:border-iznik hover:bg-iznik"
              >
                <X className="h-5 w-5" />
              </button>
              <motion.figure
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-3xl"
              >
                <img
                  src={src}
                  alt={alt}
                  className="img-soft max-h-[80vh] w-full object-contain"
                  data-testid="menu-lightbox-image"
                />
                <figcaption className="mt-4 text-center font-serif text-2xl text-creme">
                  {alt}
                </figcaption>
              </motion.figure>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}

// Ligne de menu façon flyer : photo, nom + pointillés + prix, et le texte
// riche en petit (la ligne résumée en doublon est retirée).
function MenuRow({ item, cat, t, i18n }) {
  const meta = t(`items.${item.id}`, { returnObjects: true }) || {};
  const priceStr = Array.isArray(item.price)
    ? item.price.map((p) => formatPrice(i18n.language, p)).join(" / ")
    : formatPrice(i18n.language, item.price);
  const richText = meta.ing || meta.desc;
  const hasPrice = item.price !== undefined && item.price !== null;

  return (
    <article className="flex items-start gap-3.5" data-testid={`menu-item-${item.id}`}>
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-beige sm:h-[72px] sm:w-[72px]" data-testid={`menu-photo-${item.id}`}>
        <ProductImage id={item.id} itemPhoto={item.photo} catPhoto={cat.photo} alt={meta.name || item.id} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline">
          <h3 className="font-serif text-[1.02rem] leading-snug text-brun sm:text-lg">{meta.name}</h3>
          {hasPrice && (
            <>
              <span className="leader" aria-hidden="true" />
              <span className="whitespace-nowrap font-price text-[0.9rem] text-terracotta-fonce" data-testid={`menu-price-${item.id}`}>
                {priceStr}
              </span>
            </>
          )}
        </div>

        {richText && <p className="mt-1.5 text-xs leading-snug text-cafemuted">{richText}</p>}

        {item.extra && (
          <div className="mt-1.5 flex items-baseline text-xs" data-testid={`menu-extra-${item.extra.id}`}>
            <span className="text-brun/85">{t(`items.${item.extra.id}.name`)}</span>
            <span className="leader" aria-hidden="true" />
            <span className="whitespace-nowrap font-price text-xs text-terracotta-fonce">
              {formatPrice(i18n.language, item.extra.price)}
            </span>
          </div>
        )}

        {item.variants && (
          <ul className="mt-1.5 space-y-0.5">
            {item.variants.map((v) => (
              <li key={v.key} className="flex items-baseline text-xs">
                <span className="text-brun/85">{t(`carte.glaces.${v.key}`)}</span>
                <span className="leader" aria-hidden="true" />
                <span className="whitespace-nowrap font-price text-xs text-terracotta-fonce">
                  {formatPrice(i18n.language, v.price)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

// Menu « tout sur une page » : les 11 catégories se suivent, la barre
// collante sert de navigation (saut direct + surlignage automatique).
export default function Carte({ lenisRef }) {
  const { t, i18n } = useTranslation();
  const [active, setActive] = useState(CATEGORIES[0].id);
  const tabRefs = useRef({});

  useEffect(() => {
    const onScroll = () => {
      const threshold = window.innerWidth < 1024 ? 170 : 210;
      let current = CATEGORIES[0].id;
      for (const c of CATEGORIES) {
        const el = document.getElementById(`menu-${c.id}`);
        if (el && el.getBoundingClientRect().top <= threshold) current = c.id;
      }
      const doc = document.documentElement;
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 60) {
        current = CATEGORIES[CATEGORIES.length - 1].id;
      }
      setActive(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Garde l'onglet actif visible dans la barre défilante (mobile).
  useEffect(() => {
    const el = tabRefs.current[active];
    if (el && window.matchMedia("(max-width: 1023px)").matches) {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [active]);

  const goToCat = (e, id) => {
    e.preventDefault();
    const el = document.getElementById(`menu-${id}`);
    if (!el) return;
    const offset = window.innerWidth < 1024 ? -155 : -180;
    const target = el.getBoundingClientRect().top + (window.scrollY || window.pageYOffset) + offset;
    if (lenisRef?.current) lenisRef.current.scrollTo(target, { duration: 1.2 });
    else window.scrollTo({ top: target, behavior: "smooth" });
  };

  return (
    <section id="carte" className="scroll-mt-16 bg-blanccasse py-20 md:py-28">
      <div className="mx-auto max-w-[1400px] px-6 md:px-12">
        <p className="kicker">{t("carte.kicker")}</p>
        <div className="mt-4">
          <p className="inline-flex items-center gap-2 rounded-full border border-iznik/30 bg-iznik/10 px-4 py-2 text-sm font-medium text-brun" data-testid="kitchen-hours">
            <Clock className="h-4 w-4 text-iznik" aria-hidden="true" />
            {t("carte.kitchen_hours")}
          </p>
        </div>

        <div className="no-scrollbar sticky top-16 z-30 -mx-6 mt-10 overflow-x-auto border-b border-brun/10 bg-blanccasse px-6 py-4 md:mx-0 md:px-0">
          <div className="flex flex-nowrap gap-2 lg:flex-wrap lg:justify-center" role="tablist" aria-label={t("carte.kicker")}>
            {CATEGORIES.map((c) => (
              <a
                key={c.id}
                href={`#menu-${c.id}`}
                onClick={(e) => goToCat(e, c.id)}
                ref={(el) => {
                  tabRefs.current[c.id] = el;
                }}
                role="tab"
                aria-selected={active === c.id}
                data-testid={`category-filter-${c.id}`}
                className={`pill ${active === c.id ? "pill--active" : ""}`}
              >
                {t(`carte.categories.${c.id}`)}
              </a>
            ))}
          </div>
        </div>

        <div className="mt-12 space-y-12 md:space-y-16">
          {CATEGORIES.map((c) => (
            <Reveal key={c.id}>
              <section id={`menu-${c.id}`} className="scroll-mt-40 md:scroll-mt-44" data-testid={`menu-category-${c.id}`}>
                <div className="flex items-baseline gap-4">
                  <h3 className="font-serif text-2xl italic text-brun sm:text-3xl">{t(`carte.categories.${c.id}`)}</h3>
                  <span className="hidden h-px flex-1 bg-brun/10 sm:block" aria-hidden="true" />
                </div>
                {c.note && (
                  <p className="mt-2 text-sm italic text-cafemuted" data-testid={`menu-note-${c.id}`}>
                    {t(`carte.notes.${c.note}`)}
                  </p>
                )}
                <div className="mt-6 grid gap-x-10 gap-y-5 md:grid-cols-2 xl:grid-cols-3 xl:gap-x-12">
                  {c.items.map((item) => (
                    <MenuRow key={item.id} item={item} cat={c} t={t} i18n={i18n} />
                  ))}
                  {c.flavorsNote && (
                    <div className="self-start rounded-2xl border border-iznik/25 bg-creme p-5">
                      <p className="text-[0.66rem] font-bold uppercase tracking-[0.2em]" style={{ color: "var(--iznik-fonce)" }}>
                        {t("carte.flavors_label")}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-cafemuted">{t("carte.flavors")}</p>
                    </div>
                  )}
                </div>
              </section>
            </Reveal>
          ))}
        </div>

        <div className="mt-14 border-t border-brun/10 pt-8 text-center">
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-cafemuted" data-testid="allergens-note">
            {t("carte.allergens_note")}
          </p>
        </div>
      </div>
    </section>
  );
}
