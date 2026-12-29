import React, { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";
import axios from "axios";
import API from "../../utils/api";
import {
  FiPlus, FiEdit2, FiTrash2, FiRefreshCw, FiChevronUp,
  FiChevronDown, FiEye, FiEyeOff, FiX, FiImage,
  FiAlertTriangle, FiLink, FiTag, FiCheckCircle, FiUpload,
} from "react-icons/fi";

/* ─── Reliable API instance ────────────────────────────── */
const getApiInstance = () => {
  let instance;
  if (API && typeof API.get === "function") {
    instance = API;
  } else {
    const baseURL =
      typeof API === "string"
        ? API
        : import.meta.env.VITE_API_URL || "http://localhost:8000";
    instance = axios.create({ baseURL });
  }
  instance.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem("accessToken");
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    },
    (error) => Promise.reject(error)
  );
  return instance;
};
const api = getApiInstance();

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/* ─── Default Form State ───────────────────────────────── */
const DEFAULT_FORM = {
  title: "",
  description: "",
  image: "",
  imageFile: null,       // new File upload
  imagePreview: "",      // object URL for preview
  category: "",
  buttonText: "Read More",
  alt: "",
  link: "/news",
  order: 0,
  isActive: true,
};

/* ─── Slide Preview Component ──────────────────────────── */
const SlidePreview = ({ slide, large = false }) => {
  const imageSrc =
    slide.imagePreview || (typeof slide.image === "string" ? slide.image : "") ||
    (slide.image instanceof File ? URL.createObjectURL(slide.image) : "");

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl bg-zinc-900 ${
        large ? "h-44 sm:h-56" : "h-36 sm:h-44"
      }`}
    >
      {imageSrc ? (
        <img
          src={imageSrc}
          alt={slide.alt || slide.title || "Hero slide preview"}
          className="h-full w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center text-zinc-500">
          <FiImage size={28} />
          <span className="mt-1 text-[10px] uppercase tracking-wider">No image</span>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

      <div className="absolute left-3 top-3 max-w-[65%] rounded-lg bg-white/95 p-2.5 shadow-lg backdrop-blur-sm dark:bg-zinc-900/95">
        {slide.category && (
          <p className="truncate text-[8px] font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
            {slide.category}
          </p>
        )}
        <h3
          className={`mt-0.5 truncate font-bold leading-tight text-zinc-900 dark:text-white ${
            large ? "text-xs sm:text-sm" : "text-[10px] sm:text-xs"
          }`}
        >
          {slide.title || "Slide Title"}
        </h3>
        <span className="mt-1.5 inline-block rounded border border-zinc-900 px-1.5 py-0.5 text-[7px] font-semibold uppercase tracking-wide text-zinc-900 dark:border-white dark:text-white">
          {slide.buttonText || "Read More"}
        </span>
      </div>
    </div>
  );
};

/* ─── Skeleton Card ────────────────────────────────────── */
const SkeletonCard = () => (
  <div className="overflow-hidden rounded-2xl border border-zinc-100 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
    <div className="h-40 animate-pulse bg-zinc-200 dark:bg-zinc-800" />
    <div className="space-y-3 p-4">
      <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="mt-4 flex justify-between">
        <div className="h-6 w-16 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-6 w-16 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      </div>
    </div>
  </div>
);

/* ─── Delete Confirmation Modal ────────────────────────── */
const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, slideTitle, busy }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose, busy]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={() => !busy && onClose()}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md animate-[modalIn_.18s_ease-out] rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="flex items-start gap-4">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400">
            <FiAlertTriangle size={22} />
          </div>
          <div className="min-w-0">
            <h3 id="delete-modal-title" className="text-lg font-bold text-zinc-900 dark:text-white">
              Delete Hero Slide?
            </h3>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-zinc-900 dark:text-white">
                "{slideTitle}"
              </span>
              ? This action cannot be undone.
            </p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? "Deleting..." : "Delete Slide"}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─── Main Component ───────────────────────────────────── */
const AdminHero = () => {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [reordering, setReordering] = useState(false);

  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [imageMode, setImageMode] = useState("file"); // "file" | "url"

  const modalRef = useRef(null);
  const fileInputRef = useRef(null);

  /* ─── Fetch slides ──────────────────────────────────── */
  const fetchSlides = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/api/hero/admin");
      setSlides(res.data.data || []);
    } catch (err) {
      console.error("Fetch error:", err);
      setError(err.response?.data?.message || "Failed to fetch slides");
      toast.error("Error loading slides");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSlides();
  }, [fetchSlides]);

  /* ─── Modal body scroll lock & ESC ──────────────────── */
  useEffect(() => {
    const lock = modalOpen || !!deleteTarget;
    document.body.style.overflow = lock ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [modalOpen, deleteTarget]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !submitting) closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen, submitting]);

  /* ─── Cleanup object URLs on unmount ────────────────── */
  useEffect(() => {
    return () => {
      if (formData.imagePreview && formData.imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(formData.imagePreview);
      }
    };
  }, [formData.imagePreview]);

  /* ─── Open modal for create/edit ────────────────────── */
  const openCreateModal = () => {
    setEditingSlide(null);
    setFormData({ ...DEFAULT_FORM, order: slides.length });
    setImageMode("file");
    setModalOpen(true);
  };

  const openEditModal = (slide) => {
    setEditingSlide(slide);
    setFormData({
      title: slide.title || "",
      description: slide.description || "",
      image: slide.image || "",
      imageFile: null,
      imagePreview: slide.image || "",
      category: slide.category || "",
      buttonText: slide.buttonText || "Read More",
      alt: slide.alt || "",
      link: slide.link || "/news",
      order: slide.order ?? 0,
      isActive: slide.isActive !== undefined ? slide.isActive : true,
    });
    setImageMode("file");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (formData.imagePreview && formData.imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(formData.imagePreview);
    }
    setModalOpen(false);
    setEditingSlide(null);
    setFormData(DEFAULT_FORM);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  /* ─── Form changes ──────────────────────────────────── */
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  /* ─── File selection handler ────────────────────────── */
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error("Unsupported file type. Use JPG, PNG, WebP, or GIF.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error("Image exceeds 5MB limit.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (formData.imagePreview && formData.imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(formData.imagePreview);
    }

    const previewUrl = URL.createObjectURL(file);
    setFormData((prev) => ({
      ...prev,
      imageFile: file,
      imagePreview: previewUrl,
      image: "", // clear URL when using file
    }));
  };

  const clearFile = () => {
    if (formData.imagePreview && formData.imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(formData.imagePreview);
    }
    setFormData((prev) => ({
      ...prev,
      imageFile: null,
      imagePreview: "",
    }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  /* ─── Submit ────────────────────────────────────────── */
  const handleSubmit = async (e) => {
    e.preventDefault();

    const hasFile = !!formData.imageFile;
    const hasUrl = !!formData.image?.trim();

    if (!formData.title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (imageMode === "file" && !hasFile && !hasUrl) {
      toast.error("Please upload an image or provide an existing URL");
      return;
    }
    if (imageMode === "url" && !hasUrl) {
      toast.error("Image URL is required");
      return;
    }

    setSubmitting(true);
    try {
      // Build FormData for multipart upload (works for both new file & URL fallback)
      const fd = new FormData();
      fd.append("title", formData.title.trim());
      fd.append("description", formData.description || "");
      fd.append("category", formData.category || "");
      fd.append("buttonText", formData.buttonText || "Read More");
      fd.append("alt", formData.alt || "");
      fd.append("link", formData.link || "/news");
      fd.append("order", String(formData.order ?? 0));
      fd.append("isActive", String(formData.isActive));

      if (imageMode === "url" && hasUrl) {
        fd.append("image", formData.image.trim());
      } else if (hasFile) {
        fd.append("image", formData.imageFile);
      } else if (hasUrl) {
        // Keep existing URL on edit when no new file chosen
        fd.append("image", formData.image.trim());
      }

      let res;
      if (editingSlide) {
        res = await api.patch(`/api/hero/${editingSlide._id}`, fd);
        toast.success("Slide updated successfully");
        setSlides((prev) =>
          prev.map((s) => (s._id === editingSlide._id ? res.data.data : s))
        );
      } else {
        res = await api.post("/api/hero", fd);
        toast.success("Slide created successfully");
        setSlides((prev) => [...prev, res.data.data]);
      }
      closeModal();
      fetchSlides();
    } catch (err) {
      console.error("Submit error:", err);
      const backendMsg =
        err.response?.data?.error || err.response?.data?.message;
      toast.error(backendMsg || "Operation failed");
    } finally {
      setSubmitting(false);
    }
  };

  /* ─── Delete ────────────────────────────────────────── */
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/hero/${deleteTarget._id}`);
      toast.success("Slide deleted");
      setSlides((prev) => prev.filter((s) => s._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete slide");
    } finally {
      setDeleting(false);
    }
  };

  /* ─── Toggle active ─────────────────────────────────── */
  const toggleActive = async (slide) => {
    setTogglingId(slide._id);
    try {
      const fd = new FormData();
      fd.append("isActive", String(!slide.isActive));
      const res = await api.patch(`/api/hero/${slide._id}`, fd);
      setSlides((prev) =>
        prev.map((s) => (s._id === slide._id ? res.data.data : s))
      );
      toast.success(slide.isActive ? "Slide hidden" : "Slide published");
    } catch (err) {
      toast.error("Failed to update status");
    } finally {
      setTogglingId(null);
    }
  };

  /* ─── Reorder ───────────────────────────────────────── */
  const moveSlide = async (index, direction) => {
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= slides.length || reordering) return;

    const newSlides = [...slides];
    [newSlides[index], newSlides[newIndex]] = [newSlides[newIndex], newSlides[index]];

    const orderMap = newSlides.map((slide, idx) => ({
      id: slide._id,
      order: idx,
    }));

    setReordering(true);
    setSlides(newSlides);
    try {
      await api.post("/api/hero/reorder", { orderMap });
      toast.success("Order updated");
    } catch (err) {
      toast.error("Failed to reorder");
      fetchSlides();
    } finally {
      setReordering(false);
    }
  };

  /* ─── Render ────────────────────────────────────────── */
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white sm:text-3xl lg:text-4xl">
            Hero Slides
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Manage your homepage hero carousel
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={fetchSlides}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 shadow-sm transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <FiRefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-black px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-zinc-800 active:scale-[0.98] dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            <FiPlus size={18} /> New Slide
          </button>
        </div>
      </div>

      {/* Slides Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900/50 dark:bg-red-900/20">
          <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>
          <button
            onClick={fetchSlides}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            <FiRefreshCw size={14} /> Try again
          </button>
        </div>
      ) : slides.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/50 px-6 py-16 text-center dark:border-zinc-700 dark:bg-zinc-900/50">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
            <FiImage size={24} />
          </div>
          <h3 className="mt-4 text-lg font-bold text-zinc-900 dark:text-white">
            No slides yet
          </h3>
          <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
            Create your first hero slide to showcase featured stories on your homepage.
          </p>
          <button
            onClick={openCreateModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            <FiPlus size={16} /> Create First Slide
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {slides.map((slide, index) => (
            <article
              key={slide._id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="relative">
                <SlidePreview slide={slide} />
                <span className="absolute right-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                  #{index + 1}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="line-clamp-1 flex-1 text-sm font-bold text-zinc-900 dark:text-white sm:text-base">
                    {slide.title}
                  </h3>
                  <button
                    onClick={() => toggleActive(slide)}
                    disabled={togglingId === slide._id}
                    aria-label={slide.isActive ? "Hide slide" : "Publish slide"}
                    title={slide.isActive ? "Published — click to hide" : "Hidden — click to publish"}
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-colors ${
                      slide.isActive
                        ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400"
                        : "bg-zinc-100 text-zinc-400 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-500"
                    }`}
                  >
                    {togglingId === slide._id ? (
                      <FiRefreshCw size={14} className="animate-spin" />
                    ) : slide.isActive ? (
                      <FiEye size={15} />
                    ) : (
                      <FiEyeOff size={15} />
                    )}
                  </button>
                </div>

                <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                  {slide.category || "Uncategorized"}
                </p>

                <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-400 dark:text-zinc-500">
                  <span className="truncate max-w-[60%]">
                    {slide.buttonText || "Read More"}
                  </span>
                  <span>
                    {slide.createdAt
                      ? new Date(slide.createdAt).toLocaleDateString()
                      : "—"}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(slide)}
                      aria-label="Edit slide"
                      title="Edit"
                      className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-black dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                    >
                      <FiEdit2 size={15} />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(slide)}
                      aria-label="Delete slide"
                      title="Delete"
                      className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-zinc-400 dark:hover:bg-red-900/30 dark:hover:text-red-400"
                    >
                      <FiTrash2 size={15} />
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => moveSlide(index, "up")}
                      disabled={index === 0 || reordering}
                      aria-label="Move slide up"
                      title="Move up"
                      className="grid h-8 w-8 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-black disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-white"
                    >
                      <FiChevronUp size={16} />
                    </button>
                    <button
                      onClick={() => moveSlide(index, "down")}
                      disabled={index === slides.length - 1 || reordering}
                      aria-label="Move slide down"
                      title="Move down"
                      className="grid h-8 w-8 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-black disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-white"
                    >
                      <FiChevronDown size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* ─── Create / Edit Modal ─────────────────────────── */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="hero-modal-title"
          onClick={() => !submitting && closeModal()}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
        >
          <div
            ref={modalRef}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[95dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-zinc-800 sm:px-6">
              <div>
                <h2 id="hero-modal-title" className="text-lg font-bold text-zinc-900 dark:text-white sm:text-xl">
                  {editingSlide ? "Edit Slide" : "Create New Slide"}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {editingSlide ? "Update the details of your hero slide." : "Fill in the details for your new hero slide."}
                </p>
              </div>
              <button
                onClick={closeModal}
                disabled={submitting}
                aria-label="Close modal"
                className="grid h-9 w-9 place-items-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-black disabled:opacity-50 dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-5 lg:gap-6">
                {/* Live Preview Column */}
                <div className="lg:col-span-2">
                  <div className="space-y-3 lg:sticky lg:top-0">
                    <div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        Live Preview
                      </p>
                      <SlidePreview slide={formData} large />
                    </div>
                    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-400">
                      <p className="font-medium text-zinc-700 dark:text-zinc-300">
                        Pro tip
                      </p>
                      <p className="mt-1 leading-relaxed">
                        Use a high-resolution landscape image (1600×900 or similar) for the best result on the homepage carousel.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Form Fields Column */}
                <div className="space-y-4 lg:col-span-3">
                  <div>
                    <label htmlFor="title" className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="title"
                      type="text"
                      name="title"
                      value={formData.title}
                      onChange={handleChange}
                      required
                      placeholder="e.g., World War III: Global Conflict"
                      className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-black focus:ring-2 focus:ring-black/10 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:focus:border-white"
                    />
                  </div>

                  {/* Image: Upload File OR URL */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="flex items-center gap-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                        <FiImage size={14} /> Hero Image <span className="text-red-500">*</span>
                      </label>
                      <div className="flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-[11px] dark:border-zinc-700 dark:bg-zinc-800">
                        <button
                          type="button"
                          onClick={() => setImageMode("file")}
                          className={`rounded-md px-2 py-1 font-medium transition-colors ${
                            imageMode === "file"
                              ? "bg-white text-black shadow-sm dark:bg-zinc-900 dark:text-white"
                              : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
                          }`}
                        >
                          Upload
                        </button>
                        <button
                          type="button"
                          onClick={() => setImageMode("url")}
                          className={`rounded-md px-2 py-1 font-medium transition-colors ${
                            imageMode === "url"
                              ? "bg-white text-black shadow-sm dark:bg-zinc-900 dark:text-white"
                              : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
                          }`}
                        >
                          URL
                        </button>
                      </div>
                    </div>

                    {imageMode === "file" ? (
                      <div>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept={ACCEPTED_TYPES.join(",")}
                          onChange={handleFileChange}
                          className="hidden"
                        />
                        {formData.imagePreview ? (
                          <div className="relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-700">
                            <img
                              src={formData.imagePreview}
                              alt="Selected"
                              className="h-32 w-full object-cover"
                            />
                            <div className="absolute right-2 top-2 flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm hover:bg-black"
                              >
                                Change
                              </button>
                              <button
                                type="button"
                                onClick={clearFile}
                                className="grid h-7 w-7 place-items-center rounded-lg bg-red-600/90 text-white backdrop-blur-sm hover:bg-red-600"
                                aria-label="Remove image"
                              >
                                <FiX size={14} />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-5 text-sm transition-colors hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/40 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
                          >
                            <FiUpload size={18} className="text-zinc-400" />
                            <span className="font-medium text-zinc-700 dark:text-zinc-300">
                              Click to upload image
                            </span>
                            <span className="text-xs text-zinc-400">
                              JPG, PNG, WebP, GIF · max 5MB
                            </span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <input
                        id="image"
                        type="url"
                        name="image"
                        value={formData.image}
                        onChange={(e) => {
                          handleChange(e);
                          setFormData((prev) => ({
                            ...prev,
                            imagePreview: e.target.value,
                            imageFile: null,
                          }));
                        }}
                        placeholder="https://images.unsplash.com/..."
                        className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-black focus:ring-2 focus:ring-black/10 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:focus:border-white"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="category" className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                        <FiTag size={14} /> Category
                      </label>
                      <input
                        id="category"
                        type="text"
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        placeholder="News • Featured"
                        className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-black focus:ring-2 focus:ring-black/10 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:focus:border-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="buttonText" className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                        Button Text
                      </label>
                      <input
                        id="buttonText"
                        type="text"
                        name="buttonText"
                        value={formData.buttonText}
                        onChange={handleChange}
                        placeholder="Read More"
                        className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-black focus:ring-2 focus:ring-black/10 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:focus:border-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Description
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      rows="3"
                      placeholder="Brief description for the slide..."
                      className="w-full resize-none rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-black focus:ring-2 focus:ring-black/10 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:focus:border-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="link" className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                        <FiLink size={14} /> Link
                      </label>
                      <input
                        id="link"
                        type="text"
                        name="link"
                        value={formData.link}
                        onChange={handleChange}
                        placeholder="/news/my-post"
                        className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-black focus:ring-2 focus:ring-black/10 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:focus:border-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="alt" className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                        Alt Text
                      </label>
                      <input
                        id="alt"
                        type="text"
                        name="alt"
                        value={formData.alt}
                        onChange={handleChange}
                        placeholder="Accessibility description"
                        className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-black focus:ring-2 focus:ring-black/10 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:focus:border-white"
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 py-3 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-200 dark:hover:bg-zinc-800">
                    <input
                      type="checkbox"
                      name="isActive"
                      checked={formData.isActive}
                      onChange={handleChange}
                      className="h-4 w-4 rounded border-zinc-300 accent-black dark:border-zinc-600"
                    />
                    <FiCheckCircle size={15} className="text-emerald-600 dark:text-emerald-400" />
                    Active / Published on homepage
                  </label>
                </div>
              </div>

              <div className="sticky bottom-0 flex justify-end gap-3 border-t border-zinc-200 bg-white/90 px-5 py-4 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900/90 sm:px-6">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-black px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.98] disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                >
                  {submitting && <FiRefreshCw size={14} className="animate-spin" />}
                  {submitting
                    ? "Saving..."
                    : editingSlide
                    ? "Update Slide"
                    : "Create Slide"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeleteConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        slideTitle={deleteTarget?.title || ""}
        busy={deleting}
      />
    </div>
  );
};

export default AdminHero;
