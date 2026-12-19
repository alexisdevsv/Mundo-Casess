// ==========================================
// TECHBUSINESS - MUNDO CASES
// CATÁLOGO PÚBLICO
// ==========================================

const SUPABASE_URL = "https://neuasqcbdmdlhudkltfr.supabase.co";
const SUPABASE_KEY = "sb_publishable_Qw6BhcuSJEyNg84mkxMvow_OdcL4aUp";

// Configura el número después, incluyendo código de país.
// Ejemplo de formato: 503XXXXXXXX
const WHATSAPP_NUMBER = "";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

let allProducts = [];

const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const brandFilter = document.getElementById("brandFilter");
const modelFilter = document.getElementById("modelFilter");
const sortFilter = document.getElementById("sortFilter");
const productGrid = document.getElementById("productGrid");
const resultCount = document.getElementById("resultCount");
const emptyState = document.getElementById("emptyState");
const errorState = document.getElementById("errorState");

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function money(value) {
    return new Intl.NumberFormat("es-SV", {
        style: "currency",
        currency: "USD"
    }).format(Number(value));
}

async function loadCatalog() {
    errorState.hidden = true;

    const { data: business, error: businessError } = await db
        .from("negocios")
        .select("id")
        .eq("nombre", "Mundo Cases")
        .single();

    if (businessError || !business) {
        console.error(businessError);
        showError();
        return;
    }

    const { data, error } = await db
        .from("productos")
        .select("id,codigo,nombre,categoria,marca,modelo,descripcion,precio,disponibilidad")
        .eq("negocio_id", business.id)
        .eq("publicado", true)
        .order("creado_en", { ascending: false });

    if (error) {
        console.error(error);
        showError();
        return;
    }

    allProducts = data || [];

    populateFilters();
    renderProducts();
}

function showError() {
    productGrid.innerHTML = "";
    errorState.hidden = false;
    resultCount.textContent = "No se pudo cargar el catálogo.";
}

function populateSelect(select, values, defaultText) {
    const previousValue = select.value;
    const uniqueValues = [...new Set(
        values.filter(value => value && value.trim())
    )].sort((a, b) => a.localeCompare(b, "es"));

    select.innerHTML =
        `<option value="">${defaultText}</option>` +
        uniqueValues.map(value =>
            `<option value="${escapeHTML(value)}">${escapeHTML(value)}</option>`
        ).join("");

    if (uniqueValues.includes(previousValue)) {
        select.value = previousValue;
    }
}

function populateFilters() {
    populateSelect(
        categoryFilter,
        allProducts.map(product => product.categoria),
        "Todas las categorías"
    );

    populateSelect(
        brandFilter,
        allProducts.map(product => product.marca),
        "Todas las marcas"
    );

    populateSelect(
        modelFilter,
        allProducts.map(product => product.modelo),
        "Todos los modelos"
    );
}

function renderProducts() {
    const search = searchInput.value.toLowerCase().trim();
    const category = categoryFilter.value;
    const brand = brandFilter.value;
    const model = modelFilter.value;

    let filtered = allProducts.filter(product => {
        const searchable = [
            product.nombre,
            product.codigo,
            product.categoria,
            product.marca,
            product.modelo,
            product.descripcion
        ].join(" ").toLowerCase();

        return searchable.includes(search)
            && (!category || product.categoria === category)
            && (!brand || product.marca === brand)
            && (!model || product.modelo === model);
    });

    switch (sortFilter.value) {
        case "price-asc":
            filtered.sort((a, b) => Number(a.precio) - Number(b.precio));
            break;
        case "price-desc":
            filtered.sort((a, b) => Number(b.precio) - Number(a.precio));
            break;
        case "name":
            filtered.sort((a, b) => a.nombre.localeCompare(b.nombre));
            break;
    }

    resultCount.textContent =
        `${filtered.length} producto${filtered.length === 1 ? "" : "s"} encontrado${filtered.length === 1 ? "" : "s"}`;

    productGrid.innerHTML = filtered.map(product => {
        const available = product.disponibilidad === "Disponible";

        const message = encodeURIComponent(
            `Hola, estoy interesado en ${product.nombre} (${product.codigo}). ¿Me pueden brindar más información?`
        );

        const whatsappURL = WHATSAPP_NUMBER
            ? `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`
            : "";

        return `
            <article class="product-card">
                <span class="product-category">
                    ${escapeHTML(product.categoria)}
                </span>

                <h3>${escapeHTML(product.nombre)}</h3>

                <p class="product-description">
                    ${escapeHTML(product.descripcion || "Consulta más información sobre este producto.")}
                </p>

                <div class="product-meta">
                    ${product.marca ? `<span>${escapeHTML(product.marca)}</span>` : ""}
                    ${product.modelo ? `<span>${escapeHTML(product.modelo)}</span>` : ""}
                    <span>${escapeHTML(product.codigo)}</span>
                </div>

                <div class="product-bottom">
                    <div>
                        <div class="product-price">${money(product.precio)}</div>
                        <div class="availability ${available ? "" : "sold"}">
                            ${available ? "● Disponible" : "● Agotado"}
                        </div>
                    </div>

                    ${
                        available && whatsappURL
                        ? `<a class="button primary" href="${whatsappURL}" target="_blank" rel="noopener">Consultar</a>`
                        : `<button class="button secondary" disabled>${available ? "Próximamente" : "Agotado"}</button>`
                    }
                </div>
            </article>
        `;
    }).join("");

    emptyState.hidden = filtered.length > 0;
}

function clearFilters() {
    searchInput.value = "";
    categoryFilter.value = "";
    brandFilter.value = "";
    modelFilter.value = "";
    sortFilter.value = "recent";
    renderProducts();
}

searchInput.addEventListener("input", renderProducts);
categoryFilter.addEventListener("change", renderProducts);
brandFilter.addEventListener("change", renderProducts);
modelFilter.addEventListener("change", renderProducts);
sortFilter.addEventListener("change", renderProducts);

document.getElementById("clearFilters")
    .addEventListener("click", clearFilters);

loadCatalog();