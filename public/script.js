const API_URL = "/api";

let products = [];
let cart = [];
let currentUser = JSON.parse(localStorage.getItem("dailyMartUser") || "null");

const getToken = () => localStorage.getItem("dailyMartToken");

async function apiRequest(url, options = {}) {
    const token = getToken();

    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${url}`, {
        ...options,
        headers
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || data.error || "Something went wrong");
    }

    return data;
}

// -------------------- PRODUCTS --------------------

function displayProducts(productList) {
    const productGrid = document.getElementById("productGrid");
    if (!productGrid) return;

    if (!productList.length) {
        productGrid.innerHTML = "<p>No products found.</p>";
        return;
    }

    productGrid.innerHTML = productList.map(product => `
        <div class="product-card">
            <div class="product-image">
                <img src="${escapeHTML(product.image || "images/placeholder.png")}"
                     alt="${escapeHTML(product.name)}"
                     onerror="this.src='https://placehold.co/400x400?text=Daily+Mart'">
            </div>

            <div class="product-info">
                <p class="product-category">${escapeHTML(product.category || "Everyday Essentials")}</p>
                <h3>${escapeHTML(product.name)}</h3>
                <p>${escapeHTML(product.description || "")}</p>

                <div class="product-bottom">
    <span class="product-price">
        ₹${Number(product.price).toFixed(2)}
    </span>

    <button class="view-details-btn"
        onclick="openProductDetails(${Number(product.id)})">
        View Details
    </button>

    <button class="add-cart-btn"
        onclick="addToCart(${Number(product.id)})"
        ${Number(product.stock) <= 0 ? "disabled" : ""}>
        ${Number(product.stock) <= 0 ? "Out of Stock" : "Add to Cart"}
    </button>
</div>
                </div>
            </div>
        </div>
    `).join("");
}

// ---------------- PRODUCT DETAILS ----------------

function openProductDetails(productId) {
    const product = products.find(
        item => Number(item.id) === Number(productId)
    );

    if (!product) return;

    document.getElementById("detailProductImage").src =
        product.image || "images/placeholder.png";

    document.getElementById("detailProductName").textContent =
        product.name || "Product";

    document.getElementById("detailProductCategory").textContent =
        product.category || "Everyday Essentials";

    document.getElementById("detailProductDescription").textContent =
        product.description || "No description available.";

    document.getElementById("detailProductPrice").textContent =
        `₹${Number(product.price).toFixed(2)}`;

    document.getElementById("detailProductStock").textContent =
        Number(product.stock) > 0
            ? `Available Stock: ${product.stock}`
            : "Out of Stock";

    const addButton = document.getElementById("detailAddToCart");

    addButton.disabled = Number(product.stock) <= 0;
    addButton.innerHTML = Number(product.stock) <= 0
        ? "Out of Stock"
        : '<i class="fa-solid fa-bag-shopping"></i> Add to Cart';

    addButton.onclick = () => {
        addToCart(product.id);
        closeProductDetails();
    };

    document.getElementById("productDetailsOverlay").style.display = "flex";
}

function closeProductDetails() {
    document.getElementById("productDetailsOverlay").style.display = "none";
}


// ---------------- PRODUCT SEARCH & CATEGORY FILTER ----------------

function loadCategoryOptions() {
    const categoryFilter = document.getElementById("categoryFilter");

    if (!categoryFilter) return;

    const selectedCategory = categoryFilter.value || "all";

    const categories = [
        ...new Set(
            products
                .map(product => product.category)
                .filter(Boolean)
        )
    ];

    categoryFilter.innerHTML = `
        <option value="all">All Categories</option>
        ${categories.map(category => `
            <option value="${escapeHTML(category)}">
                ${escapeHTML(category)}
            </option>
        `).join("")}
    `;

    categoryFilter.value = categories.includes(selectedCategory)
        ? selectedCategory
        : "all";
}


function filterProducts() {
    const searchInput = document.getElementById("productSearch");
    const categoryFilter = document.getElementById("categoryFilter");

    if (!searchInput || !categoryFilter) return;

    const searchText = searchInput.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value.toLowerCase();
    const sortFilter = document.getElementById("sortFilter");
    const sortValue = sortFilter ? sortFilter.value : "default";

    const filteredProducts = products.filter(product => {
        const matchesSearch =
            (product.name || "").toLowerCase().includes(searchText) ||
            (product.category || "").toLowerCase().includes(searchText);

        const matchesCategory =
            selectedCategory === "all" ||
            (product.category || "").toLowerCase() === selectedCategory;

        return matchesSearch && matchesCategory;
    });
    // SORT PRODUCTS
if (sortValue === "price-low") {
    filteredProducts.sort((a, b) => Number(a.price) - Number(b.price));
}
else if (sortValue === "price-high") {
    filteredProducts.sort((a, b) => Number(b.price) - Number(a.price));
}
else if (sortValue === "name-asc") {
    filteredProducts.sort((a, b) =>
        (a.name || "").localeCompare(b.name || "")
    );
}
else if (sortValue === "name-desc") {
    filteredProducts.sort((a, b) =>
        (b.name || "").localeCompare(a.name || "")
    );
}

    displayProducts(filteredProducts);
}

async function loadProducts() {
    const productGrid = document.getElementById("productGrid");

    try {
        const data = await apiRequest("/products");

        products = Array.isArray(data) ? data : (data.products || []);

        loadCategoryOptions();
        displayProducts(products);
        console.log("Products loaded successfully!");
    } catch (error) {
        console.error(error);

        if (productGrid) {
            productGrid.innerHTML = "<p>Unable to load products. Please refresh.</p>";
        }
    }
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}



// -------------------- CART --------------------

function addToCart(productId) {
    const product = products.find(item => Number(item.id) === Number(productId));

    if (!product) return;

    const existingItem = cart.find(item => Number(item.id) === Number(productId));

    if (existingItem) {
        if (existingItem.quantity >= Number(product.stock)) {
            alert("Maximum available stock reached!");
            return;
        }

        existingItem.quantity++;
    } else {
        if (Number(product.stock) <= 0) {
            alert("This product is out of stock!");
            return;
        }

        cart.push({
            ...product,
            quantity: 1
        });
    }

    updateCartCount();
    renderCart();
}

function updateCartCount() {
    const cartCount = document.getElementById("cartCount");

    if (cartCount) {
        cartCount.textContent = cart.reduce(
            (total, item) => total + item.quantity,
            0
        );
    }
}

function renderCart() {
    const cartItems = document.getElementById("cartItems");
    const cartTotal = document.getElementById("cartTotal");

    if (!cartItems || !cartTotal) return;

    if (!cart.length) {
    cartItems.innerHTML = "<p class='empty-cart'>Your cart is waiting for something lovely!</p>";
    cartTotal.textContent = "₹0.00";

    const checkoutTotal = document.getElementById("checkoutTotal");
    if (checkoutTotal) {
        checkoutTotal.textContent = "₹0.00";
    }

    return;
}

    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${escapeHTML(item.image || "")}"
                 alt="${escapeHTML(item.name)}"
                 onerror="this.src='https://placehold.co/100x100'">

            <div class="cart-item-info">
                <h4>${escapeHTML(item.name)}</h4>
                <p>₹${Number(item.price).toFixed(2)}</p>

                <div class="quantity-controls">
                    <button onclick="changeQuantity(${Number(item.id)}, -1)">−</button>
                    <span>${item.quantity}</span>
                    <button onclick="changeQuantity(${Number(item.id)}, 1)">+</button>
                </div>
            </div>

            <button class="remove-cart-item"
                onclick="removeFromCart(${Number(item.id)})">✕</button>
        </div>
    `).join("");

    const total = cart.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0
    );

    cartTotal.textContent = `₹${total.toFixed(2)}`;
    const checkoutTotal = document.getElementById("checkoutTotal");

