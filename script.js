const searchForm = document.getElementById("searchForm");
const inputSearch = document.querySelector(".input-search");
const resultsContainer = document.getElementById("filmsList");
const pageTitle = document.getElementById("pageTitle");
const pageSubtitle = document.getElementById("pageSubtitle");
const paginationContainer = document.getElementById("pagination");

const genresContainer = document.getElementById("genresCont");
const PAGE_SIZE = 20;
let currentPage = 1;
let currentShows = [];

const genres = [
    { name: "Драма", query: "Drama" },
    { name: "Комедия", query: "Comedy" },
    { name: "Триллер", query: "Thriller" },
    { name: "Фантастика", query: "Science-Fiction" },
    { name: "Ужасы", query: "Horror" },
    { name: "Мелодрама", query: "Romance" },
    { name: "Документальный", query: "Documentary" },
    { name: "Приключения", query: "Adventure" },
]

// Render genre buttons
genres.forEach((genre) => {
    const button = document.createElement("button");
    button.className = "genre-button";
    button.textContent = genre.name;
    button.addEventListener("click", () => {
        loadShowsByGenre(genre.query);
    });
    genresContainer.appendChild(button);
});

if (searchForm && inputSearch && resultsContainer) {
    const initialQuery = new URLSearchParams(window.location.search).get("q")?.trim();

    if (initialQuery) {
        inputSearch.value = initialQuery;
        searchShows(initialQuery);
    } else {
        loadRandomShows();
    }

    searchForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const query = inputSearch.value.trim();

        if (!query) {
            const url = new URL(window.location.href);
            url.searchParams.delete("q");
            window.history.replaceState({}, "", url);
            pageTitle.textContent = "Подборка для вас";
            pageSubtitle.textContent = "Случайные программы из каталога TVMaze";
            loadRandomShows();
            return;
        }

        const url = new URL(window.location.href);
        url.searchParams.set("q", query);
        window.history.replaceState({}, "", url);
        searchShows(query);
    });
}

async function fetchJson(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Ошибка HTTP: ${response.status}`);
    }
    return response.json();
}

function setStatus(message) {
    resultsContainer.replaceChildren();
    if (paginationContainer) paginationContainer.replaceChildren();
    const status = document.createElement("p");
    status.className = "status";
    status.textContent = message;
    resultsContainer.appendChild(status);
}

async function searchShows(title) {
    setStatus("Загрузка...");
    pageTitle.textContent = `Результаты поиска: ${title}`;
    pageSubtitle.textContent = "Найденные программы в каталоге TVMaze";

    try {
        const matches = await fetchJson(
            `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(title)}`
        );

        if (matches.length === 0) {
            setStatus("Ничего не найдено.");
            return;
        }

        renderShows(matches.map((match) => match.show));
    } catch (error) {
        setStatus(error.message);
    }
}

let activeGenre = "";

async function loadShowsByGenre(genre) {
    setStatus("Загрузка...");
    activeGenre = genre;

    try {
        const pages = [0, 1, 2, 3, 4];

        const responses = await Promise.all(
            pages.map((page) =>
                fetch(`https://api.tvmaze.com/shows?page=${page}`)
                    .then((response) => {
                        if (!response.ok) return [];
                        return response.json();
                    })
            )
        );

        const shows = responses
            .flat()
            .filter((show) =>
                show.genres?.some(
                    (item) => item.toLowerCase() === genre.toLowerCase()
                )
            );

        if (shows.length === 0) {
            setStatus("Сериалов этого жанра не найдено.");
            return;
        }

        pageTitle.textContent = `Жанр: ${genre}`;
        pageSubtitle.textContent = "Результат фильтрации каталога TVMaze";
        renderShows(shows);
    } catch (error) {
        setStatus(error.message);
    }
}

