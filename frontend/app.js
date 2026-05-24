const API_URL = 'http://localhost:3001/api';

let users = [];
let currentUser = null;
let products = [];
let cart = [];

const userSelect = document.getElementById('userSelect');
const addressSelect = document.getElementById('addressSelect');
const productsContainer = document.getElementById('productsContainer');
const cartItemsContainer = document.getElementById('cartItems');
const cartTotalElement = document.getElementById('cartTotal');
const checkoutBtn = document.getElementById('checkoutBtn');
const ordersContainer = document.getElementById('ordersContainer');

async function init() {
    await fetchUsers();
    await fetchProducts();
    setupEventListeners();
}


async function fetchUsers() {
    try {
        const response = await fetch(`${API_URL}/users`);
        users = await response.json();

        users.forEach(user => {
            const option = document.createElement('option');
            option.value = user._id;
            option.textContent = user.name;
            userSelect.appendChild(option);
        });
    } catch (error) {
        console.error('Error fetching users:', error);
    }
}


async function fetchProducts() {
    try {
        const response = await fetch(`${API_URL}/products`);
        products = await response.json();
        renderProducts();
    } catch (error) {
        console.error('Error fetching products:', error);
    }
}


function renderProducts() {
    productsContainer.innerHTML = '';
    products.forEach(product => {
        let detailsHtml = '<ul class="list-unstyled mb-0 small text-muted">';
        for (const [key, value] of Object.entries(product.details)) {
            detailsHtml += `<li><strong>${key}:</strong> ${value}</li>`;
        }
        detailsHtml += '</ul>';

        const productCard = `
            <div class="col-md-6 mb-4">
                <div class="card h-100 shadow-sm">
                    <img src="${product.imageUrl}" class="card-img-top" alt="${product.name}">
                    <div class="card-body">
                        <span class="badge bg-secondary mb-2">${product.category}</span>
                        <h5 class="card-title">${product.name}</h5>
                        <h6 class="card-subtitle mb-2 text-primary">${product.price} zł</h6>
                        <hr>
                        <h6>Specyfikacja:</h6>
                        ${detailsHtml}
                    </div>
                    <div class="card-footer bg-white border-top-0">
                        <button class="btn btn-outline-primary w-100" onclick="addToCart('${product._id}')">
                            Dodaj do koszyka
                        </button>
                    </div>
                </div>
            </div>
        `;
        productsContainer.innerHTML += productCard;
    });
}

const addAddressBtn = document.getElementById('addAddressBtn');
const newStreetInput = document.getElementById('newStreet');
const newCityInput = document.getElementById('newCity');
const closeAddressModalBtn = document.getElementById('closeAddressModal');


function setupEventListeners() {
    userSelect.addEventListener('change', (e) => {
        const userId = e.target.value;
        const deleteBtn = document.getElementById('deleteUserBtn');
        if (userId) {
            currentUser = users.find(u => u._id === userId);
            updateAddressSelect();
            addAddressBtn.disabled = false;
            if (deleteBtn) deleteBtn.disabled = false;
            updateCheckoutState();
        } else {
            currentUser = null;
            addressSelect.innerHTML = '<option value="">Wybierz użytkownika, aby załadować adresy</option>';
            addressSelect.disabled = true;
            addAddressBtn.disabled = true;
            if (deleteBtn) deleteBtn.disabled = true;
            updateCheckoutState();
        }
    });
}


function updateAddressSelect() {
    addressSelect.innerHTML = '';
    if (currentUser && currentUser.addresses) {
        currentUser.addresses.forEach((addr, idx) => {
            const option = document.createElement('option');
            option.value = JSON.stringify(addr);
            option.textContent = `${addr.street}, ${addr.city}`;
            if (addr.isDefault) option.selected = true;
            addressSelect.appendChild(option);
        });
        addressSelect.disabled = false;
    }
}