if (checkoutTotal) {
    checkoutTotal.textContent = `₹${total.toFixed(2)}`;
}
}

function changeQuantity(productId, change) {
    const item = cart.find(item => Number(item.id) === Number(productId));
    if (!item) return;

    const newQuantity = item.quantity + change;

    if (newQuantity <= 0) {
        removeFromCart(productId);
        return;
    }

    if (newQuantity > Number(item.stock)) {
        alert("Maximum available stock reached!");
        return;
    }

    item.quantity = newQuantity;

    updateCartCount();
    renderCart();
}

function removeFromCart(productId) {
    cart = cart.filter(item => Number(item.id) !== Number(productId));

    updateCartCount();
    renderCart();
}

// -------------------- AUTH MODAL --------------------

function openAuthModal() {
    const overlay = document.getElementById("authOverlay");

    if (overlay) {
        overlay.style.display = "flex";
    }
}

function closeAuthModal() {
    const overlay = document.getElementById("authOverlay");

    if (overlay) {
        overlay.style.display = "none";
    }
}

function showAuthMessage(message, isError = false) {
    const element = document.getElementById("authMessage");

    if (element) {
        element.textContent = message;
        element.style.color = isError ? "#b42318" : "#3D4127";
    }
}

window.togglePassword = function (inputId, button) {
    const input = document.getElementById(inputId);

    if (!input) return;

    if (input.type === "password") {
        input.type = "text";
        button.textContent = "Hide";
    } else {
        input.type = "password";
        button.textContent = "Show";
    }
};

