const linksGrid = document.getElementById('linksGrid');
const emptyState = document.getElementById('emptyState');
const addLinkBtn = document.getElementById('addLinkBtn');
const modalOverlay = document.getElementById('modalOverlay');
const cancelBtn = document.getElementById('cancelBtn');
const addLinkForm = document.getElementById('addLinkForm');
const urlInput = document.getElementById('urlInput');
const notesInput = document.getElementById('notesInput');
const categoryInput = document.getElementById('categoryInput');
const searchInput = document.getElementById('searchInput');
const filterChips = document.querySelectorAll('.category-chip');

let bookmarks = JSON.parse(localStorage.getItem('favlinks_bookmarks')) || [];
let searchQuery = '';
let currentCategory = 'all';

// Initialize
renderBookmarks();

// Event Listeners
addLinkBtn.addEventListener('click', () => {
  modalOverlay.style.display = 'flex';
  urlInput.focus();
});

cancelBtn.addEventListener('click', () => {
  modalOverlay.style.display = 'none';
  urlInput.value = '';
  notesInput.value = '';
});

modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) {
    modalOverlay.style.display = 'none';
    urlInput.value = '';
    notesInput.value = '';
  }
});

searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value.toLowerCase();
  renderBookmarks();
});

filterChips.forEach(chip => {
  chip.addEventListener('click', () => {
    // Update active class
    filterChips.forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    
    // Update current category and re-render
    currentCategory = chip.dataset.category;
    renderBookmarks();
  });
});

addLinkForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = urlInput.value.trim();
  const notes = notesInput.value.trim();
  const category = categoryInput.value;
  if (!url) return;

  modalOverlay.style.display = 'none';
  urlInput.value = '';
  notesInput.value = '';

  const bookmark = {
    id: Date.now().toString(),
    url: url,
    notes: notes,
    category: category,
    title: 'Loading...',
    image: '',
    loading: true
  };

  bookmarks.unshift(bookmark);
  saveBookmarks();
  renderBookmarks();

  try {
    const metadata = await fetchMetadata(url);
    const index = bookmarks.findIndex(b => b.id === bookmark.id);
    if (index !== -1) {
      bookmarks[index] = {
        ...bookmark,
        title: metadata.title || url,
        image: metadata.image,
        loading: false
      };
      saveBookmarks();
      renderBookmarks();
    }
  } catch (error) {
    console.error('Failed to fetch metadata:', error);
    const index = bookmarks.findIndex(b => b.id === bookmark.id);
    if (index !== -1) {
      bookmarks[index].loading = false;
      bookmarks[index].title = url;
      saveBookmarks();
      renderBookmarks();
    }
  }
});

async function fetchMetadata(url) {
  // Check if it's a YouTube URL
  const ytId = getYouTubeId(url);
  if (ytId) {
    return {
      title: 'YouTube Video',
      image: `https://img.youtube.com/vi/${ytId}/maxresdefault.jpg`
    };
  }

  // General URL - using Microlink (free tier)
  try {
    const response = await fetch(`https://api.microlink.io?url=${encodeURIComponent(url)}`);
    const data = await response.json();
    if (data.status === 'success') {
      return {
        title: data.data.title,
        image: data.data.image?.url || data.data.logo?.url || ''
      };
    }
  } catch (e) {
    console.warn('Microlink failed, falling back');
  }

  return { title: url, image: '' };
}

function getYouTubeId(url) {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

function saveBookmarks() {
  localStorage.setItem('favlinks_bookmarks', JSON.stringify(bookmarks));
}

function renderBookmarks() {
  // Remove existing cards (keep empty state if needed)
  const cards = linksGrid.querySelectorAll('.link-card');
  cards.forEach(card => card.remove());

  const filteredBookmarks = bookmarks.filter(b => {
    const matchesSearch = 
      (b.notes || '').toLowerCase().includes(searchQuery) || 
      (b.title || '').toLowerCase().includes(searchQuery) ||
      (b.url || '').toLowerCase().includes(searchQuery);
    
    const matchesCategory = currentCategory === 'all' || b.category === currentCategory;

    return matchesSearch && matchesCategory;
  });

  if (filteredBookmarks.length === 0) {
    emptyState.style.display = 'block';
    emptyState.querySelector('h2').textContent = (searchQuery || currentCategory !== 'all') ? 'No matches found' : 'No bookmarks yet';
    return;
  }

  emptyState.style.display = 'none';

  filteredBookmarks.forEach(bookmark => {
    const card = document.createElement('div');
    card.className = 'link-card';
    
    const content = `
      <div class="thumbnail-container ${bookmark.loading ? 'skeleton' : ''}">
        ${bookmark.image ? `<img src="${bookmark.image}" alt="${bookmark.title}" onerror="this.src='https://images.unsplash.com/photo-1594122230689-45899d9e6f69?auto=format&fit=crop&q=80&w=800'">` : ''}
      </div>
      <div class="card-content">
        <div class="card-header-info">
          ${bookmark.category ? `<span class="card-category">${bookmark.category}</span>` : '<span></span>'}
        </div>
        <div class="card-title">${bookmark.title}</div>
        <div class="card-url">${bookmark.url}</div>
        ${bookmark.notes ? `<div class="card-notes">${bookmark.notes}</div>` : ''}
      </div>
      <a href="${bookmark.url}" target="_blank" style="position: absolute; inset: 0; z-index: 1;"></a>
      <div class="action-btns">
        <button class="icon-btn copy-btn" data-url="${bookmark.url}" title="Copy Link">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
        </button>
        <button class="icon-btn delete" data-id="${bookmark.id}" title="Delete Bookmark">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
        </button>
      </div>
    `;
    
    card.innerHTML = content;
    
    // Action buttons logic
    const deleteBtn = card.querySelector('.delete');
    deleteBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      deleteBookmark(bookmark.id);
    });

    const copyBtn = card.querySelector('.copy-btn');
    copyBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      copyToClipboard(bookmark.url);
    });

    linksGrid.appendChild(card);
  });
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    const feedback = document.getElementById('copyFeedback');
    feedback.classList.add('show');
    setTimeout(() => {
      feedback.classList.remove('show');
    }, 2000);
  }).catch(err => {
    console.error('Failed to copy: ', err);
  });
}

function deleteBookmark(id) {
  bookmarks = bookmarks.filter(b => b.id !== id);
  saveBookmarks();
  renderBookmarks();
}
