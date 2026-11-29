
const API_URL = location.protocol === "file:"
    ? "http://127.0.0.1:8001"
    : "https://mebelshop-ylod.onrender.com";


// ==========================================
// 1. НАСТРОЙКИ И ИЗОБРАЖЕНИЯ
// ==========================================

const imagePaths = {
    oven: [
        "images/oven.webp",
        "images/Духовка 2.webp",
        "images/Духовка 3.webp"
    ],
    dishwasher: "images/dishwasher.webp",
    hob: "images/Hob.webp",
    fridge: "images/fridge.jpg",
    microwave: "images/microwave.jpg",
    hood: "images/hood.webp"
};

const categoryNames = {
    "Духовые шкафы": "oven",
    "Варочные панели": "hob",
    "Посудомоечные машины": "dishwasher",
    "Холодильники": "fridge",
    "Микроволновые печи": "microwave",
    "Вытяжки": "hood"
};

let allProducts = [];

// ==========================================
// 2. ОБЩИЕ ФУНКЦИИ
// ==========================================

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatPrice(price) {
    return Number(price || 0).toLocaleString("ru-RU") + " ₽";
}

function getToken() {
    return localStorage.getItem("access_token");
}

function getAuthHeaders() {
    const token = getToken();

    return token
        ? { Authorization: `Bearer ${token}` }
        : {};
}

function getImage(category, index = 0) {
    const key = categoryNames[category] || category;

    if (key === "oven") {
        return imagePaths.oven[index % imagePaths.oven.length];
    }

    return imagePaths[key] || "images/oven.webp";
}