async function saveNewAddress() {
    if (!currentUser) return;

    const street = newStreetInput.value.trim();
    const city = newCityInput.value.trim();

    if (!street || !city) {
        alert("Wypełnij oba pola adresu!");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/users/${currentUser._id}/addresses`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ street, city })
        });

        if (response.ok) {
            const addedAddress = await response.json();
            if (!currentUser.addresses) currentUser.addresses = [];
            currentUser.addresses.push(addedAddress);

            updateAddressSelect();
            addressSelect.value = JSON.stringify(addedAddress);

            newStreetInput.value = '';
            newCityInput.value = '';
            closeAddressModalBtn.click();
            alert("Nowy adres został dodany!");
        } else {
            alert("Błąd podczas dodawania adresu.");
        }
    } catch (err) {
        console.error("Error adding address:", err);
    }
}


function addToCart(productId) {
    const product = products.find(p => p._id === productId);
    const existingItem = cart.find(item => item._id === productId);

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    renderCart();
}

function removeFromCart(productId) {
    cart = cart.filter(item => item._id !== productId);
    renderCart();
}

function renderCart() {
    cartItemsContainer.innerHTML = '';
    let total = 0;

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<li class="list-group-item text-muted text-center">Twój koszyk jest pusty</li>';
    } else {
        cart.forEach(item => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;

            const li = document.createElement('li');
            li.className = 'list-group-item d-flex justify-content-between lh-sm';
            li.innerHTML = `
                <div>
                    <h6 class="my-0">${item.name}</h6>
                    <small class="text-muted">Ilość: ${item.quantity} x ${item.price} zł</small>
                </div>
                <div class="text-end">
                    <span class="text-muted d-block">${itemTotal} zł</span>
                    <button class="btn btn-sm btn-link text-danger p-0 text-decoration-none" onclick="removeFromCart('${item._id}')">Usuń</button>
                </div>
            `;
            cartItemsContainer.appendChild(li);
        });
    }

    cartTotalElement.textContent = `${total} zł`;
    updateCheckoutState();
}

function updateCheckoutState() {
    const hasItems = cart.length > 0;
    const hasUser = currentUser !== null;
    checkoutBtn.disabled = !(hasItems && hasUser);
}

// Checkout
async function checkout() {
    if (!currentUser || cart.length === 0) return;

    const selectedAddress = JSON.parse(addressSelect.value);
    const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const orderData = {
        userId: currentUser._id,
        items: cart,
        totalAmount: totalAmount,
        shippingAddress: selectedAddress
    };

    try {
        const response = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderData)
        });

        if (response.ok) {
            alert('Zamówienie zostało złożone pomyślnie!');
            cart = [];
            renderCart();
        } else {
            const err = await response.json();
            alert(`Błąd: ${err.error}`);
        }
    } catch (error) {
        console.error('Checkout error:', error);
        alert('Wystąpił błąd podczas składania zamówienia.');
    }
}

// Load Orders
async function loadOrders() {
    if (!currentUser) {
        ordersContainer.innerHTML = '<div class="alert alert-warning">Wybierz użytkownika, aby zobaczyć jego zamówienia.</div>';
        return;
    }

    ordersContainer.innerHTML = '<div class="text-center"><div class="spinner-border text-primary" role="status"></div></div>';

    try {
        const response = await fetch(`${API_URL}/users/${currentUser._id}/orders`);
        const orders = await response.json();

        if (orders.length === 0) {
            ordersContainer.innerHTML = '<div class="alert alert-info">Brak zamówień dla tego użytkownika.</div>';
            return;
        }

        ordersContainer.innerHTML = '';
        orders.forEach(order => {
            const date = new Date(order.createdAt).toLocaleString();

            let itemsHtml = '<ul class="list-group mb-3">';
            order.items.forEach(item => {
                itemsHtml += `
                    <li class="list-group-item d-flex justify-content-between align-items-center">
                        ${item.name}
                        <span class="badge bg-primary rounded-pill">${item.quantity} x ${item.price} zł</span>
                    </li>
                `;
            });
            itemsHtml += '</ul>';

            const orderCard = `
                <div class="card mb-3">
                    <div class="card-header bg-light d-flex justify-content-between align-items-center">
                        <strong>Zamówienie: ${order._id}</strong>
                        <div>
                            ${order.status === 'NEW' ? `<button class="btn btn-sm btn-primary me-2" onclick="fulfillOrder('${order._id}')">Zrealizuj</button>` : ''}
                            <span class="badge ${order.status === 'NEW' ? 'bg-warning text-dark' : 'bg-success'}">${order.status}</span>
                        </div>
                    </div>
                    <div class="card-body">
                        <p class="card-text text-muted mb-2"><small>Data: ${date}</small></p>
                        ${itemsHtml}
                        <div class="row">
                            <div class="col-md-6">
                                <h6>Adres dostawy:</h6>
                                <p class="small text-muted mb-0">
                                    ${order.shippingAddress.street}<br>
                                    ${order.shippingAddress.city}
                                </p>
                            </div>
                            <div class="col-md-6 text-end">
                                <h5>Suma: ${order.totalAmount} zł</h5>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            ordersContainer.innerHTML += orderCard;
        });

    } catch (error) {
        console.error('Error fetching orders:', error);
        ordersContainer.innerHTML = '<div class="alert alert-danger">Błąd pobierania zamówień.</div>';
    }
}

