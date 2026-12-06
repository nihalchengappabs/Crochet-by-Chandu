"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "../../lib/supabase";

const OWNER_EMAIL = "crochetbychandu@gmail.com";
const STATUSES = ["new", "reviewing", "accepted", "in_progress", "ready", "completed", "not_feasible"];
const STATUS_LABELS = {
  new: "New", reviewing: "Reviewing", accepted: "Accepted", in_progress: "In progress",
  ready: "Ready", completed: "Completed", not_feasible: "Not feasible",
};
const CATEGORY_LABELS = { hair: "Hair accessories", keychains: "Keychains", baby: "Baby & little ones", other: "More creations" };
const SHOP_TAGS = { hair: "Hair accessories", keychains: "Keepsakes", baby: "Baby & little ones", other: "More creations" };
const EMPTY_PRODUCT = { name: "", category: "hair", description: "", image_url: "", secondary_image_url: "", is_active: true, sort_order: 0 };
const DEFAULT_PHOTO_EDIT = { rotation: 0, crop: "original", zoom: 1, brightness: 100, manualCrop: null };
const PHOTO_CROP_RATIOS = { original: 4 / 3, square: 1, portrait: 4 / 5, landscape: 4 / 3 };

function photoHasEdits(settings) {
  return settings.rotation % 360 !== 0 || settings.crop !== "original" || settings.zoom !== 1 || settings.brightness !== 100;
}

async function processProductPhoto(source, settings) {
  const sourceUrl = source instanceof Blob ? URL.createObjectURL(source) : source;
  const shouldRevoke = source instanceof Blob;
  try {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = sourceUrl;
    await image.decode();

    const rotation = ((settings.rotation % 360) + 360) % 360;
    const sideways = rotation === 90 || rotation === 270;
    const rotated = document.createElement("canvas");
    rotated.width = sideways ? image.naturalHeight : image.naturalWidth;
    rotated.height = sideways ? image.naturalWidth : image.naturalHeight;
    const rotateContext = rotated.getContext("2d");
    if (!rotateContext) throw new Error("Photo editing is not available in this browser.");
    rotateContext.translate(rotated.width / 2, rotated.height / 2);
    rotateContext.rotate((rotation * Math.PI) / 180);
    rotateContext.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);

    let sx = 0;
    let sy = 0;
    let cropWidth = rotated.width;
    let cropHeight = rotated.height;
    if (settings.crop === "manual" && settings.manualCrop?.width > 0 && settings.manualCrop?.height > 0) {
      sx = settings.manualCrop.x * rotated.width;
      sy = settings.manualCrop.y * rotated.height;
      cropWidth = settings.manualCrop.width * rotated.width;
      cropHeight = settings.manualCrop.height * rotated.height;
    } else if (settings.crop !== "original" && settings.crop !== "manual") {
      const ratio = PHOTO_CROP_RATIOS[settings.crop];
      if (cropWidth / cropHeight > ratio) cropWidth = cropHeight * ratio;
      else cropHeight = cropWidth / ratio;
      sx = (rotated.width - cropWidth) / 2;
      sy = (rotated.height - cropHeight) / 2;
    }
    const centerX = sx + cropWidth / 2;
    const centerY = sy + cropHeight / 2;
    cropWidth /= settings.zoom;
    cropHeight /= settings.zoom;
    sx = Math.max(0, Math.min(rotated.width - cropWidth, centerX - cropWidth / 2));
    sy = Math.max(0, Math.min(rotated.height - cropHeight, centerY - cropHeight / 2));
    const scale = Math.min(1, 1800 / Math.max(cropWidth, cropHeight));
    const output = document.createElement("canvas");
    output.width = Math.max(1, Math.round(cropWidth * scale));
    output.height = Math.max(1, Math.round(cropHeight * scale));
    const outputContext = output.getContext("2d");
    if (!outputContext) throw new Error("Photo editing is not available in this browser.");
    outputContext.filter = `brightness(${settings.brightness}%)`;
    outputContext.drawImage(rotated, sx, sy, cropWidth, cropHeight, 0, 0, output.width, output.height);
    const blob = await new Promise((resolve, reject) => output.toBlob((value) => value ? resolve(value) : reject(new Error("Could not prepare the edited photo.")), "image/jpeg", 0.9));
    return new File([blob], "edited-product-photo.jpg", { type: "image/jpeg" });
  } catch (error) {
    if (error.name === "SecurityError") throw new Error("This photo can’t be edited from its current location. Upload it again from your device, then apply the edits.");
    throw error;
  } finally {
    if (shouldRevoke) URL.revokeObjectURL(sourceUrl);
  }
}