// -------------------- ACCOUNT DISPLAY --------------------

function updateAccountDisplay() {
    const accountBtn = document.getElementById("accountBtn");
    const adminDashboard = document.getElementById("adminDashboard");

    if (!accountBtn) return;

    if (currentUser) {
        const name = currentUser.name || currentUser.email || "Account";

        accountBtn.innerHTML = `
            <span class="account-avatar">
                ${escapeHTML(name.charAt(0).toUpperCase())}
            </span>
        `;

        accountBtn.title = `Hello, ${name}`;
    } else {
        accountBtn.innerHTML = '<i class="fa-regular fa-user"></i>';
        accountBtn.title = "Login / Register";
    }

    // ADMIN DASHBOARD VISIBILITY
    if (adminDashboard) {
        if (currentUser && currentUser.role === "ADMIN") {
            adminDashboard.style.display = "";
        } else {
            adminDashboard.style.display = "none";
        }
    }
}

function logoutUser() {
    localStorage.removeItem("dailyMartToken");
    localStorage.removeItem("dailyMartUser");

    currentUser = null;

    updateAccountDisplay();

    const adminDashboard = document.getElementById("adminDashboard");
    if (adminDashboard) adminDashboard.style.display = "none";

    const myOrders = document.getElementById("myOrders");
    if (myOrders) myOrders.style.display = "none";

    alert("You have logged out successfully!");
    window.location.reload();
}

// -------------------- REGISTER --------------------

async function registerAccount(event) {
    event.preventDefault();

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
        showAuthMessage("Passwords do not match!", true);
        return;
    }

    if (password.length < 6) {
        showAuthMessage("Password must contain at least 6 characters!", true);
        return;
    }

    try {
        await apiRequest("/auth/register", {
            method: "POST",
            body: JSON.stringify({ name, email, password })
        });

        showAuthMessage("Registration successful! Please login.");

        document.getElementById("registerForm").reset();

        setTimeout(() => {
            document.getElementById("loginForm").style.display = "block";
            document.getElementById("registerForm").style.display = "none";
        }, 1000);

    } catch (error) {
        showAuthMessage(error.message, true);
    }
}

// -------------------- LOGIN --------------------

async function loginAccount(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
        const data = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password })
        });

        if (!data.token) {
            throw new Error("Login token was not received.");
        }

        localStorage.setItem("dailyMartToken", data.token);

        currentUser = data.user || data.data?.user || {
            name: email.split("@")[0],
            email,
            role: data.role || "USER"
        };

        localStorage.setItem("dailyMartUser", JSON.stringify(currentUser));

        updateAccountDisplay();
        showAuthMessage("Login successful!");

        setTimeout(() => {
            closeAuthModal();

            if (currentUser.role === "ADMIN") {
                const dashboard = document.getElementById("adminDashboard");

                if (dashboard) {
                    dashboard.style.display = "block";
                    loadAdminDashboard();
                }
            }
        }, 700);

    } catch (error) {
        showAuthMessage(error.message, true);
    }
}


// -------------------- MY ORDERS --------------------


function getOrderTracking(status) {
    const steps = [
        "PLACED",
        "PROCESSING",
        "SHIPPED",
        "OUT FOR DELIVERY",
        "DELIVERED"
    ];

    const currentStatus = (status || "PLACED").toUpperCase();
    const currentIndex = steps.indexOf(currentStatus);

    return `
        <div class="order-tracking">
            ${steps.map((step, index) => `
                <div class="tracking-step ${index <= currentIndex ? "completed" : ""}">
                    <span class="tracking-dot">
                        ${index < currentIndex ? "✓" : index + 1}
                    </span>
                    <span class="tracking-label">${step}</span>
                </div>
            `).join("")}
        </div>
    `;
}



