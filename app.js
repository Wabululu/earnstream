// API Base URL
const API_URL = 'http://localhost:5000/api';

// Check if user is logged in
const token = localStorage.getItem('token');

// Helper function for API calls
async function apiCall(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
    };
    
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
    });
    
    const data = await response.json();
    
    if (!response.ok) {
        throw new Error(data.error || 'Something went wrong');
    }
    
    return data;
}

// Show toast notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Handle Login
if (document.getElementById('loginForm')) {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        try {
            const data = await apiCall('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password }),
            });
            
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            
            showToast('Login successful! Redirecting...', 'success');
            
            setTimeout(() => {
                if (data.user.isAdmin) {
                    window.location.href = 'admin.html';
                } else {
                    window.location.href = 'dashboard.html';
                }
            }, 1000);
        } catch (error) {
            showToast(error.message, 'error');
        }
    });
}

// Handle Register
if (document.getElementById('registerForm')) {
    // Get level from URL if present
    const urlParams = new URLSearchParams(window.location.search);
    const levelParam = urlParams.get('level');
    if (levelParam) {
        document.getElementById('level').value = levelParam;
        updateLevelInfo(levelParam);
    }
    
    // Level select change
    const levelSelect = document.getElementById('level');
    if (levelSelect) {
        levelSelect.addEventListener('change', (e) => {
            updateLevelInfo(e.target.value);
        });
    }
    
    function updateLevelInfo(level) {
        const levelInfo = document.getElementById('levelInfo');
        const levels = {
            1: { cost: 1800, videos: 5, earning: 15, daily: 75 },
            2: { cost: 2400, videos: 10, earning: 25, daily: 250 },
            3: { cost: 3500, videos: 20, earning: 40, daily: 800 }
        };
        
        if (levels[level]) {
            const l = levels[level];
            levelInfo.innerHTML = `
                <i class="fas fa-info-circle"></i>
                <strong>Level ${level}</strong><br>
                Cost: KSh ${l.cost} | Videos/day: ${l.videos} | KSh ${l.earning}/video<br>
                Potential: KSh ${l.daily}/day (KSh ${l.daily * 30}/month)
            `;
            levelInfo.style.display = 'block';
        } else {
            levelInfo.style.display = 'none';
        }
    }
    
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const phone = document.getElementById('phone').value;
        const password = document.getElementById('password').value;
        const level = parseInt(document.getElementById('level').value);
        
        if (!level) {
            showToast('Please select a level', 'error');
            return;
        }
        
        try {
            const data = await apiCall('/auth/register', {
                method: 'POST',
                body: JSON.stringify({ name, email, phone, password, level }),
            });
            
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            
            showToast('Registration successful! Redirecting...', 'success');
            
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        } catch (error) {
            showToast(error.message, 'error');
        }
    });
}

// Toggle Password Visibility
window.togglePassword = function(inputId) {
    const input = document.getElementById(inputId);
    const button = input.parentElement.querySelector('.toggle-password i');
    
    if (input.type === 'password') {
        input.type = 'text';
        button.classList.remove('fa-eye');
        button.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        button.classList.remove('fa-eye-slash');
        button.classList.add('fa-eye');
    }
};

