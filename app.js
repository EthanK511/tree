// Constants
const TOKEN_STORAGE_KEY = 'github_token';
const API_BASE_URL = 'https://api.github.com';

// DOM Elements
const tokenInput = document.getElementById('github-token');
const toggleTokenBtn = document.getElementById('toggle-token');
const loadDataBtn = document.getElementById('load-data');
const clearTokenBtn = document.getElementById('clear-token');
const statusMessage = document.getElementById('status-message');
const treeContainer = document.getElementById('tree-container');
const loadingIndicator = document.getElementById('loading');
const filterInput = document.getElementById('filter-input');

// State
let repositories = [];
let filteredRepositories = [];

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadStoredToken();
    setupEventListeners();
});

// Load token from localStorage
function loadStoredToken() {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (storedToken) {
        tokenInput.value = storedToken;
        showStatus('Token loaded from storage', 'info');
    }
}

// Setup event listeners
function setupEventListeners() {
    toggleTokenBtn.addEventListener('click', toggleTokenVisibility);
    loadDataBtn.addEventListener('click', loadRepositories);
    clearTokenBtn.addEventListener('click', clearToken);
    filterInput.addEventListener('input', filterRepositories);
    
    // Allow Enter key to trigger load
    tokenInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            loadRepositories();
        }
    });
}

// Toggle token visibility
function toggleTokenVisibility() {
    const type = tokenInput.type === 'password' ? 'text' : 'password';
    tokenInput.type = type;
    toggleTokenBtn.textContent = type === 'password' ? '👁️' : '🔒';
}

// Clear token
function clearToken() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    tokenInput.value = '';
    treeContainer.innerHTML = '';
    repositories = [];
    filteredRepositories = [];
    showStatus('Token cleared from storage', 'info');
}

// Show status message
function showStatus(message, type = 'info') {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    
    if (type === 'success' || type === 'info') {
        setTimeout(() => {
            statusMessage.style.display = 'none';
        }, 5000);
    }
}

// Load repositories and their pages/deployments
async function loadRepositories() {
    const token = tokenInput.value.trim();
    
    if (!token) {
        showStatus('Please enter a GitHub token', 'error');
        return;
    }
    
    // Save token to localStorage
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    
    // Show loading state
    loadingIndicator.style.display = 'block';
    treeContainer.innerHTML = '';
    loadDataBtn.disabled = true;
    repositories = [];
    filteredRepositories = [];
    
    try {
        // Fetch user info first
        const userResponse = await fetchGitHubAPI('/user', token);
        const username = userResponse.login;
        
        showStatus(`Loading repositories for ${username}...`, 'info');
        
        // Fetch all repositories
        const repos = await fetchAllRepositories(token);
        
        showStatus(`Found ${repos.length} repositories. Checking for GitHub Pages...`, 'info');
        
        // Process each repository
        for (const repo of repos) {
            const repoData = {
                name: repo.name,
                fullName: repo.full_name,
                private: repo.private,
                url: repo.html_url,
                pages: null,
                deployments: [],
                hasPages: false
            };
            
            // Check for GitHub Pages
            try {
                const pages = await fetchGitHubAPI(`/repos/${repo.full_name}/pages`, token);
                if (pages && pages.html_url) {
                    repoData.pages = pages;
                    repoData.hasPages = true;
                }
            } catch (error) {
                // Pages not enabled or not accessible
            }
            
            // Fetch deployments
            try {
                const deployments = await fetchGitHubAPI(`/repos/${repo.full_name}/deployments`, token);
                if (deployments && deployments.length > 0) {
                    // Get only the most recent 5 deployments
                    repoData.deployments = deployments.slice(0, 5);
                }
            } catch (error) {
                // No deployments or not accessible
            }
            
            // Only include repos with pages or deployments
            if (repoData.hasPages || repoData.deployments.length > 0) {
                repositories.push(repoData);
            }
        }
        
        if (repositories.length === 0) {
            treeContainer.innerHTML = `
                <div class="empty-state">
                    <h3>No GitHub Pages or Deployments Found</h3>
                    <p>None of your repositories have GitHub Pages enabled or deployments.</p>
                    <p>Enable GitHub Pages in your repository settings to see them here.</p>
                </div>
            `;
            showStatus('No pages or deployments found', 'info');
        } else {
            filteredRepositories = [...repositories];
            renderTree();
            showStatus(`Successfully loaded ${repositories.length} repositories with pages or deployments`, 'success');
        }
        
    } catch (error) {
        showStatus(`Error: ${error.message}`, 'error');
        console.error('Error loading repositories:', error);
    } finally {
        loadingIndicator.style.display = 'none';
        loadDataBtn.disabled = false;
    }
}