function PhotoCropPreview({ src, rotation, crop, manualCrop, zoom, brightness, onManualCropChange, label }) {
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 4, height: 3 });
  const [dragStart, setDragStart] = useState(null);

  useEffect(() => {
    if (!src || !canvasRef.current) return undefined;
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled || !canvasRef.current) return;
      const angle = ((rotation % 360) + 360) % 360;
      const sideways = angle === 90 || angle === 270;
      const width = sideways ? image.naturalHeight : image.naturalWidth;
      const height = sideways ? image.naturalWidth : image.naturalHeight;
      const canvas = canvasRef.current;
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      context.translate(width / 2, height / 2);
      context.rotate((angle * Math.PI) / 180);
      context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
      setDimensions({ width, height });
    };
    image.src = src;
    return () => { cancelled = true; image.onload = null; };
  }, [rotation, src]);

  function getPoint(event) {
    const bounds = stageRef.current.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width)),
      y: Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height)),
    };
  }

  function handlePointerDown(event) {
    if (crop !== "manual" || !src) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = getPoint(event);
    setDragStart(point);
    onManualCropChange({ ...point, width: 0, height: 0 });
  }

  function handlePointerMove(event) {
    if (!dragStart || crop !== "manual") return;
    const point = getPoint(event);
    onManualCropChange({ x: Math.min(dragStart.x, point.x), y: Math.min(dragStart.y, point.y), width: Math.abs(point.x - dragStart.x), height: Math.abs(point.y - dragStart.y) });
  }

  function handlePointerUp() {
    if (manualCrop && (manualCrop.width < 0.04 || manualCrop.height < 0.04)) onManualCropChange(null);
    setDragStart(null);
  }

  const ratio = dimensions.width / dimensions.height;
  const stageWidth = Math.min(260, 220 * ratio);
  let selection = null;
  if (crop === "manual" && manualCrop?.width > 0 && manualCrop?.height > 0) {
    selection = { ...manualCrop };
  } else if (["square", "portrait", "landscape"].includes(crop)) {
    const targetRatio = PHOTO_CROP_RATIOS[crop];
    selection = ratio > targetRatio
      ? { x: (1 - targetRatio / ratio) / 2, y: 0, width: targetRatio / ratio, height: 1 }
      : { x: 0, y: (1 - ratio / targetRatio) / 2, width: 1, height: ratio / targetRatio };
  }
  if (selection && zoom > 1) {
    const width = selection.width / zoom;
    const height = selection.height / zoom;
    selection = { x: selection.x + (selection.width - width) / 2, y: selection.y + (selection.height - height) / 2, width, height };
  }
  return (
    <div className={`photo-crop-stage${crop === "manual" ? " is-manual" : ""}`} ref={stageRef} style={{ width: `min(100%, ${stageWidth}px)`, aspectRatio: `${ratio}` }} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp}>
      {src ? <canvas ref={canvasRef} aria-label={`${label} crop preview`} style={{ filter: `brightness(${brightness}%)` }} /> : <span>Choose a photo to begin</span>}
      {crop === "manual" && src && <span className="photo-crop-instruction">Drag to draw your crop</span>}
      {selection && <span className="photo-crop-selection" style={{ left: `${selection.x * 100}%`, top: `${selection.y * 100}%`, width: `${selection.width * 100}%`, height: `${selection.height * 100}%` }} />}
    </div>
  );
}