async function loadRandomShows() {
    setStatus("Загрузка...");

    try {
        const randomPage = Math.floor(Math.random() * 100);
        let shows = [];

        try {
            const schedule = await fetchJson(
                `https://api.tvmaze.com/schedule?country=US&date=${new Date().toISOString().slice(0, 10)}`
            );
            shows = getUniqueShows(schedule.map((episode) => episode.show));
        } catch {
            // Catalog fallback below.
        }

        if (shows.length < 20) {
            try {
                const catalog = await fetchJson(
                    `https://api.tvmaze.com/shows?page=${randomPage}`
                );
                shows = getUniqueShows([...shows, ...catalog]);
            } catch {
                // Keep schedule results if catalog is unavailable.
            }
        }

        if (shows.length === 0) {
            setStatus("Не удалось загрузить подборку.");
            return;
        }

        shuffle(shows);
        renderShows(shows);
    } catch (error) {
        setStatus(error.message);
    }
}

function getUniqueShows(shows) {
    const unique = new Map();
    for (const show of shows) {
        if (show?.id) unique.set(show.id, show);
    }
    return [...unique.values()];
}

function shuffle(items) {
    for (let index = items.length - 1; index > 0; index--) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [items[index], items[randomIndex]] = [items[randomIndex], items[index]];
    }
}

function plainText(html) {
    if (!html) return "";
    const element = document.createElement("div");
    element.innerHTML = html;
    return element.textContent?.trim() || "";
}

function shorten(text, limit) {
    if (!text) return "";
    return text.length > limit ? `${text.slice(0, limit).trim()}...` : text;
}

function renderShows(shows) {
    currentShows = shows;
    currentPage = 1;
    renderCurrentPage();
}

function renderCurrentPage() {
    resultsContainer.replaceChildren();
    if (paginationContainer) paginationContainer.replaceChildren();

    const totalPages = Math.max(1, Math.ceil(currentShows.length / PAGE_SIZE));
    currentPage = Math.min(currentPage, totalPages);
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageShows = currentShows.slice(start, start + PAGE_SIZE);

    for (const show of pageShows) {
        const link = document.createElement("a");
        link.className = "show-link";
        link.href = `post.html?id=${encodeURIComponent(show.id)}`;

        const card = document.createElement("article");
        card.className = "card";

        const poster = document.createElement("img");
        poster.src = show.image?.medium || "../images/films-banner.jpg";
        poster.alt = show.name ? `Постер: ${show.name}` : "Постер отсутствует";
        poster.loading = "lazy";

        const body = document.createElement("div");
        body.className = "card-body";

        const title = document.createElement("h3");
        title.textContent = shorten(show.name || "Без названия", 28);
        title.title = show.name || "Без названия";

        const description = document.createElement("p");
        description.className = "card-description";
        description.textContent = shorten(plainText(show.summary), 150) || "Описание отсутствует";

        const rating = document.createElement("p");
        rating.className = "rating";
        rating.textContent = `★ ${show.rating?.average ?? "Нет оценки"}`;

        body.append(title, description, rating);
        card.append(poster, body);
        link.appendChild(card);
        resultsContainer.appendChild(link);
    }

    renderPagination(totalPages);
}

function renderPagination(totalPages) {
    if (!paginationContainer || totalPages <= 1) return;

    const previous = document.createElement("button");
    previous.type = "button";
    previous.textContent = "Назад";
    previous.disabled = currentPage === 1;
    previous.addEventListener("click", () => {
        if (currentPage <= 1) return;
        currentPage--;
        renderCurrentPage();
        document.getElementById("pageTitle")?.scrollIntoView({ block: "start" });
    });

    const label = document.createElement("span");
    label.textContent = `${currentPage} / ${totalPages}`;

    const next = document.createElement("button");
    next.type = "button";
    next.textContent = "Далее";
    next.disabled = currentPage === totalPages;
    next.addEventListener("click", () => {
        if (currentPage >= totalPages) return;
        currentPage++;
        renderCurrentPage();
        document.getElementById("pageTitle")?.scrollIntoView({ block: "start" });
    });

    paginationContainer.append(previous, label, next);
}