// Fetch from GitHub API
async function fetchGitHubAPI(endpoint, token) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        headers: {
            'Authorization': `token ${token}`,
            'Accept': 'application/vnd.github.v3+json'
        }
    });
    
    if (!response.ok) {
        if (response.status === 401) {
            throw new Error('Invalid token. Please check your GitHub token.');
        } else if (response.status === 403) {
            throw new Error('Rate limit exceeded or insufficient permissions.');
        } else if (response.status === 404) {
            throw new Error('Resource not found');
        }
        throw new Error(`GitHub API error: ${response.status}`);
    }
    
    return response.json();
}

// Fetch all repositories (handle pagination)
async function fetchAllRepositories(token) {
    let allRepos = [];
    let page = 1;
    const perPage = 100;
    
    while (true) {
        const repos = await fetchGitHubAPI(`/user/repos?per_page=${perPage}&page=${page}&sort=updated`, token);
        
        if (repos.length === 0) {
            break;
        }
        
        allRepos = allRepos.concat(repos);
        
        if (repos.length < perPage) {
            break;
        }
        
        page++;
    }
    
    return allRepos;
}

// Filter repositories
function filterRepositories() {
    const filterText = filterInput.value.toLowerCase().trim();
    
    if (!filterText) {
        filteredRepositories = [...repositories];
    } else {
        filteredRepositories = repositories.filter(repo => 
            repo.name.toLowerCase().includes(filterText) ||
            repo.fullName.toLowerCase().includes(filterText)
        );
    }
    
    renderTree();
}

// Render tree structure
function renderTree() {
    if (filteredRepositories.length === 0 && filterInput.value) {
        treeContainer.innerHTML = `
            <div class="empty-state">
                <h3>No Matches Found</h3>
                <p>No repositories match your filter.</p>
            </div>
        `;
        return;
    }
    
    treeContainer.innerHTML = '';
    
    filteredRepositories.forEach(repo => {
        const repoNode = createRepositoryNode(repo);
        treeContainer.appendChild(repoNode);
    });
}

// Create repository node
function createRepositoryNode(repo) {
    const node = document.createElement('div');
    node.className = 'tree-node root';
    
    const hasChildren = repo.hasPages || repo.deployments.length > 0;
    
    const item = document.createElement('div');
    item.className = 'tree-item repository';
    
    const toggle = document.createElement('span');
    toggle.className = hasChildren ? 'tree-toggle expanded' : 'tree-toggle';
    toggle.textContent = hasChildren ? '▶' : '•';
    
    const icon = document.createElement('span');
    icon.textContent = '📦 ';
    
    const name = document.createElement('span');
    name.textContent = repo.name;
    
    const privateBadge = document.createElement('span');
    if (repo.private) {
        privateBadge.className = 'badge';
        privateBadge.textContent = '🔒 Private';
        privateBadge.style.background = '#ffc107';
        privateBadge.style.color = '#000';
    }
    
    item.appendChild(toggle);
    item.appendChild(icon);
    item.appendChild(name);
    if (repo.private) {
        item.appendChild(privateBadge);
    }
    
    node.appendChild(item);
    
    if (hasChildren) {
        const children = document.createElement('div');
        children.className = 'tree-children';
        
        // Add GitHub Pages info
        if (repo.hasPages && repo.pages) {
            const pagesNode = createPagesNode(repo.pages);
            children.appendChild(pagesNode);
        }
        
        // Add deployments
        if (repo.deployments.length > 0) {
            const deploymentsNode = createDeploymentsNode(repo.deployments);
            children.appendChild(deploymentsNode);
        }
        
        node.appendChild(children);
        
        // Toggle functionality
        toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            children.classList.toggle('collapsed');
            toggle.classList.toggle('expanded');
        });
        
        item.addEventListener('click', () => {
            children.classList.toggle('collapsed');
            toggle.classList.toggle('expanded');
        });
    }
    
    return node;
}

