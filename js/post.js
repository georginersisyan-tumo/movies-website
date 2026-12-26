const detailsContainer = document.getElementById("showDetails");
const showId = new URLSearchParams(window.location.search).get("id");

function setStatus(message) {
    detailsContainer.replaceChildren();
    const status = document.createElement("p");
    status.className = "status";
    status.textContent = message;
    detailsContainer.appendChild(status);
}

function plainText(html) {
    if (!html) return "Описание отсутствует.";
    const element = document.createElement("div");
    element.innerHTML = html;
    return element.textContent?.trim() || "Описание отсутствует.";
}

async function loadShow() {
    if (!showId || !/^\d+$/.test(showId)) {
        setStatus("Сериал не выбран или ссылка некорректна.");
        return;
    }

    setStatus("Загрузка...");

    try {
        const response = await fetch(
            `https://api.tvmaze.com/shows/${encodeURIComponent(showId)}`
        );

        if (!response.ok) {
            throw new Error(
                response.status === 404
                    ? "Сериал не найден."
                    : `Ошибка загрузки: ${response.status}`
            );
        }

        renderShow(await response.json());
    } catch (error) {
        setStatus(error.message);
    }
}

function renderShow(show) {
    detailsContainer.replaceChildren();

    const backLink = document.createElement("a");
    backLink.className = "back-link";
    backLink.href = "index.html";
    backLink.textContent = "← Назад к подборке";

    const card = document.createElement("article");
    card.className = "show-detail-card";

    const poster = document.createElement("img");
    poster.src = show.image?.original || show.image?.medium || "../images/films-banner.jpg";
    poster.alt = show.name ? `Постер: ${show.name}` : "Постер отсутствует";

    const content = document.createElement("div");
    content.className = "show-detail-content";

    const title = document.createElement("h1");
    title.textContent = show.name || "Без названия";
    document.title = `${show.name || "Сериал"} — CineHub`;

    const rating = document.createElement("p");
    rating.className = "rating";
    rating.textContent = `★ ${show.rating?.average ?? "Нет оценки"}`;

    const summary = document.createElement("p");
    summary.className = "show-summary";
    summary.textContent = plainText(show.summary);

    const meta = document.createElement("p");
    meta.className = "show-meta";
    const genres = show.genres?.length ? show.genres.join(", ") : "Не указаны";
    const premiered = show.premiered || "Не указано";
    meta.innerHTML = "";
    meta.append(document.createTextNode("Жанры: "));
    const genresStrong = document.createElement("strong");
    genresStrong.textContent = genres;
    meta.append(genresStrong, document.createElement("br"), document.createTextNode("Премьера: "));
    const premieredStrong = document.createElement("strong");
    premieredStrong.textContent = premiered;
    meta.append(premieredStrong);

    content.append(title, rating, summary, meta);
    card.append(poster, content);
    detailsContainer.append(backLink, card);
}

loadShow();
