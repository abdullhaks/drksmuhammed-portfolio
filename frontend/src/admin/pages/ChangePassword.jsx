import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Form, Input, Button, message } from 'antd';
import { Lock, ArrowLeft, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/axios';

const ChangePassword = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const handleSubmit = async (values) => {
    if (values.newPassword !== values.confirmPassword) {
      message.error('New passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await api.patch('/admin/profile/password', {
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      });
      message.success('Password updated successfully');
      form.resetFields();
    } catch (err) {
      message.error(err.response?.data?.message || 'Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          icon={<ArrowLeft className="w-4 h-4" />}
          onClick={() => navigate('/admin/dashboard')}
          className="!rounded-xl"
        />
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Change Password</h2>
          <p className="text-slate-500 text-sm">Update your administrator account password</p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8"
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="oldPassword"
            label="Current Password"
            rules={[{ required: true, message: 'Please enter your current password' }]}
          >
            <Input.Password
              prefix={<Lock className="w-4 h-4 text-slate-400 mr-1" />}
              placeholder="Current Password"
              className="!rounded-xl"
            />
          </Form.Item>

          <Form.Item
            name="newPassword"
            label="New Password"
            rules={[
              { required: true, message: 'Please enter a new password' },
              { min: 6, message: 'Password must be at least 6 characters' },
            ]}
          >
            <Input.Password
              prefix={<Lock className="w-4 h-4 text-slate-400 mr-1" />}
              placeholder="New Password"
              className="!rounded-xl"
            />
          </Form.Item>

          <Form.Item
            name="confirmPassword"
            label="Confirm New Password"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: 'Please confirm your new password' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('The two passwords do not match'));
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<Lock className="w-4 h-4 text-slate-400 mr-1" />}
              placeholder="Confirm New Password"
              className="!rounded-xl"
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            icon={<Check className="w-4 h-4" />}
            className="w-full !rounded-xl !h-11 !flex !items-center !justify-center !gap-1.5 mt-2"
          >
            Update Password
          </Button>
        </Form>
      </motion.div>
    </div>
  );
};

export default ChangePassword;
