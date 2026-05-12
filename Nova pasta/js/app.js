const API_KEY = '1abe46afd96ba619415448b26789c86d';
const BASE_URL = 'https://api.themoviedb.org/3';
const IMG_BASE = 'https://image.tmdb.org/t/p/';
const LANG = 'pt-BR';

// ==================== STATE ====================
let myList = [];
let currentUser = null;

let allMovies = [];
let allSeries = [];
let heroMovies = [];
let currentHeroIndex = 0;
let heroInterval = null;
let currentModalMovie = null;
let currentVideoKey = '';

// ==================== UTILS ====================
function safeSetText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text || '';
}

function safeSetHTML(id, html) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html || '';
}

function safeSetSrc(id, src) {
    const el = document.getElementById(id);
    if (el) el.src = src || '';
}

function safeSetOnClick(id, fn) {
    const el = document.getElementById(id);
    if (el) el.onclick = fn;
}

// ==================== API FUNCTIONS ====================
async function fetchTMDB(endpoint, params = '') {
    try {
        const url = `${BASE_URL}/${endpoint}?api_key=${API_KEY}&language=${LANG}&${params}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('API Error: ' + res.status);
        return await res.json();
    } catch (e) {
        console.error('TMDB Error:', e);
        // Show CORS warning if opening from file://
        if (location.protocol === 'file:') {
            document.getElementById('cors-warning')?.classList.remove('hidden');
        }
        return null;
    }
}



// ==================== INIT ====================
window.addEventListener('load', async () => {
    setTimeout(async () => {
        await syncUserFromServer();
        if (currentUser) {
            safeSetText('loading-text', 'Buscando filmes do TMDB...');
            await loadAllData();
            await showApp();
        } else {
            document.getElementById('loading-screen')?.classList.add('fade');
            setTimeout(() => {
                const ls = document.getElementById('loading-screen');
                if (ls) ls.style.display = 'none';
            }, 500);
            showPage('login');
        }
    }, 1000);
});


async function loadAllData() {
    safeSetText('loading-text', 'Carregando filmes populares...');
    
    try {
        const [popular, trending, topRated, nowPlaying, upcoming, tvPopular, tvAiring] = await Promise.all([
            fetchTMDB('movie/popular'),
            fetchTMDB('trending/all/week'),
            fetchTMDB('movie/top_rated'),
            fetchTMDB('movie/now_playing'),
            fetchTMDB('movie/upcoming'),
            fetchTMDB('tv/popular'),
            fetchTMDB('tv/airing_today')
        ]);

        allMovies = [];
        allSeries = [];

        if (popular?.results) {
            popular.results.forEach(m => {
                m.media_type = 'movie';
                m.title = m.title || m.name;
                if (m.poster_path) allMovies.push(m);
            });
        }
        if (trending?.results) {
            trending.results.forEach(m => {
                if (m.poster_path && !allMovies.find(x => x.id === m.id)) {
                    m.title = m.title || m.name;
                    if (m.media_type === 'tv') { m.media_type = 'tv'; allSeries.push(m); }
                    else if (m.poster_path) allMovies.push(m);
                }
            });
        }
        if (topRated?.results) {
            topRated.results.forEach(m => {
                m.media_type = 'movie';
                m.title = m.title || m.name;
                if (m.poster_path && !allMovies.find(x => x.id === m.id)) allMovies.push(m);
            });
        }
        if (nowPlaying?.results) {
            nowPlaying.results.forEach(m => {
                m.media_type = 'movie';
                m.title = m.title || m.name;
                if (m.poster_path && !allMovies.find(x => x.id === m.id)) allMovies.push(m);
            });
        }
        if (upcoming?.results) {
            upcoming.results.forEach(m => {
                m.media_type = 'movie';
                m.title = m.title || m.name;
                if (m.poster_path && !allMovies.find(x => x.id === m.id)) allMovies.push(m);
            });
        }
        if (tvPopular?.results) {
            tvPopular.results.forEach(m => {
                m.media_type = 'tv';
                m.title = m.name || m.title;
                if (m.poster_path && !allSeries.find(x => x.id === m.id)) allSeries.push(m);
            });
        }
        if (tvAiring?.results) {
            tvAiring.results.forEach(m => {
                m.media_type = 'tv';
                m.title = m.name || m.title;
                if (m.poster_path && !allSeries.find(x => x.id === m.id)) allSeries.push(m);
            });
        }

        heroMovies = allMovies.slice(0, 5);
        
        document.getElementById('loading-screen')?.classList.add('fade');
        setTimeout(() => {
            const ls = document.getElementById('loading-screen');
            if (ls) ls.style.display = 'none';
        }, 500);
        
    } catch (e) {
        console.error('Load error:', e);
        showToast('Erro ao carregar dados. Verifique sua conexão ou use um servidor local.', 'error');
        document.getElementById('loading-screen')?.classList.add('fade');
        setTimeout(() => {
            const ls = document.getElementById('loading-screen');
            if (ls) ls.style.display = 'none';
        }, 500);
    }
}

// ==================== PAGE NAVIGATION ====================
function showPage(page) {
    document.querySelectorAll('.page').forEach(p => { p.classList.remove('active'); p.style.opacity = '0'; });
    const target = document.getElementById('page-' + page);
    if (target) { target.classList.add('active'); setTimeout(() => target.style.opacity = '1', 50); }
    
    if (['home','series','movies','new','list','settings'].includes(page)) {
        const nav = document.getElementById('app-nav');
        const mobNav = document.getElementById('mobile-nav-bar');
        if (nav) nav.classList.remove('hidden');
        if (mobNav) mobNav.classList.remove('hidden');
        window.addEventListener('scroll', handleNavScroll);
    } else {
        const nav = document.getElementById('app-nav');
        const mobNav = document.getElementById('mobile-nav-bar');
        if (nav) nav.classList.add('hidden');
        if (mobNav) mobNav.classList.add('hidden');
        window.removeEventListener('scroll', handleNavScroll);
    }
    window.scrollTo(0, 0);
}

function navigateTo(page) {
    showPage(page);
    document.querySelectorAll('.nav-link').forEach(l => { l.classList.remove('active'); if (l.dataset.page === page) l.classList.add('active'); });
    document.querySelectorAll('.mobile-nav-item').forEach(l => { l.classList.remove('active'); if (l.dataset.page === page) l.classList.add('active'); });
    closeDropdowns();
    
    if (page === 'home') renderHome();
    if (page === 'series') renderSeries();
    if (page === 'movies') renderMovies();
    if (page === 'new') renderTrending();
    if (page === 'list') renderList();
}

async function syncMyList() {
    const token = localStorage.getItem('movdimma_token');
    if (!token) { myList = []; return; }
    try {
        const data = await apiFetch('/api/list', 'GET', null, token);
        myList = (data.items || []).map(it => Number(it.media_id));
    } catch {
        myList = [];
    }
}

async function showApp() {
    if (!currentUser) {
        await syncUserFromServer();
    }
    if (currentUser) {
        // Avatar: 1º caractere do nome (ignorando espaços à esquerda)
        const seed = (currentUser.name || '').trim().charAt(0).toUpperCase() || 'U';
        const avatarUrl = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(seed)}`;

        safeSetText('nav-username', currentUser.name);
        safeSetText('settings-name', currentUser.name);
        safeSetText('settings-email', currentUser.email);

        // Atualiza avatares
        safeSetSrc('nav-avatar', avatarUrl);
        safeSetSrc('header-avatar-img', avatarUrl);
        safeSetSrc('settings-avatar', avatarUrl);
    }
    await syncMyList();
    navigateTo('home');
}


