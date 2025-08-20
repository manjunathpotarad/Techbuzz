// API Configuration
const CONFIG = {
    // Replace with your actual API keys
    NEWS_API_KEY: '24bec381e6d24a62a0e2bb3fe6685dd2', // Get from newsapi.org
    GEMINI_API_KEY: 'AIzaSyBt6NIV8tjRfENG9o0cXBvmzOrEoQxwsI4', // Get from ai.google.dev

    // API URLs
    NEWS_API_BASE: 'https://newsapi.org/v2',
    GEMINI_API_BASE: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'
};

// Global variables
let currentArticles = [];
let currentCategory = 'technology';

// Initialize app when page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 TechBuzz News App Starting...');
    fetchNews('technology');
});

// Fetch news from NewsAPI
async function fetchNews(category = 'technology', query = '') {
    console.log(`📰 Fetching ${category} news...`);
    showLoading(true);

    try {
        let url;
        if (query) {
            // Search for specific query
            url = `${CONFIG.NEWS_API_BASE}/everything?q=${encodeURIComponent(query + ' technology')}&language=en&sortBy=publishedAt&pageSize=20&apiKey=${CONFIG.NEWS_API_KEY}`;
        } else {
            // Get top headlines by category
            url = `${CONFIG.NEWS_API_BASE}/top-headlines?category=${category}&country=us&pageSize=20&apiKey=${CONFIG.NEWS_API_KEY}`;
        }

        const response = await fetch(url);
        const data = await response.json();

        if (data.status === 'ok') {
            currentArticles = data.articles;
            displayNews(data.articles);
            console.log(`✅ Loaded ${data.articles.length} articles`);
        } else {
            throw new Error(data.message || 'Failed to fetch news');
        }
    } catch (error) {
        console.error('❌ Error fetching news:', error);
        showError('Unable to load news. Please check your API key and try again.');
    } finally {
        showLoading(false);
    }
}

// Display news articles
function displayNews(articles) {
    const container = document.getElementById('newsContainer');

    if (!articles || articles.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                <i class="fas fa-newspaper" style="font-size: 3rem; color: #ddd; margin-bottom: 1rem;"></i>
                <h3>No news articles found</h3>
                <p>Try a different search term or category</p>
            </div>
        `;
        return;
    }

    container.innerHTML = articles.map((article, index) => {
        const publishedDate = new Date(article.publishedAt).toLocaleDateString();
        const imageUrl = article.urlToImage || 'https://via.placeholder.com/400x200/667eea/ffffff?text=TechBuzz+News';
        const description = article.description || 'No description available.';

        return `
            <article class="news-card fade-in" style="animation-delay: ${index * 0.1}s">
                <img src="${imageUrl}" alt="${article.title}" class="news-image" onerror="this.src='https://via.placeholder.com/400x200/667eea/ffffff?text=TechBuzz+News'">
                <div class="news-content">
                    <h2 class="news-title">${article.title}</h2>
                    <p class="news-description">${description.length > 150 ? description.substring(0, 150) + '...' : description}</p>
                    <div class="news-meta">
                        <span class="news-source">${article.source.name}</span>
                        <span class="news-date">${publishedDate}</span>
                    </div>
                    <a href="${article.url}" target="_blank" class="read-more">
                        Read Full Article <i class="fas fa-external-link-alt"></i>
                    </a>
                </div>
            </article>
        `;
    }).join('');
}

// Search functionality
function searchNews() {
    const searchInput = document.getElementById('searchInput');
    const query = searchInput.value.trim();

    if (query) {
        console.log(`🔍 Searching for: ${query}`);
        fetchNews('', query);
    } else {
        alert('Please enter a search term!');
    }
}

// Handle Enter key in search
function handleEnter(event) {
    if (event.key === 'Enter') {
        searchNews();
    }
}

// AI Summary functionality using Gemini
async function summarizeWithAI() {
    if (currentArticles.length === 0) {
        alert('Please load some news first!');
        return;
    }

    console.log('🤖 Generating AI summary...');
    showLoading(true, 'Generating AI summary...');

    try {
        // Get first 5 articles for summary
        const articlesToSummarize = currentArticles.slice(0, 5);
        const newsText = articlesToSummarize.map(article => 
            `${article.title}: ${article.description || ''}`
        ).join('\n\n');

        const prompt = `Please provide a brief, engaging summary of these technology news articles. Focus on the key trends and important developments. Keep it conversational and under 200 words:\n\n${newsText}`;

        const response = await fetch(`${CONFIG.GEMINI_API_BASE}?key=${CONFIG.GEMINI_API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }],
                generationConfig: {
                    thinkingConfig: {
                        thinkingBudget: 0
                    }
                }
            })
        });

        const data = await response.json();

        if (data.candidates && data.candidates[0]) {
            const summary = data.candidates[0].content.parts[0].text;
            showAISummary(summary);
        } else {
            throw new Error('No summary generated');
        }

    } catch (error) {
        console.error('❌ Error generating summary:', error);
        alert('Unable to generate AI summary. Please check your Gemini API key.');
    } finally {
        showLoading(false);
    }
}