async function apiRequest(url, options = {}) {
    const response = await fetch(`${API_URL}${url}`, {
        ...options,
        headers: {
            ...(options.headers || {})
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.detail || data.message || "Ошибка обращения к серверу"
        );
    }

    return data;
}

// ==========================================
// 3. ПРЕОБРАЗОВАНИЕ ТОВАРОВ
// ==========================================

function convertProduct(item, index = 0) {
    return {
        id: String(item.id),
        name: item.name,
        category: item.category,
        brand: item.brand || "",
        price: Number(item.price),
        width: Number(item.width) / 10,
        height: Number(item.height) / 10,
        depth: Number(item.depth) / 10,
        description: item.description || "",
        image: getImage(item.category, index)
    };
}

// ==========================================
// 4. ЗАГРУЗКА ТОВАРОВ
// ==========================================

async function loadProducts() {
    try {
        const data = await apiRequest("/products");

        allProducts = data.map((item, index) =>
            convertProduct(item, index)
        );

        renderPopularProducts();
        renderCatalog();
        renderProductPage();

        return allProducts;
    } catch (error) {
        console.error("Ошибка загрузки товаров:", error);

        const grid = document.getElementById("productGrid");

        if (grid) {
            grid.innerHTML =
                '<p class="error-message">Не удалось загрузить товары. Проверьте работу сервера.</p>';
        }

        return [];
    }
}

// ==========================================
// 5. КАРТОЧКА ТОВАРА
// ==========================================

function createProductCard(product) {
    return `
        <article class="product-card">
            <img
                src="${escapeHtml(product.image)}"
                alt="${escapeHtml(product.name)}"
                class="product-card-image"
                onerror="this.onerror=null; this.src='images/oven.webp';"
            >

            <div>
                <h3>${escapeHtml(product.name)}</h3>

                <p>${escapeHtml(product.description)}</p>

                <p>
                    Ширина: ${product.width.toFixed(1)} см
                </p>

                <strong class="price">
                    ${formatPrice(product.price)}
                </strong>

                <a href="product.html?id=${encodeURIComponent(product.id)}">
                    Подробнее о товаре
                </a>

                <button
                    class="compare-button"
                    type="button"
                    onclick="addToComparison('${escapeHtml(product.id)}')"
                >
                    Добавить к сравнению
                </button>
            </div>
        </article>
    `;
}

// ==========================================
// 6. ПОПУЛЯРНЫЕ ТОВАРЫ НА ГЛАВНОЙ
// ==========================================

function renderPopularProducts() {
    const container = document.getElementById("popularProducts");

    if (!container) return;

    // Показываем первые три товара каталога.
    const popular = allProducts.slice(0, 3);

    container.innerHTML = popular
        .map(product => createProductCard(product))
        .join("");
}

// ==========================================
// 7. КАТАЛОГ
// ==========================================

function renderCatalog() {
    const container = document.getElementById("productGrid");

    if (!container) return;

    let filtered = [...allProducts];

    // Категория
    const selectedCategory =
        document.querySelector('input[name="category"]:checked')?.value || "all";

    if (selectedCategory !== "all") {
        const categoryMap = {
            oven: "Духовые шкафы",
            dishwasher: "Посудомоечные машины",
            hob: "Варочные панели",
            fridge: "Холодильники",
            microwave: "Микроволновые печи"
        };

        filtered = filtered.filter(product =>
            product.category === (categoryMap[selectedCategory] || selectedCategory)
        );
    }

    // Максимальная цена
    const maxPriceElement = document.getElementById("maxPrice");

    if (maxPriceElement && maxPriceElement.value !== "") {
        const maxPrice = Number(maxPriceElement.value);

        if (Number.isFinite(maxPrice)) {
            filtered = filtered.filter(product => product.price <= maxPrice);
        }
    }

    // Максимальная ширина
    const maxWidthElement = document.getElementById("maxWidth");

    if (maxWidthElement && maxWidthElement.value !== "") {
        const maxWidth = Number(maxWidthElement.value);

        if (Number.isFinite(maxWidth)) {
            filtered = filtered.filter(product => product.width <= maxWidth);
        }
    }

    // Сортировка
    const sortSelect = document.getElementById("sortSelect");
    const sortValue = sortSelect?.value;

    if (sortValue === "price-asc") {
        filtered.sort((a, b) => a.price - b.price);
    } else if (sortValue === "price-desc") {
        filtered.sort((a, b) => b.price - a.price);
    } else if (sortValue === "name") {
        filtered.sort((a, b) => a.name.localeCompare(b.name, "ru"));
    }

    container.innerHTML = filtered.length
        ? filtered.map(product => createProductCard(product)).join("")
        : "";

    const count = document.getElementById("productsCount");

    if (count) {
        count.textContent = `Найдено товаров: ${filtered.length}`;
    }

    const empty = document.getElementById("emptyMessage");

    if (empty) {
        empty.style.display = filtered.length ? "none" : "block";
    }
}

function initCatalogFilters() {
    document.querySelectorAll('input[name="category"]').forEach(element => {
        element.addEventListener("change", renderCatalog);
    });

    ["maxPrice", "maxWidth", "sortSelect"].forEach(id => {
        const element = document.getElementById(id);

        if (element) {
            element.addEventListener("input", renderCatalog);
            element.addEventListener("change", renderCatalog);
        }
    });

    const priceValue = document.getElementById("priceValue");
    const maxPrice = document.getElementById("maxPrice");

    if (priceValue && maxPrice) {
        maxPrice.addEventListener("input", () => {
            priceValue.textContent = formatPrice(maxPrice.value);
        });
    }

    const resetButton = document.getElementById("resetFilters");

    if (resetButton) {
        resetButton.addEventListener("click", () => {
            document.querySelectorAll('input[name="category"]').forEach(input => {
                input.checked = input.value === "all";
            });

            if (maxPrice) maxPrice.value = maxPrice.max || "";
            if (priceValue && maxPrice) {
                priceValue.textContent = formatPrice(maxPrice.value);
            }

            const maxWidth = document.getElementById("maxWidth");
            if (maxWidth) maxWidth.value = maxWidth.max || "";

            const sort = document.getElementById("sortSelect");
            if (sort) sort.value = "";

            renderCatalog();
        });
    }
}

// ==========================================
// 8. СТРАНИЦА ОТДЕЛЬНОГО ТОВАРА
// ==========================================

function renderProductPage() {
    const container = document.getElementById("productDetails");

    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const productId = params.get("id");

    const product = allProducts.find(item => item.id === productId);

    if (!product) {
        container.innerHTML = "<p>Товар не найден.</p>";
        return;
    }

    container.innerHTML = `
        <div class="product-detail">
            <img
                src="${escapeHtml(product.image)}"
                alt="${escapeHtml(product.name)}"
                onerror="this.onerror=null; this.src='images/oven.webp';"
            >

            <div>
                <h1>${escapeHtml(product.name)}</h1>
                <p>${escapeHtml(product.description)}</p>

                <p>Ширина: ${product.width.toFixed(1)} см</p>
                <p>Высота: ${product.height.toFixed(1)} см</p>
                <p>Глубина: ${product.depth.toFixed(1)} см</p>

                <h2>${formatPrice(product.price)}</h2>

                <button
                    type="button"
                    onclick="addToComparison('${escapeHtml(product.id)}')"
                >
                    Добавить к сравнению
                </button>
            </div>
        </div>
    `;
}

// ==========================================
// 9. ПОДБОР ТЕХНИКИ ПО ГАБАРИТАМ
// ==========================================

function initDimensionCheck() {
    const form = document.getElementById("checkForm");

    if (!form) return;

    form.addEventListener("submit", event => {
        event.preventDefault();

        const category =
            document.getElementById("checkCategory")?.value;

        const width =
            Number(document.getElementById("checkWidth")?.value);

        const height =
            Number(document.getElementById("checkHeight")?.value);

        const depth =
            Number(document.getElementById("checkDepth")?.value);

        const results = document.getElementById("checkResults");

        if (!results) return;

        if (!category || width <= 0 || height <= 0 || depth <= 0) {
            results.innerHTML =
                "<p>Заполните все размеры корректными положительными числами.</p>";
            return;
        }

        const matches = allProducts.filter(product =>
            product.category === category &&
            product.width <= width &&
            product.height <= height &&
            product.depth <= depth
        );

        results.innerHTML = matches.length
            ? `
                <h3>Подходящие товары: ${matches.length}</h3>
                <div class="product-grid">
                    ${matches.map(product => createProductCard(product)).join("")}
                </div>
            `
            : "<p>Подходящих товаров не найдено. Попробуйте изменить размеры.</p>";
    });
}

// ==========================================
// 10. РЕГИСТРАЦИЯ
// ==========================================

function initRegistration() {
    const form = document.getElementById("registerForm");

    if (!form) return;

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const username =
            document.getElementById("registerUsername")?.value.trim();

        const email =
            document.getElementById("registerEmail")?.value.trim();

        const password =
            document.getElementById("registerPassword")?.value;

        const message = document.getElementById("registerMessage");

        try {
            await apiRequest("/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, email, password })
            });

            if (message) {
                message.textContent = "Регистрация прошла успешно! Теперь войдите в аккаунт.";
                message.style.color = "green";
            }

            form.reset();
        } catch (error) {
            if (message) {
                message.textContent = error.message;
                message.style.color = "red";
            }
        }
    });
}

