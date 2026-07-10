import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Form, Input, Button, Select, Upload, message, Tag as AntTag, Modal } from 'antd';
import { ArrowLeft, Upload as UploadIcon, X, Image as ImageIcon } from 'lucide-react';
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

const { TextArea } = Input;

const BlogEditor = () => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [form] = Form.useForm();
  
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [fetchLoading, setFetchLoading] = useState(isEditing);

  // Existing uploaded images (if editing)
  const [thumbnail, setThumbnail] = useState(null);
  const [contentImages, setContentImages] = useState([]);

  // Local file state for deferred uploads
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState('');
  const [newContentImageFiles, setNewContentImageFiles] = useState([]);

  const [previewMode, setPreviewMode] = useState(false);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    if (isEditing) {
      fetchBlog();
    }
  }, [id]);

  const fetchBlog = async () => {
    try {
      const { data } = await api.get(`/admin/blogs/${id}`);
      form.setFieldsValue({
        title: data.title,
        slug: data.slug,
        excerpt: data.excerpt,
        content: data.content,
        status: data.status,
      });
      setThumbnail(data.thumbnail);
      setContentImages(data.contentImages || []);
      setTags(data.tags || []);
    } catch (err) {
      message.error('Failed to load blog');
      navigate('/admin/blogs');
    } finally {
      setFetchLoading(false);
    }
  };

  const generateSlug = (title) => {
    return title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleTitleChange = (e) => {
    const title = e.target.value;
    if (!isEditing) {
      form.setFieldValue('slug', generateSlug(title));
    }
  };

  const handleSelectThumbnail = (file) => {
    const isImage = file.type.startsWith('image/');
    if (!isImage) {
      message.error('You can only upload image files!');
      return false;
    }
    const isLt5M = file.size / 1024 / 1024 < 5;
    if (!isLt5M) {
      message.error('Image must be smaller than 5MB!');
      return false;
    }
    setThumbnailFile(file);
    setThumbnailPreview(URL.createObjectURL(file));
    return false; // Prevent automatic upload
  };

  const handleSelectContentImage = (file) => {
    const isImage = file.type.startsWith('image/');
    if (!isImage) {
      message.error('You can only upload image files!');
      return false;
    }
    const isLt5M = file.size / 1024 / 1024 < 5;
    if (!isLt5M) {
      message.error('Image must be smaller than 5MB!');
      return false;
    }
    if (contentImages.length + newContentImageFiles.length >= 2) {
      message.warning('Maximum 2 content images allowed');
      return false;
    }
    const preview = URL.createObjectURL(file);
    const id = Math.random().toString(36).substring(7);
    setNewContentImageFiles((prev) => [...prev, { file, preview, id }]);
    return false; // Prevent automatic upload
  };

  const removeThumbnail = () => {
    setThumbnail(null);
    setThumbnailFile(null);
    setThumbnailPreview('');
  };

  const removeContentImage = (index) => {
    setContentImages((prev) => prev.filter((_, i) => i !== index));
  };

  const removeNewContentImage = (id) => {
    setNewContentImageFiles((prev) => prev.filter((img) => img.id !== id));
  };

  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
    }
    setTagInput('');
  };

  const removeTag = (tag) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const handleConfirmSubmit = (values) => {
    if (!thumbnail && !thumbnailFile) {
      message.error('Please upload a thumbnail image');
      return;
    }

    Modal.confirm({
      title: isEditing ? 'Update Blog' : 'Create Blog',
      content: `Are you sure you want to save this blog post?`,
      okText: 'Save',
      cancelText: 'Cancel',
      onOk: () => {
        handleSubmit(values);
      },
    });
  };

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      let currentThumbnail = thumbnail;

      // 1. Upload Thumbnail if newly selected
      if (thumbnailFile) {
        setLoadingText('Uploading thumbnail to Cloudinary...');
        const formData = new FormData();
        formData.append('file', thumbnailFile);
        const { data } = await api.post('/upload/blog-image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        currentThumbnail = data;
      }

      // 2. Upload any new Content Images
      const finalContentImages = [...contentImages];
      if (newContentImageFiles.length > 0) {
        setLoadingText(`Uploading content images to Cloudinary (0/${newContentImageFiles.length})...`);
        for (let i = 0; i < newContentImageFiles.length; i++) {
          setLoadingText(`Uploading content images to Cloudinary (${i + 1}/${newContentImageFiles.length})...`);
          const img = newContentImageFiles[i];
          const formData = new FormData();
          formData.append('file', img.file);
          const { data } = await api.post('/upload/blog-image', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          finalContentImages.push({
            url: data.url,
            publicId: data.publicId,
            position: finalContentImages.length,
          });
        }
      }

      // 3. Save blog post
      setLoadingText(isEditing ? 'Updating blog post...' : 'Creating blog post...');
      const payload = {
        ...values,
        thumbnail: currentThumbnail,
        contentImages: finalContentImages,
        tags,
      };

      if (isEditing) {
        await api.patch(`/admin/blogs/${id}`, payload);
        message.success('Blog updated successfully');
      } else {
        await api.post('/admin/blogs', payload);
        message.success('Blog created successfully');
      }
      navigate('/admin/blogs');
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors) {
        errors.forEach((e) => message.error(`${e.field}: ${e.message}`));
      } else {
        message.error(err.response?.data?.message || 'Failed to save blog');
      }
    } finally {
      setLoading(false);
      setLoadingText('');
    }
  };

  if (fetchLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          icon={<ArrowLeft className="w-4 h-4" />}
          onClick={() => navigate('/admin/blogs')}
          className="!rounded-xl"
        />
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            {isEditing ? 'Edit Blog Post' : 'Create New Blog Post'}
          </h2>
          <p className="text-slate-500 text-sm">
            {isEditing ? 'Update your blog content' : 'Write and publish a new blog post'}
          </p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8"
      >
        <Form form={form} layout="vertical" onFinish={handleConfirmSubmit} initialValues={{ status: 'draft' }}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Form.Item 
              name="title" 
              label="Title" 
              rules={[
                { required: true, message: 'Title is required' },
                { max: 100, message: 'Title must be at most 100 characters' },
                {
                  validator: (_, value) => {
                    if (value && value.startsWith(' ')) {
                      return Promise.reject(new Error('Title cannot start with a space'));
                    }
                    if (value && /\s{2,}/.test(value)) {
                      return Promise.reject(new Error('Title cannot contain continuous spaces'));
                    }
                    return Promise.resolve();
                  }
                }
              ]}
            >
              <Input placeholder="Blog title" onChange={handleTitleChange} className="!rounded-xl" />
            </Form.Item>
            <Form.Item name="slug" label="Slug" rules={[{ required: true }]}>
              <Input placeholder="blog-url-slug" className="!rounded-xl" />
            </Form.Item>
          </div>

          <Form.Item name="excerpt" label="Excerpt" rules={[{ required: true }]}>
            <TextArea rows={2} placeholder="Brief summary of the blog post..." className="!rounded-xl" />
          </Form.Item>

          {/* Thumbnail */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Thumbnail Image *
            </label>
            <div className="flex items-start gap-4">
              {thumbnail?.url || thumbnailPreview ? (
                <div className="relative">
                  <img 
                    src={thumbnail?.url || thumbnailPreview} 
                    alt="Thumbnail" 
                    className="w-32 h-32 object-cover rounded-xl" 
                  />
                  <button
                    type="button"
                    onClick={removeThumbnail}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center cursor-pointer shadow"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <Upload 
                  beforeUpload={handleSelectThumbnail} 
                  showUploadList={false} 
                  accept="image/*"
                >
                  <div className="w-32 h-32 border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 transition-colors">
                    <UploadIcon className="w-6 h-6 text-slate-400 mb-1" />
                    <span className="text-xs text-slate-400">Select Image</span>
                  </div>
                </Upload>
              )}
            </div>
          </div>

          {/* Content Images */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Content Images (max 2)
            </label>
            <div className="flex items-start gap-4 flex-wrap">
              {/* Existing Uploaded Images */}
              {contentImages.map((img, i) => (
                <div key={`exist-${i}`} className="relative">
                  <img src={img.url} alt={`Content ${i + 1}`} className="w-24 h-24 object-cover rounded-xl" />
                  <button
                    type="button"
                    onClick={() => removeContentImage(i)}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center cursor-pointer shadow"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              
              {/* Newly Selected Raw Images */}
              {newContentImageFiles.map((img) => (
                <div key={img.id} className="relative">
                  <img src={img.preview} alt="New Content" className="w-24 h-24 object-cover rounded-xl" />
                  <button
                    type="button"
                    onClick={() => removeNewContentImage(img.id)}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center cursor-pointer shadow"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}

              {contentImages.length + newContentImageFiles.length < 2 && (
                <Upload 
                  beforeUpload={handleSelectContentImage} 
                  showUploadList={false} 
                  accept="image/*"
                >
                  <div className="w-24 h-24 border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 transition-colors">
                    <ImageIcon className="w-5 h-5 text-slate-400 mb-1" />
                    <span className="text-[10px] text-slate-400">Add Image</span>
                  </div>
                </Upload>
              )}
            </div>
          </div>

          {/* Tags */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-700 mb-2">Tags</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {tags.map((tag) => (
                <AntTag
                  key={tag}
                  closable
                  onClose={() => removeTag(tag)}
                  className="!rounded-lg !px-3 !py-1"
                >
                  {tag}
                </AntTag>
              ))}
            </div>
            <Input
              placeholder="Type a tag and press Enter"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onPressEnter={(e) => { e.preventDefault(); addTag(); }}
              className="!rounded-xl !w-60"
            />
          </div>

          {/* Content Editor */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-slate-700">Content (Markdown)</label>
              <Button
                type="text"
                size="small"
                onClick={() => setPreviewMode(!previewMode)}
                className="!text-blue-500"
              >
                {previewMode ? 'Edit' : 'Preview'}
              </Button>
            </div>
            {previewMode ? (
              <div className="markdown-preview border border-slate-200 rounded-xl p-6 min-h-[300px] bg-white">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {renderContentWithImages(
                    form.getFieldValue('content'),
                    [
                      ...contentImages,
                      ...newContentImageFiles.map((img, idx) => ({
                        url: img.preview,
                        publicId: img.id,
                        position: contentImages.length + idx
                      }))
                    ]
                  ) || '*No content yet*'}
                </ReactMarkdown>
              </div>
            ) : (
              <Form.Item name="content" rules={[{ required: true }]} noStyle>
                <TextArea
                  rows={15}
                  placeholder="Write your blog content in Markdown..."
                  className="!rounded-xl !font-mono !text-sm"
                />
              </Form.Item>
            )}
          </div>

          <div className="flex items-center gap-4">
            <Form.Item name="status" className="mb-0 flex-1 max-w-[200px]">
              <Select className="!rounded-xl">
                <Select.Option value="draft">Draft</Select.Option>
                <Select.Option value="published">Published</Select.Option>
              </Select>
            </Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              className="!rounded-xl !h-10 !px-8"
            >
              {isEditing ? 'Update Post' : 'Create Post'}
            </Button>
          </div>
        </Form>
      </motion.div>

      {/* Uploading Status Overlay */}
      {loading && loadingText && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex flex-col items-center justify-center text-white">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-lg font-medium">{loadingText}</p>
        </div>
      )}
    </div>
  );
};

export default BlogEditor;
