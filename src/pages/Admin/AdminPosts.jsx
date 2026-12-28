import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import axios from 'axios';
import DOMPurify from 'dompurify';
import API from '../../utils/api';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import LinkExtension from '@tiptap/extension-link';
import ImageExtension from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import Blockquote from '@tiptap/extension-blockquote';
import CodeBlock from '@tiptap/extension-code-block';
import HorizontalRule from '@tiptap/extension-horizontal-rule';
import Strike from '@tiptap/extension-strike';
import TextAlign from '@tiptap/extension-text-align';
import Heading from '@tiptap/extension-heading';
import {
  FiPlus, FiEdit2, FiTrash2, FiSearch, FiX, FiImage,
  FiChevronLeft, FiChevronRight, FiRefreshCw, FiBold,
  FiItalic, FiUnderline, FiList, FiLink as FiLinkIcon,
  FiImage as FiImageIcon, FiType, FiGrid, FiList as FiListView,
  FiMaximize2, FiMinimize2, FiFilter, FiAlertTriangle,
  FiAlignLeft, FiAlignCenter, FiAlignRight, FiAlignJustify,
  FiCornerDownRight, FiCode, FiMinus, FiRotateCcw, FiRotateCw,
  FiSlash as FiStrikethrough, FiCheckCircle, FiEye, FiUpload,
} from 'react-icons/fi';

/* ───────────────────────────────────────────────────────
   API instance
   ─────────────────────────────────────────────────────── */
const getApiInstance = () => {
  let instance;
  if (API && typeof API.get === 'function') {
    instance = API;
  } else {
    instance = axios.create({
      baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
    });
  }

  instance.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('accessToken');
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    },
    (error) => Promise.reject(error)
  );

  instance.interceptors.response.use(
    (res) => res,
    (error) => {
      if (error.response?.status === 401) {
        console.warn(
          '401 Unauthorized:',
          error.response?.data?.message || error.message,
          '— token present:',
          !!localStorage.getItem('accessToken')
        );
      }
      return Promise.reject(error);
    }
  );

  return instance;
};
const api = getApiInstance();

const EMPTY_FORM = {
  title: '',
  category: '',
  images: [],
  description: '',
  isPublished: true,
};

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const MAX_IMAGES = 10;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/* ───────────────────────────────────────────────────────
   Sanitization & helpers
   ─────────────────────────────────────────────────────── */
const sanitizeHtml = (html) =>
  DOMPurify.sanitize(html || '', {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'u', 's', 'strike', 'a', 'ul', 'ol', 'li',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'img',
      'code', 'pre', 'span', 'hr', 'div',
    ],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'target', 'rel', 'class', 'style'],
    ALLOW_DATA_ATTR: false,
  });

const getContentStats = (html) => {
  if (!html) return { words: 0, chars: 0, paragraphs: 0, readingTime: 0 };
  const temp = document.createElement('div');
  temp.innerHTML = sanitizeHtml(html);
  const text = temp.textContent || '';
  const chars = text.length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const paragraphs =
    temp.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, blockquote').length ||
    (text.trim() ? 1 : 0);
  const readingTime = words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0;
  return { words, chars, paragraphs, readingTime };
};

const isEmptyDescription = (html) => {
  if (!html) return true;
  return html.replace(/<[^>]*>/g, '').trim() === '';
};

const validatePostForm = (formData) => {
  const errors = {};
  const title = (formData.title || '').trim();
  if (!title) errors.title = 'Title is required.';
  else if (title.length < 5) errors.title = 'Title should be at least 5 characters.';
  else if (title.length > 150) errors.title = 'Title should be under 150 characters.';

  const category = (formData.category || '').trim();
  if (!category) errors.category = 'Category is required.';

  if (isEmptyDescription(formData.description)) {
    errors.description = 'Description content is required.';
  }

  if (!formData.images || formData.images.length === 0) {
    errors.images = 'At least one image is required.';
  }
  return errors;
};

/* ───────────────────────────────────────────────────────
   Editor toolbar
   ─────────────────────────────────────────────────────── */
const ToolbarButton = React.memo(({ onClick, isActive, icon: Icon, label }) => (
  <button
    type="button"
    onClick={onClick}
    className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm transition-colors ${
      isActive
        ? 'bg-black text-white dark:bg-white dark:text-black'
        : 'text-zinc-600 hover:bg-zinc-200/70 hover:text-black dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-white'
    }`}
    aria-label={label}
    title={label}
  >
    <Icon size={15} />
  </button>
));

const EditorToolbar = ({ editor, onSetLink, onAddImage }) => {
  if (!editor || editor.isDestroyed) return null;

  const headingLevels = [
    { level: 1, label: 'Heading 1' },
    { level: 2, label: 'Heading 2' },
    { level: 3, label: 'Heading 3' },
    { level: 4, label: 'Heading 4' },
  ];

  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 overflow-x-auto border-b border-zinc-200 bg-zinc-50/95 p-1.5 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
      <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} isActive={editor.isActive('bold')} icon={FiBold} label="Bold" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} isActive={editor.isActive('italic')} icon={FiItalic} label="Italic" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleUnderline().run()} isActive={editor.isActive('underline')} icon={FiUnderline} label="Underline" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleStrike().run()} isActive={editor.isActive('strike')} icon={FiStrikethrough} label="Strikethrough" />
      <span className="mx-1 h-5 w-px shrink-0 bg-zinc-300 dark:bg-zinc-700" />

      <select
        onChange={(e) => {
          const v = e.target.value;
          if (v === 'paragraph') editor.chain().focus().setParagraph().run();
          else if (v.startsWith('heading')) {
            const level = parseInt(v.split('-')[1], 10);
            editor.chain().focus().toggleHeading({ level }).run();
          }
        }}
        value={
          editor.isActive('heading', { level: 1 }) ? 'heading-1'
          : editor.isActive('heading', { level: 2 }) ? 'heading-2'
          : editor.isActive('heading', { level: 3 }) ? 'heading-3'
          : editor.isActive('heading', { level: 4 }) ? 'heading-4'
          : 'paragraph'
        }
        className="h-8 rounded-lg border border-zinc-300 bg-white px-2 text-xs text-zinc-700 focus:outline-none focus:ring-2 focus:ring-black dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
      >
        <option value="paragraph">Normal</option>
        {headingLevels.map(({ level, label }) => (
          <option key={level} value={`heading-${level}`}>{label}</option>
        ))}
      </select>
      <span className="mx-1 h-5 w-px shrink-0 bg-zinc-300 dark:bg-zinc-700" />

      <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} isActive={editor.isActive('bulletList')} icon={FiList} label="Bullet List" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleOrderedList().run()} isActive={editor.isActive('orderedList')} icon={FiList} label="Ordered List" />
      <span className="mx-1 h-5 w-px shrink-0 bg-zinc-300 dark:bg-zinc-700" />

      <ToolbarButton onClick={() => editor.chain().focus().toggleBlockquote().run()} isActive={editor.isActive('blockquote')} icon={FiCornerDownRight} label="Blockquote" />
      <ToolbarButton onClick={() => editor.chain().focus().toggleCodeBlock().run()} isActive={editor.isActive('codeBlock')} icon={FiCode} label="Code block" />
      <ToolbarButton onClick={() => editor.chain().focus().setHorizontalRule().run()} isActive={false} icon={FiMinus} label="Horizontal rule" />
      <span className="mx-1 h-5 w-px shrink-0 bg-zinc-300 dark:bg-zinc-700" />

      <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('left').run()} isActive={editor.isActive({ textAlign: 'left' })} icon={FiAlignLeft} label="Align left" />
      <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('center').run()} isActive={editor.isActive({ textAlign: 'center' })} icon={FiAlignCenter} label="Align center" />
      <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('right').run()} isActive={editor.isActive({ textAlign: 'right' })} icon={FiAlignRight} label="Align right" />
      <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('justify').run()} isActive={editor.isActive({ textAlign: 'justify' })} icon={FiAlignJustify} label="Justify" />
      <span className="mx-1 h-5 w-px shrink-0 bg-zinc-300 dark:bg-zinc-700" />

      <ToolbarButton onClick={() => editor.chain().focus().undo().run()} isActive={false} icon={FiRotateCcw} label="Undo" />
      <ToolbarButton onClick={() => editor.chain().focus().redo().run()} isActive={false} icon={FiRotateCw} label="Redo" />
      <span className="mx-1 h-5 w-px shrink-0 bg-zinc-300 dark:bg-zinc-700" />

      <ToolbarButton onClick={onSetLink} isActive={editor.isActive('link')} icon={FiLinkIcon} label="Link" />
      <ToolbarButton onClick={onAddImage} isActive={false} icon={FiImageIcon} label="Image" />
      <span className="mx-1 h-5 w-px shrink-0 bg-zinc-300 dark:bg-zinc-700" />

      <ToolbarButton onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()} isActive={false} icon={FiType} label="Clear formatting" />
    </div>
  );
};

/* ───────────────────────────────────────────────────────
   Presentation components
   ─────────────────────────────────────────────────────── */
const StatusBadge = ({ isPublished }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
      isPublished
        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
        : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
    }`}
  >
    {isPublished ? <FiCheckCircle size={10} /> : <FiEye size={10} />}
    {isPublished ? 'Published' : 'Draft'}
  </span>
);