// ==========================================
// 11. ВХОД
// ==========================================

function initLogin() {
    const form = document.getElementById("loginForm");

    if (!form) return;

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const email =
            document.getElementById("loginEmail")?.value.trim();

        const password =
            document.getElementById("loginPassword")?.value;

        const message = document.getElementById("loginMessage");

        try {
            const data = await apiRequest("/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });

            localStorage.setItem("access_token", data.access_token);

            await loadProfile();

            if (message) {
                message.textContent = "Вход выполнен успешно!";
                message.style.color = "green";
            }

            form.reset();
        } catch (error) {
            if (message) {
                message.textContent = error.message;
                message.style.color = "red";
            }
        }
    });
}

// ==========================================
// 12. ЛИЧНЫЙ КАБИНЕТ
// ==========================================

async function loadProfile() {
    if (!getToken()) {
        showAuthForms();
        return;
    }

    try {
        const user = await apiRequest("/me", {
            headers: getAuthHeaders()
        });

        const authForms = document.querySelector("#authSection .auth-forms");
        const profileSection = document.getElementById("profileSection");

        if (authForms) authForms.style.display = "none";
        if (profileSection) {
            profileSection.hidden = false;
            profileSection.style.display = "block";
        }

        const username = document.getElementById("profileUsername");
        const email = document.getElementById("profileEmail");

        if (username) username.textContent = user.username;
        if (email) email.textContent = user.email;

        await loadComparisons();
    } catch (error) {
        localStorage.removeItem("access_token");
        showAuthForms();
    }
}

function showAuthForms() {
    const authForms = document.querySelector("#authSection .auth-forms");
    const profileSection = document.getElementById("profileSection");

    if (authForms) authForms.style.display = "flex";

    if (profileSection) {
        profileSection.style.display = "none";
        profileSection.hidden = true;
    }
}
// ==========================================
// 13. ВЫХОД
// ==========================================

function initLogout() {
    const button = document.getElementById("logoutButton");

    if (!button) return;

    button.addEventListener("click", async () => {
        try {
            await apiRequest("/logout", {
                method: "POST",
                headers: getAuthHeaders()
            });
        } catch (error) {
            console.warn("Не удалось завершить сессию на сервере", error);
        }

        localStorage.removeItem("access_token");
        showAuthForms();
    });
}

// ==========================================
// 14. СРАВНЕНИЕ ТОВАРОВ
// ==========================================