// ==================== AUTH (Flask + SQLite) ====================
async function apiFetch(path, method = 'GET', body = null, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;

    const res = await fetch('http://127.0.0.1:5000' + path, {
        method,
        headers,
        body: body ? JSON.stringify(body) : null
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const msg = data?.error || ('Erro ' + res.status);
        throw new Error(msg);
    }
    return data;
}

async function syncUserFromServer() {
    const token = localStorage.getItem('movdimma_token');
    if (!token) return null;
    try {
        const me = await apiFetch('/api/me', 'GET', null, token);
        currentUser = me.user;
        return currentUser;
    } catch (e) {
        localStorage.removeItem('movdimma_token');
        currentUser = null;
        return null;
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email')?.value;
    const password = document.getElementById('login-password')?.value;
    if (!email || !password) { showToast('Preencha todos os campos', 'error'); return; }

    try {
        const data = await apiFetch('/api/login', 'POST', { email, password });
        localStorage.setItem('movdimma_token', data.token);
        currentUser = data.user;
        showToast('Bem-vindo! 🎬', 'success');

        await syncMyList();
        await loadAllData();
        showApp();
    } catch (err) {
        showToast(err.message || 'Erro ao entrar', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name')?.value;
    const email = document.getElementById('reg-email')?.value;
    const password = document.getElementById('reg-password')?.value;
    const confirm = document.getElementById('reg-confirm')?.value;

    const cleanedName = (name || '').trim();
    const cleanedEmail = (email || '').trim();

    // Validações de obrigatoriedade
    if (!cleanedName) { showToast('Informe seu nome', 'error'); return; }
    if (cleanedName.length < 2) { showToast('Seu nome deve ter pelo menos 2 caracteres', 'error'); return; }

    if (!cleanedEmail) { showToast('Informe seu email', 'error'); return; }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanedEmail)) { showToast('Email inválido', 'error'); return; }

    if (!password) { showToast('Informe sua senha', 'error'); return; }
    if (password.length < 8) { showToast('Senha deve ter pelo menos 8 caracteres', 'error'); return; }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) { showToast('Senha deve conter ao menos 1 letra e 1 número', 'error'); return; }

    if (!confirm) { showToast('Confirme sua senha', 'error'); return; }
    if (password !== confirm) { showToast('Senhas não coincidem', 'error'); return; }

    try {
        const data = await apiFetch('/api/register', 'POST', { name: cleanedName, email: cleanedEmail, password });
        localStorage.setItem('movdimma_token', '');
        showToast('Conta criada!  🎉', 'success');
        // login automático
        const loginData = await apiFetch('/api/login', 'POST', { email: cleanedEmail, password });
        localStorage.setItem('movdimma_token', loginData.token);
        currentUser = loginData.user;

        await syncMyList();
        await loadAllData();
        showApp();
    } catch (err) {
        showToast(err.message || 'Erro ao criar conta', 'error');
    }
}



function handleForgot(e) {
    e.preventDefault();
    const email = document.getElementById('forgot-email')?.value;
    if (!email) { showToast('Insira seu email', 'error'); return; }
    showToast('Link enviado para ' + email + ' 📧', 'success');
    setTimeout(() => showPage('login'), 2000);
}

async function handleLogout() {
    currentUser = null;
    localStorage.removeItem('movdimma_token');
    showToast('Você saiu', 'info');
    showPage('login');
}


// ==================== RENDER HOME ====================
function renderHome() {
    if (heroMovies.length > 0) {
        currentHeroIndex = 0;
        updateHero();
        if (heroInterval) clearInterval(heroInterval);
        heroInterval = setInterval(() => {
            currentHeroIndex = (currentHeroIndex + 1) % heroMovies.length;
            updateHero();
        }, 8000);
    }
    
    const container = document.getElementById('rows-container');
    if (!container) return;
    container.innerHTML = '';
    
    const rowConfigs = [
        { title: '🔥 Em Alta Esta Semana', items: allMovies.slice(0, 20), type: 'movie' },
        { title: 'Filmes Populares', items: shuffleArray([...allMovies]).slice(0, 20), type: 'movie' },
        { title: 'Melhor Avaliados', items: [...allMovies].sort((a,b) => (b.vote_average||0) - (a.vote_average||0)).slice(0, 20), type: 'movie' },
        { title: 'Séries Populares', items: allSeries.slice(0, 20), type: 'tv' },
        { title: 'Lançamentos', items: allMovies.filter(m => m.release_date && m.release_date > '2024-01-01').slice(0, 20), type: 'movie' },
        { title: 'Filmes de Ação', items: allMovies.filter(m => m.genre_ids && (m.genre_ids.includes(28) || m.genre_ids.includes(53))).slice(0, 20), type: 'movie' },
        { title: 'Comédia', items: allMovies.filter(m => m.genre_ids && m.genre_ids.includes(35)).slice(0, 20), type: 'movie' },
        { title: 'Drama', items: allMovies.filter(m => m.genre_ids && m.genre_ids.includes(18)).slice(0, 20), type: 'movie' },
        { title: 'Terror', items: allMovies.filter(m => m.genre_ids && m.genre_ids.includes(27)).slice(0, 20), type: 'movie' },
        { title: 'Ficção Científica', items: allMovies.filter(m => m.genre_ids && m.genre_ids.includes(878)).slice(0, 20), type: 'movie' },
    ];
    
    rowConfigs.forEach((cfg, i) => {
        if (cfg.items.length === 0) return;
        const rowId = 'row-' + i;
        const row = document.createElement('div');
        row.className = 'row';
        row.innerHTML = `
            <div class="row-header">
                <h3 class="row-title">${cfg.title}</h3>
                <div class="row-arrows">
                    <div class="row-arrow" onclick="slideRow('${rowId}',-1)"><i class="fas fa-chevron-left"></i></div>
                    <div class="row-arrow" onclick="slideRow('${rowId}',1)"><i class="fas fa-chevron-right"></i></div>
                </div>
            </div>
            <div class="row-container">
                <div id="${rowId}" class="row-slider">
                    ${cfg.items.map(m => createCard(m)).join('')}
                </div>
            </div>`;
        container.appendChild(row);
    });
}

function renderSeries() {
    const container = document.getElementById('series-rows');
    if (!container) return;
    container.innerHTML = '';
    const configs = [
        { title: 'Séries Populares', items: allSeries.slice(0, 20) },
        { title: 'Em Exibição', items: allSeries.filter(s => s.first_air_date && s.first_air_date > '2024-01-01').slice(0, 20) },
        { title: 'Top Séries', items: [...allSeries].sort((a,b) => (b.vote_average||0) - (a.vote_average||0)).slice(0, 20) },
    ];
    configs.forEach((cfg, i) => {
        if (cfg.items.length === 0) return;
        const rowId = 'series-row-' + i;
        const row = document.createElement('div');
        row.className = 'row';
        row.innerHTML = `
            <div class="row-header">
                <h3 class="row-title">${cfg.title}</h3>
                <div class="row-arrows">
                    <div class="row-arrow" onclick="slideRow('${rowId}',-1)"><i class="fas fa-chevron-left"></i></div>
                    <div class="row-arrow" onclick="slideRow('${rowId}',1)"><i class="fas fa-chevron-right"></i></div>
                </div>
            </div>
            <div class="row-container"><div id="${rowId}" class="row-slider">${cfg.items.map(m => createCard(m)).join('')}</div></div>`;
        container.appendChild(row);
    });
}

function renderMovies() {
    const container = document.getElementById('movies-rows');
    if (!container) return;
    container.innerHTML = '';
    const configs = [
        { title: 'Filmes Populares', items: allMovies.slice(0, 20) },
        { title: 'Melhor Avaliados', items: [...allMovies].sort((a,b) => (b.vote_average||0) - (a.vote_average||0)).slice(0, 20) },
        { title: 'Em Cartaz', items: allMovies.filter(m => m.release_date && m.release_date > '2024-01-01').slice(0, 20) },
    ];
    configs.forEach((cfg, i) => {
        if (cfg.items.length === 0) return;
        const rowId = 'movies-row-' + i;
        const row = document.createElement('div');
        row.className = 'row';
        row.innerHTML = `
            <div class="row-header">
                <h3 class="row-title">${cfg.title}</h3>
                <div class="row-arrows">
                    <div class="row-arrow" onclick="slideRow('${rowId}',-1)"><i class="fas fa-chevron-left"></i></div>
                    <div class="row-arrow" onclick="slideRow('${rowId}',1)"><i class="fas fa-chevron-right"></i></div>
                </div>
            </div>
            <div class="row-container"><div id="${rowId}" class="row-slider">${cfg.items.map(m => createCard(m)).join('')}</div></div>`;
        container.appendChild(row);
    });
}

function renderTrending() {
    const container = document.getElementById('trending-rows');
    if (!container) return;
    container.innerHTML = '';
    const configs = [
        { title: '🔥 Top 10 Hoje', items: allMovies.slice(0, 10), wide: true },
        { title: 'Tendências da Semana', items: shuffleArray([...allMovies]).slice(0, 20) },
        { title: 'Lançamentos', items: allMovies.filter(m => m.release_date && m.release_date > '2024-06-01').slice(0, 20) },
    ];
    configs.forEach((cfg, i) => {
        if (cfg.items.length === 0) return;
        const rowId = 'trend-row-' + i;
        const row = document.createElement('div');
        row.className = 'row';
        row.innerHTML = `
            <div class="row-header">
                <h3 class="row-title">${cfg.title}</h3>
                <div class="row-arrows">
                    <div class="row-arrow" onclick="slideRow('${rowId}',-1)"><i class="fas fa-chevron-left"></i></div>
                    <div class="row-arrow" onclick="slideRow('${rowId}',1)"><i class="fas fa-chevron-right"></i></div>
                </div>
            </div>
            <div class="row-container"><div id="${rowId}" class="row-slider">${cfg.items.map(m => cfg.wide ? createWideCard(m) : createCard(m)).join('')}</div></div>`;
        container.appendChild(row);
    });
}

function renderList() {
    const container = document.getElementById('list-content');
    if (!container) return;
    if (myList.length === 0) {
        container.innerHTML = '<div class="text-center py-20"><i class="fas fa-bookmark text-5xl text-gray-600 mb-4"></i><p class="text-gray-400 text-lg">Sua lista está vazia</p><p class="text-gray-600 text-sm mt-2">Adicione filmes para assistir depois</p></div>';
        return;
    }
    const items = myList.map(id => allMovies.find(m => m.id === id) || allSeries.find(s => s.id === id)).filter(Boolean);
    const rowId = 'list-row';
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `
        <div class="row-header"><h3 class="row-title">Minha Lista (${items.length} itens)</h3></div>
        <div class="row-container"><div id="${rowId}" class="row-slider">${items.map(m => createCard(m)).join('')}</div></div>`;
    container.innerHTML = '';
    container.appendChild(row);
}

// ==================== CARD GENERATION ====================
function createCard(movie) {
    const inList = myList.includes(movie.id);
    const year = (movie.release_date || movie.first_air_date || '').split('-')[0] || '';
    const rating = movie.vote_average ? (movie.vote_average * 10).toFixed(0) + '%' : '';
    const title = (movie.title || movie.name || 'Sem título').replace(/'/g, "\\'");
    const mediaType = movie.media_type || 'movie';
    const poster = movie.poster_path ? IMG_BASE + 'w500' + movie.poster_path : '';

    return `<div class="card" onclick="openModal(${movie.id}, '${mediaType}')">
        <img src="${poster}" class="card-img" alt="${title}" loading="lazy" onerror="this.src='image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 300 170%22><rect fill=%22%23111%22 width=%22300%22 height=%22170%22/><text fill=%22%23555%22 x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 font-size=%2214%22>Sem imagem</text></svg>'">
        <div class="card-info">
            <p class="card-title">${title}</p>
            <div class="card-meta">
                ${rating ? `<span style="color:#46d369">${rating}</span>` : ''}
                ${year ? `<span>${year}</span>` : ''}
            </div>
        <div class="card-actions">
                <div class="card-action ${inList?'border-[#E50914] text-[#E50914]':''}" onclick="event.stopPropagation();toggleList(${movie.id},this)" title="Minha Lista"><i class="fas ${inList?'fa-check':'fa-plus'}"></i></div>
                <div class="card-action" onclick="event.stopPropagation();showToast('👍 Curtiu ${title}','success')" title="Curtir"><i class="fas fa-thumbs-up"></i></div>
            </div>

        </div>
    </div>`;
}


function createWideCard(movie) {
    const inList = myList.includes(movie.id);
    const year = (movie.release_date || movie.first_air_date || '').split('-')[0] || '';
    const rating = movie.vote_average ? (movie.vote_average * 10).toFixed(0) + '%' : '';
    const title = (movie.title || movie.name || 'Sem título').replace(/'/g, "\\'");
    const mediaType = movie.media_type || 'movie';
    const poster = movie.poster_path ? IMG_BASE + 'w780' + movie.poster_path : '';
    
    return `<div class="card-wide" onclick="openModal(${movie.id}, '${mediaType}')">
        <img src="${poster}" class="card-wide-img" alt="${title}" loading="lazy" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 350 200%22><rect fill=%22%23111%22 width=%22350%22 height=%22200%22/><text fill=%22%23555%22 x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 font-size=%2214%22>Sem imagem</text></svg>'">
        <div class="card-wide-overlay">
            <p class="card-wide-title">${title}</p>
            <p class="card-wide-meta"><span style="color:#46d369">${rating}</span> • ${year}</p>
            <div class="flex gap-2 mt-2">
                <div class="card-action play" onclick="event.stopPropagation();openModal(${movie.id}, '${mediaType}')" title="Ver Detalhes"><i class="fas fa-info-circle"></i></div>
                <div class="card-action ${inList?'border-[#E50914]':''}" onclick="event.stopPropagation();toggleList(${movie.id},this)"><i class="fas ${inList?'fa-check':'fa-plus'}"></i></div>
            </div>
        </div>
    </div>`;
}


// ==================== HERO ====================
function updateHero() {
    if (heroMovies.length === 0) return;
    const movie = heroMovies[currentHeroIndex];
    const year = (movie.release_date || '').split('-')[0] || '';
    
    safeSetSrc('hero-img', movie.backdrop_path ? IMG_BASE + 'original' + movie.backdrop_path : '');
    safeSetText('hero-title', movie.title || 'Sem título');
    safeSetText('hero-desc', movie.overview || 'Sem descrição disponível.');
    
    const genreNames = {28:'Ação',12:'Aventura',16:'Animação',35:'Comédia',80:'Crime',99:'Documentário',18:'Drama',10751:'Família',14:'Fantasia',36:'Histórico',27:'Terror',10402:'Música',9648:'Mistério',10749:'Romance',878:'Ficção Científica',53:'Suspense',10752:'Guerra',37:'Western'};
    safeSetHTML('hero-tags', (movie.genre_ids||[]).slice(0,3).map(g => `<span class="px-3 py-1 bg-white/10 border border-white/20 rounded text-xs font-medium text-gray-300">${genreNames[g]||''}</span>`).join(''));
    
    safeSetOnClick('hero-play-btn', () => openModal(movie.id, movie.media_type || 'movie'));
    safeSetOnClick('hero-info-btn', () => openModal(movie.id, movie.media_type || 'movie'));
}


// ==================== MODAL ====================
async function openModal(movieId, mediaType) {
    mediaType = mediaType || 'movie';
    const endpoint = mediaType === 'tv' ? `tv/${movieId}` : `movie/${movieId}`;
    
    try {
        const data = await fetchTMDB(endpoint, '');
        if (!data) { showToast('Erro ao carregar detalhes', 'error'); return; }
        
        currentModalMovie = { ...data, media_type: mediaType };
        
        safeSetSrc('modal-img', data.backdrop_path ? IMG_BASE + 'original' + data.backdrop_path : '');
        safeSetText('modal-title', data.title || data.name || 'Sem título');
        safeSetText('modal-desc', data.overview || 'Sem descrição.');
        safeSetText('modal-year', (data.release_date || data.first_air_date || '').split('-')[0] || '');
        safeSetText('modal-duration', data.runtime ? data.runtime + 'min' : (data.episode_run_time ? data.episode_run_time[0] + 'min/ep' : ''));
        safeSetText('modal-rating', data.vote_average ? (data.vote_average * 10).toFixed(0) + '% relevante' : '');
        safeSetText('modal-cast', 'Carregando elenco...');
        safeSetText('modal-director', 'Carregando...');
        
        // Genres
        safeSetHTML('modal-genres', (data.genres || []).map(g => `<span class="genre-chip">${g.name}</span>`).join(''));
        
        // Fetch credits
        const credits = await fetchTMDB(`${endpoint}/credits`);
        if (credits) {
            const cast = credits.cast ? credits.cast.slice(0, 5).map(c => c.name).join(', ') : 'N/A';
            const crew = credits.crew ? credits.crew.find(c => c.job === 'Director') : null;
            safeSetText('modal-cast', cast || 'N/A');
            safeSetText('modal-director', crew ? crew.name : 'N/A');
        }
        
        // List button
        const inList = myList.includes(movieId);
        const listBtn = document.getElementById('modal-list-btn');
        if (listBtn) listBtn.innerHTML = `<i class="fas ${inList ? 'fa-check' : 'fa-plus'}"></i>`;
        
        document.getElementById('modal-overlay')?.classList.add('active');
        document.body.style.overflow = 'hidden';
        
    } catch (e) {
        console.error('Modal error:', e);
        showToast('Erro ao carregar detalhes do filme', 'error');
    }
}

function closeModal(e) { if (e && e.target === e.currentTarget) closeModalForce(); }
function closeModalForce() { 
    document.getElementById('modal-overlay')?.classList.remove('active'); 
    document.body.style.overflow = ''; 
}

// ==================== VIDEO PLAYER (REMOVIDO) ====================

// ==================== ROW SLIDER ====================

function slideRow(sliderId, dir) {
    const slider = document.getElementById(sliderId);
    if (!slider) return;
    slider.scrollBy({ left: dir * 800, behavior: 'smooth' });
}

// ==================== SEARCH ====================
function toggleSearch() {
    const overlay = document.getElementById('search-overlay');
    if (!overlay) return;
    overlay.classList.toggle('active');
    if (overlay.classList.contains('active')) {
        const input = document.getElementById('search-input-main');
        if (input) input.focus();
    } else {
        const input = document.getElementById('search-input-main');
        if (input) input.value = '';
    }
}

async function handleMainSearch(query) {
    const container = document.getElementById('search-results-main');
    if (!container) return;
    
    if (!query.trim() || query.length < 2) {
        container.innerHTML = '<p class="text-gray-500 col-span-full text-center py-20">Digite para buscar...</p>';
        return;
    }
    container.innerHTML = '<div class="col-span-full flex justify-center py-20"><div class="loading-spinner"></div></div>';
    
    try {
        const data = await fetchTMDB('search/multi', 'query=' + encodeURIComponent(query));
        if (!data || !data.results) {
            container.innerHTML = '<p class="text-gray-500 col-span-full text-center py-20">Nenhum resultado</p>';
            return;
        }
        
        const results = data.results.filter(r => (r.media_type === 'movie' || r.media_type === 'tv') && r.poster_path).slice(0, 12);
        
        if (results.length === 0) {
            container.innerHTML = '<p class="text-gray-500 col-span-full text-center py-20">Nenhum resultado encontrado</p>';
            return;
        }
        
        container.innerHTML = results.map(m => {
            const year = (m.release_date || m.first_air_date || '').split('-')[0] || '';
            const title = m.title || m.name || 'Sem título';
            const poster = m.poster_path ? IMG_BASE + 'w500' + m.poster_path : '';
            return `<div class="cursor-pointer rounded overflow-hidden hover:scale-105 transition-transform" onclick="toggleSearch();openModal(${m.id},'${m.media_type}')">
                <img src="${poster}" class="w-full h-36 object-cover" alt="${title}" loading="lazy">
                <div class="p-2 bg-[#181818]">
                    <p class="text-sm font-semibold truncate">${title}</p>
                    <p class="text-xs text-gray-400">${year} • ${m.media_type === 'tv' ? 'Série' : 'Filme'}</p>
                </div>
            </div>`;
        }).join('');
    } catch (e) {
        console.error('Search error:', e);
        container.innerHTML = '<p class="text-gray-500 col-span-full text-center py-20">Erro na busca</p>';
    }
}

// ==================== LIST ====================
async function toggleList(movieId, btn) {
    if (!currentUser) { showToast('Faça login para usar a lista', 'error'); return; }

    // Descobre media_type do id para gravar igual ao backend
    const foundMovie = allMovies.find(m => m.id === movieId);
    const foundSeries = allSeries.find(s => s.id === movieId);
    const mediaType = foundSeries ? 'tv' : 'movie';

    const token = localStorage.getItem('movdimma_token');

    try {
        await apiFetch('/api/list/toggle', 'POST', { media_type: mediaType, media_id: movieId }, token);
        await syncMyList();

        const inList = myList.includes(movieId);
        showToast(inList ? 'Adicionado à lista' : 'Removido da lista', inList ? 'success' : 'info');

        if (btn) {
            btn.innerHTML = `<i class="fas ${inList ? 'fa-check' : 'fa-plus'}"></i>`;
            if (inList) btn.classList.add('border-[#E50914]', 'text-[#E50914]');
            else btn.classList.remove('border-[#E50914]', 'text-[#E50914]');
        }
    } catch (err) {
        showToast(err.message || 'Erro ao atualizar lista', 'error');
    }
}


async function toggleListFromModal() {
    if (!currentModalMovie) return;
    await toggleList(currentModalMovie.id);
}


// ==================== UI HELPERS ====================
function toggleProfileMenu() {
    const dropdown = document.getElementById('profile-dropdown');
    if (!dropdown) return;

    // garante que o menu de notificações não fique aberto junto
    closeDropdowns();

    dropdown.classList.toggle('hidden');
}

// Mantém compatibilidade caso ainda exista alguma chamada antiga
function toggleHeaderMenu() {
    toggleProfileMenu();
}


function toggleNotificationsMenu() {
    const dropdown = document.getElementById('notifications-dropdown');
    if (!dropdown) return;

    // garante que o menu do perfil não fique aberto junto
    closeDropdowns();

    dropdown.classList.toggle('hidden');
    // se estiver abrindo, renderiza itens (mock por enquanto)
    if (!dropdown.classList.contains('hidden')) {
        renderNotifications();
    }
}

function renderNotifications() {
    const itemsEl = document.getElementById('notifications-items');
    const countEl = document.getElementById('notifications-count');
    if (!itemsEl) return;

    // Mock estático (sem backend de notificações ainda)
    const notifications = [
        { title: 'Novo conteúdo disponível', desc: 'Confira as últimas adições na plataforma.' },
        { title: 'Atualização da lista', desc: 'Seu conteúdo favorito teve novidades.' }
    ];

    itemsEl.innerHTML = notifications.map(n => `
        <div class="py-2 border-b border-[#222] last:border-b-0">
            <p class="text-sm text-white font-semibold">${n.title}</p>
            <p class="text-xs text-gray-400 mt-1">${n.desc}</p>
        </div>
    `).join('');

    if (countEl) countEl.textContent = String(notifications.length);
}

function markNotificationsRead() {
    const itemsEl = document.getElementById('notifications-items');
    const countEl = document.getElementById('notifications-count');
    if (itemsEl) itemsEl.innerHTML = `<p class="text-sm text-gray-300">Tudo certo — sem notificações novas.</p>`;
    if (countEl) countEl.textContent = '0';
}

function closeDropdowns() { 
    const dropdown = document.getElementById('profile-dropdown');
    if (dropdown) dropdown.classList.add('hidden');
}

function handleNavScroll() { 
    const nav = document.getElementById('app-nav');
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 50); 
}

function showToast(msg, type) {
    type = type || 'info';
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', info: 'fa-info-circle' };
    toast.innerHTML = `<i class="fas ${icons[type]||icons.info}"></i><span>${msg}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function shuffleArray(arr) {
    const newArr = [...arr];
    for (let i = newArr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
    }
    return newArr;
}

// Keyboard
function closePlayer(){}

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        closeModalForce();
        closePlayer();
        const s = document.getElementById('search-overlay');
        if (s && s.classList.contains('active')) toggleSearch();
    }
});

document.addEventListener('click', e => {
    // Fecha menu do perfil
    const dropdown = document.getElementById('profile-dropdown');
    const btn = e.target.closest('.profile-btn');
    if (dropdown && !btn && !e.target.closest('#profile-dropdown')) {
        dropdown.classList.add('hidden');
    }

    // Fecha menu de notificações
    const notifDropdown = document.getElementById('notifications-dropdown');
    const notifWrapper = e.target.closest('#notifications-wrapper');
    if (notifDropdown && !notifWrapper && !e.target.closest('#notifications-dropdown')) {
        notifDropdown.classList.add('hidden');
    }
});

// Check for file:// protocol on load
window.addEventListener('load', () => {
    if (location.protocol === 'file:' && currentUser) {
        setTimeout(() => {
            document.getElementById('cors-warning')?.classList.remove('hidden');
        }, 2000);
    }
});