// Dashboard Logic
if (window.location.pathname.includes('dashboard.html')) {
    // Check authentication
    if (!token) {
        window.location.href = 'login.html';
    }
    
    let currentVideo = null;
    let videoWatched = false;
    let currentLevelEarning = 0;
    
    // Sidebar toggle
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    
    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });
    }
    
    // Tab switching
    const menuItems = document.querySelectorAll('.menu-item');
    const tabs = document.querySelectorAll('.tab-content');
    const pageTitle = document.getElementById('pageTitle');
    
    menuItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const tabId = item.dataset.tab;
            
            // Update active menu item
            menuItems.forEach(mi => mi.classList.remove('active'));
            item.classList.add('active');
            
            // Update active tab
            tabs.forEach(tab => tab.classList.remove('active'));
            document.getElementById(`${tabId}-tab`).classList.add('active');
            
            // Update page title
            pageTitle.textContent = item.querySelector('span').textContent;
            
            // Close sidebar on mobile
            if (window.innerWidth <= 768) {
                sidebar.classList.remove('open');
            }
        });
    });
    
    // Load dashboard data
    async function loadDashboard() {
        try {
            const data = await apiCall('/dashboard');
            
            // Update stats
            document.getElementById('balance').textContent = `KSh ${data.balance.toLocaleString()}`;
            document.getElementById('totalEarned').textContent = `KSh ${data.totalEarned.toLocaleString()}`;
            document.getElementById('level').textContent = `Level ${data.level}`;
            document.getElementById('withdrawBalance').textContent = `KSh ${data.balance.toLocaleString()}`;
            
            // Update progress
            const progressPercent = (data.videosWatchedToday / data.levelDetails.videosPerDay) * 100;
            document.getElementById('progressBar').style.width = `${progressPercent}%`;
            document.getElementById('progressText').textContent = `${data.videosWatchedToday}/${data.levelDetails.videosPerDay}`;
            
            const potentialEarnings = data.remainingVideos * data.levelDetails.earningPerVideo;
            document.getElementById('potentialEarnings').textContent = `KSh ${potentialEarnings}`;
            
            currentLevelEarning = data.levelDetails.earningPerVideo;
            
            // Display videos
            displayVideos(data.availableVideos);
            
            // Display recent earnings
            displayRecentEarnings(data.recentEarnings);
            
            // Display full earnings
            displayFullEarnings(data.recentEarnings);
            
            // Load withdrawals
            loadWithdrawals();
            
            // Set user info
            const user = JSON.parse(localStorage.getItem('user'));
            document.getElementById('userName').textContent = user.name;
            document.getElementById('userEmail').textContent = user.email;
            document.getElementById('userAvatar').innerHTML = `<i class="fas fa-user"></i>`;
        } catch (error) {
            if (error.message === 'Please authenticate') {
                localStorage.removeItem('token');
                window.location.href = 'login.html';
            } else {
                showToast(error.message, 'error');
            }
        }
    }
    
    function displayVideos(videos) {
        const videosList = document.getElementById('videosList');
        
        if (videos.length === 0) {
            videosList.innerHTML = '<div class="loading-spinner">📺 No videos available. Check back later!</div>';
            return;
        }
        
        videosList.innerHTML = videos.map(video => `
            <div class="video-card" data-video-id="${video._id}">
                <div class="video-thumbnail">
                    <i class="fas fa-play-circle"></i>
                </div>
                <div class="video-info">
                    <div class="video-title">${escapeHtml(video.title)}</div>
                    <div class="video-description">${escapeHtml(video.description || 'Watch to earn rewards')}</div>
                    <div class="earning-badge">+KSh ${currentLevelEarning}</div>
                </div>
            </div>
        `).join('');
        
        // Add click handlers
        document.querySelectorAll('.video-card').forEach(card => {
            card.addEventListener('click', () => {
                const videoId = card.dataset.videoId;
                const video = videos.find(v => v._id === videoId);
                openVideoModal(video);
            });
        });
    }
    
    function openVideoModal(video) {
        currentVideo = video;
        videoWatched = false;
        
        const modal = document.getElementById('videoModal');
        const videoTitle = document.getElementById('modalVideoTitle');
        const videoPlayer = document.getElementById('videoPlayer');
        const confirmBtn = document.getElementById('confirmWatchBtn');
        const watchTimerDiv = document.getElementById('watchTimer');
        const earningAmountSpan = document.getElementById('earningAmount');
        
        videoTitle.textContent = video.title;
        videoPlayer.src = `http://localhost:5000${video.url}`;
        confirmBtn.disabled = true;
        watchTimerDiv.innerHTML = '';
        earningAmountSpan.textContent = `KSh ${currentLevelEarning}`;
        
        modal.style.display = 'block';
        
        // Reset video player
        videoPlayer.load();
        
        // Add time update listener
        let watchStarted = false;
        
        videoPlayer.ontimeupdate = () => {
            const timeLeft = Math.ceil(videoPlayer.duration - videoPlayer.currentTime);
            if (timeLeft <= 0 && !videoWatched) {
                videoWatched = true;
                confirmBtn.disabled = false;
                watchTimerDiv.innerHTML = `
                    <i class="fas fa-check-circle" style="color: #10b981;"></i>
                    <span>Video completed! Click "Watch & Earn" to claim your reward.</span>
                `;
                watchTimerDiv.style.color = '#10b981';
            } else if (!videoWatched && videoPlayer.currentTime > 0) {
                if (!watchStarted) {
                    watchStarted = true;
                }
                watchTimerDiv.innerHTML = `
                    <i class="fas fa-clock"></i>
                    <span>Watch ${Math.ceil(timeLeft)} more seconds to earn KSh ${currentLevelEarning}</span>
                `;
                watchTimerDiv.style.color = 'rgba(255, 255, 255, 0.8)';
            }
        };
        
        // Close modal
        document.querySelector('.close').onclick = () => {
            modal.style.display = 'none';
            videoPlayer.pause();
        };
        
        window.onclick = (event) => {
            if (event.target === modal) {
                modal.style.display = 'none';
                videoPlayer.pause();
            }
        };
    }
    
    // Confirm watch button
    if (document.getElementById('confirmWatchBtn')) {
        document.getElementById('confirmWatchBtn').addEventListener('click', async () => {
            if (!currentVideo || !videoWatched) return;
            
            const confirmBtn = document.getElementById('confirmWatchBtn');
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
            
            try {
                const data = await apiCall(`/dashboard/watch/${currentVideo._id}`, {
                    method: 'POST',
                });
                
                showToast(`You earned KSh ${data.earnedAmount}! New balance: KSh ${data.newBalance}`, 'success');
                
                // Close modal
                document.getElementById('videoModal').style.display = 'none';
                document.getElementById('videoPlayer').pause();
                
                // Refresh dashboard
                loadDashboard();
            } catch (error) {
                showToast(error.message, 'error');
                confirmBtn.disabled = false;
                confirmBtn.innerHTML = '<i class="fas fa-check-circle"></i> Watch & Earn';
            }
        });
    }
    
    function displayRecentEarnings(earnings) {
        const earningsList = document.getElementById('earningsList');
        
        if (earnings.length === 0) {
            earningsList.innerHTML = '<div class="loading-spinner">No earnings yet. Watch videos to start earning!</div>';
            return;
        }
        
        earningsList.innerHTML = earnings.slice(0, 5).map(earning => `
            <div class="activity-item">
                <div>
                    <i class="fas fa-play-circle"></i>
                    <span>${escapeHtml(earning.videoTitle)}</span>
                </div>
                <div>
                    <strong style="color: #10b981;">+KSh ${earning.amount}</strong>
                    <small style="display: block; font-size: 0.75rem;">${new Date(earning.watchedAt).toLocaleTimeString()}</small>
                </div>
            </div>
        `).join('');
    }
    
    function displayFullEarnings(earnings) {
        const earningsList = document.getElementById('fullEarningsList');
        
        if (earnings.length === 0) {
            earningsList.innerHTML = '<div class="loading-spinner">No earnings yet.</div>';
            return;
        }
        
        earningsList.innerHTML = `
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr>
                        <th style="text-align: left; padding: 0.75rem;">Date</th>
                        <th style="text-align: left; padding: 0.75rem;">Video</th>
                        <th style="text-align: right; padding: 0.75rem;">Amount</th>
                    </tr>
                </thead>
                <tbody>
                    ${earnings.map(earning => `
                        <tr>
                            <td style="padding: 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.1);">${new Date(earning.watchedAt).toLocaleDateString()}</td>
                            <td style="padding: 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.1);">${escapeHtml(earning.videoTitle)}</td>
                            <td style="padding: 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.1); text-align: right; color: #10b981;">+KSh ${earning.amount}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }
    
    async function loadWithdrawals() {
        try {
            const withdrawals = await apiCall('/dashboard/withdrawals');
            const withdrawalsList = document.getElementById('withdrawalsList');
            
            if (withdrawals.length === 0) {
                withdrawalsList.innerHTML = '<div class="loading-spinner">No withdrawal requests yet.</div>';
                return;
            }
            
            withdrawalsList.innerHTML = `
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr>
                            <th style="text-align: left; padding: 0.75rem;">Date</th>
                            <th style="text-align: right; padding: 0.75rem;">Amount</th>
                            <th style="text-align: center; padding: 0.75rem;">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${withdrawals.map(w => `
                            <tr>
                                <td style="padding: 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.1);">${new Date(w.requestedAt).toLocaleDateString()}</td>
                                <td style="padding: 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.1); text-align: right;">KSh ${w.amount}</td>
                                <td style="padding: 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.1); text-align: center;">
                                    <span style="padding: 0.25rem 0.5rem; border-radius: 5px; font-size: 0.75rem; background: ${w.status === 'approved' ? 'rgba(16, 185, 129, 0.2)' : w.status === 'rejected' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)'}; color: ${w.status === 'approved' ? '#10b981' : w.status === 'rejected' ? '#ef4444' : '#f59e0b'}">
                                        ${w.status.toUpperCase()}
                                    </span>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } catch (error) {
            console.error('Error loading withdrawals:', error);
        }
    }
    
    // Handle withdrawal
    document.getElementById('withdrawForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const amount = parseInt(document.getElementById('withdrawAmount').value);
        const phone = document.getElementById('withdrawPhone').value;
        
        if (!amount || amount < 200) {
            showToast('Minimum withdrawal amount is KSh 200', 'error');
            return;
        }
        
        const withdrawBtn = e.target.querySelector('button[type="submit"]');
        withdrawBtn.disabled = true;
        withdrawBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        
        try {
            const data = await apiCall('/dashboard/withdraw', {
                method: 'POST',
                body: JSON.stringify({ amount, phoneNumber: phone }),
            });
            
            showToast('Withdrawal request submitted successfully!', 'success');
            document.getElementById('withdrawAmount').value = '';
            document.getElementById('withdrawPhone').value = '';
            loadDashboard();
        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            withdrawBtn.disabled = false;
            withdrawBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Request Withdrawal';
        }
    });
    
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        showToast('Logged out successfully', 'success');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 500);
    });
    
    // Load dashboard
    loadDashboard();
}