async function loadMyOrders() {
    const container = document.getElementById("ordersContainer");

    if (!getToken()) {
        alert("Please login to view your orders.");
        openAuthModal();
        return;
    }

    if (!container) return;

    container.innerHTML = "<p>Loading your orders...</p>";

    try {
        const data = await apiRequest("/orders/my-orders");
        const orders = data.orders || [];

        if (!orders.length) {
            container.innerHTML =
                "<p class='orders-message'>You haven't placed any orders yet.</p>";
            return;
        }

        // GROUP PRODUCTS BY ORDER ID
        const groupedOrders = {};

        orders.forEach(order => {
            const id = order.orderId;

            if (!groupedOrders[id]) {
                groupedOrders[id] = {
                    orderId: id,
                    status: order.status,
                    created_at: order.created_at,
                    total_amount: 0,
                    items: []
                };
            }

            groupedOrders[id].items.push(order);

            groupedOrders[id].total_amount +=
                Number(order.price) * Number(order.quantity);
        });

        container.innerHTML = Object.values(groupedOrders).map(order => `
            <div class="order-card">

                <div class="order-card-header">
                    <h3>Order #${Number(order.orderId)}</h3>
                    <span class="order-status">
                        ${escapeHTML(order.status || "PLACED")}
                    </span>
                </div>

                <p>
                    Order Date:
                    ${new Date(order.created_at).toLocaleDateString("en-IN")}
                </p>

                <div class="order-products">
                    ${order.items.map(item => `
                        <div class="order-product">

                            <img
                                src="${escapeHTML(item.productImage || "https://placehold.co/100x100?text=Product")}"
                                alt="${escapeHTML(item.productName || "Product")}"
                                onerror="this.src='https://placehold.co/100x100?text=Product'"
                            >

                            <div class="order-product-info">
                                <h4>${escapeHTML(item.productName || "Product")}</h4>
                                <p>Quantity: ${Number(item.quantity)}</p>
                                <p>Price: ₹${Number(item.price).toFixed(2)}</p>
                            </div>

                        </div>
                    `).join("")}
                </div>

                <p class="order-total">
                    Order Total: ₹${Number(order.total_amount).toFixed(2)}
                </p>
                ${getOrderTracking(order.status)}

            </div>
        `).join("");

    } catch (error) {
        console.error("My Orders Error:", error);
        container.innerHTML =
            `<p>${escapeHTML(error.message)}</p>`;
    }
}

window.loadMyOrders = loadMyOrders;


// -------------------- ADMIN DASHBOARD --------------------

async function loadAdminDashboard() {
    if (!getToken()) return;

    try {
        await loadProducts();
await loadAdminProducts();
        const [ordersData, usersData] = await Promise.all([
            apiRequest("/admin/orders"),
            apiRequest("/admin/users/count")
        ]);

        const orders = ordersData.orders || [];

        const totalOrders = document.getElementById("adminTotalOrders");
        const totalProducts = document.getElementById("adminTotalProducts");
        const totalUsers = document.getElementById("adminTotalUsers");

        if (totalOrders) {
            totalOrders.textContent = new Set(orders.map(order => order.order_id || order.orderId || order.id)).size;
        }

        if (totalProducts) {
            totalProducts.textContent = products.length;
        }

        if (totalUsers) {
            totalUsers.textContent = usersData.count ?? usersData.totalUsers ?? 0;
        }

        const container = document.getElementById("adminOrdersContainer");

        if (!container) return;

        if (!orders.length) {
            container.innerHTML = "<p>No orders available.</p>";
            return;
        }

        container.innerHTML = orders.map(order => `
            <div class="admin-order-card">
                <h3>Order #${order.order_id || order.orderId || order.id}</h3>
                <p>Customer: ${escapeHTML(order.customer_name || "Customer")}</p>
                <p>Phone: ${escapeHTML(order.phone || "Not provided")}</p>
                <p>Address: ${escapeHTML(order.delivery_address || "Not provided")}</p>
                <p>Product: ${escapeHTML(order.product_name || order.name || "Order item")}</p>
                <p>Total: ₹${Number(order.total_amount || 0).toFixed(2)}</p>

                <label>Status:</label>

                <select class="admin-status-control"
                    onchange="updateAdminOrderStatus(${Number(order.order_id || order.orderId || order.id)}, this.value)">
                    ${["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"].map(status => `
                        <option value="${status}" ${order.status === status ? "selected" : ""}>
                            ${status}
                        </option>
                    `).join("")}
                </select>
            </div>
        `).join("");

    } catch (error) {
        console.error("Admin dashboard:", error);
    }
}