const PostThumbnail = ({ images, title }) => (
  <div className="relative h-40 shrink-0 overflow-hidden bg-zinc-100 dark:bg-zinc-800 sm:h-44">
    {images?.[0] ? (
      <img src={images[0]} alt={title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
    ) : (
      <div className="flex h-full items-center justify-center text-zinc-400">
        <FiImage size={28} />
      </div>
    )}
    {images?.length > 1 && (
      <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
        +{images.length - 1}
      </span>
    )}
  </div>
);

const PostCard = React.memo(({ post, onEdit, onDelete }) => {
  const safeDescription = useMemo(() => sanitizeHtml(post.description), [post.description]);
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
      <div className="relative">
        <PostThumbnail images={post.images} title={post.title} />
        <div className="absolute right-2.5 top-2.5">
          <StatusBadge isPublished={post.isPublished} />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {post.category}
          </span>
          <span className="shrink-0 text-zinc-400">
            {new Date(post.createdAt).toLocaleDateString()}
          </span>
        </div>
        <h3 className="mt-1.5 line-clamp-2 break-words text-base font-bold text-zinc-900 dark:text-white sm:text-lg">
          {post.title}
        </h3>
        <div
          className="mt-1.5 line-clamp-2 flex-1 break-words text-xs text-zinc-600 dark:text-zinc-400 sm:text-sm [&_*]:!inline [&_*]:!text-inherit"
          dangerouslySetInnerHTML={{ __html: safeDescription }}
        />
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <span className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
            by {post.authorName || 'Admin'}
          </span>
          <div className="flex gap-1 shrink-0">
            <button
              onClick={() => onEdit(post)}
              aria-label="Edit post"
              className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-black dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <FiEdit2 size={15} />
            </button>
            <button
              onClick={() => onDelete(post)}
              aria-label="Delete post"
              className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-zinc-400 dark:hover:bg-red-900/30 dark:hover:text-red-400"
            >
              <FiTrash2 size={15} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
});

const SkeletonCard = () => (
  <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
    <div className="h-40 animate-pulse bg-zinc-200 dark:bg-zinc-800 sm:h-44" />
    <div className="space-y-3 p-4">
      <div className="h-3 w-1/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-3 w-full animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="mt-4 h-8 w-full animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800" />
    </div>
  </div>
);

const PostsGrid = ({ posts, onEdit, onDelete }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
    {posts.map((post) => (
      <PostCard key={post._id} post={post} onEdit={onEdit} onDelete={onDelete} />
    ))}
  </div>
);

const PostsTable = ({ posts, onEdit, onDelete }) => (
  <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
    <table className="min-w-full divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
      <thead className="bg-zinc-50 dark:bg-zinc-800/60">
        <tr>
          <th className="w-16 px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Image</th>
          <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Title</th>
          <th className="hidden px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 sm:table-cell">Category</th>
          <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Status</th>
          <th className="hidden px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 md:table-cell">Date</th>
          <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {posts.map((post) => (
          <tr key={post._id} className="transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40">
            <td className="px-3 py-3">
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
                {post.images?.[0] ? (
                  <img src={post.images[0]} alt={post.title} className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-zinc-400">
                    <FiImage size={14} />
                  </div>
                )}
              </div>
            </td>
            <td className="max-w-[220px] px-3 py-3 sm:max-w-xs">
              <p className="truncate font-medium text-zinc-900 dark:text-white">{post.title}</p>
              <p className="truncate text-[11px] text-zinc-400 sm:hidden">{post.category}</p>
            </td>
            <td className="hidden px-3 py-3 text-zinc-600 dark:text-zinc-400 sm:table-cell">{post.category}</td>
            <td className="px-3 py-3">
              <StatusBadge isPublished={post.isPublished} />
            </td>
            <td className="hidden whitespace-nowrap px-3 py-3 text-zinc-500 dark:text-zinc-400 md:table-cell">
              {new Date(post.createdAt).toLocaleDateString()}
            </td>
            <td className="px-3 py-3">
              <div className="flex justify-end gap-1">
                <button
                  onClick={() => onEdit(post)}
                  aria-label="Edit post"
                  className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-black dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                >
                  <FiEdit2 size={14} />
                </button>
                <button
                  onClick={() => onDelete(post)}
                  aria-label="Delete post"
                  className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-zinc-400 dark:hover:bg-red-900/30 dark:hover:text-red-400"
                >
                  <FiTrash2 size={14} />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const Pagination = ({ page, totalPages, onChange }) => {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-6 flex items-center justify-center gap-3 sm:mt-8 sm:gap-4">
      <button
        onClick={() => onChange(Math.max(page - 1, 1))}
        disabled={page === 1}
        aria-label="Previous page"
        className="grid h-9 w-9 place-items-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        <FiChevronLeft size={16} />
      </button>
      <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 sm:text-sm">
        Page {page} of {totalPages}
      </span>
      <button
        onClick={() => onChange(Math.min(page + 1, totalPages))}
        disabled={page === totalPages}
        aria-label="Next page"
        className="grid h-9 w-9 place-items-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        <FiChevronRight size={16} />
      </button>
    </div>
  );
};

const ViewToggle = ({ viewMode, onChange }) => (
  <div className="flex shrink-0 items-center overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900">
    <button
      onClick={() => onChange('grid')}
      aria-label="Grid view"
      aria-pressed={viewMode === 'grid'}
      className={`grid h-9 w-9 place-items-center transition-colors ${
        viewMode === 'grid' ? 'bg-black text-white dark:bg-white dark:text-black' : 'text-zinc-500 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-800'
      }`}
    >
      <FiGrid size={15} />
    </button>
    <button
      onClick={() => onChange('table')}
      aria-label="Table view"
      aria-pressed={viewMode === 'table'}
      className={`grid h-9 w-9 place-items-center border-l border-zinc-200 transition-colors dark:border-zinc-700 ${
        viewMode === 'table' ? 'bg-black text-white dark:bg-white dark:text-black' : 'text-zinc-500 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-800'
      }`}
    >
      <FiListView size={15} />
    </button>
  </div>
);

const SearchFilterBar = ({
  searchInput, onSearchChange, category, onCategoryChange, categories,
  onRefresh, pageSize, onPageSizeChange, viewMode, onViewModeChange,
  hasActiveFilters, onClearFilters, resultsLabel, loading,
}) => (
  <div className="mb-6">
    <div className="flex flex-col gap-3 lg:flex-row">
      <div className="relative flex-1">
        <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" size={15} />
        <input
          type="text"
          placeholder="Search posts by title..."
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-10 pr-4 text-sm text-zinc-900 shadow-sm outline-none transition placeholder:text-zinc-400 focus:border-black focus:ring-2 focus:ring-black/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
        />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <select
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-700 shadow-sm outline-none focus:border-black focus:ring-2 focus:ring-black/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        >
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          aria-label="Posts per page"
          className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-700 shadow-sm outline-none focus:border-black focus:ring-2 focus:ring-black/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        >
          {PAGE_SIZE_OPTIONS.map((n) => <option key={n} value={n}>{n} / page</option>)}
        </select>
        <ViewToggle viewMode={viewMode} onChange={onViewModeChange} />
        <button
          onClick={onRefresh}
          disabled={loading}
          aria-label="Refresh posts"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-700 shadow-sm transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <FiRefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>
    </div>
    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{resultsLabel}</p>
      {hasActiveFilters && (
        <button
          onClick={onClearFilters}
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 underline underline-offset-2 transition-colors hover:text-black dark:text-zinc-400 dark:hover:text-white"
        >
          <FiFilter size={11} /> Clear filters
        </button>
      )}
    </div>
  </div>
);

/* ───────────────────────────────────────────────────────
   Image upload input
   ─────────────────────────────────────────────────────── */
const ImageUploadList = ({ images, onRemove }) => {
  const fileUrlsRef = useRef(new Map());

  useEffect(() => {
    const map = fileUrlsRef.current;
    for (const item of images) {
      if (item instanceof File && !map.has(item)) {
        map.set(item, URL.createObjectURL(item));
      }
    }
  }, [images]);

  useEffect(() => {
    const map = fileUrlsRef.current;
    return () => {
      for (const url of map.values()) {
        URL.revokeObjectURL(url);
      }
      map.clear();
    };
  }, []);

  if (!images.length) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {images.map((item, idx) => {
        const isFile = item instanceof File;
        const previewUrl = isFile
          ? fileUrlsRef.current.get(item) || URL.createObjectURL(item)
          : item;
        return (
          <div key={isFile ? `${item.name}-${item.size}-${idx}` : `${item}-${idx}`} className="group relative">
            <img src={previewUrl} alt="" className="h-16 w-16 rounded-lg border border-zinc-200 object-cover dark:border-zinc-700 sm:h-20 sm:w-20" />
            <button
              type="button"
              onClick={() => onRemove(idx)}
              aria-label="Remove image"
              className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-red-500 text-xs text-white shadow transition-transform hover:scale-110 hover:bg-red-600"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
};

const ImageUploadInput = ({ images, onAddFiles, onRemove, error }) => {
  const inputRef = useRef(null);

  const handleFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const valid = [];
    for (const file of files) {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        toast.error(`${file.name}: unsupported file type`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        toast.error(`${file.name}: exceeds 5MB limit`);
        continue;
      }
      valid.push(file);
    }
    if (valid.length) onAddFiles(valid);
    if (inputRef.current) inputRef.current.value = '';
  };

  const remaining = MAX_IMAGES - images.length;

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
        Images <span className="text-red-500">*</span>
      </label>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        multiple
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={remaining <= 0}
        className={`flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-5 text-sm transition-colors disabled:opacity-50 ${
          error
            ? 'border-red-400 bg-red-50/30 dark:bg-red-900/10'
            : 'border-zinc-300 bg-zinc-50/50 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/40 dark:hover:border-zinc-600 dark:hover:bg-zinc-800'
        }`}
      >
        <FiUpload size={18} className="text-zinc-400" />
        <span className="font-medium text-zinc-700 dark:text-zinc-300">
          Click to upload images
        </span>
        <span className="text-xs text-zinc-400">
          JPG, PNG, WebP, GIF · max 5MB each · up to {MAX_IMAGES} images
        </span>
      </button>

      <ImageUploadList images={images} onRemove={onRemove} />

      <div className="mt-1.5 flex items-center justify-between">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{images.length} / {MAX_IMAGES} images</p>
        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>
    </div>
  );
};

const PublishToggle = ({ isPublished, onToggle }) => (
  <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-800/40">
    <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Publish status:</label>
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isPublished}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white ${
        isPublished ? 'bg-black dark:bg-white' : 'bg-zinc-300 dark:bg-zinc-700'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform dark:bg-zinc-900 ${
          isPublished ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
    <span className="text-sm text-zinc-600 dark:text-zinc-400">
      {isPublished ? 'Published' : 'Draft'}
    </span>
  </div>
);

const DescriptionEditor = ({ editor, stats, onSetLink, onAddImage, error }) => {
  if (!editor || editor.isDestroyed) return null;
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
        Description (content) <span className="text-red-500">*</span>
      </label>
      <div
        className={`overflow-hidden rounded-xl border bg-white focus-within:ring-2 focus-within:ring-black/10 dark:bg-zinc-900 ${
          error ? 'border-red-400' : 'border-zinc-300 dark:border-zinc-700'
        }`}
      >
        <EditorToolbar editor={editor} onSetLink={onSetLink} onAddImage={onAddImage} />
        <EditorContent
          editor={editor}
          className="prose prose-sm max-w-none p-4 text-sm focus:outline-none dark:prose-invert sm:p-5 min-h-[180px] [&>p]:leading-7 [&>h1]:text-2xl [&>h1]:font-bold [&>h2]:text-xl [&>h2]:font-semibold [&>h3]:text-lg [&>h3]:font-semibold [&>h4]:text-base [&>h4]:font-semibold [&>blockquote]:border-l-4 [&>blockquote]:border-zinc-300 [&>blockquote]:pl-4 [&>blockquote]:italic [&>pre]:bg-zinc-100 [&>pre]:p-3 [&>pre]:rounded-xl [&>pre]:overflow-x-auto [&>hr]:my-6 [&>hr]:border-t [&>hr]:border-zinc-300"
          style={{ whiteSpace: 'pre-wrap' }}
        />
      </div>
      <div className="mt-1.5 flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
        <span className={error ? 'text-red-500' : ''}>{error || ' '}</span>
        <span className="flex shrink-0 gap-3">
          <span className={stats.chars > 5000 ? 'text-red-500' : ''}>{stats.chars} chars</span>
          <span>{stats.words} words</span>
          <span>{stats.paragraphs} paragraphs</span>
          <span>{stats.readingTime > 0 ? `${stats.readingTime} min read` : '—'}</span>
        </span>
      </div>
    </div>
  );
};

const DeleteConfirmModal = ({ post, onCancel, onConfirm, deleting }) => {
  useEffect(() => {
    if (!post) return;
    const onKey = (e) => e.key === 'Escape' && !deleting && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [post, deleting, onCancel]);

  if (!post) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={() => !deleting && onCancel()}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="p-5">
          <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
            <FiAlertTriangle size={18} />
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">Delete this post?</h3>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
              {post.images?.[0] ? (
                <img src={post.images[0]} alt={post.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-zinc-400">
                  <FiImage size={16} />
                </div>
              )}
            </div>
            <p className="line-clamp-2 text-sm font-medium text-zinc-800 dark:text-zinc-200">{post.title}</p>
          </div>
          <p className="mt-3 text-xs text-red-600 dark:text-red-400 sm:text-sm">
            This action is permanent and cannot be undone.
          </p>
        </div>
        <div className="flex justify-end gap-2 border-t border-zinc-200 bg-zinc-50 px-5 py-3 dark:border-zinc-800 dark:bg-zinc-800/50">
          <button
            onClick={onCancel}
            disabled={deleting}
            className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? 'Deleting…' : 'Delete permanently'}
          </button>
        </div>
      </div>
    </div>
  );
};

const PostFormModal = ({
  editingPost, formData, setFormData,
  editor, stats, submitting, formErrors, isFullscreen,
  onToggleFullscreen, onRequestClose, onSubmit, onSetLink, onAddImage,
}) => {
  const handleAddFiles = (files) => {
    setFormData((prev) => ({
      ...prev,
      images: [...prev.images, ...files].slice(0, MAX_IMAGES),
    }));
  };
  const handleImageRemove = (index) => {
    setFormData((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={() => !submitting && onRequestClose()}
      className={`fixed inset-0 z-50 flex bg-black/60 backdrop-blur-sm ${
        isFullscreen ? 'items-stretch justify-stretch p-0' : 'items-end justify-center sm:items-center sm:p-4'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex flex-col overflow-hidden bg-white shadow-2xl dark:bg-zinc-900 ${
          isFullscreen
            ? 'h-full w-full rounded-none'
            : 'h-[94dvh] w-full rounded-t-2xl sm:h-auto sm:max-h-[94dvh] sm:max-w-5xl sm:rounded-2xl'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-zinc-800 sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white sm:text-xl">
              {editingPost ? 'Edit Post' : 'Create New Post'}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {editingPost ? 'Update the article content and metadata.' : 'Draft a new article for the site.'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="hidden h-9 w-9 place-items-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-black dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white sm:grid"
            >
              {isFullscreen ? <FiMinimize2 size={17} /> : <FiMaximize2 size={17} />}
            </button>
            <button
              onClick={onRequestClose}
              aria-label="Close"
              className="grid h-9 w-9 place-items-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-black dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <FiX size={20} />
            </button>
          </div>
        </div>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-3 lg:gap-6">
            <div className="space-y-4 lg:col-span-1">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 focus:ring-black/10 dark:bg-zinc-800 dark:text-white ${
                    formErrors.title ? 'border-red-400' : 'border-zinc-300 dark:border-zinc-700'
                  }`}
                />
                <div className="mt-1.5 flex items-center justify-between">
                  {formErrors.title ? (
                    <p className="text-xs text-red-500">{formErrors.title}</p>
                  ) : <span />}
                  <p className="text-xs text-zinc-400">{formData.title.length}/150</p>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Category <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.category}
                  onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
                  placeholder="e.g., Technology, Travel, Food"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 focus:ring-black/10 dark:bg-zinc-800 dark:text-white ${
                    formErrors.category ? 'border-red-400' : 'border-zinc-300 dark:border-zinc-700'
                  }`}
                />
                {formErrors.category && <p className="mt-1 text-xs text-red-500">{formErrors.category}</p>}
              </div>

              <ImageUploadInput
                images={formData.images}
                onAddFiles={handleAddFiles}
                onRemove={handleImageRemove}
                error={formErrors.images}
              />

              <PublishToggle
                isPublished={formData.isPublished}
                onToggle={() => setFormData((prev) => ({ ...prev, isPublished: !prev.isPublished }))}
              />
            </div>

            <div className="lg:col-span-2">
              {editor && !editor.isDestroyed ? (
                <DescriptionEditor
                  editor={editor}
                  stats={stats}
                  onSetLink={onSetLink}
                  onAddImage={onAddImage}
                  error={formErrors.description}
                />
              ) : (
                <div className="rounded-xl border border-zinc-300 p-4 text-sm text-zinc-400 dark:border-zinc-700">
                  Editor is loading…
                </div>
              )}
            </div>
          </div>

          <div className="sticky bottom-0 flex shrink-0 flex-col-reverse gap-2 border-t border-zinc-200 bg-white/95 px-5 py-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95 sm:flex-row sm:justify-end sm:gap-3 sm:px-6">
            <button
              type="button"
              onClick={onRequestClose}
              disabled={submitting}
              className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-black px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.98] disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              {submitting && <FiRefreshCw size={14} className="animate-spin" />}
              {submitting ? 'Saving...' : editingPost ? 'Update Post' : 'Create Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const AdminPosts = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: null });
  const [pageSize, setPageSize] = useState(10);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [categories, setCategories] = useState(['All']);

  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('adminPostsViewMode') || 'grid';
    } catch {
      return 'grid';
    }
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [postToDelete, setPostToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const isInternalUpdate = useRef(false);
  const initialFormRef = useRef(EMPTY_FORM);
  const abortControllerRef = useRef(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
        link: false,
        underline: false,
        blockquote: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
      }),
      Underline,
      LinkExtension.configure({ openOnClick: false }),
      ImageExtension,
      Placeholder.configure({ placeholder: 'Write your article content here…' }),
      Blockquote,
      CodeBlock,
      HorizontalRule,
      Strike,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Heading.configure({ levels: [1, 2, 3, 4] }),
    ],
    content: formData.description || '',
    editorProps: {
      handlePaste: (view, event) => {
        const clipboardData = event.clipboardData;
        if (!clipboardData) return false;
        const html = clipboardData.getData('text/html');
        if (html) return false;
        const text = clipboardData.getData('text/plain');
        if (!text) return false;
        const lines = text.split('\n');
        const { state, dispatch } = view;
        const tr = state.tr;
        const { schema } = state;
        const nodes = lines.map((line) =>
          line.trim() === ''
            ? schema.nodes.paragraph.create()
            : schema.nodes.paragraph.create(null, schema.text(line))
        );
        const fragment = schema.nodes.doc.create(null, nodes);
        const { from, to } = state.selection;
        tr.replaceWith(from, to, fragment.content);
        dispatch(tr);
        return true;
      },
    },
    onUpdate: ({ editor }) => {
      isInternalUpdate.current = true;
      setFormData((prev) => ({ ...prev, description: editor.getHTML() }));
      setTimeout(() => { isInternalUpdate.current = false; }, 0);
    },
  });

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    if (isInternalUpdate.current) return;
    const currentContent = editor.getHTML();
    const newContent = formData.description || '';
    if (currentContent !== newContent) editor.commands.setContent(newContent);
  }, [formData.description, editor]);

  useEffect(() => {
    const lock = modalOpen || !!postToDelete;
    document.body.style.overflow = lock ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [modalOpen, postToDelete]);

  useEffect(() => {
    try { localStorage.setItem('adminPostsViewMode', viewMode); } catch { /* ignore */ }
  }, [viewMode]);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchPosts = useCallback(async () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/api/posts', {
        params: {
          page, limit: pageSize,
          search: search || undefined,
          category: category !== 'All' ? category : undefined,
        },
        signal: controller.signal,
      });
      setPosts(res.data.data);
      setPagination(res.data.pagination || { totalPages: 1, total: null });
      const allCats = res.data.data.map((p) => p.category);
      setCategories((prev) => {
        const merged = new Set([...prev.filter((c) => c !== 'All'), ...allCats]);
        return ['All', ...merged];
      });
    } catch (err) {
      if (axios.isCancel?.(err) || err.code === 'ERR_CANCELED' || err.name === 'CanceledError') return;
      console.error('Fetch error:', err);
      setError(err.response?.data?.message || 'Failed to fetch posts');
      toast.error('Error loading posts');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, category]);

  useEffect(() => {
    fetchPosts();
    return () => { if (abortControllerRef.current) abortControllerRef.current.abort(); };
  }, [fetchPosts]);

  const handleCategoryChange = useCallback((val) => { setCategory(val); setPage(1); }, []);
  const handlePageSizeChange = useCallback((val) => { setPageSize(val); setPage(1); }, []);
  const hasActiveFilters = search !== '' || category !== 'All';
  const clearFilters = useCallback(() => {
    setSearchInput(''); setSearch(''); setCategory('All'); setPage(1);
  }, []);

  const resultsLabel = loading
    ? 'Loading posts…'
    : pagination.total != null
      ? `Showing ${posts.length} of ${pagination.total} post${pagination.total === 1 ? '' : 's'}`
      : `Showing ${posts.length} post${posts.length === 1 ? '' : 's'}`;

  const openCreateModal = useCallback(() => {
    setEditingPost(null); setFormData(EMPTY_FORM); initialFormRef.current = EMPTY_FORM;
    setFormErrors({}); setIsFullscreen(false); setModalOpen(true);
  }, []);

  const openEditModal = useCallback((post) => {
    const initial = {
      title: post.title || '',
      category: post.category || '',
      images: Array.isArray(post.images) ? post.images : [],
      description: post.description || '',
      isPublished: post.isPublished !== undefined ? post.isPublished : true,
    };
    setEditingPost(post); setFormData(initial); initialFormRef.current = initial;
    setFormErrors({}); setIsFullscreen(false); setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false); setEditingPost(null); setFormData(EMPTY_FORM);
    setFormErrors({}); setIsFullscreen(false);
    if (editor && !editor.isDestroyed) editor.commands.setContent('');
  }, [editor]);

  const hasUnsavedChanges = useCallback(
    () => JSON.stringify(formData) !== JSON.stringify(initialFormRef.current),
    [formData]
  );

  const requestCloseModal = useCallback(() => {
    if (hasUnsavedChanges()) {
      const confirmed = window.confirm('You have unsaved changes. Are you sure you want to leave?');
      if (!confirmed) return;
    }
    closeModal();
  }, [hasUnsavedChanges, closeModal]);

  /* ─── Submit (FormData + Cloudinary) ─────────────────── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validatePostForm(formData);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) {
      toast.error('Please fix the highlighted fields.');
      return;
    }

    const token = localStorage.getItem('accessToken');
    if (!token) {
      toast.error('You are not logged in. Please log in again.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', formData.title.trim());
      fd.append('category', formData.category.trim());
      fd.append('description', formData.description);
      fd.append('isPublished', String(formData.isPublished));

      const urlStrings = [];
      const files = [];

      for (const item of formData.images) {
        if (item instanceof File) files.push(item);
        else if (typeof item === 'string') urlStrings.push(item);
      }

      if (urlStrings.length > 0) {
        fd.append('images', JSON.stringify(urlStrings));
      }
      for (const file of files) {
        fd.append('images', file);
      }

      console.log('📤 Submitting FormData:', {
        title: fd.get('title'),
        urlStrings,
        filesCount: files.length,
      });

      const config = {};

      let res;
      if (editingPost) {
        res = await api.patch(`/api/posts/${editingPost._id}`, fd, config);
        toast.success('Post updated successfully');
        setPosts((prev) =>
          prev.map((p) => (p._id === editingPost._id ? res.data.data : p))
        );
      } else {
        res = await api.post('/api/posts', fd, config);
        toast.success('Post created successfully');
        setPosts((prev) => [res.data.data, ...prev]);
      }
      closeModal();
      fetchPosts();
    } catch (err) {
      console.error('Submit error:', err);
      const status = err.response?.status;
      const backendErr = err.response?.data?.error || err.response?.data?.message;
      toast.error(`[${status || 'ERR'}] ${backendErr || 'Operation failed'}`);
    } finally {
      setSubmitting(false);
    }
  };

  const requestDelete = useCallback((post) => setPostToDelete(post), []);
  const confirmDelete = async () => {
    if (!postToDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/api/posts/${postToDelete._id}`);
      toast.success('Post deleted');
      setPosts((prev) => prev.filter((p) => p._id !== postToDelete._id));
      setPostToDelete(null);
      fetchPosts();
    } catch (err) {
      console.error('Delete error:', err);
      toast.error(err.response?.data?.message || 'Failed to delete post');
    } finally {
      setDeleting(false);
    }
  };

  const setLink = () => {
    if (!editor || editor.isDestroyed) return;
    const url = window.prompt('Enter the URL:');
    if (url) editor.chain().focus().setLink({ href: url }).run();
  };
  const addImage = () => {
    if (!editor || editor.isDestroyed) return;
    const url = window.prompt('Enter the image URL:');
    if (url) editor.chain().focus().setImage({ src: url }).run();
  };

  const contentStats = useMemo(() => getContentStats(formData.description), [formData.description]);
  const totalPages = pagination.totalPages || 1;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white sm:text-3xl lg:text-4xl">
            Manage Posts
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Create, edit, and delete your articles
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-black px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-zinc-800 active:scale-[0.98] dark:bg-white dark:text-black dark:hover:bg-zinc-200 sm:self-auto"
        >
          <FiPlus size={16} /> New Post
        </button>
      </div>

      <SearchFilterBar
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        category={category}
        onCategoryChange={handleCategoryChange}
        categories={categories}
        onRefresh={fetchPosts}
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        resultsLabel={resultsLabel}
        loading={loading}
      />

      {loading ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />
            ))}
          </div>
        )
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900/50 dark:bg-red-900/20">
          <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>
          <button
            onClick={fetchPosts}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            <FiRefreshCw size={14} /> Try again
          </button>
        </div>
      ) : posts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/50 px-6 py-16 text-center dark:border-zinc-700 dark:bg-zinc-900/50">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
            <FiImage size={24} />
          </div>
          <h3 className="mt-4 text-lg font-bold text-zinc-900 dark:text-white">
            {hasActiveFilters ? 'No matching posts' : 'No posts yet'}
          </h3>
          <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
            {hasActiveFilters
              ? 'Try adjusting your search or filters.'
              : 'Create your first article to get started.'}
          </p>
          {hasActiveFilters ? (
            <button
              onClick={clearFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              Clear filters
            </button>
          ) : (
            <button
              onClick={openCreateModal}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              <FiPlus size={16} /> Create First Post
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <PostsGrid posts={posts} onEdit={openEditModal} onDelete={requestDelete} />
      ) : (
        <PostsTable posts={posts} onEdit={openEditModal} onDelete={requestDelete} />
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />

      {modalOpen && (
        <PostFormModal
          editingPost={editingPost}
          formData={formData}
          setFormData={setFormData}
          editor={editor}
          stats={contentStats}
          submitting={submitting}
          formErrors={formErrors}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => setIsFullscreen((v) => !v)}
          onRequestClose={requestCloseModal}
          onSubmit={handleSubmit}
          onSetLink={setLink}
          onAddImage={addImage}
        />
      )}

      <DeleteConfirmModal
        post={postToDelete}
        deleting={deleting}
        onCancel={() => setPostToDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
};

export default AdminPosts;











// import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
// import { toast } from 'sonner';
// import axios from 'axios';
// import DOMPurify from 'dompurify';
// import API from '../../utils/api';
// import { useEditor, EditorContent } from '@tiptap/react';
// import StarterKit from '@tiptap/starter-kit';
// import Underline from '@tiptap/extension-underline';
// import Link from '@tiptap/extension-link';
// import Image from '@tiptap/extension-image';
// import Placeholder from '@tiptap/extension-placeholder';
// import Blockquote from '@tiptap/extension-blockquote';
// import CodeBlock from '@tiptap/extension-code-block';
// import HorizontalRule from '@tiptap/extension-horizontal-rule';
// import Strike from '@tiptap/extension-strike';
// import TextAlign from '@tiptap/extension-text-align';
// import Heading from '@tiptap/extension-heading';
// import {
//   FiPlus,
//   FiEdit2,
//   FiTrash2,
//   FiSearch,
//   FiX,
//   FiImage,
//   FiChevronLeft,
//   FiChevronRight,
//   FiRefreshCw,
//   FiBold,
//   FiItalic,
//   FiUnderline,
//   FiList,
//   FiLink as FiLinkIcon,
//   FiImage as FiImageIcon,
//   FiType,
//   FiGrid,
//   FiList as FiListView,
//   FiMaximize2,
//   FiMinimize2,
//   FiFilter,
//   FiAlertTriangle,
//   FiAlignLeft,
//   FiAlignCenter,
//   FiAlignRight,
//   FiAlignJustify,
//   FiCornerDownRight,
//   FiCode,
//   FiMinus,
//   FiRotateCcw,
//   FiRotateCw,
//   FiSlash as FiStrikethrough,
// } from 'react-icons/fi';

// // ───────────────────────────────────────────────────────
// // API instance
// // ───────────────────────────────────────────────────────
// const getApiInstance = () => {
//   let instance;
//   if (API && typeof API.get === 'function') {
//     instance = API;
//   } else {
//     instance = axios.create({
//       baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
//       headers: { 'Content-Type': 'application/json' },
//     });
//   }

//   instance.interceptors.request.use(
//     (config) => {
//       const token = localStorage.getItem('accessToken');
//       if (token) {
//         config.headers.Authorization = `Bearer ${token}`;
//       }
//       return config;
//     },
//     (error) => Promise.reject(error)
//   );

//   return instance;
// };

// const api = getApiInstance();

// const EMPTY_FORM = {
//   title: '',
//   category: '',
//   images: [],
//   description: '',
//   isPublished: true,
// };

// const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
// const URL_REGEX = /^https?:\/\/.+\..+/i;

// // ───────────────────────────────────────────────────────
// // Sanitization
// // ───────────────────────────────────────────────────────
// const sanitizeHtml = (html) =>
//   DOMPurify.sanitize(html || '', {
//     ALLOWED_TAGS: [
//       'p', 'br', 'strong', 'em', 'u', 's', 'strike', 'a', 'ul', 'ol', 'li',
//       'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'img',
//       'code', 'pre', 'span', 'hr', 'div',
//     ],
//     ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'target', 'rel', 'class', 'style'],
//     ALLOW_DATA_ATTR: false,
//   });

// const getContentStats = (html) => {
//   if (!html) return { words: 0, chars: 0, paragraphs: 0, readingTime: 0 };
//   const temp = document.createElement('div');
//   temp.innerHTML = sanitizeHtml(html);
//   const text = temp.textContent || '';
//   const chars = text.length;
//   const words = text.trim() ? text.trim().split(/\s+/).length : 0;
//   const paragraphs =
//     temp.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, blockquote').length ||
//     (text.trim() ? 1 : 0);
//   const readingTime = words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0;
//   return { words, chars, paragraphs, readingTime };
// };

// const isEmptyDescription = (html) => {
//   if (!html) return true;
//   const stripped = html.replace(/<[^>]*>/g, '').trim();
//   return stripped === '';
// };

// // ───────────────────────────────────────────────────────
// // Validation
// // ───────────────────────────────────────────────────────
// const validatePostForm = (formData) => {
//   const errors = {};

//   const title = (formData.title || '').trim();
//   if (!title) errors.title = 'Title is required.';
//   else if (title.length < 5) errors.title = 'Title should be at least 5 characters.';
//   else if (title.length > 150) errors.title = 'Title should be under 150 characters.';

//   const category = (formData.category || '').trim();
//   if (!category) errors.category = 'Category is required.';

//   if (isEmptyDescription(formData.description)) {
//     errors.description = 'Description content is required.';
//   }

//   if (!formData.images || formData.images.length === 0) {
//     errors.images = 'At least one image is required.';
//   } else {
//     const badUrl = formData.images.find((url) => !URL_REGEX.test(url));
//     if (badUrl) errors.images = `That doesn't look like a valid image URL: ${badUrl}`;
//   }

//   return errors;
// };

// // ───────────────────────────────────────────────────────
// // Toolbar components
// // ───────────────────────────────────────────────────────
// const ToolbarButton = React.memo(({ onClick, isActive, icon: Icon, label }) => (
//   <button
//     type="button"
//     onClick={onClick}
//     className={`flex items-center justify-center h-8 w-8 sm:h-8 sm:w-8 rounded ${
//       isActive ? 'bg-black text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-black'
//     }`}
//     aria-label={label}
//     title={label}
//   >
//     <Icon size={15} />
//   </button>
// ));

// const EditorToolbar = ({ editor, onSetLink, onAddImage }) => {
//   if (!editor || editor.isDestroyed) return null;

//   const headingLevels = [
//     { level: 1, label: 'Heading 1' },
//     { level: 2, label: 'Heading 2' },
//     { level: 3, label: 'Heading 3' },
//     { level: 4, label: 'Heading 4' },
//   ];

//   return (
//     <div className="flex flex-wrap items-center gap-0.5 p-1.5 bg-gray-50 border-b border-gray-300 overflow-x-auto">
//       <ToolbarButton
//         onClick={() => editor.chain().focus().toggleBold().run()}
//         isActive={editor.isActive('bold')}
//         icon={FiBold}
//         label="Bold"
//       />
//       <ToolbarButton
//         onClick={() => editor.chain().focus().toggleItalic().run()}
//         isActive={editor.isActive('italic')}
//         icon={FiItalic}
//         label="Italic"
//       />
//       <ToolbarButton
//         onClick={() => editor.chain().focus().toggleUnderline().run()}
//         isActive={editor.isActive('underline')}
//         icon={FiUnderline}
//         label="Underline"
//       />
//       <ToolbarButton
//         onClick={() => editor.chain().focus().toggleStrike().run()}
//         isActive={editor.isActive('strike')}
//         icon={FiStrikethrough}
//         label="Strikethrough"
//       />
//       <span className="w-px h-6 bg-gray-300 mx-1 shrink-0" />

//       <div className="relative inline-block">
//         <select
//           onChange={(e) => {
//             const value = e.target.value;
//             if (value === 'paragraph') {
//               editor.chain().focus().setParagraph().run();
//             } else if (value.startsWith('heading')) {
//               const level = parseInt(value.split('-')[1], 10);
//               editor.chain().focus().toggleHeading({ level }).run();
//             }
//           }}
//           value={
//             editor.isActive('heading', { level: 1 })
//               ? 'heading-1'
//               : editor.isActive('heading', { level: 2 })
//               ? 'heading-2'
//               : editor.isActive('heading', { level: 3 })
//               ? 'heading-3'
//               : editor.isActive('heading', { level: 4 })
//               ? 'heading-4'
//               : 'paragraph'
//           }
//           className="h-8 text-xs border border-gray-300 rounded bg-white px-2 py-0 focus:outline-none focus:ring-2 focus:ring-black"
//         >
//           <option value="paragraph">Normal</option>
//           {headingLevels.map(({ level, label }) => (
//             <option key={level} value={`heading-${level}`}>
//               {label}
//             </option>
//           ))}
//         </select>
//       </div>
//       <span className="w-px h-6 bg-gray-300 mx-1 shrink-0" />

//       <ToolbarButton
//         onClick={() => editor.chain().focus().toggleBulletList().run()}
//         isActive={editor.isActive('bulletList')}
//         icon={FiList}
//         label="Bullet List"
//       />
//       <ToolbarButton
//         onClick={() => editor.chain().focus().toggleOrderedList().run()}
//         isActive={editor.isActive('orderedList')}
//         icon={FiList}
//         label="Ordered List"
//       />
//       <span className="w-px h-6 bg-gray-300 mx-1 shrink-0" />

//       <ToolbarButton
//         onClick={() => editor.chain().focus().toggleBlockquote().run()}
//         isActive={editor.isActive('blockquote')}
//         icon={FiCornerDownRight}
//         label="Blockquote"
//       />
//       <ToolbarButton
//         onClick={() => editor.chain().focus().toggleCodeBlock().run()}
//         isActive={editor.isActive('codeBlock')}
//         icon={FiCode}
//         label="Code block"
//       />
//       <ToolbarButton
//         onClick={() => editor.chain().focus().setHorizontalRule().run()}
//         isActive={false}
//         icon={FiMinus}
//         label="Horizontal rule"
//       />
//       <span className="w-px h-6 bg-gray-300 mx-1 shrink-0" />

//       <ToolbarButton
//         onClick={() => editor.chain().focus().setTextAlign('left').run()}
//         isActive={editor.isActive({ textAlign: 'left' })}
//         icon={FiAlignLeft}
//         label="Align left"
//       />
//       <ToolbarButton
//         onClick={() => editor.chain().focus().setTextAlign('center').run()}
//         isActive={editor.isActive({ textAlign: 'center' })}
//         icon={FiAlignCenter}
//         label="Align center"
//       />
//       <ToolbarButton
//         onClick={() => editor.chain().focus().setTextAlign('right').run()}
//         isActive={editor.isActive({ textAlign: 'right' })}
//         icon={FiAlignRight}
//         label="Align right"
//       />
//       <ToolbarButton
//         onClick={() => editor.chain().focus().setTextAlign('justify').run()}
//         isActive={editor.isActive({ textAlign: 'justify' })}
//         icon={FiAlignJustify}
//         label="Justify"
//       />
//       <span className="w-px h-6 bg-gray-300 mx-1 shrink-0" />

//       <ToolbarButton
//         onClick={() => editor.chain().focus().undo().run()}
//         isActive={false}
//         icon={FiRotateCcw}
//         label="Undo"
//       />
//       <ToolbarButton
//         onClick={() => editor.chain().focus().redo().run()}
//         isActive={false}
//         icon={FiRotateCw}
//         label="Redo"
//       />
//       <span className="w-px h-6 bg-gray-300 mx-1 shrink-0" />

//       <ToolbarButton onClick={onSetLink} isActive={editor.isActive('link')} icon={FiLinkIcon} label="Link" />
//       <ToolbarButton onClick={onAddImage} isActive={false} icon={FiImageIcon} label="Image" />
//       <span className="w-px h-6 bg-gray-300 mx-1 shrink-0" />

//       <ToolbarButton
//         onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
//         isActive={false}
//         icon={FiType}
//         label="Clear formatting"
//       />
//     </div>
//   );
// };

// // ───────────────────────────────────────────────────────
// // Presentational components
// // ───────────────────────────────────────────────────────
// const StatusBadge = ({ isPublished }) => (
//   <span
//     className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] sm:text-xs font-semibold ${
//       isPublished ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'
//     }`}
//   >
//     {isPublished ? 'Published' : 'Draft'}
//   </span>
// );

// const PostThumbnail = ({ images, title }) => (
//   <div className="relative h-40 sm:h-44 md:h-48 overflow-hidden bg-gray-100 shrink-0">
//     {images && images.length > 0 ? (
//       <img src={images[0]} alt={title} className="w-full h-full object-cover" loading="lazy" />
//     ) : (
//       <div className="flex items-center justify-center h-full text-gray-400">
//         <FiImage size={28} />
//       </div>
//     )}
//     {images && images.length > 1 && (
//       <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] sm:text-xs px-1.5 py-0.5 rounded">
//         +{images.length - 1}
//       </span>
//     )}
//   </div>
// );

// const PostCard = React.memo(({ post, onEdit, onDelete }) => {
//   const safeDescription = useMemo(() => sanitizeHtml(post.description), [post.description]);
//   return (
//     <div className="relative bg-white rounded-lg shadow-md border border-gray-100 overflow-hidden flex flex-col">
//       <PostThumbnail images={post.images} title={post.title} />
//       <StatusBadge isPublished={post.isPublished} />
//       <div className="p-3 sm:p-4 flex-1 flex flex-col min-w-0">
//         <div className="flex items-start justify-between gap-2">
//           <span className="text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider truncate">
//             {post.category}
//           </span>
//           <span className="text-[10px] text-gray-400 shrink-0">
//             {new Date(post.createdAt).toLocaleDateString()}
//           </span>
//         </div>
//         <h3 className="text-sm sm:text-base md:text-lg font-bold mt-1 line-clamp-2 break-words">{post.title}</h3>
//         <div
//           className="text-gray-600 text-xs sm:text-sm line-clamp-2 mt-1 flex-1 break-words"
//           dangerouslySetInnerHTML={{ __html: safeDescription }}
//         />
//         <div className="mt-3 flex items-center justify-between gap-2">
//           <span className="text-[10px] text-gray-500 truncate">by {post.authorName || 'Admin'}</span>
//           <div className="flex gap-1 shrink-0">
//             <button
//               onClick={() => onEdit(post)}
//               aria-label="Edit post"
//               className="h-8 w-8 flex items-center justify-center text-gray-500 hover:text-black rounded hover:bg-gray-100"
//             >
//               <FiEdit2 size={15} />
//             </button>
//             <button
//               onClick={() => onDelete(post)}
//               aria-label="Delete post"
//               className="h-8 w-8 flex items-center justify-center text-gray-500 hover:text-red-600 rounded hover:bg-red-50"
//             >
//               <FiTrash2 size={15} />
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// });

// const PostsGrid = ({ posts, onEdit, onDelete }) => (
//   <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
//     {posts.map((post) => (
//       <PostCard key={post._id} post={post} onEdit={onEdit} onDelete={onDelete} />
//     ))}
//   </div>
// );

// const PostsTable = ({ posts, onEdit, onDelete }) => (
//   <div className="overflow-x-auto border border-gray-200 rounded-lg bg-white">
//     <table className="min-w-full divide-y divide-gray-200 text-sm">
//       <thead className="bg-gray-50">
//         <tr>
//           <th className="px-3 py-2.5 text-left font-semibold text-gray-600 w-16">Image</th>
//           <th className="px-3 py-2.5 text-left font-semibold text-gray-600">Title</th>
//           <th className="px-3 py-2.5 text-left font-semibold text-gray-600 hidden sm:table-cell">Category</th>
//           <th className="px-3 py-2.5 text-left font-semibold text-gray-600">Status</th>
//           <th className="px-3 py-2.5 text-left font-semibold text-gray-600 hidden md:table-cell">Date</th>
//           <th className="px-3 py-2.5 text-right font-semibold text-gray-600">Actions</th>
//         </tr>
//       </thead>
//       <tbody className="divide-y divide-gray-100">
//         {posts.map((post) => (
//           <tr key={post._id} className="hover:bg-gray-50">
//             <td className="px-3 py-2">
//               <div className="h-10 w-10 rounded overflow-hidden bg-gray-100 shrink-0">
//                 {post.images?.[0] ? (
//                   <img src={post.images[0]} alt={post.title} className="h-full w-full object-cover" loading="lazy" />
//                 ) : (
//                   <div className="h-full w-full flex items-center justify-center text-gray-400">
//                     <FiImage size={14} />
//                   </div>
//                 )}
//               </div>
//             </td>
//             <td className="px-3 py-2 max-w-[220px] sm:max-w-xs">
//               <p className="font-medium text-gray-900 truncate">{post.title}</p>
//               <p className="text-[11px] text-gray-400 sm:hidden truncate">{post.category}</p>
//             </td>
//             <td className="px-3 py-2 text-gray-600 hidden sm:table-cell">{post.category}</td>
//             <td className="px-3 py-2">
//               <span
//                 className={`px-2 py-0.5 rounded text-[10px] sm:text-xs font-semibold whitespace-nowrap ${
//                   post.isPublished ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'
//                 }`}
//               >
//                 {post.isPublished ? 'Published' : 'Draft'}
//               </span>
//             </td>
//             <td className="px-3 py-2 text-gray-500 whitespace-nowrap hidden md:table-cell">
//               {new Date(post.createdAt).toLocaleDateString()}
//             </td>
//             <td className="px-3 py-2">
//               <div className="flex justify-end gap-1">
//                 <button
//                   onClick={() => onEdit(post)}
//                   aria-label="Edit post"
//                   className="h-8 w-8 flex items-center justify-center text-gray-500 hover:text-black rounded hover:bg-gray-100"
//                 >
//                   <FiEdit2 size={14} />
//                 </button>
//                 <button
//                   onClick={() => onDelete(post)}
//                   aria-label="Delete post"
//                   className="h-8 w-8 flex items-center justify-center text-gray-500 hover:text-red-600 rounded hover:bg-red-50"
//                 >
//                   <FiTrash2 size={14} />
//                 </button>
//               </div>
//             </td>
//           </tr>
//         ))}
//       </tbody>
//     </table>
//   </div>
// );

// const Pagination = ({ page, totalPages, onChange }) => {
//   if (totalPages <= 1) return null;
//   return (
//     <div className="flex justify-center items-center gap-3 sm:gap-4 mt-6 sm:mt-8">
//       <button
//         onClick={() => onChange(Math.max(page - 1, 1))}
//         disabled={page === 1}
//         aria-label="Previous page"
//         className="h-9 w-9 flex items-center justify-center rounded border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
//       >
//         <FiChevronLeft size={16} />
//       </button>
//       <span className="text-xs sm:text-sm font-medium">
//         Page {page} of {totalPages}
//       </span>
//       <button
//         onClick={() => onChange(Math.min(page + 1, totalPages))}
//         disabled={page === totalPages}
//         aria-label="Next page"
//         className="h-9 w-9 flex items-center justify-center rounded border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
//       >
//         <FiChevronRight size={16} />
//       </button>
//     </div>
//   );
// };

// const ViewToggle = ({ viewMode, onChange }) => (
//   <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden shrink-0">
//     <button
//       onClick={() => onChange('grid')}
//       aria-label="Grid view"
//       aria-pressed={viewMode === 'grid'}
//       className={`h-9 w-9 flex items-center justify-center ${
//         viewMode === 'grid' ? 'bg-black text-white' : 'bg-white text-gray-500 hover:bg-gray-50'
//       }`}
//     >
//       <FiGrid size={15} />
//     </button>
//     <button
//       onClick={() => onChange('table')}
//       aria-label="Table view"
//       aria-pressed={viewMode === 'table'}
//       className={`h-9 w-9 flex items-center justify-center border-l border-gray-300 ${
//         viewMode === 'table' ? 'bg-black text-white' : 'bg-white text-gray-500 hover:bg-gray-50'
//       }`}
//     >
//       <FiListView size={15} />
//     </button>
//   </div>
// );

// const SearchFilterBar = ({
//   searchInput,
//   onSearchChange,
//   category,
//   onCategoryChange,
//   categories,
//   onRefresh,
//   pageSize,
//   onPageSizeChange,
//   viewMode,
//   onViewModeChange,
//   hasActiveFilters,
//   onClearFilters,
//   resultsLabel,
// }) => (
//   <div className="mb-4 sm:mb-6">
//     <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
//       <div className="flex-1 relative">
//         <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
//         <input
//           type="text"
//           placeholder="Search posts by title..."
//           value={searchInput}
//           onChange={(e) => onSearchChange(e.target.value)}
//           className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent text-sm"
//         />
//       </div>
//       <div className="flex gap-2 flex-wrap sm:flex-nowrap">
//         <select
//           value={category}
//           onChange={(e) => onCategoryChange(e.target.value)}
//           className="flex-1 sm:flex-none px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-black min-w-0 sm:min-w-[140px]"
//         >
//           {categories.map((c) => (
//             <option key={c} value={c}>
//               {c}
//             </option>
//           ))}
//         </select>
//         <select
//           value={pageSize}
//           onChange={(e) => onPageSizeChange(Number(e.target.value))}
//           aria-label="Posts per page"
//           className="px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-black shrink-0"
//         >
//           {PAGE_SIZE_OPTIONS.map((n) => (
//             <option key={n} value={n}>
//               {n} / page
//             </option>
//           ))}
//         </select>
//         <ViewToggle viewMode={viewMode} onChange={onViewModeChange} />
//         <button
//           onClick={onRefresh}
//           aria-label="Refresh posts"
//           className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2 text-sm shrink-0"
//         >
//           <FiRefreshCw size={15} />
//           <span className="hidden sm:inline">Refresh</span>
//         </button>
//       </div>
//     </div>
//     <div className="flex items-center justify-between gap-2 mt-2 flex-wrap">
//       <p className="text-xs text-gray-500">{resultsLabel}</p>
//       {hasActiveFilters && (
//         <button
//           onClick={onClearFilters}
//           className="flex items-center gap-1 text-xs text-gray-500 hover:text-black underline underline-offset-2"
//         >
//           <FiFilter size={11} /> Clear filters
//         </button>
//       )}
//     </div>
//   </div>
// );

// const ImageUrlList = ({ images, onRemove }) => {
//   if (!images.length) return null;
//   return (
//     <div className="flex flex-wrap gap-2 mt-2">
//       {images.map((url, idx) => (
//         <div key={idx} className="relative">
//           <img src={url} alt="" className="w-14 h-14 sm:w-16 sm:h-16 object-cover rounded border border-gray-200" />
//           <button
//             type="button"
//             onClick={() => onRemove(idx)}
//             aria-label="Remove image"
//             className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
//           >
//             ×
//           </button>
//         </div>
//       ))}
//     </div>
//   );
// };

// const ImageUrlInput = ({ imageInput, setImageInput, images, onAdd, onRemove, error }) => (
//   <div>
//     <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Images (URLs) *</label>
//     <div className="flex flex-col xs:flex-row gap-2">
//       <input
//         type="url"
//         value={imageInput}
//         onChange={(e) => setImageInput(e.target.value)}
//         onKeyDown={(e) => {
//           if (e.key === 'Enter') {
//             e.preventDefault();
//             onAdd();
//           }
//         }}
//         placeholder="Enter image URL"
//         className={`flex-1 min-w-0 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-black text-sm ${
//           error ? 'border-red-400' : 'border-gray-300'
//         }`}
//       />
//       <button
//         type="button"
//         onClick={onAdd}
//         disabled={images.length >= 10}
//         className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium disabled:opacity-50 shrink-0"
//       >
//         Add
//       </button>
//     </div>
//     <ImageUrlList images={images} onRemove={onRemove} />
//     <div className="flex items-center justify-between mt-1">
//       <p className="text-[10px] sm:text-xs text-gray-500">{images.length} / 10 images</p>
//       {error && <p className="text-[10px] sm:text-xs text-red-500">{error}</p>}
//     </div>
//   </div>
// );

// const PublishToggle = ({ isPublished, onToggle }) => (
//   <div className="flex items-center gap-2 pt-2 sm:pt-4">
//     <label className="text-xs sm:text-sm font-medium text-gray-700">Publish:</label>
//     <button
//       type="button"
//       onClick={onToggle}
//       aria-pressed={isPublished}
//       className={`relative inline-flex h-6 w-11 items-center rounded-full focus:outline-none focus:ring-2 focus:ring-black ${
//         isPublished ? 'bg-black' : 'bg-gray-300'
//       }`}
//     >
//       <span
//         className={`inline-block h-4 w-4 transform rounded-full bg-white ${
//           isPublished ? 'translate-x-6' : 'translate-x-1'
//         }`}
//       />
//     </button>
//     <span className="text-xs sm:text-sm text-gray-600">{isPublished ? 'Published' : 'Draft'}</span>
//   </div>
// );

// // ─── Updated DescriptionEditor with whitespace preservation ──
// const DescriptionEditor = ({ editor, stats, onSetLink, onAddImage, error }) => {
//   if (!editor || editor.isDestroyed) return null;

//   return (
//     <div>
//       <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Description (content) *</label>
//       <div
//         className={`border rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-black ${
//           error ? 'border-red-400' : 'border-gray-300'
//         }`}
//       >
//         <EditorToolbar editor={editor} onSetLink={onSetLink} onAddImage={onAddImage} />
//         <EditorContent
//           editor={editor}
//           className="p-3 sm:p-4 min-h-[140px] sm:min-h-[200px] md:min-h-[280px] prose prose-sm sm:prose-base max-w-none focus:outline-none text-sm [&>p]:leading-7 [&>h1]:text-2xl [&>h1]:font-bold [&>h2]:text-xl [&>h2]:font-semibold [&>h3]:text-lg [&>h3]:font-semibold [&>h4]:text-base [&>h4]:font-semibold [&>blockquote]:border-l-4 [&>blockquote]:border-gray-300 [&>blockquote]:pl-4 [&>blockquote]:italic [&>pre]:bg-gray-100 [&>pre]:p-3 [&>pre]:rounded [&>pre]:overflow-x-auto [&>hr]:my-6 [&>hr]:border-t [&>hr]:border-gray-300 whitespace-pre-wrap"
//           style={{ whiteSpace: 'pre-wrap' }}
//         />
//       </div>
//       <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[10px] sm:text-xs text-gray-500 mt-1">
//         <span className={error ? 'text-red-500' : ''}>{error || ' '}</span>
//         <span className="flex gap-3 shrink-0">
//           <span className={stats.chars > 5000 ? 'text-red-500' : ''}>{stats.chars} chars</span>
//           <span>{stats.words} words</span>
//           <span>{stats.paragraphs} paragraphs</span>
//           <span>{stats.readingTime > 0 ? `${stats.readingTime} min read` : '—'}</span>
//         </span>
//       </div>
//     </div>
//   );
// };

// // ───────────────────────────────────────────────────────
// // Delete confirmation modal
// // ───────────────────────────────────────────────────────
// const DeleteConfirmModal = ({ post, onCancel, onConfirm, deleting }) => {
//   if (!post) return null;
//   return (
//     <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
//       <div className="bg-white w-full max-w-sm rounded-xl shadow-2xl overflow-hidden">
//         <div className="p-5">
//           <div className="flex items-center gap-2 text-red-600">
//             <FiAlertTriangle size={18} />
//             <h3 className="text-base font-bold text-gray-900">Delete this post?</h3>
//           </div>
//           <div className="flex items-center gap-3 mt-3">
//             <div className="h-12 w-12 rounded overflow-hidden bg-gray-100 shrink-0">
//               {post.images?.[0] ? (
//                 <img src={post.images[0]} alt={post.title} className="h-full w-full object-cover" />
//               ) : (
//                 <div className="h-full w-full flex items-center justify-center text-gray-400">
//                   <FiImage size={16} />
//                 </div>
//               )}
//             </div>
//             <p className="text-sm font-medium text-gray-800 line-clamp-2">{post.title}</p>
//           </div>
//           <p className="text-xs sm:text-sm text-red-600 mt-3">
//             This action is permanent and cannot be undone.
//           </p>
//         </div>
//         <div className="flex justify-end gap-2 px-5 py-3 bg-gray-50 border-t border-gray-200">
//           <button
//             onClick={onCancel}
//             disabled={deleting}
//             className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-50"
//           >
//             Cancel
//           </button>
//           <button
//             onClick={onConfirm}
//             disabled={deleting}
//             className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-semibold"
//           >
//             {deleting ? 'Deleting…' : 'Delete permanently'}
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// };

// // ───────────────────────────────────────────────────────
// // Modal (create / edit) – uses updated DescriptionEditor
// // ───────────────────────────────────────────────────────
// const PostFormModal = ({
//   editingPost,
//   formData,
//   setFormData,
//   imageInput,
//   setImageInput,
//   editor,
//   stats,
//   submitting,
//   formErrors,
//   isFullscreen,
//   onToggleFullscreen,
//   onRequestClose,
//   onSubmit,
//   onSetLink,
//   onAddImage,
// }) => {
//   const handleImageAdd = () => {
//     if (imageInput.trim() && formData.images.length < 10) {
//       setFormData((prev) => ({ ...prev, images: [...prev.images, imageInput.trim()] }));
//       setImageInput('');
//     }
//   };

//   const handleImageRemove = (index) => {
//     setFormData((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
//   };

//   return (
//     <div
//       className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex ${
//         isFullscreen ? 'items-stretch justify-stretch p-0' : 'items-end sm:items-center justify-center sm:p-4'
//       }`}
//     >
//       <div
//         className={`bg-white overflow-y-auto flex flex-col ${
//           isFullscreen
//             ? 'w-full h-full rounded-none'
//             : 'w-full sm:max-w-4xl sm:rounded-xl shadow-2xl h-[95vh] sm:h-auto sm:max-h-[95vh] rounded-t-2xl'
//         }`}
//       >
//         <div className="sticky top-0 bg-white border-b border-gray-200 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between z-10 shrink-0">
//           <h2 className="text-base sm:text-xl font-bold">{editingPost ? 'Edit Post' : 'Create New Post'}</h2>
//           <div className="flex items-center gap-1">
//             <button
//               onClick={onToggleFullscreen}
//               aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
//               title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
//               className="p-2 hover:bg-gray-100 rounded-full text-gray-500 hidden sm:flex"
//             >
//               {isFullscreen ? <FiMinimize2 size={17} /> : <FiMaximize2 size={17} />}
//             </button>
//             <button onClick={onRequestClose} aria-label="Close" className="p-1 hover:bg-gray-100 rounded-full">
//               <FiX size={20} />
//             </button>
//           </div>
//         </div>

//         <form onSubmit={onSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5 flex-1">
//           <div>
//             <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Title *</label>
//             <input
//               type="text"
//               value={formData.title}
//               onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
//               className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-black focus:border-transparent text-sm ${
//                 formErrors.title ? 'border-red-400' : 'border-gray-300'
//               }`}
//             />
//             <div className="flex items-center justify-between mt-1">
//               {formErrors.title ? (
//                 <p className="text-[10px] sm:text-xs text-red-500">{formErrors.title}</p>
//               ) : (
//                 <span />
//               )}
//               <p className="text-[10px] sm:text-xs text-gray-400 shrink-0">
//                 {formData.title.length}/150
//               </p>
//             </div>
//           </div>

//           <div>
//             <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Category *</label>
//             <input
//               type="text"
//               value={formData.category}
//               onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
//               className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-black focus:border-transparent text-sm ${
//                 formErrors.category ? 'border-red-400' : 'border-gray-300'
//               }`}
//               placeholder="e.g., Technology, Travel, Food"
//             />
//             {formErrors.category && (
//               <p className="text-[10px] sm:text-xs text-red-500 mt-1">{formErrors.category}</p>
//             )}
//           </div>

//           <ImageUrlInput
//             imageInput={imageInput}
//             setImageInput={setImageInput}
//             images={formData.images}
//             onAdd={handleImageAdd}
//             onRemove={handleImageRemove}
//             error={formErrors.images}
//           />

//           {editor && !editor.isDestroyed ? (
//             <DescriptionEditor
//               editor={editor}
//               stats={stats}
//               onSetLink={onSetLink}
//               onAddImage={onAddImage}
//               error={formErrors.description}
//             />
//           ) : (
//             <div className="border border-gray-300 rounded-lg p-4 text-gray-400 text-sm">
//               Editor is loading…
//             </div>
//           )}

//           <PublishToggle
//             isPublished={formData.isPublished}
//             onToggle={() => setFormData((prev) => ({ ...prev, isPublished: !prev.isPublished }))}
//           />

//           <div className="sticky bottom-0 bg-white flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3 pt-3 sm:pt-4 border-t border-gray-200 -mx-4 sm:mx-0 px-4 sm:px-0 pb-1">
//             <button
//               type="button"
//               onClick={onRequestClose}
//               className="px-4 py-2.5 sm:py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm"
//             >
//               Cancel
//             </button>
//             <button
//               type="submit"
//               disabled={submitting}
//               className="px-6 py-2.5 sm:py-2 bg-black text-white rounded-lg hover:bg-gray-800 disabled:opacity-50 font-semibold text-sm"
//             >
//               {submitting ? 'Saving...' : editingPost ? 'Update Post' : 'Create Post'}
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// };

// // ───────────────────────────────────────────────────────
// // Main component – AdminPosts
// // ───────────────────────────────────────────────────────
// const AdminPosts = () => {
//   const [posts, setPosts] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const [page, setPage] = useState(1);
//   const [pagination, setPagination] = useState({ totalPages: 1, total: null });
//   const [pageSize, setPageSize] = useState(10);

//   const [searchInput, setSearchInput] = useState('');
//   const [search, setSearch] = useState('');
//   const [category, setCategory] = useState('All');
//   const [categories, setCategories] = useState(['All']);

//   const [viewMode, setViewMode] = useState(() => {
//     try {
//       return localStorage.getItem('adminPostsViewMode') || 'grid';
//     } catch {
//       return 'grid';
//     }
//   });

//   const [modalOpen, setModalOpen] = useState(false);
//   const [editingPost, setEditingPost] = useState(null);
//   const [formData, setFormData] = useState(EMPTY_FORM);
//   const [imageInput, setImageInput] = useState('');
//   const [submitting, setSubmitting] = useState(false);
//   const [formErrors, setFormErrors] = useState({});
//   const [isFullscreen, setIsFullscreen] = useState(false);

//   const [postToDelete, setPostToDelete] = useState(null);
//   const [deleting, setDeleting] = useState(false);

//   const isInternalUpdate = useRef(false);
//   const initialFormRef = useRef(EMPTY_FORM);
//   const abortControllerRef = useRef(null);

//   // ─── Enhanced editor configuration with paste handler ──
//   const editor = useEditor({
//     extensions: [
//       StarterKit.configure({
//         heading: false,
//       }),
//       Underline,
//       Link.configure({ openOnClick: false }),
//       Image,
//       Placeholder.configure({ placeholder: 'Write your article content here…' }),
//       Blockquote,
//       CodeBlock,
//       HorizontalRule,
//       Strike,
//       TextAlign.configure({
//         types: ['heading', 'paragraph'],
//       }),
//       Heading.configure({
//         levels: [1, 2, 3, 4],
//       }),
//     ],
//     content: formData.description || '',
//     editorProps: {
//       handlePaste: (view, event) => {
//         const clipboardData = event.clipboardData;
//         if (!clipboardData) return false;

//         // If there is HTML, let the default paste handler take over
//         const html = clipboardData.getData('text/html');
//         if (html) return false;

//         // Plain text paste – preserve newlines and spaces
//         const text = clipboardData.getData('text/plain');
//         if (!text) return false;

//         // Split by newlines and create a fragment with paragraphs
//         const lines = text.split('\n');
//         // Build a schema fragment
//         const { state, dispatch } = view;
//         const tr = state.tr;
//         const { schema } = state;

//         // Create a document fragment with paragraphs
//         const nodes = lines.map(line => {
//           if (line.trim() === '') {
//             // Empty line => empty paragraph (to create spacing)
//             return schema.nodes.paragraph.create();
//           } else {
//             // Non-empty line => paragraph with text (preserve multiple spaces via &nbsp;)
//             // But we can just use text; the white-space: pre-wrap will preserve spaces.
//             return schema.nodes.paragraph.create(null, schema.text(line));
//           }
//         });

//         // Replace the selection with the fragment
//         const fragment = schema.nodes.doc.create(null, nodes);
//         const { from, to } = state.selection;
//         // We need to replace the selection with the fragment
//         // Use replaceWith
//         tr.replaceWith(from, to, fragment.content);
//         dispatch(tr);
//         return true;
//       },
//     },
//     onUpdate: ({ editor }) => {
//       isInternalUpdate.current = true;
//       setFormData((prev) => ({ ...prev, description: editor.getHTML() }));
//       setTimeout(() => {
//         isInternalUpdate.current = false;
//       }, 0);
//     },
//   });

//   // Sync editor content when formData.description changes externally
//   useEffect(() => {
//     if (!editor || editor.isDestroyed) return;
//     if (isInternalUpdate.current) return;

//     const currentContent = editor.getHTML();
//     const newContent = formData.description || '';
//     if (currentContent !== newContent) {
//       editor.commands.setContent(newContent);
//     }
//   }, [formData.description, editor]);

//   // Persist view mode preference
//   useEffect(() => {
//     try {
//       localStorage.setItem('adminPostsViewMode', viewMode);
//     } catch {
//       /* ignore */
//     }
//   }, [viewMode]);

//   // Debounce search
//   useEffect(() => {
//     const t = setTimeout(() => {
//       setSearch(searchInput.trim());
//       setPage(1);
//     }, 400);
//     return () => clearTimeout(t);
//   }, [searchInput]);

//   const fetchPosts = useCallback(async () => {
//     if (abortControllerRef.current) {
//       abortControllerRef.current.abort();
//     }
//     const controller = new AbortController();
//     abortControllerRef.current = controller;

//     setLoading(true);
//     setError(null);
//     try {
//       const res = await api.get('/api/posts', {
//         params: {
//           page,
//           limit: pageSize,
//           search: search || undefined,
//           category: category !== 'All' ? category : undefined,
//         },
//         signal: controller.signal,
//       });

//       setPosts(res.data.data);
//       setPagination(res.data.pagination || { totalPages: 1, total: null });

//       const allCats = res.data.data.map((p) => p.category);
//       setCategories((prev) => {
//         const merged = new Set([...prev.filter((c) => c !== 'All'), ...allCats]);
//         return ['All', ...merged];
//       });
//     } catch (err) {
//       if (axios.isCancel?.(err) || err.code === 'ERR_CANCELED' || err.name === 'CanceledError') {
//         return;
//       }
//       console.error('Fetch error:', err);
//       setError(err.response?.data?.message || 'Failed to fetch posts');
//       toast.error('Error loading posts');
//     } finally {
//       setLoading(false);
//     }
//   }, [page, pageSize, search, category]);

//   useEffect(() => {
//     fetchPosts();
//     return () => {
//       if (abortControllerRef.current) abortControllerRef.current.abort();
//     };
//   }, [fetchPosts]);

//   const handleCategoryChange = useCallback((val) => {
//     setCategory(val);
//     setPage(1);
//   }, []);

//   const handlePageSizeChange = useCallback((val) => {
//     setPageSize(val);
//     setPage(1);
//   }, []);

//   const hasActiveFilters = search !== '' || category !== 'All';

//   const clearFilters = useCallback(() => {
//     setSearchInput('');
//     setSearch('');
//     setCategory('All');
//     setPage(1);
//   }, []);

//   const resultsLabel = loading
//     ? 'Loading posts…'
//     : pagination.total != null
//     ? `Showing ${posts.length} of ${pagination.total} post${pagination.total === 1 ? '' : 's'}`
//     : `Showing ${posts.length} post${posts.length === 1 ? '' : 's'}`;

//   const openCreateModal = useCallback(() => {
//     setEditingPost(null);
//     setFormData(EMPTY_FORM);
//     initialFormRef.current = EMPTY_FORM;
//     setImageInput('');
//     setFormErrors({});
//     setIsFullscreen(false);
//     setModalOpen(true);
//   }, []);

//   const openEditModal = useCallback((post) => {
//     const initial = {
//       title: post.title,
//       category: post.category,
//       images: post.images || [],
//       description: post.description || '',
//       isPublished: post.isPublished !== undefined ? post.isPublished : true,
//     };
//     setEditingPost(post);
//     setFormData(initial);
//     initialFormRef.current = initial;
//     setImageInput('');
//     setFormErrors({});
//     setIsFullscreen(false);
//     setModalOpen(true);
//   }, []);

//   const closeModal = useCallback(() => {
//     setModalOpen(false);
//     setEditingPost(null);
//     setFormData(EMPTY_FORM);
//     setImageInput('');
//     setFormErrors({});
//     setIsFullscreen(false);
//     if (editor && !editor.isDestroyed) {
//       editor.commands.setContent('');
//     }
//   }, [editor]);

//   const hasUnsavedChanges = useCallback(
//     () => JSON.stringify(formData) !== JSON.stringify(initialFormRef.current),
//     [formData]
//   );

//   const requestCloseModal = useCallback(() => {
//     if (hasUnsavedChanges()) {
//       const confirmed = window.confirm('You have unsaved changes. Are you sure you want to leave?');
//       if (!confirmed) return;
//     }
//     closeModal();
//   }, [hasUnsavedChanges, closeModal]);

//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     const errors = validatePostForm(formData);
//     setFormErrors(errors);
//     if (Object.keys(errors).length > 0) {
//       toast.error('Please fix the highlighted fields.');
//       return;
//     }

//     setSubmitting(true);
//     try {
//       const payload = {
//         ...formData,
//         title: formData.title.trim(),
//         category: formData.category.trim(),
//       };

//       let res;
//       if (editingPost) {
//         res = await api.patch(`/api/posts/${editingPost._id}`, payload);
//         toast.success('Post updated successfully');
//         setPosts((prev) => prev.map((p) => (p._id === editingPost._id ? res.data.data : p)));
//       } else {
//         res = await api.post('/api/posts', payload);
//         toast.success('Post created successfully');
//         setPosts((prev) => [res.data.data, ...prev]);
//       }
//       closeModal();
//       fetchPosts();
//     } catch (err) {
//       console.error('Submit error:', err);
//       const errorMessage = err.response?.data?.message || err.response?.data?.error || 'Operation failed';
//       toast.error(errorMessage);
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   const requestDelete = useCallback((post) => {
//     setPostToDelete(post);
//   }, []);

//   const confirmDelete = async () => {
//     if (!postToDelete) return;
//     setDeleting(true);
//     try {
//       await api.delete(`/api/posts/${postToDelete._id}`);
//       toast.success('Post deleted');
//       setPosts((prev) => prev.filter((p) => p._id !== postToDelete._id));
//       setPostToDelete(null);
//       fetchPosts();
//     } catch (err) {
//       console.error('Delete error:', err);
//       toast.error(err.response?.data?.message || 'Failed to delete post');
//     } finally {
//       setDeleting(false);
//     }
//   };

//   const setLink = () => {
//     if (!editor || editor.isDestroyed) return;
//     const url = window.prompt('Enter the URL:');
//     if (url) {
//       editor.chain().focus().setLink({ href: url }).run();
//     }
//   };

//   const addImage = () => {
//     if (!editor || editor.isDestroyed) return;
//     const url = window.prompt('Enter the image URL:');
//     if (url) {
//       editor.chain().focus().setImage({ src: url }).run();
//     }
//   };

//   const contentStats = useMemo(() => getContentStats(formData.description), [formData.description]);
//   const totalPages = pagination.totalPages || 1;

//   return (
//     <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 md:py-8">
//       <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 md:mb-8 gap-3">
//         <div>
//           <h1 className="text-xl sm:text-3xl md:text-4xl font-bold">Manage Posts</h1>
//           <p className="text-gray-500 text-xs sm:text-sm mt-0.5 sm:mt-1">Create, edit, and delete your articles</p>
//         </div>
//         <button
//           onClick={openCreateModal}
//           className="bg-black text-white px-4 py-2.5 sm:py-2.5 rounded-lg hover:bg-gray-800 flex items-center justify-center gap-2 text-sm font-semibold"
//         >
//           <FiPlus size={16} /> New Post
//         </button>
//       </div>

//       <SearchFilterBar
//         searchInput={searchInput}
//         onSearchChange={setSearchInput}
//         category={category}
//         onCategoryChange={handleCategoryChange}
//         categories={categories}
//         onRefresh={fetchPosts}
//         pageSize={pageSize}
//         onPageSizeChange={handlePageSizeChange}
//         viewMode={viewMode}
//         onViewModeChange={setViewMode}
//         hasActiveFilters={hasActiveFilters}
//         onClearFilters={clearFilters}
//         resultsLabel={resultsLabel}
//       />

//       {loading ? (
//         <div className="flex justify-center py-10 sm:py-12">
//           <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-4 border-black border-t-transparent" />
//         </div>
//       ) : error ? (
//         <div className="text-center py-10 sm:py-12 text-red-500 text-sm sm:text-base">{error}</div>
//       ) : posts.length === 0 ? (
//         <div className="text-center py-10 sm:py-12">
//           <p className="text-gray-500 text-sm sm:text-base">
//             {hasActiveFilters ? 'No posts match your filters.' : 'No posts found. Create your first post!'}
//           </p>
//           {hasActiveFilters && (
//             <button onClick={clearFilters} className="text-sm text-black underline underline-offset-2 mt-2">
//               Clear filters
//             </button>
//           )}
//         </div>
//       ) : viewMode === 'grid' ? (
//         <PostsGrid posts={posts} onEdit={openEditModal} onDelete={requestDelete} />
//       ) : (
//         <PostsTable posts={posts} onEdit={openEditModal} onDelete={requestDelete} />
//       )}

//       <Pagination page={page} totalPages={totalPages} onChange={setPage} />

//       {modalOpen && (
//         <PostFormModal
//           editingPost={editingPost}
//           formData={formData}
//           setFormData={setFormData}
//           imageInput={imageInput}
//           setImageInput={setImageInput}
//           editor={editor}
//           stats={contentStats}
//           submitting={submitting}
//           formErrors={formErrors}
//           isFullscreen={isFullscreen}
//           onToggleFullscreen={() => setIsFullscreen((v) => !v)}
//           onRequestClose={requestCloseModal}
//           onSubmit={handleSubmit}
//           onSetLink={setLink}
//           onAddImage={addImage}
//         />
//       )}

//       <DeleteConfirmModal
//         post={postToDelete}
//         deleting={deleting}
//         onCancel={() => setPostToDelete(null)}
//         onConfirm={confirmDelete}
//       />
//     </div>
//   );
// };

// export default AdminPosts;
