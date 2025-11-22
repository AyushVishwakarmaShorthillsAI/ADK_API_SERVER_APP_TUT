import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { storyAPI, newsAPI } from '../utils/api';
import { getUser, logout, isAuthenticated } from '../utils/auth';

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [storyTopic, setStoryTopic] = useState('');
  const [newsTopic, setNewsTopic] = useState('');
  const [storyResult, setStoryResult] = useState('');
  const [newsResult, setNewsResult] = useState('');
  const [storyLoading, setStoryLoading] = useState(false);
  const [newsLoading, setNewsLoading] = useState(false);
  const [storyError, setStoryError] = useState('');
  const [newsError, setNewsError] = useState('');

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    setUser(getUser());
  }, [router]);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const handleGenerateStory = async (e) => {
    e.preventDefault();
    if (!storyTopic.trim()) return;

    setStoryLoading(true);
    setStoryError('');
    setStoryResult('');

    try {
      const response = await storyAPI.generate(storyTopic);
      setStoryResult(response.data.story);
    } catch (err) {
      setStoryError(err.response?.data?.error || 'Failed to generate story');
    } finally {
      setStoryLoading(false);
    }
  };

  const handleGenerateNews = async (e) => {
    e.preventDefault();
    if (!newsTopic.trim()) return;

    setNewsLoading(true);
    setNewsError('');
    setNewsResult('');

    try {
      const response = await newsAPI.generate(newsTopic);
      setNewsResult(response.data.news);
    } catch (err) {
      setNewsError(err.response?.data?.error || 'Failed to generate news');
    } finally {
      setNewsLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>Welcome, {user.name}!</h1>
          <p className="user-email">{user.email}</p>
        </div>
        <button onClick={handleLogout} className="btn-logout">
          Logout
        </button>
      </header>

      <div className="dashboard-content">
        {/* Story Generator */}
        <div className="generator-card">
          <h2>📖 Story Generator</h2>
          <form onSubmit={handleGenerateStory}>
            <div className="form-group">
              <label>Enter Story Topic</label>
              <input
                type="text"
                value={storyTopic}
                onChange={(e) => setStoryTopic(e.target.value)}
                placeholder="e.g., AI, Space, Dragons..."
                required
              />
            </div>
            <button 
              type="submit" 
              className="btn-primary" 
              disabled={storyLoading}
            >
              {storyLoading ? '⏳ Generating...' : 'Generate Story'}
            </button>
          </form>

          {storyError && <div className="error-message">{storyError}</div>}
          
          {storyResult && (
            <div className="result-box">
              <h3>Generated Story:</h3>
              <p>{storyResult}</p>
            </div>
          )}
        </div>

        {/* News Generator */}
        <div className="generator-card">
          <h2>📰 News Generator</h2>
          <form onSubmit={handleGenerateNews}>
            <div className="form-group">
              <label>Enter News Topic</label>
              <input
                type="text"
                value={newsTopic}
                onChange={(e) => setNewsTopic(e.target.value)}
                placeholder="e.g., AI, Technology, Sports..."
                required
              />
            </div>
            <button 
              type="submit" 
              className="btn-primary" 
              disabled={newsLoading}
            >
              {newsLoading ? '⏳ Generating...' : 'Generate News'}
            </button>
          </form>

          {newsError && <div className="error-message">{newsError}</div>}
          
          {newsResult && (
            <div className="result-box">
              <h3>Latest News:</h3>
              <p>{newsResult}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