window.updateAdminOrderStatus = async function (orderId, status) {
    try {
        await apiRequest(`/admin/orders/${orderId}/status`, {
            method: "PUT",
            body: JSON.stringify({ status })
        });

        alert("Order status updated!");
        loadAdminDashboard();

    } catch (error) {
        alert(error.message);
    }
};


// -------------------- ADMIN PRODUCT MANAGEMENT --------------------

async function loadAdminProducts() {
    const container = document.getElementById("adminProductsContainer");

    if (!container) return;

    if (!currentUser || currentUser.role !== "ADMIN") {
        container.innerHTML = "<p>Admin access required.</p>";
        return;
    }

    if (!products.length) {
        container.innerHTML = "<p>No products available. Add your first product!</p>";
        return;
    }

    container.innerHTML = products.map(product => `
        <div class="admin-product-card">
            <img
                src="${escapeHTML(product.image || "https://placehold.co/100x100?text=Product")}"
                alt="${escapeHTML(product.name)}"
                onerror="this.src='https://placehold.co/100x100?text=Product'"
            >

            <div class="admin-product-info">
                <h3>${escapeHTML(product.name)}</h3>
                <p>Category: ${escapeHTML(product.category || "")}</p>
                <p>Price: ₹${Number(product.price).toFixed(2)}</p>
                <p>Stock: ${Number(product.stock)}</p>
            </div>

            <div class="admin-product-actions">
                <button type="button"
                    onclick="editAdminProduct(${Number(product.id)})">
                    Edit
                </button>

                <button type="button"
                    onclick="deleteAdminProduct(${Number(product.id)})">
                    Delete
                </button>
            </div>
        </div>
    `).join("");
}


// RESET PRODUCT FORM
function resetAdminProductForm() {
    document.getElementById("adminProductForm")?.reset();

    document.getElementById("editProductId").value = "";

    document.getElementById("saveProductBtn").textContent = "Add Product";

    document.getElementById("cancelProductEdit").style.display = "none";

    document.getElementById("adminProductMessage").textContent = "";
}


// SHOW PRODUCT DETAILS FOR EDITING
window.editAdminProduct = function (productId) {
    const product = products.find(
        item => Number(item.id) === Number(productId)
    );

    if (!product) {
        alert("Product not found!");
        return;
    }

    document.getElementById("editProductId").value = product.id;
    document.getElementById("adminProductName").value = product.name || "";
    document.getElementById("adminProductCategory").value = product.category || "";
    document.getElementById("adminProductDescription").value = product.description || "";
    document.getElementById("adminProductPrice").value = product.price;
    document.getElementById("adminProductImage").value = product.image || "";
    document.getElementById("adminProductStock").value = product.stock ?? 0;

    document.getElementById("saveProductBtn").textContent = "Update Product";
    document.getElementById("cancelProductEdit").style.display = "inline-block";

    document.getElementById("adminProductForm").scrollIntoView({
        behavior: "smooth"
    });
};