// Admin Panel Logic
if (window.location.pathname.includes('admin.html')) {
    // Check authentication and admin status
    if (!token) {
        window.location.href = 'login.html';
    }
    
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user.isAdmin) {
        window.location.href = 'dashboard.html';
    }
    
    // Admin section switching
    const menuItems = document.querySelectorAll('.admin-menu-item');
    const sections = document.querySelectorAll('.admin-section');
    const adminSectionTitle = document.getElementById('adminSectionTitle');
    
    menuItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const sectionId = item.dataset.section;
            
            // Update active menu item
            menuItems.forEach(mi => mi.classList.remove('active'));
            item.classList.add('active');
            
            // Update active section
            sections.forEach(section => section.classList.remove('active'));
            document.getElementById(`${sectionId}-section`).classList.add('active');
            
            // Update title
            adminSectionTitle.textContent = item.querySelector('span').textContent;
            
            // Load section data
            if (sectionId === 'videos') {
                loadVideos();
            } else if (sectionId === 'withdrawals') {
                loadPendingWithdrawals();
            } else if (sectionId === 'users') {
                loadUsers();
            }
        });
    });
    
    // Load admin stats
    async function loadAdminStats() {
        try {
            const stats = await apiCall('/admin/stats');
            document.getElementById('totalUsers').textContent = stats.totalUsers;
            document.getElementById('totalVideos').textContent = stats.totalVideos;
            document.getElementById('totalEarnings').textContent = `KSh ${stats.totalEarnings.toLocaleString()}`;
            document.getElementById('totalWithdrawn').textContent = `KSh ${stats.totalWithdrawals.toLocaleString()}`;
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }
    
    // Load all videos
    async function loadVideos() {
        try {
            const videos = await apiCall('/videos');
            const videosList = document.getElementById('videosList');
            
            if (videos.length === 0) {
                videosList.innerHTML = '<div class="loading-spinner">No videos uploaded yet.</div>';
                return;
            }
            
            videosList.innerHTML = videos.map(video => `
                <div class="video-admin-item">
                    <div>
                        <strong>${escapeHtml(video.title)}</strong>
                        <p style="font-size: 0.875rem; color: rgba(255,255,255,0.7); margin-top: 0.25rem;">${escapeHtml(video.description || 'No description')}</p>
                        <small>Status: <span style="color: ${video.isActive ? '#10b981' : '#ef4444'}">${video.isActive ? 'Active' : 'Inactive'}</span></small>
                    </div>
                    <div class="video-actions">
                        <button onclick="toggleVideoStatus('${video._id}', ${!video.isActive})" class="btn-sm ${video.isActive ? 'btn-warning' : 'btn-success'}">
                            ${video.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button onclick="deleteVideo('${video._id}')" class="btn-sm btn-danger">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading videos:', error);
        }
    }
    
    // Load pending withdrawals
    async function loadPendingWithdrawals() {
        try {
            const withdrawals = await apiCall('/admin/withdrawals/pending');
            const withdrawalsList = document.getElementById('pendingWithdrawals');
            
            if (withdrawals.length === 0) {
                withdrawalsList.innerHTML = '<div class="loading-spinner">No pending withdrawals.</div>';
                return;
            }
            
            withdrawalsList.innerHTML = withdrawals.map(w => `
                <div class="withdrawal-item" style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; border-bottom: 1px solid rgba(255,255,255,0.1);">
                    <div>
                        <strong>${escapeHtml(w.userId.name)}</strong><br>
                        <small>${w.userId.email} | ${w.phoneNumber}</small><br>
                        <small>Amount: <strong>KSh ${w.amount}</strong></small><br>
                        <small>Requested: ${new Date(w.requestedAt).toLocaleString()}</small>
                    </div>
                    <div class="withdrawal-actions" style="display: flex; gap: 0.5rem;">
                        <button onclick="approveWithdrawal('${w._id}')" class="btn-sm btn-success">
                            <i class="fas fa-check"></i> Approve
                        </button>
                        <button onclick="rejectWithdrawal('${w._id}')" class="btn-sm btn-danger">
                            <i class="fas fa-times"></i> Reject
                        </button>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading withdrawals:', error);
        }
    }
    
    // Load all users
    async function loadUsers() {
        try {
            const users = await apiCall('/admin/users');
            const usersList = document.getElementById('usersList');
            
            if (users.length === 0) {
                usersList.innerHTML = '<div class="loading-spinner">No users found.</div>';
                return;
            }
            
            usersList.innerHTML = users.map(user => `
                <div class="user-item" style="padding: 1rem; border-bottom: 1px solid rgba(255,255,255,0.1);">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
                        <div>
                            <strong>${escapeHtml(user.name)}</strong><br>
                            <small>${user.email} | Level ${user.level}</small><br>
                            <small>Phone: ${user.phone}</small>
                        </div>
                        <div style="text-align: right;">
                            <div><strong>Balance:</strong> KSh ${user.balance.toLocaleString()}</div>
                            <div><strong>Total Earned:</strong> KSh ${user.totalEarned.toLocaleString()}</div>
                            <div><strong>Withdrawn:</strong> KSh ${user.totalWithdrawn.toLocaleString()}</div>
                            <small>Joined: ${new Date(user.createdAt).toLocaleDateString()}</small>
                        </div>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading users:', error);
        }
    }
    
    // Upload video
    const uploadForm = document.getElementById('uploadVideoForm');
    if (uploadForm) {
        uploadForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const title = document.getElementById('videoTitle').value;
            const description = document.getElementById('videoDescription').value;
            const videoFile = document.getElementById('videoFile').files[0];
            
            if (!videoFile) {
                showToast('Please select a video file', 'error');
                return;
            }
            
            const formData = new FormData();
            formData.append('title', title);
            formData.append('description', description);
            formData.append('video', videoFile);
            
            const uploadBtn = uploadForm.querySelector('button[type="submit"]');
            uploadBtn.disabled = true;
            uploadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading...';
            
            try {
                const response = await fetch(`${API_URL}/videos/upload`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                    body: formData,
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    showToast('Video uploaded successfully!', 'success');
                    uploadForm.reset();
                    loadVideos();
                    loadAdminStats();
                } else {
                    showToast(data.error || 'Upload failed', 'error');
                }
            } catch (error) {
                showToast('Error uploading video: ' + error.message, 'error');
            } finally {
                uploadBtn.disabled = false;
                uploadBtn.innerHTML = '<i class="fas fa-upload"></i> Upload Video';
            }
        });
    }
    
    // Global functions for admin actions
    window.toggleVideoStatus = async (videoId, newStatus) => {
        try {
            await apiCall(`/videos/${videoId}`, {
                method: 'PATCH',
                body: JSON.stringify({ isActive: newStatus }),
            });
            showToast(`Video ${newStatus ? 'activated' : 'deactivated'} successfully`, 'success');
            loadVideos();
        } catch (error) {
            showToast(error.message, 'error');
        }
    };
    
    window.deleteVideo = async (videoId) => {
        if (!confirm('Are you sure you want to delete this video? This action cannot be undone.')) return;
        
        try {
            await apiCall(`/videos/${videoId}`, {
                method: 'DELETE',
            });
            showToast('Video deleted successfully', 'success');
            loadVideos();
            loadAdminStats();
        } catch (error) {
            showToast(error.message, 'error');
        }
    };
    
    window.approveWithdrawal = async (withdrawalId) => {
        if (!confirm('Approve this withdrawal? The user will receive the money via M-Pesa.')) return;
        
        try {
            await apiCall(`/admin/withdrawals/${withdrawalId}/approve`, {
                method: 'POST',
            });
            showToast('Withdrawal approved successfully', 'success');
            loadPendingWithdrawals();
            loadAdminStats();
        } catch (error) {
            showToast(error.message, 'error');
        }
    };
    
    window.rejectWithdrawal = async (withdrawalId) => {
        if (!confirm('Reject this withdrawal? The amount will be refunded to the user.')) return;
        
        try {
            await apiCall(`/admin/withdrawals/${withdrawalId}/reject`, {
                method: 'POST',
            });
            showToast('Withdrawal rejected and amount refunded', 'warning');
            loadPendingWithdrawals();
            loadAdminStats();
        } catch (error) {
            showToast(error.message, 'error');
        }
    };
    
    // Logout
    document.getElementById('adminLogoutBtn').addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        showToast('Logged out successfully', 'success');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 500);
    });
    
    // Load initial data
    loadAdminStats();
    loadVideos();
    loadPendingWithdrawals();
    loadUsers();
}

// Helper function to escape HTML
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Mobile menu for landing page
if (document.querySelector('.mobile-menu-btn')) {
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');
    
    mobileMenuBtn.addEventListener('click', () => {
        navLinks.classList.toggle('show');
    });
}

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Navbar scroll effect
window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        if (window.scrollY > 100) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    }
});