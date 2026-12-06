"use client";

import { useEffect, useMemo, useState } from "react";
import { getSupabasePublicClient } from "../lib/supabase";

const fallbackProducts = [
  {
    id: "colourful-headbands",
    category: "hair",
    tag: "Hair accessories",
    title: "Colourful crochet headbands",
    note: "Pick a shade that feels like you.",
    image: "/images/headbands-collage.png",
    alt: "Handmade crochet headbands in several colours",
    background: "#e8ead8",
  },
  {
    id: "bow-hair-ties",
    category: "hair",
    tag: "Hair accessories",
    title: "Bow hair ties",
    note: "A little pop of handmade colour.",
    image: "/images/image.png",
    alt: "Two red crochet bow hair ties",
    background: "#fae4da",
  },
  {
    id: "character-keychains",
    category: "keychains",
    tag: "Keepsakes",
    title: "Character keychains",
    note: "Tiny companions for your keys or bag.",
    image: "/images/keychains-and-hair-ties.png",
    alt: "Small crochet character keychains in bright colours",
    background: "#dcecf0",
  },
  {
    id: "flower-headband",
    category: "hair",
    tag: "Hair accessories",
    title: "Flower detail headband",
    note: "Made in colours you love.",
    image: "/images/black-flower-headband.png",
    alt: "Black crochet headband decorated with a flower",
    background: "#e9def0",
  },
  {
    id: "custom-colour-headband",
    category: "hair",
    tag: "Made to order",
    title: "Your favourite colour",
    note: "Ask Chandu about a custom shade.",
    image: "/images/red-green-headbands.png",
    alt: "Crochet headbands in dark green, red, and black",
    background: "#f6e8c8",
  },
  {
    id: "one-of-a-kind",
    category: "other",
    tag: "More creations",
    title: "Something a little different",
    note: "Ask about other crochet ideas.",
    image: "/images/blue-crochet-favourites.png",
    alt: "A blue crochet piece with small handmade accessories",
    background: "#e3edf0",
  },
];

const instagramUrl = "https://www.instagram.com/crochet_by_chandu/";
const favoritesKey = "crochet-by-chandu-saved-pieces";
const categoryTags = {
  hair: "Hair accessories",
  keychains: "Keychains",
  baby: "Baby & little ones",
  other: "More creations",
};
const productBackgrounds = {
  "colourful-headbands": "#e8ead8",
  "bow-hair-ties": "#fae4da",
  "character-keychains": "#dcecf0",
  "flower-headband": "#e9def0",
  "custom-colour-headband": "#f6e8c8",
  "one-of-a-kind": "#e3edf0",
};