// ADD / UPDATE PRODUCT
async function saveAdminProduct(event) {
    event.preventDefault();

    if (!currentUser || currentUser.role !== "ADMIN" || !getToken()) {
        alert("Admin login required!");
        return;
    }

    const productId = document.getElementById("editProductId").value;

    const productData = {
        name: document.getElementById("adminProductName").value.trim(),
        category: document.getElementById("adminProductCategory").value.trim(),
        description: document.getElementById("adminProductDescription").value.trim(),
        price: Number(document.getElementById("adminProductPrice").value),
        image: document.getElementById("adminProductImage").value.trim(),
        stock: Number(document.getElementById("adminProductStock").value)
    };

    const message = document.getElementById("adminProductMessage");

    if (!productData.name || !productData.category) {
        message.textContent = "Please enter product name and category.";
        return;
    }

    if (!Number.isFinite(productData.price) || productData.price <= 0) {
        message.textContent = "Enter a valid product price.";
        return;
    }

    if (!Number.isInteger(productData.stock) || productData.stock < 0) {
        message.textContent = "Enter a valid stock quantity.";
        return;
    }

    try {
        const result = await apiRequest(
            productId ? `/products/${productId}` : "/products",
            {
                method: productId ? "PUT" : "POST",
                body: JSON.stringify(productData)
            }
        );

        message.textContent = result.message || "Product saved successfully!";

        resetAdminProductForm();

        await loadProducts();
        await loadAdminProducts();

        const totalProducts = document.getElementById("adminTotalProducts");

        if (totalProducts) {
            totalProducts.textContent = products.length;
        }

        alert(result.message || "Product saved successfully!");

    } catch (error) {
        message.textContent = error.message;
        alert(error.message);
    }
}


