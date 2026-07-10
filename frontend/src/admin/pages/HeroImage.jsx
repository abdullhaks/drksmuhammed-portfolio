import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Upload, Button, message } from 'antd';
import { Upload as UploadIcon, ImageIcon, RotateCcw } from 'lucide-react';
import api from '../lib/axios';

const HeroImage = () => {
  const [heroData, setHeroData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const fetchHero = async () => {
    try {
      const { data } = await api.get('/hero-image');
      setHeroData(data);
    } catch (err) {
      console.error('Failed to fetch hero image:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchHero(); }, []);

  const handleUpload = async (file) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await api.put('/admin/hero-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      message.success('Hero image updated!');
      fetchHero();
    } catch (err) {
      message.error('Failed to upload hero image');
    } finally {
      setUploading(false);
    }
    return false;
  };

  const handleReset = async () => {
    try {
      await api.delete('/admin/hero-image');
      message.success('Hero image reset to default');
      fetchHero();
    } catch (err) {
      message.error('Failed to reset hero image');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-2xl font-bold text-slate-800">Hero Image</h2>
        <p className="text-slate-500 text-sm mt-1">
          Manage the hero section image on the portfolio website. Reset to use the default image.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8"
      >
        {/* Current Image Preview */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Current Hero Image</h3>
          {heroData?.isDefault ? (
            <div className="h-64 bg-gradient-to-br from-slate-100 to-blue-50 rounded-xl flex flex-col items-center justify-center">
              <ImageIcon className="w-16 h-16 text-slate-300 mb-3" />
              <p className="text-slate-500 font-medium">Using Default Image</p>
              <p className="text-slate-400 text-sm">The portfolio is showing the built-in hero image</p>
            </div>
          ) : (
            <div className="relative group">
              <img
                src={heroData?.imageUrl}
                alt="Current Hero"
                className="w-full h-64 object-cover rounded-xl shadow-lg"
              />
              <div className="absolute inset-0 bg-black/30 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <p className="text-white font-medium">Custom Hero Image</p>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Upload beforeUpload={handleUpload} showUploadList={false} accept="image/*">
            <Button
              type="primary"
              icon={<UploadIcon className="w-4 h-4" />}
              loading={uploading}
              className="!rounded-xl !h-11 !px-6 !flex !items-center !gap-2"
            >
              {heroData?.isDefault ? 'Set Custom Hero Image' : 'Replace Hero Image'}
            </Button>
          </Upload>

          {!heroData?.isDefault && (
            <Button
              icon={<RotateCcw className="w-4 h-4" />}
              onClick={handleReset}
              className="!rounded-xl !h-11 !px-6 !flex !items-center !gap-2"
            >
              Reset to Default
            </Button>
          )}
        </div>

        <p className="text-slate-400 text-xs mt-4">
          Recommended: High-resolution image (1920×1080 or larger). Max 5MB. JPG, PNG, or WebP.
        </p>
      </motion.div>
    </div>
  );
};

export default HeroImage;
