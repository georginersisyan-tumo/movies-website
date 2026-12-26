const list = document.getElementById("popularList");
const pagination = document.getElementById("popularPagination");
const PAGE_SIZE = 20;
let popularShows = [];
let currentPage = 1;

function setStatus(message) {
    list.replaceChildren();
    if (pagination) pagination.replaceChildren();
    const status = document.createElement("p");
    status.className = "status";
    status.textContent = message;
    list.appendChild(status);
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

async function loadPopular() {
    setStatus("Загрузка...");

    try {
        const page = Math.floor(Math.random() * 20);
        const response = await fetch(`https://api.tvmaze.com/shows?page=${page}`);
        if (!response.ok) throw new Error(`Ошибка загрузки: ${response.status}`);

        const shows = await response.json();
        const popular = shows
            .filter((show) => show.rating?.average)
            .sort((a, b) => b.rating.average - a.rating.average);

        if (popular.length === 0) {
            setStatus("Популярные сериалы не найдены.");
            return;
        }

        renderShows(popular);
    } catch (error) {
        setStatus(error.message);
    }
}

function renderShows(shows) {
    popularShows = shows;
    currentPage = 1;
    renderCurrentPage();
}

function renderCurrentPage() {
    list.replaceChildren();
    if (pagination) pagination.replaceChildren();

    const totalPages = Math.max(1, Math.ceil(popularShows.length / PAGE_SIZE));
    currentPage = Math.min(currentPage, totalPages);
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageShows = popularShows.slice(start, start + PAGE_SIZE);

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

        const description = document.createElement("p");
        description.className = "card-description";
        description.textContent = shorten(plainText(show.summary), 150) || "Описание отсутствует";

        const rating = document.createElement("p");
        rating.className = "rating";
        rating.textContent = `★ ${show.rating?.average ?? "Нет оценки"}`;

        body.append(title, description, rating);
        card.append(poster, body);
        link.appendChild(card);
        list.appendChild(link);
    }

    if (pagination && totalPages > 1) {
        const previous = document.createElement("button");
        previous.type = "button";
        previous.textContent = "Назад";
        previous.disabled = currentPage === 1;
        previous.addEventListener("click", () => {
            if (currentPage <= 1) return;
            currentPage--;
            renderCurrentPage();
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
        });

        pagination.append(previous, label, next);
    }
}

loadPopular();