// Create pages node
function createPagesNode(pages) {
    const node = document.createElement('div');
    node.className = 'tree-node';
    
    const item = document.createElement('div');
    item.className = 'tree-item';
    
    const icon = document.createElement('span');
    icon.textContent = '🌐 ';
    
    const label = document.createElement('span');
    label.textContent = 'GitHub Pages';
    
    const badge = document.createElement('span');
    badge.className = `badge ${pages.status === 'built' ? 'active' : 'inactive'}`;
    badge.textContent = pages.status || 'unknown';
    
    item.appendChild(icon);
    item.appendChild(label);
    item.appendChild(badge);
    
    node.appendChild(item);
    
    // Add pages details
    const details = document.createElement('div');
    details.className = 'tree-children';
    
    if (pages.html_url) {
        const urlNode = document.createElement('div');
        urlNode.className = 'tree-node';
        urlNode.innerHTML = `
            <div class="tree-item">
                <span>🔗 URL:</span>
                <a href="${pages.html_url}" target="_blank" class="domain-link">${pages.html_url}</a>
            </div>
        `;
        details.appendChild(urlNode);
    }
    
    if (pages.cname) {
        const cnameNode = document.createElement('div');
        cnameNode.className = 'tree-node';
        cnameNode.innerHTML = `
            <div class="tree-item">
                <span>🌍 Custom Domain:</span>
                <a href="https://${pages.cname}" target="_blank" class="domain-link">${pages.cname}</a>
                <span class="badge domain">CNAME</span>
            </div>
        `;
        details.appendChild(cnameNode);
    }
    
    if (pages.source) {
        const sourceNode = document.createElement('div');
        sourceNode.className = 'tree-node';
        sourceNode.innerHTML = `
            <div class="info-text">
                📁 Source: ${pages.source.branch}${pages.source.path ? ' / ' + pages.source.path : ''}
            </div>
        `;
        details.appendChild(sourceNode);
    }
    
    node.appendChild(details);
    
    return node;
}

// Create deployments node
function createDeploymentsNode(deployments) {
    const node = document.createElement('div');
    node.className = 'tree-node';
    
    const item = document.createElement('div');
    item.className = 'tree-item';
    
    const toggle = document.createElement('span');
    toggle.className = 'tree-toggle expanded';
    toggle.textContent = '▶';
    
    const icon = document.createElement('span');
    icon.textContent = '🚀 ';
    
    const label = document.createElement('span');
    label.textContent = `Deployments (${deployments.length})`;
    
    const badge = document.createElement('span');
    badge.className = 'badge deployment';
    badge.textContent = 'Recent';
    
    item.appendChild(toggle);
    item.appendChild(icon);
    item.appendChild(label);
    item.appendChild(badge);
    
    node.appendChild(item);
    
    // Add deployment list
    const details = document.createElement('div');
    details.className = 'tree-children';
    
    deployments.forEach((deployment, index) => {
        const depNode = document.createElement('div');
        depNode.className = 'tree-node';
        
        const depItem = document.createElement('div');
        depItem.className = 'tree-item';
        
        const depLabel = document.createElement('span');
        const createdAt = new Date(deployment.created_at);
        depLabel.textContent = `📍 ${deployment.environment || 'deployment'} - ${createdAt.toLocaleDateString()}`;
        
        const stateBadge = document.createElement('span');
        stateBadge.className = `badge ${deployment.state === 'active' ? 'active' : 'inactive'}`;
        stateBadge.textContent = deployment.state || 'unknown';
        
        depItem.appendChild(depLabel);
        depItem.appendChild(stateBadge);
        
        if (deployment.payload && deployment.payload.web_url) {
            const urlSpan = document.createElement('span');
            urlSpan.innerHTML = ` - <a href="${deployment.payload.web_url}" target="_blank" class="domain-link">${deployment.payload.web_url}</a>`;
            depItem.appendChild(urlSpan);
        }
        
        depNode.appendChild(depItem);
        details.appendChild(depNode);
    });
    
    node.appendChild(details);
    
    // Toggle functionality
    toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        details.classList.toggle('collapsed');
        toggle.classList.toggle('expanded');
    });
    
    item.addEventListener('click', () => {
        details.classList.toggle('collapsed');
        toggle.classList.toggle('expanded');
    });
    
    return node;
}
