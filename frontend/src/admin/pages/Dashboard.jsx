import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Table, Tag } from 'antd';
import { Users, FileText, Eye, MousePointerClick, TrendingUp, Activity } from 'lucide-react';
import api from '../lib/axios';

const StatCard = ({ title, value, icon: Icon, gradient, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay }}
    whileHover={{ y: -4, boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }}
    className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm"
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-slate-500 text-sm font-medium">{title}</p>
        <motion.p
          className="text-3xl font-bold text-slate-800 mt-1"
          initial={{ scale: 0.5 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, delay: delay + 0.2 }}
        >
          {value?.toLocaleString() ?? '0'}
        </motion.p>
      </div>
      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}>
        <Icon className="w-7 h-7 text-white" />
      </div>
    </div>
  </motion.div>
);

const Dashboard = () => {
  const [blogStats, setBlogStats] = useState(null);
  const [analyticsStats, setAnalyticsStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [blogRes, analyticsRes] = await Promise.all([
          api.get('/admin/dashboard'),
          api.get('/admin/analytics'),
        ]);
        setBlogStats(blogRes.data);
        setAnalyticsStats(analyticsRes.data);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const topBlogsColumns = [
    { title: 'Title', dataIndex: 'title', key: 'title', ellipsis: true },
    { title: 'Status', dataIndex: 'status', key: 'status',
      render: (status) => (
        <Tag color={status === 'published' ? 'green' : 'orange'}>
          {status?.toUpperCase()}
        </Tag>
      ),
    },
    { title: 'Views', dataIndex: 'views', key: 'views', sorter: (a, b) => a.views - b.views },
    { title: 'Clicks', dataIndex: 'clicks', key: 'clicks', sorter: (a, b) => a.clicks - b.clicks },
  ];

  return (
    <div className="space-y-8 text-slate-850">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2 className="text-2xl font-bold text-slate-800">Welcome back! 👋</h2>
        <p className="text-slate-500 mt-1">Here's an overview of your blog & site performance.</p>
      </motion.div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Visitors" value={analyticsStats?.totalVisitors} icon={Users} gradient="from-blue-500 to-cyan-500" delay={0} />
        <StatCard title="Total Blogs" value={blogStats?.totalBlogs} icon={FileText} gradient="from-purple-500 to-pink-500" delay={0.1} />
        <StatCard title="Total Views" value={blogStats?.totalViews} icon={Eye} gradient="from-green-500 to-emerald-500" delay={0.2} />
        <StatCard title="Total Clicks" value={blogStats?.totalClicks} icon={MousePointerClick} gradient="from-orange-500 to-red-500" delay={0.3} />
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm"
        >
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-blue-500" />
            <h3 className="text-lg font-semibold text-slate-800">Top Blogs by Views</h3>
          </div>
          <Table
            columns={topBlogsColumns}
            dataSource={blogStats?.topByViews?.map((b) => ({ ...b, key: b._id }))}
            pagination={false}
            loading={loading}
            size="small"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm"
        >
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-green-500" />
            <h3 className="text-lg font-semibold text-slate-800">Top Blogs by Clicks</h3>
          </div>
          <Table
            columns={topBlogsColumns}
            dataSource={blogStats?.topByClicks?.map((b) => ({ ...b, key: b._id }))}
            pagination={false}
            loading={loading}
            size="small"
          />
        </motion.div>
      </div>

      {/* Additional Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard title="Published Blogs" value={blogStats?.publishedBlogs} icon={FileText} gradient="from-teal-500 to-cyan-500" delay={0.6} />
        <StatCard title="Recent Visitors (30d)" value={analyticsStats?.recentVisitors} icon={Users} gradient="from-indigo-500 to-blue-500" delay={0.7} />
        <StatCard title="Blog Views" value={analyticsStats?.totalBlogViews} icon={Eye} gradient="from-rose-500 to-pink-500" delay={0.8} />
      </div>
    </div>
  );
};

export default Dashboard;