function ProductPhotoEditor({ label, inputName, imageUrl, settings, onSettingsChange }) {
  const [filePreview, setFilePreview] = useState("");
  useEffect(() => () => { if (filePreview) URL.revokeObjectURL(filePreview); }, [filePreview]);
  const update = (changes) => onSettingsChange({ ...settings, ...changes });

  return (
    <fieldset className="photo-editor">
      <legend>{label}</legend>
      <label className="photo-edit-upload">Choose a replacement photo<input name={inputName} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) setFilePreview(URL.createObjectURL(file)); }} /><small>JPG, PNG, or WebP · max 10 MB</small></label>
      <PhotoCropPreview src={filePreview || imageUrl} rotation={settings.rotation} crop={settings.crop} manualCrop={settings.manualCrop} zoom={settings.zoom} brightness={settings.brightness} onManualCropChange={(manualCrop) => onSettingsChange({ ...settings, manualCrop })} label={label} />
      <div className="photo-edit-buttons"><button type="button" className="admin-secondary" onClick={() => update({ rotation: (settings.rotation + 270) % 360 })}>Rotate left</button><button type="button" className="admin-secondary" onClick={() => update({ rotation: (settings.rotation + 90) % 360 })}>Rotate right</button></div>
      <label className="photo-edit-select">Crop shape<select value={settings.crop} onChange={(event) => update({ crop: event.target.value })}><option value="original">Original ratio</option><option value="square">Square</option><option value="portrait">Portrait · 4:5</option><option value="landscape">Landscape · 4:3</option><option value="manual">Manual crop</option></select></label>
      {settings.crop === "manual" && <button type="button" className="photo-edit-reset" onClick={() => update({ manualCrop: null })}>Clear manual crop</button>}
      <label className="photo-edit-range">Zoom<input type="range" min="1" max="2" step="0.05" value={settings.zoom} onChange={(event) => update({ zoom: Number(event.target.value) })} /><span>{Math.round(settings.zoom * 100)}%</span></label>
      <label className="photo-edit-range">Brightness<input type="range" min="75" max="125" step="1" value={settings.brightness} onChange={(event) => update({ brightness: Number(event.target.value) })} /><span>{settings.brightness}%</span></label>
      <button type="button" className="photo-edit-reset" onClick={() => update(DEFAULT_PHOTO_EDIT)}>Reset photo edits</button>
    </fieldset>
  );
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function getProductImages(product) {
  return [product.image_url, product.secondary_image_url].filter(Boolean);
}