// Admin Functions
async function addNewUser() {
    const name = document.getElementById('newUserName').value.trim();
    const email = document.getElementById('newUserEmail').value.trim();
    if (!name || !email) return alert('Wypełnij imię i email');

    try {
        const response = await fetch(`${API_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email })
        });
        if (response.ok) {
            document.getElementById('newUserName').value = '';
            document.getElementById('newUserEmail').value = '';
            document.getElementById('closeUserModal').click();
            userSelect.innerHTML = '<option value="">Wybierz użytkownika</option>';
            await fetchUsers();
            alert('Dodano użytkownika!');
        } else {
            alert('Błąd dodawania użytkownika');
        }
    } catch (e) {
        console.error(e);
        alert('Błąd dodawania użytkownika');
    }
}

async function deleteUser() {
    if (!currentUser) return;
    if (!confirm(`Na pewno chcesz usunąć użytkownika ${currentUser.name}?`)) return;

    try {
        const response = await fetch(`${API_URL}/users/${currentUser._id}`, {
            method: 'DELETE'
        });
        if (response.ok) {
            userSelect.value = "";
            userSelect.dispatchEvent(new Event('change'));
            userSelect.innerHTML = '<option value="">Wybierz użytkownika</option>';
            await fetchUsers();
            alert('Usunięto użytkownika!');
        }
    } catch (e) {
        console.error(e);
    }
}

async function addNewProduct() {
    const name = document.getElementById('newProdName').value.trim();
    const price = document.getElementById('newProdPrice').value;
    const category = document.getElementById('newProdCategory').value.trim();
    const imageUrl = document.getElementById('newProdImg').value.trim();
    const detailsStr = document.getElementById('newProdDetails').value.trim();

    let details = {};
    if (detailsStr) {
        try {
            details = JSON.parse(detailsStr);
        } catch (e) {
            return alert('Błąd parsowania JSON w specyfikacji');
        }
    }

    if (!name || !price || !category) return alert('Wypełnij wymagane pola (Nazwa, Cena, Kategoria)');

    try {
        const response = await fetch(`${API_URL}/products`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, price, category, imageUrl, details })
        });
        if (response.ok) {
            document.getElementById('newProdName').value = '';
            document.getElementById('newProdPrice').value = '';
            document.getElementById('newProdCategory').value = '';
            document.getElementById('newProdImg').value = '';
            document.getElementById('newProdDetails').value = '';
            document.getElementById('closeProductModal').click();
            await fetchProducts();
            alert('Dodano produkt!');
        }
    } catch (e) {
        console.error(e);
    }
}

async function fulfillOrder(orderId) {
    try {
        const response = await fetch(`${API_URL}/orders/${orderId}/fulfill`, {
            method: 'PUT'
        });
        if (response.ok) {
            loadOrders();
        }
    } catch (e) {
        console.error(e);
    }
}

init();
