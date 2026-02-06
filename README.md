# 🌳 GitHub Pages & Deployments Dashboard

A beautiful, interactive dashboard to view all your GitHub Pages, deployed sites, and their corresponding domains in a tree structure.

## Features

- 📦 **Repository Overview**: View all repositories with GitHub Pages or deployments
- 🌐 **GitHub Pages Information**: See Pages status, URLs, and custom domains
- 🚀 **Deployment Tracking**: View recent deployments with their status
- 💾 **Token Persistence**: GitHub token is saved locally in browser storage
- 🔍 **Filter Functionality**: Quickly find specific repositories
- 🎨 **Beautiful UI**: Modern, responsive design with gradient backgrounds
- 🌲 **Tree View**: Hierarchical display with collapsible nodes

## Getting Started

### Prerequisites

You need a GitHub Personal Access Token with the following scopes:
- `repo` (Full control of private repositories)
- `read:org` (Read org and team membership)

### Create a Token

1. Visit [GitHub Token Settings](https://github.com/settings/tokens/new?scopes=repo,read:org&description=GitHub%20Pages%20Dashboard)
2. Create a new token with the required scopes
3. Copy the generated token (starts with `ghp_`)

### Using the Dashboard

1. Open `index.html` in your web browser
2. Enter your GitHub Personal Access Token
3. Click "Load Repositories"
4. Your token will be saved locally for future use

The dashboard will:
- Fetch all your repositories
- Check which ones have GitHub Pages enabled
- Retrieve deployment information
- Display everything in an organized tree view

## Usage

### Token Management

- **Save Token**: Your token is automatically saved to browser's localStorage when you load data
- **Clear Token**: Use the "Clear Token" button to remove the token from storage
- **Toggle Visibility**: Click the eye icon to show/hide your token

### Filtering

Use the filter input to search for specific repositories by name. The tree view will update in real-time.

### Tree Navigation

- Click on repository names or arrows to expand/collapse sections
- GitHub Pages and Deployments are organized under each repository
- Click on links to visit your deployed sites

## Security Notes

- Your GitHub token is stored only in your browser's localStorage
- The token never leaves your browser except to make API calls to GitHub
- Always use tokens with minimal required permissions
- You can revoke tokens anytime at [GitHub Settings](https://github.com/settings/tokens)

## Technical Details

- **Frontend Only**: Pure HTML, CSS, and JavaScript (no backend required)
- **GitHub API**: Uses GitHub REST API v3
- **Storage**: localStorage for token persistence
- **Responsive**: Works on desktop and mobile devices

## File Structure

```
.
├── index.html    # Main HTML structure
├── style.css     # Styling and layout
├── app.js        # JavaScript functionality
└── README.md     # This file
```

## Browser Compatibility

Works in all modern browsers that support:
- localStorage
- Fetch API
- ES6+ JavaScript

## License

MIT License - Feel free to use and modify as needed.