// Show AI summary in a modal
function showAISummary(summary) {
    // Create modal HTML
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.8); display: flex; align-items: center;
        justify-content: center; z-index: 9999; padding: 20px;
    `;

    modal.innerHTML = `
        <div style="background: white; border-radius: 15px; padding: 2rem; max-width: 600px; width: 100%; max-height: 80vh; overflow-y: auto;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <h3 style="margin: 0; color: #667eea;">
                    <i class="fas fa-magic"></i> AI News Summary
                </h3>
                <button onclick="this.closest('div').parentNode.remove()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer;">&times;</button>
            </div>
            <div style="line-height: 1.6; color: #333; font-size: 1.1rem;">
                ${summary.replace(/\n/g, '<br>')}
            </div>
            <div style="margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid #eee; color: #666; font-size: 0.9rem;">
                <i class="fas fa-robot"></i> Generated by Gemini AI
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Close modal when clicking outside
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

// Toggle mobile menu
function toggleMenu() {
    const navLinks = document.getElementById('navLinks');
    navLinks.classList.toggle('show');
}

// Show/hide loading indicator
function showLoading(show, message = 'Loading latest tech news...') {
    const loading = document.getElementById('loading');
    const loadingText = loading.querySelector('p');

    if (show) {
        loadingText.textContent = message;
        loading.classList.add('show');
    } else {
        loading.classList.remove('show');
    }
}

// Show error message
function showError(message) {
    const container = document.getElementById('newsContainer');
    container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
            <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: #ff6b6b; margin-bottom: 1rem;"></i>
            <h3 style="color: #ff6b6b;">Oops! Something went wrong</h3>
            <p style="margin-bottom: 2rem;">${message}</p>
            <button onclick="fetchNews('technology')" style="padding: 0.5rem 2rem; background: #667eea; color: white; border: none; border-radius: 25px; cursor: pointer;">
                <i class="fas fa-refresh"></i> Try Again
            </button>
        </div>
    `;
}

// Utility function to format date
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
}

// Add some helpful console messages
console.log(`
🚀 Welcome to TechBuzz Development Mode!

📋 Setup Checklist:
1. Get your FREE NewsAPI key: https://newsapi.org/register
2. Get your FREE Gemini API key: https://ai.google.dev/
3. Replace YOUR_NEWS_API_KEY_HERE with your actual NewsAPI key
4. Replace YOUR_GEMINI_API_KEY_HERE with your actual Gemini API key

💡 Quick Tips:
- NewsAPI free tier: 1000 requests/month
- Gemini API free tier: Generous limits for development
- Test locally first, then deploy to Netlify/Vercel

🐛 Having issues? Check the browser console for error messages!
`);