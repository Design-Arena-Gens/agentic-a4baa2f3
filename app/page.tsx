'use client';

import { useState, useEffect } from 'react';

interface UploadLog {
  timestamp: string;
  videoId?: string;
  videoUrl?: string;
  title: string;
  status: 'success' | 'failed' | 'pending';
  error?: string;
}

interface QueuedUpload {
  id: string;
  title: string;
  scheduledTime: string;
  status: string;
}

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [subject, setSubject] = useState('');
  const [language, setLanguage] = useState<'english' | 'hindi' | 'hinglish'>('english');
  const [isCrimeFocused, setIsCrimeFocused] = useState(true);
  const [uploadType, setUploadType] = useState<'immediate' | 'scheduled'>('immediate');
  const [scheduledTime, setScheduledTime] = useState('');
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [logs, setLogs] = useState<UploadLog[]>([]);
  const [queue, setQueue] = useState<QueuedUpload[]>([]);

  useEffect(() => {
    checkAuth();
    fetchLogs();
    fetchQueue();
  }, []);

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/status');
      const data = await res.json();
      setIsAuthenticated(data.authenticated);
    } catch (error) {
      console.error('Auth check failed:', error);
    } finally {
      setAuthLoading(false);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/logs');
      const data = await res.json();
      setLogs(data.logs || []);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
    }
  };

  const fetchQueue = async () => {
    try {
      const res = await fetch('/api/queue');
      const data = await res.json();
      setQueue(data.queue || []);
    } catch (error) {
      console.error('Failed to fetch queue:', error);
    }
  };

  const handleAuth = () => {
    window.location.href = '/api/auth/login';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!videoFile || !subject) {
      setMessage('Please provide a video file and subject');
      return;
    }

    setUploading(true);
    setMessage('');

    try {
      const formData = new FormData();
      formData.append('video', videoFile);
      if (thumbnailFile) {
        formData.append('thumbnail', thumbnailFile);
      }
      formData.append('subject', subject);
      formData.append('language', language);
      formData.append('isCrimeFocused', String(isCrimeFocused));
      formData.append('uploadType', uploadType);
      if (uploadType === 'scheduled' && scheduledTime) {
        formData.append('scheduledTime', scheduledTime);
      }

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (data.success) {
        if (uploadType === 'scheduled') {
          setMessage(`✅ Video queued for upload at ${new Date(scheduledTime).toLocaleString()}`);
        } else {
          setMessage(`✅ Upload successful! Video ID: ${data.videoId}`);
        }
        setVideoFile(null);
        setThumbnailFile(null);
        setSubject('');
        fetchLogs();
        fetchQueue();
      } else {
        setMessage(`❌ Error: ${data.error}`);
      }
    } catch (error: any) {
      setMessage(`❌ Upload failed: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const processQueue = async () => {
    try {
      const res = await fetch('/api/process-queue', { method: 'POST' });
      const data = await res.json();
      setMessage(`✅ Processed ${data.processed} uploads`);
      fetchLogs();
      fetchQueue();
    } catch (error) {
      setMessage('❌ Failed to process queue');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="max-w-md w-full bg-gray-900 p-8 rounded-lg shadow-2xl border border-gray-700">
          <h1 className="text-3xl font-bold mb-4 text-center bg-gradient-to-r from-red-500 to-purple-600 bg-clip-text text-transparent">
            YouTube Automation
          </h1>
          <p className="text-gray-400 mb-6 text-center">
            Mystery & Crime Channel Upload System
          </p>
          <button
            onClick={handleAuth}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-6 rounded-lg transition-all transform hover:scale-105"
          >
            🔐 Authenticate with YouTube
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black p-6">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-red-500 to-purple-600 bg-clip-text text-transparent">
            YouTube Automation Dashboard
          </h1>
          <p className="text-gray-400 mt-2">Mystery & Crime Channel - Automated Upload System</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload Form */}
          <div className="bg-gray-900 rounded-lg p-6 border border-gray-700 shadow-xl">
            <h2 className="text-2xl font-semibold mb-4 text-red-400">Upload Video</h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Video File (5-10 min, 1920x1080, MP4)</label>
                <input
                  type="file"
                  accept="video/mp4"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg p-2 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-red-600 file:text-white hover:file:bg-red-700"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Thumbnail (1280x720, under 2MB)</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/jpg"
                  onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg p-2 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-purple-600 file:text-white hover:file:bg-purple-700"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Subject/Topic</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., The Missing Person Case of 2024"
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as any)}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 focus:ring-2 focus:ring-red-500"
                >
                  <option value="english">English</option>
                  <option value="hindi">Hindi</option>
                  <option value="hinglish">Hinglish</option>
                </select>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="crimeFocused"
                  checked={isCrimeFocused}
                  onChange={(e) => setIsCrimeFocused(e.target.checked)}
                  className="w-4 h-4 bg-gray-800 border-gray-600 rounded focus:ring-red-500"
                />
                <label htmlFor="crimeFocused" className="text-sm">Crime-focused content</label>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Upload Type</label>
                <div className="space-y-2">
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      value="immediate"
                      checked={uploadType === 'immediate'}
                      onChange={(e) => setUploadType(e.target.value as any)}
                      className="text-red-600"
                    />
                    <span>Upload Immediately</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="radio"
                      value="scheduled"
                      checked={uploadType === 'scheduled'}
                      onChange={(e) => setUploadType(e.target.value as any)}
                      className="text-red-600"
                    />
                    <span>Schedule Upload</span>
                  </label>
                </div>
              </div>

              {uploadType === 'scheduled' && (
                <div>
                  <label className="block text-sm font-medium mb-2">Scheduled Time</label>
                  <input
                    type="datetime-local"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 focus:ring-2 focus:ring-red-500"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="w-full bg-gradient-to-r from-red-600 to-purple-600 hover:from-red-700 hover:to-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {uploading ? '⏳ Processing...' : '🚀 Upload Video'}
              </button>
            </form>

            {message && (
              <div className={`mt-4 p-4 rounded-lg ${message.includes('✅') ? 'bg-green-900/30 border border-green-700' : 'bg-red-900/30 border border-red-700'}`}>
                {message}
              </div>
            )}
          </div>

          {/* Queue & Logs */}
          <div className="space-y-6">
            {/* Upload Queue */}
            <div className="bg-gray-900 rounded-lg p-6 border border-gray-700 shadow-xl">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-semibold text-purple-400">Upload Queue</h2>
                <button
                  onClick={processQueue}
                  className="bg-purple-600 hover:bg-purple-700 text-white text-sm py-2 px-4 rounded-lg transition-all"
                >
                  ▶️ Process Queue
                </button>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {queue.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No scheduled uploads</p>
                ) : (
                  queue.map((item) => (
                    <div key={item.id} className="bg-gray-800 p-3 rounded-lg border border-gray-700">
                      <div className="font-medium text-sm truncate">{item.title}</div>
                      <div className="text-xs text-gray-400 mt-1">
                        {new Date(item.scheduledTime).toLocaleString()} • {item.status}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Upload Logs */}
            <div className="bg-gray-900 rounded-lg p-6 border border-gray-700 shadow-xl">
              <h2 className="text-2xl font-semibold mb-4 text-green-400">Recent Uploads</h2>

              <div className="space-y-2 max-h-96 overflow-y-auto">
                {logs.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No uploads yet</p>
                ) : (
                  logs.map((log, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg border ${
                        log.status === 'success'
                          ? 'bg-green-900/20 border-green-700'
                          : 'bg-red-900/20 border-red-700'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="font-medium text-sm">{log.title}</div>
                          {log.videoUrl && (
                            <a
                              href={log.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-blue-400 hover:underline"
                            >
                              {log.videoUrl}
                            </a>
                          )}
                          {log.error && (
                            <div className="text-xs text-red-400 mt-1">{log.error}</div>
                          )}
                        </div>
                        <span className="text-xs text-gray-500 ml-2">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-8 bg-gray-900 rounded-lg p-6 border border-gray-700 shadow-xl">
          <h2 className="text-xl font-semibold mb-3 text-yellow-400">📋 Quick Guide</h2>
          <ul className="space-y-2 text-sm text-gray-300">
            <li>✅ Videos must be 5-10 minutes, 1920x1080 resolution, MP4 format</li>
            <li>✅ Thumbnails should be 1280x720, under 2MB (JPEG/PNG)</li>
            <li>✅ Metadata (title, description, tags) is auto-generated based on subject</li>
            <li>✅ Schedule uploads or upload immediately to YouTube</li>
            <li>✅ All uploads include content disclaimers and compliance checks</li>
            <li>✅ Process queue manually or set up automated scheduling</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