// DELETE PRODUCT
window.deleteAdminProduct = async function (productId) {
    if (!currentUser || currentUser.role !== "ADMIN" || !getToken()) {
        alert("Admin login required!");
        return;
    }

    const product = products.find(
        item => Number(item.id) === Number(productId)
    );

    if (!product) return;

    const confirmed = confirm(
        `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    try {
        const result = await apiRequest(`/products/${productId}`, {
            method: "DELETE"
        });

        alert(result.message || "Product deleted successfully!");

        await loadProducts();
        await loadAdminProducts();

        const totalProducts = document.getElementById("adminTotalProducts");

        if (totalProducts) {
            totalProducts.textContent = products.length;
        }

    } catch (error) {
        alert(error.message);
    }
};


// -------------------- CHECKOUT --------------------

async function placeOrder(event) {
    event.preventDefault();

    if (!getToken()) {
        alert("Please login before placing an order.");
        closeCheckout();
        openAuthModal();
        return;
    }

    if (!cart.length) {
        alert("Your cart is empty!");
        return;
    }

    const customerName = document.getElementById("customerName").value.trim();
    const phone = document.getElementById("customerPhone").value.trim();
    const deliveryAddress = document.getElementById("customerAddress").value.trim();

    console.log("Checkout details:", {
    customerName,
    phone,
    deliveryAddress
});

    if (!customerName || !phone || !deliveryAddress) {
        alert("Please fill all delivery details.");
        return;
    }

    const items = cart.map(item => ({
        product_id: item.id,
        quantity: item.quantity
    }));

    const total = cart.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0
    );

    try {
        await apiRequest("/orders", {
            method: "POST",
            body: JSON.stringify({
    items: cart.map(item => ({
        productId: item.id,
        quantity: item.quantity
    })),
    customerName: customerName,
    phone: phone,
    deliveryAddress: deliveryAddress
})
        });

        alert("Your order has been placed successfully!");

        cart = [];
        updateCartCount();
        renderCart();

        closeCheckout();

        document.getElementById("checkoutForm")?.reset();

        await loadProducts();

    } catch (error) {
        alert(error.message);
    }
}

function openCheckout() {
    if (!cart.length) {
        alert("Your cart is empty!");
        return;
    }

    if (!getToken()) {
        alert("Please login before checkout.");
        openAuthModal();
        return;
    }

    const overlay = document.getElementById("checkoutOverlay");

    if (overlay) {
        overlay.classList.add("active");
    }
}

function closeCheckout() {
    document.getElementById("checkoutOverlay")?.classList.remove("active");
}

// -------------------- PAGE INITIALIZATION --------------------

document.addEventListener("DOMContentLoaded", () => {

    loadProducts();
    updateCartCount();
    renderCart();
    updateAccountDisplay();
    // LOAD ADMIN DASHBOARD AUTOMATICALLY
    if (currentUser && currentUser.role === "ADMIN") {
    loadAdminDashboard();
}

    // CART OPEN / CLOSE
    document.getElementById("openCart")?.addEventListener("click", () => {
    document.getElementById("cartOverlay")?.classList.add("active");
});

    document.getElementById("closeCart")?.addEventListener("click", () => {
        document.getElementById("cartOverlay")?.classList.remove("active");
    });

    // CHECKOUT
    document.getElementById("checkoutBtn")?.addEventListener("click", openCheckout);
    document.getElementById("closeCheckout")?.addEventListener("click", closeCheckout);

    document.getElementById("checkoutForm")?.addEventListener("submit", placeOrder);

    // PRODUCT SEARCH
document.getElementById("productSearch")?.addEventListener(
    "input",
    filterProducts
);

// CATEGORY FILTER
document.getElementById("categoryFilter")?.addEventListener(
    "change",
    filterProducts
);
// PRODUCT SORTING
document.getElementById("sortFilter")?.addEventListener(
    "change",
    filterProducts
);

    // ACCOUNT DROPDOWN
    const accountBtn = document.getElementById("accountBtn");
    const accountDropdown = document.getElementById("accountDropdown");

    accountBtn?.addEventListener("click", (event) => {
        event.stopPropagation();

        if (!currentUser) {
            openAuthModal();
            return;
        }

        document.getElementById("dropdownUserName").textContent =
            `Hello, ${currentUser.name || "Customer"}!`;

        document.getElementById("dropdownUserEmail").textContent =
            currentUser.email || "";

        accountDropdown.hidden = !accountDropdown.hidden;
    });

    // CLOSE DROPDOWN WHEN CLICKING OUTSIDE
    document.addEventListener("click", (event) => {
        if (
            accountDropdown &&
            !accountDropdown.contains(event.target) &&
            !accountBtn?.contains(event.target)
        ) {
            accountDropdown.hidden = true;
        }
    });

    // MY ACCOUNT
    document.getElementById("myAccountBtn")?.addEventListener("click", () => {
        accountDropdown.hidden = true;

        alert(
            `Name: ${currentUser?.name || "Customer"}\nEmail: ${currentUser?.email || ""}`
        );
    });

    // MY ORDERS
    document.getElementById("dropdownOrdersBtn")?.addEventListener("click", () => {
        accountDropdown.hidden = true;

        const section = document.getElementById("myOrders");

        if (section) {
            section.style.display = "block";
            section.scrollIntoView({ behavior: "smooth" });
            loadMyOrders();
        }
    });

    // LOGOUT
    document.getElementById("dropdownLogoutBtn")?.addEventListener("click", () => {
        accountDropdown.hidden = true;

        if (confirm("Are you sure you want to logout?")) {
            logoutUser();
        }
    });



    
    // SWITCH LOGIN / REGISTER
    const switchAuth = document.getElementById("switchAuth");

    switchAuth?.addEventListener("click", event => {
        event.preventDefault();

        const loginForm = document.getElementById("loginForm");
        const registerForm = document.getElementById("registerForm");

        const isLoginVisible = loginForm.style.display !== "none";

        loginForm.style.display = isLoginVisible ? "none" : "block";
        registerForm.style.display = isLoginVisible ? "block" : "none";

        document.getElementById("authTitle").textContent =
            isLoginVisible ? "Create Account" : "Welcome Back";

        document.getElementById("authSubtitle").textContent =
            isLoginVisible ? "Join the Daily Mart family" : "Login to your account";

        document.getElementById("authSwitchText").textContent =
            isLoginVisible ? "Already have an account?" : "Don't have an account?";

        switchAuth.textContent =
            isLoginVisible ? "Login" : "Register";

        showAuthMessage("");
    });

    document.getElementById("loginForm")?.addEventListener("submit", loginAccount);
    document.getElementById("registerForm")?.addEventListener("submit", registerAccount);

    // MY ORDERS
    document.querySelectorAll('a[href="#myOrders"]').forEach(link => {
        link.addEventListener("click", () => {
            const section = document.getElementById("myOrders");
            if (section) section.style.display = "block";

            loadMyOrders();
        });
    });

    // ADMIN
    document.getElementById("refreshAdminOrders")?.addEventListener(
        "click",
        loadAdminDashboard
    );

    // ADMIN PRODUCT MANAGEMENT
document.getElementById("adminProductForm")?.addEventListener(
    "submit",
    saveAdminProduct
);

document.getElementById("cancelProductEdit")?.addEventListener(
    "click",
    resetAdminProductForm
);

       // PRODUCT DETAILS MODAL
    document.getElementById("closeProductDetails")
        ?.addEventListener("click", closeProductDetails);

    document.getElementById("productDetailsOverlay")
        ?.addEventListener("click", function(event) {
            if (event.target === this) {
                closeProductDetails();
            }
        });

    console.log("DAILY MART frontend loaded successfully!");

});
