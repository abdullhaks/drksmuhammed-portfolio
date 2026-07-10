import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, User, ArrowRight, Tag, ArrowLeft, Share2, Search } from 'lucide-react';
import { message } from 'antd';
import api from '../lib/api';

const BlogListing = () => {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const page = parseInt(searchParams.get('page')) || 1;
  const selectedTag = searchParams.get('tag') || '';
  const sortBy = searchParams.get('sortBy') || 'latest';
  const searchQuery = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState(searchQuery);

  // Sync state if search query parameter is modified (e.g. back button / clear filters)
  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  // Debounce search input and update query parameters
  useEffect(() => {
    if (searchInput === searchQuery) return;

    const handler = setTimeout(() => {
      const params = { page: '1', sortBy };
      if (selectedTag) params.tag = selectedTag;
      if (searchInput.trim() !== '') {
        params.search = searchInput;
      }
      setSearchParams(params);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchInput, searchQuery, selectedTag, sortBy, setSearchParams]);

  useEffect(() => {
    // Scroll to top on load
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetchBlogs();
  }, [page, selectedTag, sortBy, searchQuery]);

  const fetchBlogs = async () => {
    setLoading(true);
    try {
      let url = `/blogs?page=${page}&limit=6&sortBy=${sortBy}`;
      if (selectedTag) {
        url += `&tag=${encodeURIComponent(selectedTag)}`;
      }
      if (searchQuery) {
        url += `&search=${encodeURIComponent(searchQuery)}`;
      }
      const { data } = await api.get(url);
      setBlogs(data.blogs || []);
      setPages(data.pages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      console.error('Failed to fetch blogs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCardClick = async (slug) => {
    try {
      await api.post(`/blogs/${slug}/click`);
    } catch (e) {
      console.error('Failed to track click:', e);
    }
    navigate(`/blog/${slug}`);
  };

  const handleTagClick = (tag) => {
    const params = { tag, page: '1', sortBy };
    if (searchQuery) params.search = searchQuery;
    setSearchParams(params);
  };

  const handleClearTag = () => {
    const params = { page: '1', sortBy };
    if (searchQuery) params.search = searchQuery;
    setSearchParams(params);
  };

  const handlePageChange = (newPage) => {
    const params = {};
    if (selectedTag) params.tag = selectedTag;
    if (searchQuery) params.search = searchQuery;
    params.page = newPage.toString();
    params.sortBy = sortBy;
    setSearchParams(params);
  };

  const handleSortChange = (newSort) => {
    const params = {};
    if (selectedTag) params.tag = selectedTag;
    if (searchQuery) params.search = searchQuery;
    params.page = '1';
    params.sortBy = newSort;
    setSearchParams(params);
  };

  const handleShare = (slug, e) => {
    e.stopPropagation();
    const clientUrl = import.meta.env.VITE_CLIENT_URL || 'http://localhost:5173';
    const blogUrl = `${clientUrl}/blog/${slug}`;
    navigator.clipboard.writeText(blogUrl);
    message.success('Blog link copied to clipboard!');
  };

  const handleClearSearch = () => {
    setSearchInput('');
    const params = { page: '1', sortBy };
    if (selectedTag) params.tag = selectedTag;
    setSearchParams(params);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50/50 via-white to-cyan-50/50 pt-32 pb-20">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
          <div>
            <button
              onClick={() => navigate('/')}
              className="group flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold mb-4 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              Back to Home
            </button>
            <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-gray-900 to-blue-800 bg-clip-text text-transparent">
              Medical & Health Blog
            </h1>
            <p className="text-slate-600 mt-2 text-lg">
              Insights, advice, and case studies on homeopathy and general wellness.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center w-full md:w-auto">
            {selectedTag && (
              <div className="flex items-center gap-3 bg-blue-50 border border-blue-100 rounded-2xl px-4 py-2">
                <span className="text-sm text-blue-800 font-medium">Tag: {selectedTag}</span>
                <button
                  onClick={handleClearTag}
                  className="text-blue-500 hover:text-blue-700 text-xs font-semibold cursor-pointer"
                >
                  Clear filter
                </button>
              </div>
            )}

            {/* Search Input Box */}
            <div className="relative flex items-center bg-white border border-slate-200 rounded-2xl px-4 py-2 shadow-sm min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 mr-2 flex-shrink-0" />
              <input
                type="text"
                placeholder="Search articles..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="bg-transparent text-slate-700 text-sm font-medium outline-none border-none p-0 w-full focus:ring-0"
              />
              {searchInput && (
                <button 
                  onClick={handleClearSearch}
                  className="text-slate-400 hover:text-slate-650 text-xs ml-1 font-bold cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-2xl px-4 py-2 shadow-sm">
              <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="bg-transparent text-slate-700 text-sm font-medium outline-none cursor-pointer border-none p-0 pr-6 focus:ring-0"
              >
                <option value="latest">Latest</option>
                <option value="views">Most Viewed</option>
              </select>
            </div>
          </div>
        </div>

        {/* Loading state */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-400 mt-4 text-sm font-medium">Loading articles...</p>
          </div>
        ) : blogs.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm">
            <p className="text-slate-500 text-lg font-medium">No articles found.</p>
            {(selectedTag || searchQuery) && (
              <button
                onClick={() => {
                  setSearchInput('');
                  setSearchParams({ page: '1', sortBy });
                }}
                className="text-blue-600 hover:underline mt-2 font-semibold cursor-pointer"
              >
                Clear all search/filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {blogs.map((blog, index) => (
                <motion.div
                  key={blog._id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ y: -8 }}
                  className="bg-white rounded-3xl shadow-xl hover:shadow-2xl border border-slate-100 overflow-hidden flex flex-col h-full group"
                >
                  {/* Thumbnail */}
                  <div
                    className="relative h-56 overflow-hidden cursor-pointer"
                    onClick={() => handleCardClick(blog.slug)}
                  >
                    <img
                      src={blog.thumbnail?.url}
                      alt={blog.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                  </div>

                  {/* Body */}
                  <div className="p-6 flex flex-col flex-1">
                    <div className="flex items-center justify-between gap-4 text-xs text-slate-500 mb-3">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {blog.publishedAt ? new Date(blog.publishedAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) : new Date(blog.createdAt).toLocaleDateString()}
                      </span>
                      <span className="text-slate-400 font-medium">
                        {blog.views || 0} views
                      </span>
                    </div>

                    <h3
                      className="text-xl font-bold text-slate-800 hover:text-blue-600 transition-colors cursor-pointer line-clamp-2 mb-3"
                      onClick={() => handleCardClick(blog.slug)}
                    >
                      {blog.title}
                    </h3>

                    <p className="text-slate-600 text-sm line-clamp-3 mb-6 flex-1">
                      {blog.excerpt}
                    </p>

                    {/* Footer / Tags */}
                    <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-auto">
                      <div className="flex flex-wrap gap-1.5 max-w-[55%]">
                        {blog.tags?.slice(0, 2).map((t) => (
                          <span
                            key={t}
                            onClick={() => handleTagClick(t)}
                            className="inline-flex items-center gap-1 text-[11px] bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-blue-600 rounded-lg px-2.5 py-1 cursor-pointer transition-colors"
                          >
                            <Tag className="w-2.5 h-2.5" />
                            {t}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => handleShare(blog.slug, e)}
                          className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-blue-600 transition-colors cursor-pointer"
                          title="Share Link"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleCardClick(blog.slug)}
                          className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                        >
                          Read More
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Pagination */}
            {pages > 1 && (
              <div className="flex justify-center gap-2 mt-12">
                {[...Array(pages)].map((_, i) => {
                  const pNum = i + 1;
                  return (
                    <button
                      key={pNum}
                      onClick={() => handlePageChange(pNum)}
                      className={`w-10 h-10 rounded-xl font-semibold text-sm transition-all cursor-pointer ${
                        page === pNum
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {pNum}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default BlogListing;