export default function Storefront() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [savedIds, setSavedIds] = useState([]);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  const [products, setProducts] = useState(fallbackProducts);
  const [imageIndexes, setImageIndexes] = useState({});
  const [catalogStatus, setCatalogStatus] = useState({ state: "loading", message: "Connecting to the product catalogue…" });
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [requestStatus, setRequestStatus] = useState(null);
  const [customerEmailInput, setCustomerEmailInput] = useState("");
  const [requestedItemsInput, setRequestedItemsInput] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadProducts() {
      try {
        const { data, error } = await getSupabasePublicClient()
          .from("products")
          .select("slug, name, category, description, image_url, secondary_image_url")
          .eq("is_active", true)
          .order("sort_order", { ascending: true });

        if (error) {
          console.warn("Supabase product catalogue request failed:", error);
          if (isMounted) {
            setCatalogStatus({ state: "fallback", message: `Supabase could not load products: ${error.message}` });
          }
          return;
        }

        if (isMounted) {
          setProducts((data || []).map((product) => ({
            id: product.slug,
            category: product.category,
            tag: categoryTags[product.category] || "Handmade crochet",
            title: product.name,
            note: product.description || "Made by hand with love.",
            image: product.image_url || "/images/crochet-by-chandu-logo.jpg",
            images: [product.image_url, product.secondary_image_url].filter(Boolean),
            alt: `${product.name}, handmade crochet by Crochet by Chandu`,
            background: productBackgrounds[product.slug] || "#f3e4d2",
          })));
          setCatalogStatus({ state: "connected", message: `Connected to Supabase · ${data?.length || 0} product(s) loaded` });
        }
      } catch (error) {
        console.error("Supabase product catalogue could not be initialized:", error);
        if (isMounted) {
          setCatalogStatus({ state: "fallback", message: `Supabase could not load products: ${error.message || "Unknown error"}` });
        }
      }
    }

    loadProducts();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let storedIds = [];
    try {
      const saved = JSON.parse(window.localStorage.getItem(favoritesKey) || "[]");
      if (Array.isArray(saved)) storedIds = saved;
    } catch {
      window.localStorage.removeItem(favoritesKey);
    }
    const timer = window.setTimeout(() => {
      setSavedIds(storedIds);
      setFavoritesLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (favoritesLoaded) {
      window.localStorage.setItem(favoritesKey, JSON.stringify(savedIds));
    }
  }, [favoritesLoaded, savedIds]);

  const savedProducts = useMemo(
    () => products.filter((product) => savedIds.includes(product.id)),
    [products, savedIds],
  );

  const categories = useMemo(() => {
    const productCategories = [...new Set(products.map((product) => product.category).filter(Boolean))];
    const labelFor = (id) => categoryTags[id] || `${id.charAt(0).toUpperCase()}${id.slice(1)}`;
    return [
      { id: "all", label: "All the makes" },
      ...productCategories.map((id) => ({ id, label: labelFor(id) })),
    ];
  }, [products]);

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = activeCategory === "all" || product.category === activeCategory;
      const matchesSaved = !showSavedOnly || savedIds.includes(product.id);
      const matchesSearch = `${product.title} ${product.tag} ${product.note}`
        .toLowerCase()
        .includes(normalizedQuery);
      return matchesCategory && matchesSaved && matchesSearch;
    });
  }, [activeCategory, products, query, savedIds, showSavedOnly]);

  function changeProductImage(id, count, offset) {
    setImageIndexes((current) => ({
      ...current,
      [id]: ((current[id] || 0) + offset + count) % count,
    }));
  }

  function toggleSaved(id) {
    setSavedIds((current) =>
      current.includes(id) ? current.filter((savedId) => savedId !== id) : [...current, id],
    );
  }

  function addItemsToRequest(titles) {
    setRequestedItemsInput((current) => {
      const existing = current.split(/[\n,]/).map((item) => item.trim()).filter(Boolean);
      const additions = titles.filter((title) => !existing.some((item) => item.toLowerCase() === title.toLowerCase()));
      return [...existing, ...additions].join(", ");
    });
    setRequestStatus(null);
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  async function submitRequest(event) {
    event.preventDefault();
    setIsSubmittingRequest(true);
    setRequestStatus(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const customerEmail = String(formData.get("customerEmail") || "").trim();
    const inspirationImage = formData.get("inspirationImage");
    const typedItems = String(formData.get("requestedItems") || "")
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter(Boolean);
    const requestedItems = [...new Set([
      ...savedProducts.map((product) => product.title),
      ...typedItems,
    ])].slice(0, 30);

    try {
      if (requestedItems.length === 0) {
        throw new Error("Please tell Chandu what you’d like to request.");
      }

      const supabase = getSupabasePublicClient();
      let inspirationImagePath = null;

      if (inspirationImage instanceof File && inspirationImage.size > 0) {
        const imageExtensions = {
          "image/jpeg": "jpg",
          "image/png": "png",
          "image/webp": "webp",
        };
        const extension = imageExtensions[inspirationImage.type];

        if (!extension) {
          throw new Error("Please attach a JPG, PNG, or WebP image.");
        }
        if (inspirationImage.size > 5 * 1024 * 1024) {
          throw new Error("Your inspiration image must be 5 MB or smaller.");
        }

        inspirationImagePath = `requests/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("inspiration-images")
          .upload(inspirationImagePath, inspirationImage, {
            contentType: inspirationImage.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;
      }

      const { error } = await supabase.from("enquiries").insert({
        customer_name: String(formData.get("customerName") || "").trim(),
        customer_email: customerEmail || null,
        customer_phone: String(formData.get("customerPhone") || "").trim() || null,
        requested_items: requestedItems,
        message: String(formData.get("message") || "").trim(),
        email_status_updates: Boolean(customerEmail) && formData.get("emailUpdates") === "on",
        inspiration_image_url: inspirationImagePath,
      });

      if (error) throw error;

      form.reset();
      setCustomerEmailInput("");
      setRequestedItemsInput("");
      setRequestStatus({ type: "success", message: "Your request is on its way to Chandu. Thank you for supporting handmade! ♡" });
    } catch (error) {
      console.error("Customer request could not be saved:", error);
      setRequestStatus({ type: "error", message: `We couldn't send your request yet: ${error.message || "Please try again."}` });
    } finally {
      setIsSubmittingRequest(false);
    }
  }

  return (
    <>
      <div className="announcement">Handmade slowly, with a little extra love ✿</div>
      <header className="site-header">
        <div className="nav">
          <a className="brand" href="#home" aria-label="Crochet by Chandu home" onClick={closeMenu}>
            <img className="brand-mark" src="/images/crochet-by-chandu-logo.jpg" alt="" />
            <span className="brand-name">Crochet by Chandu<small>Little loops, lots of love</small></span>
          </a>
          <button
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? "×" : "☰"}
          </button>
          <nav className={`nav-links${menuOpen ? " open" : ""}`} aria-label="Main navigation">
            <a href="#collection" onClick={closeMenu}>Shop the makes</a>
            <a href="#custom" onClick={closeMenu}>Custom ideas</a>
            <a href="#story" onClick={closeMenu}>Our story</a>
            <a href="#contact-details" onClick={closeMenu}>Say hello</a>
            <a className="nav-button" href="#contact" onClick={closeMenu}>Make a request&nbsp; ♡</a>
          </nav>
        </div>
      </header>

      <section className="order-invite" aria-label="Start a crochet order">
        <div><strong>Become part of our Crochet family ♡</strong><span>Found a favourite or have a custom idea? Let’s make something lovely.</span></div>
        <a href="#contact">Start your request&nbsp; ↓</a>
      </section>

      <main>
        <section className="hero" id="home">
          <div className="hero-inner">
            <div className="hero-copy">
              <div className="eyebrow">A tiny handmade corner</div>
              <h1>Soft things.<br /><span>Happy little</span><br />moments.</h1>
              <p>From colourful hair accessories to tiny keepsakes and cosy baby knits, every piece is crocheted by Chandu with care.</p>
              <div className="hero-actions">
                <a className="button" href="#collection">Browse the makes <span aria-hidden="true">♡</span></a>
                <a className="button soft" href="#contact">Dream up a custom piece</a>
              </div>
              <p className="hero-note">Have an idea? Chandu will check what’s possible before confirming.</p>
            </div>
            <div className="hero-art" aria-label="A cheerful collage of handmade crochet pieces">
              <div className="hero-sun" />
              <figure className="hero-photo left"><img src="/images/keychains-and-hair-ties.png" alt="Handmade crochet character keychains" /></figure>
              <figure className="hero-photo main"><img src="/images/black-flower-headband.png" alt="Black crochet headband with a flower detail" /></figure>
              <figure className="hero-photo right"><img src="/images/image.png" alt="Red crochet bow hair ties" /></figure>
              <span className="sticker one" aria-hidden="true">✿</span>
              <span className="sticker two" aria-hidden="true">made<br />with love</span>
            </div>
          </div>
        </section>

        <div className="ribbon">Made by hand&nbsp; ✿ &nbsp;Made to make you smile&nbsp; ✿ &nbsp;Made just for you</div>

        <section className="section" id="collection">
          <div className="section-inner">
            <div className="section-head">
              <div><div className="eyebrow">The happy little collection</div><h2>Pick a little<br />something lovely.</h2></div>
              <p className="section-intro">Here are a few of Chandu’s handmade favourites. Ask about colours and availability—each piece is made with care.</p>
            </div>

            <div className="shop-tools">
              <label className="shop-search">
                <span className="sr-only">Search the collection</span>
                <input
                  type="search"
                  placeholder="Search the little collection…"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <button
                className={`filter favorite-filter${showSavedOnly ? " active" : ""}`}
                type="button"
                aria-pressed={showSavedOnly}
                onClick={() => setShowSavedOnly((show) => !show)}
              >
                ♡ Saved pieces <span>{savedIds.length}</span>
              </button>
            </div>

            <div className="filters" aria-label="Filter products">
              {categories.map((category) => (
                <button
                  className={`filter${activeCategory === category.id ? " active" : ""}`}
                  data-filter={category.id}
                  type="button"
                  aria-pressed={activeCategory === category.id}
                  key={category.id}
                  onClick={() => setActiveCategory(category.id)}
                >
                  {category.label}
                </button>
              ))}
            </div>

            {process.env.NODE_ENV !== "production" && (
              <p className={`catalog-debug catalog-debug-${catalogStatus.state}`} role="status">
                {catalogStatus.message}
              </p>
            )}

            {savedProducts.length > 0 && (
              <div className="favorites-panel" aria-live="polite">
                <div>
                  <div className="eyebrow">Saved with a little love</div>
                  <p>{savedProducts.map((product) => product.title).join(" · ")}</p>
                </div>
                <button className="button" type="button" onClick={() => addItemsToRequest(savedProducts.map((product) => product.title))}>
                  Ask about my saved picks&nbsp; ♡
                </button>
              </div>
            )}

            {visibleProducts.length > 0 ? (
              <div className="product-grid">
                {visibleProducts.map((product) => {
                  const isSaved = savedIds.includes(product.id);
                  return (
                    <article className="product-card" data-product-id={product.id} key={product.id}>
                      <div className="product-photo" style={{ "--photo-bg": product.background }}>
                        {(() => {
                          const images = product.images?.length ? product.images : [product.image];
                          const imageIndex = (imageIndexes[product.id] || 0) % images.length;
                          return (
                            <>
                              <img className={imageIndex === 0 ? "product-original-image" : "product-worn-image"} src={images[imageIndex]} alt={imageIndex === 0 ? product.alt : `AI styled inspiration for ${product.title}`} loading="lazy" />
                              {imageIndex === 1 && <span className="product-image-label">AI styled inspiration</span>}
                              {images.length > 1 && <div className="product-image-controls" aria-label={`Photos of ${product.title}`}><button className="gallery-arrow gallery-arrow-prev" type="button" aria-label="Previous product photo" onClick={() => changeProductImage(product.id, images.length, -1)} /><span>{imageIndex + 1} / {images.length}</span><button className="gallery-arrow gallery-arrow-next" type="button" aria-label="Next product photo" onClick={() => changeProductImage(product.id, images.length, 1)} /></div>}
                            </>
                          );
                        })()}
                        <button
                          className="favorite-toggle"
                          type="button"
                          aria-label={`${isSaved ? "Remove" : "Save"} ${product.title} ${isSaved ? "from" : "to"} saved pieces`}
                          aria-pressed={isSaved}
                          onClick={() => toggleSaved(product.id)}
                        >
                          {isSaved ? "♥" : "♡"}
                        </button>
                      </div>
                      <div className="product-info">
                        <span className="product-tag">{product.tag}</span>
                        <h3 className="product-title">{product.title}</h3>
                        <p className="product-note">{product.note}</p>
                        <div className="product-actions">
                          <button className="product-request" type="button" onClick={() => addItemsToRequest([product.title])}>Add to my request&nbsp; ↓</button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="no-results">No pieces match just yet. Try another search or ask Chandu about a custom idea.</p>
            )}
          </div>
        </section>

        <section className="section" id="featured-post">
          <div className="section-inner social-showcase">
            <img src="/images/black-floral-headband-showcase.jpg" alt="Crochet by Chandu showcase of a black crochet headband with yellow-centered flowers" loading="lazy" />
            <div className="social-copy">
              <div className="eyebrow">A little favourite from Instagram</div>
              <h2>Black florals,<br />made by hand.</h2>
              <p>A closer look at Chandu’s black floral crochet headband, styled for a cosy, cheerful moment. Ask about colours or custom details.</p>
              <div className="hero-actions">
                <button className="button" type="button" onClick={() => addItemsToRequest(["Black floral headband"])}>Ask about this piece&nbsp; ♡</button>
                <a className="button soft" href={instagramUrl} target="_blank" rel="noopener noreferrer">Visit Instagram&nbsp; ↗</a>
              </div>
            </div>
          </div>
        </section>

        <section className="section custom-wrap" id="custom">
          <div className="section-inner custom-panel">
            <div>
              <div className="eyebrow">Small things for little ones</div>
              <h2>Cosy stitches,<br />made with care.</h2>
              <p>Chandu also makes baby pieces, including small sweaters, headbands, gloves and socks. Have another custom idea? Share it, and Chandu will let you know what’s feasible before confirming your order.</p>
              <a className="button" href="#contact">Ask about a custom idea&nbsp; ♡</a>
            </div>
            <div className="baby-list" aria-label="Baby crochet items">
              <div className="baby-chip" style={{ "--chip": "#f7d9d2" }}><span>🧶</span>Small sweaters</div>
              <div className="baby-chip" style={{ "--chip": "#e2d8ef" }}><span>🌼</span>Headbands</div>
              <div className="baby-chip" style={{ "--chip": "#dce9d4" }}><span>🧤</span>Cosy gloves</div>
              <div className="baby-chip" style={{ "--chip": "#f6e6b7" }}><span>🧦</span>Little socks</div>
            </div>
          </div>
        </section>

        <section className="section" id="story">
          <div className="section-inner story-grid">
            <div className="story-art"><img className="story-logo" src="/images/crochet-by-chandu-logo.jpg" alt="Crochet by Chandu logo with the words Little loops, lots of love" /></div>
            <div className="story-copy">
              <div className="eyebrow">A note from Chandu</div>
              <h2>One loop at a time.</h2>
              <p>Crochet by Chandu is a small handmade business built around the joy of making. Each piece starts with yarn, a hook, and a little imagination—then grows one loop at a time.</p>
              <p>Thank you for supporting handmade work and the care that goes into every stitch.</p>
              <a className="button soft" href="#collection">See the little collection&nbsp; ↗</a>
            </div>
          </div>
        </section>

        <section className="section" id="contact">
          <div className="section-inner">
            <div className="request-heading">
              <div className="eyebrow">Ready to make it yours?</div>
              <h2>Let’s start with your idea.</h2>
              <p>Tell Chandu what you have in mind. She’ll check what’s possible and get back to you personally.</p>
            </div>
            <form className="enquiry-form" onSubmit={submitRequest}>
              <div className="enquiry-form-heading">
                <span className="contact-request-icon" aria-hidden="true">♡</span>
                <div><strong>A little note to Chandu</strong><p>Your contact details are used to reply about your request. No account needed.</p></div>
              </div>
              <div className="enquiry-fields">
                <label className="enquiry-field">
                  <span>Your name <b aria-hidden="true">*</b></span>
                  <input name="customerName" type="text" autoComplete="name" maxLength={120} required />
                </label>
                <label className="enquiry-field">
                  <span>Email address <small>(optional)</small></span>
                  <input name="customerEmail" type="email" autoComplete="email" maxLength={254} value={customerEmailInput} onChange={(event) => setCustomerEmailInput(event.target.value)} />
                </label>
                <label className="enquiry-field">
                  <span>Phone number <b aria-hidden="true">*</b></span>
                  <input name="customerPhone" type="tel" autoComplete="tel" maxLength={40} required />
                </label>
                <label className="enquiry-field enquiry-field-wide">
                  <span>What would you like? <b aria-hidden="true">*</b></span>
                  <textarea name="requestedItems" rows={3} maxLength={1200} required={savedProducts.length === 0} value={requestedItemsInput} onChange={(event) => setRequestedItemsInput(event.target.value)} placeholder="A floral headband in lavender, baby socks, a little keychain…" />
                  <small>Separate different pieces with commas or put each on a new line.</small>
                </label>
                <label className="enquiry-field enquiry-field-wide">
                  <span>Your message <small>(optional)</small></span>
                  <textarea name="message" rows={4} maxLength={4000} placeholder="Share colours, sizes, a date you have in mind, or any details that will help Chandu check what’s possible." />
                </label>
                <label className="enquiry-field enquiry-field-wide">
                  <span>Inspiration image <small>(optional)</small></span>
                  <input
                    name="inspirationImage"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                  />
                  <small>Choose one JPG, PNG, or WebP image up to 5 MB.</small>
                </label>
              </div>
              {savedProducts.length > 0 && (
                <p className="enquiry-saved-note">Your saved favourites will be included with this request: {savedProducts.map((product) => product.title).join(", ")}.</p>
              )}
              <label className="enquiry-consent">
                <input name="emailUpdates" type="checkbox" disabled={!customerEmailInput.trim()} />
                <span>I’d like email updates about this request when that feature is available.</span>
              </label>
              {requestStatus && (
                <p className={`enquiry-feedback enquiry-feedback-${requestStatus.type}`} role="status">
                  {requestStatus.message}
                </p>
              )}
              <div className="enquiry-submit-row">
                <small>Fields marked * are required. No account needed.</small>
                <button className="button" type="submit" disabled={isSubmittingRequest}>
                  {isSubmittingRequest ? "Sending your note…" : "Send my request ♡"}
                </button>
              </div>
            </form>
            <div className="contact-layout" id="contact-details">
              <div className="contact-copy">
                <div className="eyebrow">Questions, ideas, or just a hello</div>
                <h2>Say hello to Chandu.</h2>
                <p>For a quick question, an order update, or a little hello, reach out here—or follow along on Instagram.</p>
                <div className="contact-links">
                  <a className="contact-link" href="mailto:crochetbychandu@gmail.com"><span className="contact-icon">✉</span><span><small>Email</small><strong>crochetbychandu@gmail.com</strong></span></a>
                  <a className="contact-link" href="tel:+919731132404"><span className="contact-icon">☎</span><span><small>Phone</small><strong>+91 97311 32404</strong></span></a>
                </div>
              </div>
              <a className="instagram-card" href={instagramUrl} target="_blank" rel="noopener noreferrer">
                <img src="/images/instagram-qr.jpg" alt="Scan this QR code to find Crochet by Chandu on Instagram" loading="lazy" />
                <span><small>Follow along on Instagram</small><strong>@crochet_by_chandu&nbsp; ↗</strong></span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <a className="brand" href="#home"><img className="brand-mark" src="/images/crochet-by-chandu-logo.jpg" alt="" /><span className="brand-name">Crochet by Chandu<small>Little loops, lots of love</small></span></a>
          <nav className="footer-links" aria-label="Footer navigation">
            <a href="#collection">Collection</a><a href="#custom">Custom ideas</a><a href="#story">Our story</a><a href="#contact">Contact</a><a href="/admin">Owner studio</a>
          </nav>
        </div>
        <div className="copyright">© 2026 Crochet by Chandu · Handmade slowly, with love.</div>
      </footer>
    </>
  );
}