async function addToComparison(productId) {
    if (!getToken()) {
        alert("Чтобы добавить товар к сравнению, войдите в аккаунт.");
        return;
    }

    try {
        await apiRequest("/comparisons", {
            method: "POST",
            headers: {
                ...getAuthHeaders(),
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                product_ids: [Number(productId)]
            })
        });

        alert("Товар добавлен в сравнение!");
        await loadComparisons();
    } catch (error) {
        alert(error.message);
    }
}

async function loadComparisons() {
    const container = document.getElementById("userComparisons");

    if (!container || !getToken()) return;

    try {
        const comparisons = await apiRequest("/comparisons", {
            headers: getAuthHeaders()
        });

        if (!comparisons.length) {
            container.innerHTML = "<p>У вас пока нет сохранённых сравнений.</p>";
            return;
        }

        container.innerHTML = comparisons.map(comparison => `
            <div class="comparison-card">
                <h3>Сравнение №${comparison.id}</h3>

                ${(comparison.items || []).map(item => `
                    <p>
                        ${escapeHtml(item.name)}
                        — ${formatPrice(item.price)}
                    </p>
                `).join("")}
            </div>
        `).join("");
    } catch (error) {
        container.innerHTML = "<p>Не удалось загрузить сравнения.</p>";
    }
}

// ==========================================
// 15. КУРС ЕВРО
// ==========================================

async function loadCurrency() {
    const rateElement = document.getElementById("exchangeRate");

    if (!rateElement) return;

    try {
        const response = await fetch(
            "https://www.cbr-xml-daily.ru/daily_json.js"
        );

        if (!response.ok) {
            throw new Error("Не удалось получить курс");
        }

        const data = await response.json();
        const euro = data.Valute.EUR;

        rateElement.textContent =
            `${euro.Value.toFixed(2)} ₽`;

    } catch (error) {
        rateElement.textContent = "Курс временно недоступен";

    }
}

// ==========================================
// 16. ФОРМА ОБРАТНОЙ СВЯЗИ
// ==========================================

function initContactForm() {
    const form = document.getElementById("contactForm");

    if (!form) return;

    form.addEventListener("submit", event => {
        event.preventDefault();

        const name = document.getElementById("contactName");
        const email = document.getElementById("contactEmail");
        const message = document.getElementById("contactMessage");

        let valid = true;

        const nameError = document.getElementById("nameError");
        const emailError = document.getElementById("emailError");
        const messageError = document.getElementById("messageError");

        if (nameError) nameError.textContent = "";
        if (emailError) emailError.textContent = "";
        if (messageError) messageError.textContent = "";

        if (!name?.value.trim()) {
            if (nameError) nameError.textContent = "Введите имя";
            valid = false;
        }

        if (!email?.value.trim() || !email.value.includes("@")) {
            if (emailError) emailError.textContent = "Введите корректный email";
            valid = false;
        }

        if (!message?.value.trim()) {
            if (messageError) messageError.textContent = "Введите сообщение";
            valid = false;
        }

        if (!valid) return;

        const success = document.getElementById("formSuccess");

        if (success) {
            success.textContent = "Спасибо! Форма заполнена.";
        }

        form.reset();
    });
}

// ==========================================
// 17. ЗАПУСК ВСЕХ ФУНКЦИЙ
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {
    initCatalogFilters();
    initDimensionCheck();
    initRegistration();
    initLogin();
    initLogout();
    initContactForm();

    await loadProducts();
    await loadProfile();

    loadCurrency();
});

/* ==========================================
   ЛИЧНЫЙ КАБИНЕТ
========================================== */

#authSection [hidden] {
    display: none !important;
}

#profileSection {
    width: 100%;
    max-width: 850px;
    margin: 30px auto 0;
    padding: 30px;
    box-sizing: border-box;
    background: #ffffff;
    border-radius: 16px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

#profileSection h3 {
    margin: 0 0 18px;
}

#profileSection p {
    margin: 12px 0;
    line-height: 1.6;
}

#userComparisons {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
    margin: 20px 0;
}

#userComparisons .comparison-card {
    padding: 18px;
    background: #f7f7f7;
    border-radius: 12px;
    box-sizing: border-box;
    overflow-wrap: anywhere;
}

#userComparisons .comparison-card h3 {
    margin-bottom: 12px;
}

#profileSection #logoutButton {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-top: 20px;
    padding: 12px 26px;
    min-height: 44px;
    border: none;
    border-radius: 8px;
    cursor: pointer;
}

@media (max-width: 600px) {
    #profileSection {
        padding: 20px 15px;
    }

    #profileSection #logoutButton {
        width: 100%;
    }
}

