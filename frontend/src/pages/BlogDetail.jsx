import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, User, ArrowLeft, Tag, Share2, Link } from 'lucide-react';
import { message } from 'antd';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import api from '../lib/api';

const renderContentWithImages = (content, contentImages) => {
  if (!content) return '';
  if (!contentImages || contentImages.length === 0) return content;

  let result = content;
  // Support placeholder replacement first
  contentImages.forEach((img, index) => {
    const placeholder = `[image-${index}]`;
    if (result.includes(placeholder)) {
      result = result.replaceAll(placeholder, `\n\n![Content Image ${index + 1}](${img.url})\n\n`);
    }
  });

  // If placeholders weren't used, distribute them automatically
  const hasPlaceholders = contentImages.some((_, index) => content.includes(`[image-${index}]`));
  if (!hasPlaceholders) {
    const paragraphs = result.split(/\n\s*\n/);
    if (paragraphs.length > 2) {
      if (contentImages.length === 1) {
        const mid = Math.floor(paragraphs.length / 2);
        paragraphs.splice(mid, 0, `![Content Image 1](${contentImages[0].url})`);
      } else if (contentImages.length === 2) {
        const firstPos = Math.floor(paragraphs.length / 3);
        const secondPos = Math.floor((2 * paragraphs.length) / 3) + 1;
        paragraphs.splice(firstPos, 0, `![Content Image 1](${contentImages[0].url})`);
        paragraphs.splice(secondPos, 0, `![Content Image 2](${contentImages[1].url})`);
      }
      result = paragraphs.join('\n\n');
    } else {
      contentImages.forEach((img, index) => {
        result += `\n\n![Content Image ${index + 1}](${img.url})`;
      });
    }
  }

  return result;
};

const BlogDetail = () => {
  const { slug } = useParams();
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetchBlog();
  }, [slug]);

  const fetchBlog = async () => {
    try {
      const { data } = await api.get(`/blogs/${slug}`);
      setBlog(data);
    } catch (err) {
      console.error('Failed to fetch blog detail:', err);
      navigate('/blog');
    } finally {
      setLoading(false);
    }
  };

  const getBlogUrl = () => {
    const clientUrl = import.meta.env.VITE_CLIENT_URL || 'http://localhost:5173';
    return `${clientUrl}/blog/${slug}`;
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(getBlogUrl());
    message.success('Link copied to clipboard!');
  };

  const handleShareWhatsApp = () => {
    const url = encodeURIComponent(getBlogUrl());
    const text = encodeURIComponent(`Read this article: "${blog?.title}"\n`);
    window.open(`https://api.whatsapp.com/send?text=${text}${url}`, '_blank');
  };

  const handleShareFacebook = () => {
    const url = encodeURIComponent(getBlogUrl());
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank');
  };

  const handleTagClick = (tag) => {
    navigate(`/blog?tag=${encodeURIComponent(tag)}`);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-400 mt-4 text-sm font-medium">Loading article...</p>
      </div>
    );
  }

  if (!blog) return null;

  return (
    <div className="min-h-screen bg-slate-50 pt-32 pb-20 text-slate-800">
      <div className="max-w-4xl mx-auto px-6">
        {/* Navigation */}
        <button
          onClick={() => navigate('/blog')}
          className="group flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Articles
        </button>

        {/* Article Meta */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-wrap gap-2 mb-4">
            {blog.tags?.map((t) => (
              <span
                key={t}
                onClick={() => handleTagClick(t)}
                className="inline-flex items-center gap-1 text-xs bg-blue-50 hover:bg-blue-100 text-blue-800 rounded-lg px-3 py-1 cursor-pointer transition-colors"
              >
                <Tag className="w-3 h-3" />
                {t}
              </span>
            ))}
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 leading-tight mb-4">
            {blog.title}
          </h1>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-slate-500 border-b border-slate-200 pb-6">
            <div className="flex items-center gap-6">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {blog.publishedAt ? new Date(blog.publishedAt).toLocaleDateString(undefined, { dateStyle: 'long' }) : new Date(blog.createdAt).toLocaleDateString()}
              </span>
              <span className="flex items-center gap-1.5">
                <User className="w-4 h-4" />
                Written by Dr. Muhammed KS
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mr-1">Share:</span>
              <button
                onClick={handleCopyLink}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer text-xs font-medium"
              >
                <Link className="w-3.5 h-3.5" />
                Copy
              </button>
              <button
                onClick={handleShareWhatsApp}
                className="flex items-center gap-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl transition-colors cursor-pointer text-xs font-medium"
              >
                WhatsApp
              </button>
              <button
                onClick={handleShareFacebook}
                className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl transition-colors cursor-pointer text-xs font-medium"
              >
                Facebook
              </button>
            </div>
          </div>
        </motion.div>

        {/* Hero image / Large thumbnail */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="rounded-3xl overflow-hidden shadow-xl mb-12"
        >
          <img
            src={blog.thumbnail?.url}
            alt={blog.title}
            className="w-full max-h-[450px] object-cover"
          />
        </motion.div>

        {/* Markdown Content */}
        <motion.article
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="markdown-preview bg-white rounded-3xl p-8 sm:p-12 shadow-md border border-slate-100 prose max-w-none"
        >
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {renderContentWithImages(blog.content, blog.contentImages)}
          </ReactMarkdown>
        </motion.article>
      </div>
    </div>
  );
};

export default BlogDetail;