function slugify(value) {
  return value.toLowerCase().trim().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default function AdminDashboard() {
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [email, setEmail] = useState(OWNER_EMAIL);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("enquiries");
  const [enquiries, setEnquiries] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [signedImages, setSignedImages] = useState({});
  const [editingProduct, setEditingProduct] = useState(null);
  const [previewProduct, setPreviewProduct] = useState(null);
  const [previewImageIndex, setPreviewImageIndex] = useState(0);
  const [photoEdits, setPhotoEdits] = useState([{ ...DEFAULT_PHOTO_EDIT }, { ...DEFAULT_PHOTO_EDIT }]);

  function openProductEditor(product) {
    setEditingProduct(product);
    setPreviewProduct(product);
    setPreviewImageIndex(0);
    setPhotoEdits([{ ...DEFAULT_PHOTO_EDIT }, { ...DEFAULT_PHOTO_EDIT }]);
  }

  function closeProductPreview() {
    setPreviewProduct(null);
    setEditingProduct(null);
  }

  function changePhotoEdit(index, settings) {
    setPhotoEdits((current) => current.map((value, photoIndex) => photoIndex === index ? settings : value));
  }

  useEffect(() => {
    if (!previewProduct) return;
    function closeOnEscape(event) {
      if (event.key === "Escape") closeProductPreview();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [previewProduct]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setAuthError(error.message);
      setSession(data?.session || null);
      setAuthReady(true);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });
    return () => subscription.unsubscribe();
  }, [supabase]);

  const loadDashboard = useCallback(async () => {
    if (!supabase || !session) return;
    setLoading(true);
    setNotice("");
    const [enquiryResult, productResult] = await Promise.all([
      supabase.from("enquiries").select("id, customer_name, customer_email, customer_phone, requested_items, message, inspiration_image_url, status, status_note, created_at").order("created_at", { ascending: false }).limit(200),
      supabase.from("products").select("id, slug, name, category, description, image_url, secondary_image_url, is_active, sort_order").order("sort_order", { ascending: true }).order("name", { ascending: true }),
    ]);
    const errors = [enquiryResult.error, productResult.error].filter(Boolean);
    if (enquiryResult.data) setEnquiries(enquiryResult.data);
    if (productResult.data) setProducts(productResult.data);
    if (errors.length) setNotice(`Could not load everything: ${errors.map((error) => error.message).join(" · ")}`);
    setLoading(false);
  }, [session, supabase]);

  useEffect(() => {
    const timer = window.setTimeout(() => { loadDashboard(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  useEffect(() => {
    if (!supabase || !session) return;
    let cancelled = false;
    async function makeImageLinks() {
      const paths = [...new Set(enquiries.map((item) => item.inspiration_image_url).filter(Boolean))];
      for (const path of paths) {
        if (signedImages[path]) continue;
        const { data, error } = await supabase.storage.from("inspiration-images").createSignedUrl(path, 3600);
        if (!cancelled && !error && data?.signedUrl) setSignedImages((current) => ({ ...current, [path]: data.signedUrl }));
      }
    }
    makeImageLinks();
    return () => { cancelled = true; };
  }, [enquiries, session, signedImages, supabase]);

  const visibleEnquiries = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      const matchesStatus = filterStatus === "all" || item.status === filterStatus;
      const haystack = [item.customer_name, item.customer_email, item.customer_phone, item.message, ...(item.requested_items || [])].join(" ").toLowerCase();
      return matchesStatus && (!needle || haystack.includes(needle));
    });
  }, [enquiries, filterStatus, search]);

  async function signIn(event) {
    event.preventDefault();
    setBusy(true);
    setAuthError("");
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail !== OWNER_EMAIL) {
      setAuthError(`This owner area is restricted to ${OWNER_EMAIL}.`);
      setBusy(false);
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
    if (error) setAuthError(error.message.includes("Invalid login")
      ? "Sign-in didn’t work. Check your password, or create the owner user in Supabase Authentication first."
      : error.message);
    setBusy(false);
  }

  async function signOut() {
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    if (error) setNotice(error.message);
    setBusy(false);
  }

  async function updateEnquiry(id, changes) {
    const { error } = await supabase.from("enquiries").update(changes).eq("id", id);
    if (error) { setNotice(`Could not update request: ${error.message}`); return; }
    setEnquiries((current) => current.map((item) => item.id === id ? { ...item, ...changes } : item));
    setNotice("Request updated.");
  }

  async function saveProduct(event) {
    event.preventDefault();
    if (!editingProduct) return;
    setBusy(true);
    setNotice("");
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") || "").trim();
    const image = formData.get("image");
    const secondImage = formData.get("secondary_image");
    let imageUrl = String(formData.get("image_url") || "").trim() || null;
    let secondImageUrl = String(formData.get("secondary_image_url") || "").trim() || null;
    try {
      const uploadProductPhoto = async (file, existingUrl, settings) => {
        const hasFile = file instanceof File && file.size > 0;
        const needsEdit = photoHasEdits(settings);
        if (!hasFile && !needsEdit) return existingUrl;
        if (hasFile && file.size > 10 * 1024 * 1024) throw new Error("Product photos must be 10 MB or smaller.");
        const source = hasFile ? file : existingUrl;
        if (!source) return null;
        const uploadFile = needsEdit ? await processProductPhoto(source, settings) : file;
        const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[uploadFile.type];
        if (!ext) throw new Error("Choose a JPG, PNG, or WebP photo.");
        const path = `catalog/${crypto.randomUUID()}.${ext}`;
        const { data, error } = await supabase.storage.from("product-images").upload(path, uploadFile, { contentType: uploadFile.type, upsert: false });
        if (error) throw error;
        return supabase.storage.from("product-images").getPublicUrl(data.path).data.publicUrl;
      };
      imageUrl = await uploadProductPhoto(image, imageUrl, photoEdits[0]) || imageUrl;
      secondImageUrl = await uploadProductPhoto(secondImage, secondImageUrl, photoEdits[1]) || secondImageUrl;
      const values = {
        name,
        category: String(formData.get("category")),
        description: String(formData.get("description") || "").trim(),
        image_url: imageUrl,
        secondary_image_url: secondImageUrl,
        is_active: formData.get("is_active") === "on",
        sort_order: Number(formData.get("sort_order") || 0),
      };
      const query = editingProduct.id
        ? supabase.from("products").update(values).eq("id", editingProduct.id)
        : supabase.from("products").insert({ ...values, slug: `${slugify(name) || "crochet-piece"}-${crypto.randomUUID().slice(0, 8)}` });
      const { error } = await query;
      if (error) throw error;
      if (previewProduct && editingProduct.id === previewProduct.id) setPreviewProduct({ ...previewProduct, ...values });
      setEditingProduct(null);
      setNotice("Product saved.");
      await loadDashboard();
    } catch (error) {
      setNotice(`Product could not be saved: ${error.message}`);
    } finally {
      setBusy(false);
    }
  }

  function renderProductEditor(product, extraClass = "") {
    return <form className={`product-editor ${extraClass}`} onSubmit={saveProduct} key={`product-editor-${product.id || "new"}`}>
      <div className="editor-title"><h3>{product.id ? "Edit this piece" : "Add a new piece"}</h3><button type="button" className="admin-secondary" onClick={() => setEditingProduct(null)}>Close editor</button></div>
      <div className="editor-grid">
        <label>Product name<input name="name" defaultValue={product.name} required maxLength={120} /></label>
        <label>Category<select name="category" defaultValue={product.category || "hair"}>{Object.entries(CATEGORY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="editor-wide">Description<textarea name="description" rows={3} defaultValue={product.description} maxLength={500} /></label>
        <ProductPhotoEditor label="Product photo" inputName="image" imageUrl={product.image_url} settings={photoEdits[0]} onSettingsChange={(settings) => changePhotoEdit(0, settings)} />
        <input type="hidden" name="image_url" value={product.image_url || ""} readOnly />
        <ProductPhotoEditor label="Second photo" inputName="secondary_image" imageUrl={product.secondary_image_url} settings={photoEdits[1]} onSettingsChange={(settings) => changePhotoEdit(1, settings)} />
        <input type="hidden" name="secondary_image_url" value={product.secondary_image_url || ""} readOnly />
        <label>Display order<input name="sort_order" type="number" defaultValue={product.sort_order ?? products.length * 10} /></label>
        <label className="active-toggle"><input name="is_active" type="checkbox" defaultChecked={product.is_active !== false} /> Show in customer shop</label>
      </div>
      <button className="button" type="submit" disabled={busy}>{busy ? "Saving…" : "Save product ♡"}</button>
    </form>;
  }

  if (!authReady) return <main className="admin-shell"><p className="admin-loading">Opening the owner studio…</p></main>;

  if (!session) return (
    <main className="admin-shell">
      <Link className="admin-back" href="/">← Back to the shop</Link>
      <section className="admin-login-card">
        <img src="/images/crochet-by-chandu-logo.jpg" alt="" />
        <p className="eyebrow">Crochet by Chandu</p>
        <h1>Welcome to your<br />owner studio.</h1>
        <p className="admin-subtitle">Sign in to manage customer requests and the little collection.</p>
        <form className="admin-form" onSubmit={signIn}>
          <label>Email<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          {authError && <p className="admin-error" role="alert">{authError}</p>}
          <button className="button" type="submit" disabled={busy || !supabase}>{busy ? "Signing in…" : "Sign in ♡"}</button>
        </form>
        <p className="admin-small">This little space is just for your shop.</p>
      </section>
    </main>
  );

  if (session.user?.email?.toLowerCase() !== OWNER_EMAIL) return (
    <main className="admin-shell"><section className="admin-login-card"><h1>This account can’t open the owner studio.</h1><p>Sign in with {OWNER_EMAIL}.</p><button className="button" onClick={signOut}>Sign out</button></section></main>
  );

  return (
    <main className="admin-shell admin-workspace">
      <header className="admin-topbar">
        <Link className="admin-brand" href="/"><img src="/images/crochet-by-chandu-logo.jpg" alt="" /><span><strong>Owner studio</strong><small>Crochet by Chandu</small></span></Link>
        <div className="admin-user"><span>{session.user.email}</span><button className="admin-secondary" onClick={signOut} disabled={busy}>Sign out</button></div>
      </header>
      <section className="admin-welcome"><div><p className="eyebrow">Chandu’s little workspace</p><h1>Your handmade shop,<br /><span>all in one place.</span></h1><p>Your customer notes, custom requests, and crochet collection, ready whenever you need them.</p></div><div className="admin-counts"><div><strong>{enquiries.length}</strong><span>customer notes</span></div><div><strong>{products.length}</strong><span>crochet pieces</span></div></div></section>
      <div className="admin-tabs" role="tablist" aria-label="Owner studio sections">
        <button role="tab" aria-selected={tab === "enquiries"} className={tab === "enquiries" ? "selected" : ""} onClick={() => setTab("enquiries")}>Customer requests <span>{enquiries.filter((item) => item.status === "new").length}</span></button>
        <button role="tab" aria-selected={tab === "products"} className={tab === "products" ? "selected" : ""} onClick={() => setTab("products")}>Product collection</button>
        <button className="admin-refresh" onClick={loadDashboard} disabled={loading}>{loading ? "Refreshing…" : "↻ Refresh"}</button>
      </div>
      {notice && <p className="admin-notice" role="status">{notice}</p>}
      {tab === "enquiries" ? <section className="admin-section">
        <div className="admin-section-heading"><div><h2>Your customer notes</h2><p>New requests appear first. Update a status after you’ve replied or confirmed the details.</p></div></div>
        <div className="admin-controls"><input type="search" placeholder="Search name, phone, request…" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search requests" /><select value={filterStatus} onChange={(event) => setFilterStatus(event.target.value)} aria-label="Filter requests by status"><option value="all">All statuses</option>{STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}</select></div>
        {loading && enquiries.length === 0 ? <p className="admin-empty">Loading customer requests…</p> : visibleEnquiries.length === 0 ? <p className="admin-empty">No requests match this view yet. New customer notes will appear here.</p> : <div className="enquiry-list">{visibleEnquiries.map((item) => <article className="owner-enquiry" key={item.id}>
          <div className="owner-enquiry-head"><div><span className={`status-pill status-${item.status}`}>{STATUS_LABELS[item.status] || item.status}</span><h3>{item.customer_name}</h3><small>{formatDate(item.created_at)}</small></div><label className="status-control">Request status<select value={item.status} onChange={(event) => updateEnquiry(item.id, { status: event.target.value })}>{STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}</select></label></div>
          <div className="owner-contact-row"><a href={`tel:${item.customer_phone}`}>☎ {item.customer_phone || "No phone provided"}</a>{item.customer_email && <a href={`mailto:${item.customer_email}`}>✉ {item.customer_email}</a>}</div>
          <div className="owner-request-items"><strong>Would like</strong><p>{(item.requested_items || []).join(" · ") || "No items listed"}</p></div>
          {item.message && <div className="owner-message"><strong>Message</strong><p>{item.message}</p></div>}
          {item.inspiration_image_url && (signedImages[item.inspiration_image_url] ? <a className="owner-inspiration" href={signedImages[item.inspiration_image_url]} target="_blank" rel="noreferrer"><img src={signedImages[item.inspiration_image_url]} alt={`Inspiration image from ${item.customer_name}`} /><span>View inspiration photo ↗</span></a> : <p className="admin-small">Loading private inspiration photo…</p>)}
          <label className="status-note">Your private note (optional)<textarea rows={2} maxLength={1000} defaultValue={item.status_note || ""} placeholder="Add a reminder about this request…" onBlur={(event) => { if (event.target.value !== (item.status_note || "")) updateEnquiry(item.id, { status_note: event.target.value }); }} /></label>
        </article>)}</div>}
      </section> : <section className="admin-section">
        <div className="admin-section-heading"><div><h2>Your crochet collection</h2><p>Add a piece, update its details, or tuck it away from the shop for now.</p></div><button className="button" onClick={() => { setEditingProduct({ ...EMPTY_PRODUCT }); setPreviewProduct(null); setPhotoEdits([{ ...DEFAULT_PHOTO_EDIT }, { ...DEFAULT_PHOTO_EDIT }]); }}>＋ Add a piece</button></div>
        {editingProduct && !previewProduct && renderProductEditor(editingProduct)}
        {loading && products.length === 0 ? <p className="admin-empty">Loading your pieces…</p> : <div className="owner-products">{products.map((product) => <article className={`owner-product${product.is_active ? "" : " is-hidden"}`} key={product.id}>
          <div className="owner-product-photo">{product.image_url ? <img src={product.image_url} alt="" /> : <span>🧶</span>}<span className="product-visibility">{product.is_active ? "In shop" : "Tucked away"}</span><button className="product-edit-overlay" type="button" onClick={() => openProductEditor(product)} aria-label={`Edit ${product.name}`}>✎ <span>Edit</span></button></div>
          <div className="owner-product-info"><span>{CATEGORY_LABELS[product.category] || product.category}</span><h3>{product.name}</h3><p>{product.description || "Add a little description when you’re ready."}</p><div className="owner-product-actions"><button className="admin-secondary" onClick={() => { setEditingProduct(null); setPreviewImageIndex(0); setPreviewProduct(product); }}>Preview in shop</button></div></div>
        </article>)}</div>}
      </section>}
      {previewProduct && <div className="admin-preview-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeProductPreview(); }}>
        <section className="admin-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-preview-title">
          <div className="admin-preview-heading"><div><p className="eyebrow">Customer view</p><h2 id="admin-preview-title">A little shop preview</h2></div><button className="admin-preview-close" type="button" onClick={closeProductPreview} aria-label="Close preview">×</button></div>
          <p className="admin-preview-note">This uses the same photo crop and product card styling customers see in the shop.</p>
          <div className={`admin-preview-layout${editingProduct?.id === previewProduct.id ? " has-editor" : ""}`}>
            <article className="product-card admin-preview-card" data-product-id={previewProduct.slug}>
              <div className="product-photo">{(() => {
                const images = getProductImages(previewProduct);
                const imageIndex = images.length ? previewImageIndex % images.length : 0;
                const image = images[imageIndex] || "/images/crochet-by-chandu-logo.jpg";
                const activeEdits = editingProduct?.id === previewProduct.id ? photoEdits[imageIndex] : null;
                const imageStyle = activeEdits ? { transform: `rotate(${activeEdits.rotation}deg) scale(${activeEdits.zoom})`, filter: `brightness(${activeEdits.brightness}%)` } : undefined;
                return <><img src={image} alt={`${previewProduct.name}${imageIndex === 1 ? ", AI styled inspiration" : ""}`} style={imageStyle} />{imageIndex === 1 && <span className="product-image-label">AI styled inspiration</span>}{images.length > 1 && <div className="product-image-controls" aria-label={`Photos of ${previewProduct.name}`}><button className="gallery-arrow gallery-arrow-prev" type="button" aria-label="Previous product photo" onClick={() => setPreviewImageIndex((imageIndex + images.length - 1) % images.length)} /><span>{imageIndex + 1} / {images.length}</span><button className="gallery-arrow gallery-arrow-next" type="button" aria-label="Next product photo" onClick={() => setPreviewImageIndex((imageIndex + 1) % images.length)} /></div>}</>;
              })()}</div>
              <div className="product-info"><span className="product-tag">{SHOP_TAGS[previewProduct.category] || "Handmade crochet"}</span><h3 className="product-title">{previewProduct.name}</h3><p className="product-note">{previewProduct.description || "Made by hand with love."}</p><div className="product-actions"><span className="product-request">Add to my request&nbsp; ↓</span></div></div>
            </article>
            {editingProduct?.id === previewProduct.id ? renderProductEditor(editingProduct, "preview-product-editor") : <aside className="admin-preview-edit-prompt"><p>Want to make a change to this piece?</p><button className="button" type="button" onClick={() => { setEditingProduct(previewProduct); setPhotoEdits([{ ...DEFAULT_PHOTO_EDIT }, { ...DEFAULT_PHOTO_EDIT }]); }}>Edit this piece</button></aside>}
          </div>
        </section>
      </div>}
      <footer className="admin-footer"><Link href="/">← Back to your shop</Link></footer>
    </main>
  );
}
