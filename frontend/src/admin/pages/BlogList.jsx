import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Table, Tag, Button, Modal, message, Space, Input } from 'antd';
import { Plus, Edit, Trash2, Eye, EyeOff, Search, Share2, ExternalLink } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import api from '../lib/axios';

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

const BlogList = () => {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [searchDebounced, setSearchDebounced] = useState('');
  const [previewBlog, setPreviewBlog] = useState(null);
  const navigate = useNavigate();

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearchDebounced(searchInput);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchInput]);

  const fetchBlogs = async (p = 1, searchVal = '') => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/blogs?page=${p}&limit=10&search=${encodeURIComponent(searchVal)}`);
      setBlogs(data.blogs);
      setTotal(data.total);
    } catch (err) {
      message.error('Failed to load blogs');
    } finally {
      setLoading(false);
    }
  };

  // Reset page to 1 when search term changes
  useEffect(() => {
    setPage(1);
  }, [searchDebounced]);

  // Fetch blogs when page or search term changes
  useEffect(() => {
    fetchBlogs(page, searchDebounced);
  }, [page, searchDebounced]);

  const handleDelete = (id, title) => {
    Modal.confirm({
      title: 'Delete Blog',
      content: `Are you sure you want to delete "${title}"? This action cannot be undone.`,
      okText: 'Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: async () => {
        try {
          await api.delete(`/admin/blogs/${id}`);
          message.success('Blog deleted successfully');
          fetchBlogs(page, searchDebounced);
        } catch (err) {
          message.error('Failed to delete blog');
        }
      },
    });
  };

  const handleTogglePublish = (id, currentStatus, title) => {
    const action = currentStatus === 'published' ? 'unpublish' : 'publish';
    Modal.confirm({
      title: `${action.charAt(0).toUpperCase() + action.slice(1)} Blog`,
      content: `Are you sure you want to ${action} "${title}"?`,
      okText: action.charAt(0).toUpperCase() + action.slice(1),
      cancelText: 'Cancel',
      onOk: async () => {
        try {
          await api.patch(`/admin/blogs/${id}/${action}`);
          message.success(`Blog ${action}ed successfully`);
          fetchBlogs(page, searchDebounced);
        } catch (err) {
          message.error('Failed to update blog status');
        }
      },
    });
  };

  const handleShare = (slug) => {
    const clientUrl = import.meta.env.VITE_CLIENT_URL || 'http://localhost:5173';
    const blogUrl = `${clientUrl}/blog/${slug}`;
    navigator.clipboard.writeText(blogUrl);
    message.success('Blog read link copied to clipboard!');
  };

  const columns = [
    {
      title: 'Thumbnail',
      dataIndex: 'thumbnail',
      key: 'thumbnail',
      width: 80,
      render: (thumb) => thumb?.url ? (
        <img src={thumb.url} alt="" className="w-14 h-14 object-cover rounded-lg" />
      ) : (
        <div className="w-14 h-14 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 text-xs">
          N/A
        </div>
      ),
    },
    {
      title: 'Title',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
      render: (text) => <span className="font-medium text-slate-800">{text}</span>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (status) => (
        <Tag color={status === 'published' ? 'green' : 'orange'} className="!rounded-lg !px-3">
          {status?.toUpperCase()}
        </Tag>
      ),
    },
    {
      title: 'Views',
      dataIndex: 'views',
      key: 'views',
      width: 80,
      sorter: (a, b) => a.views - b.views,
    },
    {
      title: 'Clicks',
      dataIndex: 'clicks',
      key: 'clicks',
      width: 80,
      sorter: (a, b) => a.clicks - b.clicks,
    },
    {
      title: 'Updated',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: 120,
      render: (date) => new Date(date).toLocaleDateString(),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 220,
      render: (_, record) => (
        <Space>
          <Button
            size="small"
            title="Preview Blog"
            icon={<ExternalLink className="w-3.5 h-3.5" />}
            onClick={() => setPreviewBlog(record)}
          />
          <Button
            size="small"
            title="Edit Blog"
            icon={<Edit className="w-3.5 h-3.5" />}
            onClick={() => navigate(`/admin/blogs/edit/${record._id}`)}
          />
          <Button
            size="small"
            title={record.status === 'published' ? 'Unpublish' : 'Publish'}
            icon={record.status === 'published' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            onClick={() => handleTogglePublish(record._id, record.status, record.title)}
          />
          <Button
            size="small"
            title="Share"
            icon={<Share2 className="w-3.5 h-3.5" />}
            onClick={() => handleShare(record.slug)}
          />
          <Button
            size="small"
            danger
            title="Delete"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => handleDelete(record._id, record.title)}
          />
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h2 className="text-2xl font-bold text-slate-800">Blog Posts</h2>
          <p className="text-slate-500 text-sm">{total} total posts</p>
        </motion.div>

        <div className="flex gap-3 w-full sm:w-auto">
          <Input
            placeholder="Search blogs..."
            prefix={<Search className="w-4 h-4 text-slate-400" />}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="!rounded-xl sm:!w-60"
          />
          <Button
            type="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => navigate('/admin/blogs/new')}
            className="!rounded-xl !flex !items-center !gap-1"
          >
            New Post
          </Button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
      >
        <Table
          columns={columns}
          dataSource={blogs.map((b) => ({ ...b, key: b._id }))}
          loading={loading}
          pagination={{
            current: page,
            total,
            pageSize: 10,
            onChange: (p) => setPage(p),
            showSizeChanger: false,
          }}
          scroll={{ x: 800 }}
        />
      </motion.div>

      {/* Blog Preview Modal */}
      <Modal
        title={previewBlog?.title}
        open={Boolean(previewBlog)}
        onCancel={() => setPreviewBlog(null)}
        footer={[
          <Button key="close" onClick={() => setPreviewBlog(null)} className="!rounded-xl">
            Close
          </Button>
        ]}
        width={800}
      >
        <div className="max-h-[60vh] overflow-y-auto pr-2 mt-4 prose max-w-none markdown-preview">
          {previewBlog?.thumbnail?.url && (
            <img 
              src={previewBlog.thumbnail.url} 
              alt="Thumbnail" 
              className="w-full max-h-60 object-cover rounded-xl mb-6 shadow-sm"
            />
          )}
          <div className="flex items-center gap-4 text-xs text-slate-400 mb-6">
            <span>Views: {previewBlog?.views}</span>
            <span>Clicks: {previewBlog?.clicks}</span>
            <span>Last Updated: {previewBlog ? new Date(previewBlog.updatedAt).toLocaleString() : ''}</span>
          </div>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {renderContentWithImages(previewBlog?.content, previewBlog?.contentImages)}
          </ReactMarkdown>
        </div>
      </Modal>
    </div>
  );
};

export default BlogList;
