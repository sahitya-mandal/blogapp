import React, { useState, useEffect, useRef } from 'react';

export default function ModernBlogApp() {
  const [posts, setPosts] = useState([]);
  const [activeSection, setActiveSection] = useState('overview');
  const [editingPostId, setEditingPostId] = useState(null);
  const [formData, setFormData] = useState({ title: '', content: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('modernBlogTheme') || 'light');
  const styleElRef = useRef(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('modernBlogPosts');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setPosts(parsed);
      }
    } catch (err) {
      console.warn('Could not parse saved posts', err);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('modernBlogPosts', JSON.stringify(posts));
    } catch (err) {
      console.warn('Could not save posts', err);
    }
  }, [posts]);

  useEffect(() => {
    localStorage.setItem('modernBlogTheme', theme);
    document.body.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const style = document.createElement('style');
    style.setAttribute('data-generated-by', 'ModernBlogApp');
    style.textContent = `
      * { box-sizing: border-box; }
      body[data-theme="dark"] {
        background: #181a1b !important;
        color: #e2e8f0 !important;
      }
      .modern-card { transition: transform 0.2s ease, box-shadow 0.2s ease; }
      .modern-card:hover { transform: translateY(-8px); box-shadow: 0 20px 40px rgba(0,0,0,0.08); }
      .modern-btn { transition: transform 0.15s ease, box-shadow 0.15s ease; }
      .modern-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,0.12); }
      .sidebar-item:hover { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; }
      .post-item:hover { background-color: #f8f9ff; border-left: 4px solid #667eea; }
      body[data-theme="dark"] .modern-card,
      body[data-theme="dark"] .posts-list,
      body[data-theme="dark"] .write-form,
      body[data-theme="dark"] .sidebar {
        background: #23272f !important;
        color: #e2e8f0 !important;
        border-color: #2d3748 !important;
      }
      body[data-theme="dark"] .main-content {
        background: #181a1b !important;
        color: #e2e8f0 !important;
      }
      body[data-theme="dark"] .post-item:hover {
        background-color: #23272f !important;
        border-left: 4px solid #667eea !important;
      }
      body[data-theme="dark"] .sidebar-item {
        color: #e2e8f0 !important;
      }
      body[data-theme="dark"] .sidebar-item.sidebar-item-active {
        background: #23272f !important;
        color: #667eea !important;
      }
      body[data-theme="dark"] .searchInput,
      body[data-theme="dark"] input,
      body[data-theme="dark"] textarea {
        background: #23272f !important;
        color: #e2e8f0 !important;
        border-color: #2d3748 !important;
      }
      body[data-theme="dark"] .mobile-header {
        background: #23272f !important;
        color: #e2e8f0 !important;
      }
      body[data-theme="dark"] .modern-btn {
        color: #e2e8f0 !important;
      }
      @media (max-width: 768px) {
        .sidebar { position: fixed !important; top: 0 !important; left: -280px !important; height: 100vh !important; z-index: 1000 !important; transition: left 0.28s ease !important; }
        .sidebar.mobile-open { left: 0 !important; }
        .main-content { margin-left: 0 !important; }
        .mobile-header { display: flex !important; }
        .stats-container { grid-template-columns: 1fr !important; }
        .posts-list { padding: 1rem !important; }
      }
    `;

    document.head.appendChild(style);
    styleElRef.current = style;
    return () => {
      if (styleElRef.current) {
        styleElRef.current.remove();
        styleElRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const safeFormatDate = (dateString) => {
    if (!dateString) return '—';
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const calcReadTime = (text) => {
    const words = (text || '').trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 200));
  };

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (!formData.title.trim() || !formData.content.trim()) return;

    const readTime = calcReadTime(formData.content);

    if (editingPostId !== null) {
      setPosts((prev) =>
        prev.map((post) =>
          post.id === editingPostId
            ? {
                ...post,
                title: formData.title.trim(),
                content: formData.content.trim(),
                updatedAt: new Date().toISOString(),
                readTime,
              }
            : post
        )
      );
      setEditingPostId(null);
    } else {
      const newPost = {
        id: Date.now(),
        title: formData.title.trim(),
        content: formData.content.trim(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        readTime,
        tags: ['Article'],
      };
      setPosts((prev) => [newPost, ...prev]);
    }

    setFormData({ title: '', content: '' });
    setActiveSection('posts');
    setSidebarOpen(false);
  };

  const deletePost = (id) => {
    if (!window.confirm('Delete this post permanently?')) return;
    setPosts((prev) => prev.filter((p) => p.id !== id));
  };

  const startEdit = (post) => {
    setEditingPostId(post.id);
    setFormData({ title: post.title, content: post.content });
    setActiveSection('write');
    setSidebarOpen(false);
  };

  const cancelEdit = () => {
    setEditingPostId(null);
    setFormData({ title: '', content: '' });
  };

  const filteredPosts = posts.filter((post) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (post.title || '').toLowerCase().includes(q) ||
      (post.content || '').toLowerCase().includes(q)
    );
  });

  const styles = {
    container: {
      display: 'flex',
      minHeight: '100vh',
      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
      backgroundColor: theme === 'dark' ? '#181a1b' : '#fafbfc',
      color: theme === 'dark' ? '#e2e8f0' : '#2d3748',
      width:"100vw"
    },
    mobileHeader: {
      display: 'none',
      alignItems: 'center',
      padding: '1rem',
      backgroundColor: theme === 'dark' ? '#23272f' : 'white',
      boxShadow: '0 2px 4px rgba(0,0,0,0.06)',
      position: 'sticky',
      top: 0,
      zIndex: 1100,
      color: theme === 'dark' ? '#e2e8f0' : undefined,
    },
    menuButton: {
      background: 'none',
      border: 'none',
      fontSize: '1.5rem',
      cursor: 'pointer',
      marginRight: '1rem',
      color: theme === 'dark' ? '#e2e8f0' : undefined,
    },
    themeToggle: {
      background: 'none',
      border: 'none',
      fontSize: '1.3rem',
      cursor: 'pointer',
      marginLeft: 'auto',
      color: theme === 'dark' ? '#e2e8f0' : '#2d3748',
      transition: 'color 0.2s',
    },
    sidebar: {
      width: '280px',
      backgroundColor: theme === 'dark' ? '#23272f' : 'white',
      borderRight: `1px solid ${theme === 'dark' ? '#2d3748' : '#e2e8f0'}`,
      padding: '2rem 0',
      position: 'fixed',
      height: '100vh',
      overflowY: 'auto',
      zIndex: 1001,
      transition: 'left 0.28s ease',
      left: 0,
      color: theme === 'dark' ? '#e2e8f0' : undefined,
    },
    logo: {
      fontSize: '1.5rem',
      fontWeight: '700',
      color: '#667eea',
      margin: '0 2rem 3rem 2rem',
      textAlign: 'center',
    },
    sidebarMenu: { listStyle: 'none', padding: 0, margin: 0 },
    sidebarItem: {
      padding: '0.75rem 2rem',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      borderLeft: '3px solid transparent',
      fontSize: '0.95rem',
      fontWeight: '500',
      color: theme === 'dark' ? '#e2e8f0' : undefined,
    },
    sidebarItemActive: {
      backgroundColor: theme === 'dark' ? '#23272f' : '#edf2f7',
      borderLeft: '3px solid #667eea',
      color: '#667eea',
    },
    mainContent: { marginLeft: '280px', flex: 1, padding: '2rem 3rem', background: theme === 'dark' ? '#181a1b' : undefined, color: theme === 'dark' ? '#e2e8f0' : undefined },
    header: { marginBottom: '2rem' },
    pageTitle: { fontSize: '2rem', fontWeight: 600, margin: '0 0 0.5rem 0', color: theme === 'dark' ? '#e2e8f0' : '#1a202c' },
    pageSubtitle: { fontSize: '1rem', color: '#718096', margin: 0 },
    statsContainer: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' },
    statCard: { backgroundColor: theme === 'dark' ? '#23272f' : 'white', padding: '1.5rem', borderRadius: '12px', border: `1px solid ${theme === 'dark' ? '#2d3748' : '#e2e8f0'}`, transition: 'transform 0.2s ease', color: theme === 'dark' ? '#e2e8f0' : undefined },
    statValue: { fontSize: '2rem', fontWeight: '700', color: theme === 'dark' ? '#e2e8f0' : '#1a202c', margin: '0 0 0.5rem 0' },
    statLabel: { fontSize: '0.875rem', color: '#718096', margin: 0 },
    searchContainer: { marginBottom: '2rem' },
    searchInput: { width: '100%', maxWidth: '420px', padding: '0.75rem 1rem', border: `2px solid ${theme === 'dark' ? '#2d3748' : '#e2e8f0'}`, borderRadius: '8px', fontSize: '0.95rem', outline: 'none', background: theme === 'dark' ? '#23272f' : undefined, color: theme === 'dark' ? '#e2e8f0' : undefined },
    postsList: { backgroundColor: theme === 'dark' ? '#23272f' : 'white', borderRadius: '12px', border: `1px solid ${theme === 'dark' ? '#2d3748' : '#e2e8f0'}`, overflow: 'hidden', color: theme === 'dark' ? '#e2e8f0' : undefined },
    postItem: { padding: '1.5rem', borderBottom: `1px solid ${theme === 'dark' ? '#23272f' : '#f7fafc'}`, transition: 'all 0.2s ease', cursor: 'pointer', color: theme === 'dark' ? '#e2e8f0' : undefined },
    postHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' },
    postTitle: { fontSize: '1.1rem', fontWeight: 600, color: theme === 'dark' ? '#e2e8f0' : '#2d3748', margin: '0 0 0.5rem 0' },
    postMeta: { display: 'flex', gap: '1rem', fontSize: '0.8rem', color: '#718096', marginBottom: '0.75rem' },
    postPreview: { color: theme === 'dark' ? '#cbd5e1' : '#4a5568', lineHeight: 1.5, fontSize: '0.9rem' },
    actionButtons: { display: 'flex', gap: '0.5rem', marginTop: '1rem' },
    editBtn: { padding: '0.5rem 1rem', backgroundColor: '#667eea', color: 'white', border: 'none', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer' },
    deleteBtn: { padding: '0.5rem 1rem', backgroundColor: '#fc8181', color: 'white', border: 'none', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer' },
    writeForm: { backgroundColor: theme === 'dark' ? '#23272f' : 'white', borderRadius: '12px', border: `1px solid ${theme === 'dark' ? '#2d3748' : '#e2e8f0'}`, padding: '2rem', color: theme === 'dark' ? '#e2e8f0' : undefined },
    formGroup: { marginBottom: '1.5rem' },
    label: { display: 'block', fontSize: '0.9rem', fontWeight: 600, color: theme === 'dark' ? '#e2e8f0' : '#374151', marginBottom: '0.5rem' },
    input: { width: '100%', padding: '0.75rem', border: `2px solid ${theme === 'dark' ? '#2d3748' : '#e2e8f0'}`, borderRadius: '8px', fontSize: '1rem', outline: 'none', background: theme === 'dark' ? '#23272f' : undefined, color: theme === 'dark' ? '#e2e8f0' : undefined },
    textarea: { width: '100%', padding: '0.75rem', border: `2px solid ${theme === 'dark' ? '#2d3748' : '#e2e8f0'}`, borderRadius: '8px', fontSize: '0.95rem', outline: 'none', resize: 'vertical', minHeight: '300px', fontFamily: 'inherit', lineHeight: 1.6, background: theme === 'dark' ? '#23272f' : undefined, color: theme === 'dark' ? '#e2e8f0' : undefined },
    buttonGroup: { display: 'flex', gap: '1rem' },
    primaryBtn: { padding: '0.75rem 2rem', backgroundColor: '#667eea', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer' },
    secondaryBtn: { padding: '0.75rem 2rem', backgroundColor: theme === 'dark' ? '#2d3748' : '#e2e8f0', color: theme === 'dark' ? '#e2e8f0' : '#4a5568', border: 'none', borderRadius: '8px', fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer' },
    emptyState: { textAlign: 'center', padding: '3rem', color: '#718096' },
    emptyIcon: { fontSize: '3rem', marginBottom: '1rem' },
  };

  const recent = posts.slice(0, 5);
  const recentLastIndex = Math.max(0, recent.length - 1);

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  return (
    <div style={styles.container}>
      <div style={styles.mobileHeader} className="mobile-header">
        <button
          style={styles.menuButton}
          onClick={() => setSidebarOpen((s) => !s)}
          aria-label="Toggle menu"
          aria-expanded={sidebarOpen}
        >
          ☰
        </button>
        <h1 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 600 }}>BlogSpace</h1>
        <button
          style={styles.themeToggle}
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
          {theme === 'light' ? '🌙' : '☀'}
        </button>
      </div>

      <aside
        style={styles.sidebar}
        className={`sidebar${sidebarOpen ? ' mobile-open' : ''}`}
        role="navigation"
        aria-label="Main sidebar"
      >
        <div style={styles.logo}>📝 BlogSpace</div>
        <ul style={styles.sidebarMenu}>
          <li
            style={{ ...styles.sidebarItem, ...(activeSection === 'overview' ? styles.sidebarItemActive : {}) }}
            className="sidebar-item"
            onClick={() => {
              setActiveSection('overview');
              setSidebarOpen(false);
            }}
          >
            📊 Overview
          </li>
          <li
            style={{ ...styles.sidebarItem, ...(activeSection === 'posts' ? styles.sidebarItemActive : {}) }}
            className="sidebar-item"
            onClick={() => {
              setActiveSection('posts');
              setSidebarOpen(false);
            }}
          >
            📚 All Posts
          </li>
          <li
            style={{ ...styles.sidebarItem, ...(activeSection === 'write' ? styles.sidebarItemActive : {}) }}
            className="sidebar-item"
            onClick={() => {
              setActiveSection('write');
              setEditingPostId(null);
              setFormData({ title: '', content: '' });
              setSidebarOpen(false);
            }}
          >
            ✏ Write
          </li>
        </ul>
        <div style={{ textAlign: 'center', marginTop: '2rem' }}>
          <button
            style={styles.themeToggle}
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? '🌙 Dark' : '☀ Light'}
          </button>
        </div>
      </aside>

      <main style={styles.mainContent} className="main-content">
        {activeSection === 'overview' && (
          <div>
            <div style={styles.header}>
              <h1 style={styles.pageTitle}>Overview</h1>
              <p style={styles.pageSubtitle}>Your blog statistics and recent activity</p>
            </div>

            <div style={styles.statsContainer} className="stats-container">
              <div style={styles.statCard} className="modern-card">
                <div style={styles.statValue}>{posts.length}</div>
                <div style={styles.statLabel}>Total Posts</div>
              </div>

              <div style={styles.statCard} className="modern-card">
                <div style={styles.statValue}>{posts.reduce((t, p) => t + (p.readTime || 1), 0)}</div>
                <div style={styles.statLabel}>Minutes of Content</div>
              </div>

              <div style={styles.statCard} className="modern-card">
                <div style={styles.statValue}>
                  {posts.filter((p) => {
                    if (!p.createdAt) return false;
                    const postDate = new Date(p.createdAt);
                    const monthAgo = new Date();
                    monthAgo.setMonth(monthAgo.getMonth() - 1);
                    return postDate > monthAgo;
                  }).length}
                </div>
                <div style={styles.statLabel}>Posts This Month</div>
              </div>
            </div>

            <div style={styles.postsList}>
              <div style={{ padding: '1.5rem', borderBottom: '1px solid #f7fafc' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600 }}>Recent Posts</h3>
              </div>

              {recent.map((post, idx) => (
                <div
                  key={post.id}
                  style={{ ...styles.postItem, ...(idx === recentLastIndex ? { borderBottom: 'none' } : {}) }}
                >
                  <h4 style={styles.postTitle}>{post.title}</h4>
                  <div style={styles.postMeta}>
                    <span>{safeFormatDate(post.createdAt)}</span>
                    <span>•</span>
                    <span>{post.readTime || 1} min read</span>
                  </div>
                </div>
              ))}

              {posts.length === 0 && (
                <div style={styles.emptyState}>
                  <div style={styles.emptyIcon}>📝</div>
                  <h3>No posts yet</h3>
                  <p>Start writing your first blog post!</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === 'posts' && (
          <div>
            <div style={styles.header}>
              <h1 style={styles.pageTitle}>All Posts</h1>
              <p style={styles.pageSubtitle}>Manage and organize your content</p>
            </div>

            <div style={styles.searchContainer}>
              <input
                type="text"
                placeholder="Search posts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={styles.searchInput}
                aria-label="Search posts"
              />
            </div>

            <div style={styles.postsList} className="posts-list">
              {filteredPosts.length === 0 && posts.length > 0 && (
                <div style={styles.emptyState}>
                  <div style={styles.emptyIcon}>🔍</div>
                  <h3>No posts found</h3>
                  <p>Try different search terms</p>
                </div>
              )}

              {filteredPosts.length === 0 && posts.length === 0 && (
                <div style={styles.emptyState}>
                  <div style={styles.emptyIcon}>📝</div>
                  <h3>No posts yet</h3>
                  <p>Create your first blog post to get started!</p>
                </div>
              )}

              {filteredPosts.map((post, index) => (
                <div
                  key={post.id}
                  style={{ ...styles.postItem, ...(index === filteredPosts.length - 1 ? { borderBottom: 'none' } : {}) }}
                  className="post-item"
                >
                  <div style={styles.postHeader}>
                    <div>
                      <h3 style={styles.postTitle}>{post.title}</h3>
                      <div style={styles.postMeta}>
                        <span>{safeFormatDate(post.createdAt)}</span>
                        <span>•</span>
                        <span>{post.readTime || 1} min read</span>
                        {post.updatedAt && post.updatedAt !== post.createdAt && (
                          <>
                            <span>•</span>
                            <span>Updated {safeFormatDate(post.updatedAt)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <p style={styles.postPreview}>{(post.content || '').length > 200 ? `${post.content.substring(0, 200)}...` : post.content}</p>

                  <div style={styles.actionButtons}>
                    <button style={styles.editBtn} className="modern-btn" onClick={() => startEdit(post)}>
                      Edit
                    </button>
                    <button style={styles.deleteBtn} className="modern-btn" onClick={() => deletePost(post.id)}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSection === 'write' && (
          <div>
            <div style={styles.header}>
              <h1 style={styles.pageTitle}>{editingPostId ? 'Edit Post' : 'Write New Post'}</h1>
              <p style={styles.pageSubtitle}>{editingPostId ? 'Make changes to your post' : 'Share your thoughts with the world'}</p>
            </div>

            <form style={styles.writeForm} onSubmit={handleSubmit}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Post Title</label>
                <input
                  type="text"
                  placeholder="Enter your post title..."
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  style={styles.input}
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Content</label>
                <textarea
                  placeholder="Start writing your post..."
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  style={styles.textarea}
                />
              </div>

              <div style={styles.buttonGroup}>
                <button type="submit" style={styles.primaryBtn} className="modern-btn">
                  {editingPostId ? 'Update Post' : 'Publish Post'}
                </button>

                {editingPostId && (
                  <button
                    type="button"
                    onClick={() => cancelEdit()}
                    style={styles.secondaryBtn}
                    className="modern-btn"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
      </main>

      {sidebarOpen && (
        <div
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', zIndex: 999 }}
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
      )}
    </div>
  );
}