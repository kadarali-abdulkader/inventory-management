// ---- Data Management Layer ----
class DataStore {
    constructor() {
        this.entities = [
            'products', 'suppliers', 'costs', 'racks', 'stores', 'branches', 'requests'
        ];
        this.initializeData();
    }

    initializeData() {
        this.entities.forEach(entity => {
            if (!localStorage.getItem(entity)) {
                localStorage.setItem(entity, JSON.stringify([]));
            }
        });
        
        // Setup some mock data if empty
        if (this.getAll('products').length === 0) {
            this.add('products', { id: this.generateId(), name: 'Laptop Pro 15"', category: 'Electronics', stock: 24, cost: 1200, supplierId: '', rackId: '' });
            this.add('products', { id: this.generateId(), name: 'Ergonomic Chair', category: 'Furniture', stock: 15, cost: 150, supplierId: '', rackId: '' });
        }
    }

    getAll(entity) {
        return JSON.parse(localStorage.getItem(entity)) || [];
    }

    getById(entity, id) {
        const items = this.getAll(entity);
        return items.find(item => item.id === id);
    }

    add(entity, item) {
        const items = this.getAll(entity);
        item.id = item.id || this.generateId();
        item.createdAt = new Date().toISOString();
        items.push(item);
        localStorage.setItem(entity, JSON.stringify(items));
        return item;
    }

    update(entity, id, updatedItem) {
        const items = this.getAll(entity);
        const index = items.findIndex(item => item.id === id);
        if (index !== -1) {
            items[index] = { ...items[index], ...updatedItem, id }; // preserve ID
            localStorage.setItem(entity, JSON.stringify(items));
            return items[index];
        }
        return null;
    }

    delete(entity, id) {
        let items = this.getAll(entity);
        items = items.filter(item => item.id !== id);
        localStorage.setItem(entity, JSON.stringify(items));
    }

    generateId() {
        return Math.random().toString(36).substring(2, 9);
    }
}

const db = new DataStore();

// ---- App Initialization ----
document.addEventListener('DOMContentLoaded', () => {
    setupTheme();
    setupNavigation();
    loadPage('dashboard');
});

function setupTheme() {
    const themeToggle = document.querySelector('.theme-toggle');
    const storedTheme = localStorage.getItem('inventra-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (storedTheme === 'dark' || (!storedTheme && prefersDark)) {
        document.body.setAttribute('data-theme', 'dark');
        themeToggle.querySelector('i').className = 'fa-regular fa-sun';
    }

    themeToggle.addEventListener('click', () => {
        const currentTheme = document.body.getAttribute('data-theme');
        let newTheme = 'light';
        
        if (currentTheme !== 'dark') {
            newTheme = 'dark';
            document.body.setAttribute('data-theme', 'dark');
            themeToggle.querySelector('i').className = 'fa-regular fa-sun';
        } else {
            document.body.removeAttribute('data-theme');
            themeToggle.querySelector('i').className = 'fa-regular fa-moon';
        }
        
        localStorage.setItem('inventra-theme', newTheme);
        themeToggle.style.transform = 'scale(0.8)';
        setTimeout(() => themeToggle.style.transform = '', 150);
    });
}

function setupNavigation() {
    window.addEventListener('hashchange', () => {
        const hash = window.location.hash.substring(1) || 'dashboard';
        loadPage(hash);
    });

    const initialHash = window.location.hash.substring(1);
    if (initialHash) {
        loadPage(initialHash);
    } else {
        updateActiveLink('dashboard');
    }
}

function updateActiveLink(targetId) {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-target') === targetId) {
            link.classList.add('active');
        }
    });
}

// ---- Routing & Page Loading ----
function loadPage(pageId) {
    const pageContainer = document.getElementById('page-container');
    const pageTitle = document.getElementById('page-title');
    
    updateActiveLink(pageId);
    
    pageContainer.innerHTML = '';
    pageContainer.classList.remove('page-enter');
    void pageContainer.offsetWidth; // trigger reflow
    pageContainer.classList.add('page-enter');

    // Route logic
    const titles = {
        'dashboard': 'Dashboard',
        'products': 'Product Management',
        'suppliers': 'Supplier Management',
        'costs': 'Cost Management',
        'branches': 'Branch Management',
        'stores': 'Store Settings',
        'racks': 'Rack Management',
        'requests': 'Staff Item Requests',
        'approvals': 'Pending Approvals',
        'dispatch': 'Dispatch Items',
        'reports': 'System Reports'
    };
    
    pageTitle.textContent = titles[pageId] || 'Page Not Found';

    if (pageId === 'products') renderProductsPage(pageContainer);
    else if (pageId === 'suppliers') renderSuppliersPage(pageContainer);
    else if (pageId === 'costs') renderCostsPage(pageContainer);
    else if (pageId === 'branches') renderBranchesPage(pageContainer);
    else if (pageId === 'stores') renderStoresPage(pageContainer);
    else if (pageId === 'racks') renderRacksPage(pageContainer);
    else pageContainer.innerHTML = renderEmptyPageMock(pageId, titles[pageId]);
}

// ---- Page Renderers ----

// Products Page
function renderProductsPage(container) {
    const products = db.getAll('products');
    
    let html = `
        <div class="card">
            <div class="card-header">
                <div class="card-title">Inventory List</div>
                <button class="btn btn-primary" onclick="openProductModal()">
                    <i class="fa-solid fa-plus"></i> Add Product
                </button>
            </div>
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Category</th>
                                <th>Stock</th>
                                <th>Cost</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
    `;

    if (products.length === 0) {
        html += `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No products found. Add your first product!</td></tr>`;
    } else {
        products.forEach(p => {
            html += `
                <tr>
                    <td><strong>${p.name}</strong></td>
                    <td>${p.category || '-'}</td>
                    <td>
                        <span style="color: ${p.stock < 10 ? 'var(--danger-color)' : 'var(--text-primary)'}; font-weight: ${p.stock < 10 ? 'bold' : 'normal'}">
                            ${p.stock} units
                        </span>
                    </td>
                    <td>$${Number(p.cost).toFixed(2)}</td>
                    <td>
                        <button class="btn btn-danger btn-sm" onclick="deleteItem('products', '${p.id}', 'products')" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;">
                            <i class="fa-solid fa-trash"></i> Delete
                        </button>
                    </td>
                </tr>
            `;
        });
    }
    html += `</tbody></table></div></div></div>`;
    container.innerHTML = html;
}

// Suppliers Page
function renderSuppliersPage(container) {
    const suppliers = db.getAll('suppliers');
    
    let html = `
        <div class="card">
            <div class="card-header">
                <div class="card-title">Supplier Directory</div>
                <button class="btn btn-primary" onclick="openSupplierModal()">
                    <i class="fa-solid fa-plus"></i> Add Supplier
                </button>
            </div>
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Supplier Name</th>
                                <th>Contact Number</th>
                                <th>Address</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
    `;

    if (suppliers.length === 0) {
        html += `<tr><td colspan="4" style="text-align: center; color: var(--text-muted);">No suppliers found.</td></tr>`;
    } else {
        suppliers.forEach(s => {
            html += `
                <tr>
                    <td><strong>${s.name}</strong></td>
                    <td>${s.contact || '-'}</td>
                    <td>${s.address || '-'}</td>
                    <td>
                        <button class="btn btn-danger btn-sm" onclick="deleteItem('suppliers', '${s.id}', 'suppliers')" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;">
                            <i class="fa-solid fa-trash"></i> Delete
                        </button>
                    </td>
                </tr>
            `;
        });
    }
    html += `</tbody></table></div></div></div>`;
    container.innerHTML = html;
}

// Costs Page
function renderCostsPage(container) {
    const costs = db.getAll('costs');
    
    let html = `
        <div class="card">
            <div class="card-header">
                <div class="card-title">Operational Costs</div>
                <button class="btn btn-primary" onclick="openCostModal()">
                    <i class="fa-solid fa-plus"></i> Record Cost
                </button>
            </div>
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Description</th>
                                <th>Amount ($)</th>
                                <th>Date</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
    `;

    if (costs.length === 0) {
        html += `<tr><td colspan="4" style="text-align: center; color: var(--text-muted);">No costs recorded.</td></tr>`;
    } else {
        costs.forEach(c => {
            const date = new Date(c.createdAt).toLocaleDateString();
            html += `
                <tr>
                    <td><strong>${c.description}</strong></td>
                    <td>$${Number(c.amount).toFixed(2)}</td>
                    <td>${date}</td>
                    <td>
                        <button class="btn btn-danger btn-sm" onclick="deleteItem('costs', '${c.id}', 'costs')" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;">
                            <i class="fa-solid fa-trash"></i> Delete
                        </button>
                    </td>
                </tr>
            `;
        });
    }
    html += `</tbody></table></div></div></div>`;
    container.innerHTML = html;
}

// Branches Page
function renderBranchesPage(container) {
    const branches = db.getAll('branches');
    
    let html = `
        <div class="card">
            <div class="card-header">
                <div class="card-title">Company Branches</div>
                <button class="btn btn-primary" onclick="openBranchModal()">
                    <i class="fa-solid fa-plus"></i> Add Branch
                </button>
            </div>
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Branch Name</th>
                                <th>Location</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
    `;

    if (branches.length === 0) {
        html += `<tr><td colspan="3" style="text-align: center; color: var(--text-muted);">No branches configured.</td></tr>`;
    } else {
        branches.forEach(b => {
            html += `
                <tr>
                    <td><strong>${b.name}</strong></td>
                    <td>${b.location || '-'}</td>
                    <td>
                        <button class="btn btn-danger btn-sm" onclick="deleteItem('branches', '${b.id}', 'branches')" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;">
                            <i class="fa-solid fa-trash"></i> Delete
                        </button>
                    </td>
                </tr>
            `;
        });
    }
    html += `</tbody></table></div></div></div>`;
    container.innerHTML = html;
}

// Stores Page
function renderStoresPage(container) {
    const stores = db.getAll('stores');
    const branches = db.getAll('branches');
    
    let html = `
        <div class="card">
            <div class="card-header">
                <div class="card-title">Internal Stores</div>
                <button class="btn btn-primary" onclick="openStoreModal()">
                    <i class="fa-solid fa-plus"></i> Add Store
                </button>
            </div>
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Store Name</th>
                                <th>Associated Branch</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
    `;

    if (stores.length === 0) {
        html += `<tr><td colspan="3" style="text-align: center; color: var(--text-muted);">No stores configured.</td></tr>`;
    } else {
        stores.forEach(s => {
            const branch = branches.find(b => b.id === s.branchId);
            const branchName = branch ? branch.name : 'Unknown';
            html += `
                <tr>
                    <td><strong>${s.name}</strong></td>
                    <td>${branchName}</td>
                    <td>
                        <button class="btn btn-danger btn-sm" onclick="deleteItem('stores', '${s.id}', 'stores')" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;">
                            <i class="fa-solid fa-trash"></i> Delete
                        </button>
                    </td>
                </tr>
            `;
        });
    }
    html += `</tbody></table></div></div></div>`;
    container.innerHTML = html;
}

// Racks Page
function renderRacksPage(container) {
    const racks = db.getAll('racks');
    const stores = db.getAll('stores');
    
    let html = `
        <div class="card">
            <div class="card-header">
                <div class="card-title">Storage Racks</div>
                <button class="btn btn-primary" onclick="openRackModal()">
                    <i class="fa-solid fa-plus"></i> Add Rack
                </button>
            </div>
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Rack Identifier</th>
                                <th>Location (Store)</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
    `;

    if (racks.length === 0) {
        html += `<tr><td colspan="3" style="text-align: center; color: var(--text-muted);">No racks configured.</td></tr>`;
    } else {
        racks.forEach(r => {
            const store = stores.find(s => s.id === r.storeId);
            const storeName = store ? store.name : 'Unknown';
            html += `
                <tr>
                    <td><strong>${r.name}</strong></td>
                    <td>${storeName}</td>
                    <td>
                        <button class="btn btn-danger btn-sm" onclick="deleteItem('racks', '${r.id}', 'racks')" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;">
                            <i class="fa-solid fa-trash"></i> Delete
                        </button>
                    </td>
                </tr>
            `;
        });
    }
    html += `</tbody></table></div></div></div>`;
    container.innerHTML = html;
}


function renderEmptyPageMock(pageId, title) {
    return `
        <div class="card">
            <div class="card-header">
                <div class="card-title">${title} Overview</div>
                <button class="btn btn-primary" onclick="alert('Module under construction')">
                    <i class="fa-solid fa-plus"></i> Add New
                </button>
            </div>
            <div class="card-body">
                <div style="text-align: center; padding: 4rem 0; color: var(--text-muted);">
                    <i class="fa-solid fa-file-circle-question" style="font-size: 4rem; opacity: 0.5; margin-bottom: 1rem;"></i>
                    <h3>Under Construction</h3>
                    <p style="margin-top: 0.5rem; font-size: 0.875rem;">This module will be implemented next.</p>
                </div>
            </div>
        </div>
    `;
}

// ---- Modals & Actions ----

// Global Modal Helper
function openModal(title, formHtml, onSave) {
    const container = document.getElementById('modal-container');
    container.innerHTML = `
        <div class="modal-backdrop" id="active-modal">
            <div class="modal" style="max-height: 90vh; display: flex; flex-direction: column;">
                <div class="modal-header">
                    <div class="modal-title">${title}</div>
                    <button class="btn-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="modal-body" style="overflow-y: auto;">
                    <form id="dynamic-form" onsubmit="event.preventDefault(); ${onSave}();">
                        ${formHtml}
                        <button type="submit" style="display: none;"></button>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="${onSave}()">Save Entry</button>
                </div>
            </div>
        </div>
    `;
}

function closeModal() {
    const modal = document.getElementById('active-modal');
    if (modal) {
        modal.style.opacity = '0';
        setTimeout(() => modal.remove(), 300);
    }
}

// Generic Delete Action (replaces the individual ones)
window.deleteItem = function(entity, id, returnPage) {
    if (confirm('Are you sure you want to delete this item?')) {
        db.delete(entity, id);
        loadPage(returnPage);
    }
}

// Add Product
window.openProductModal = function() {
    const suppliers = db.getAll('suppliers');
    const racks = db.getAll('racks');
    
    let supplierOptions = '<option value="">Select Supplier</option>';
    suppliers.forEach(s => supplierOptions += `<option value="${s.id}">${s.name}</option>`);
    
    let rackOptions = '<option value="">Select Rack</option>';
    racks.forEach(r => rackOptions += `<option value="${r.id}">${r.name}</option>`);

    const formHtml = `
        <div class="form-group">
            <label class="form-label">Product Name</label>
            <input type="text" id="prod-name" class="form-control" required>
        </div>
        <div class="form-group">
            <label class="form-label">Category</label>
            <input type="text" id="prod-category" class="form-control">
        </div>
        <div style="display: flex; gap: 1rem;">
            <div class="form-group" style="flex: 1;">
                <label class="form-label">Initial Stock</label>
                <input type="number" id="prod-stock" class="form-control" value="0" min="0">
            </div>
            <div class="form-group" style="flex: 1;">
                <label class="form-label">Unit Cost ($)</label>
                <input type="number" id="prod-cost" class="form-control" value="0" min="0" step="0.01">
            </div>
        </div>
        <div class="form-group">
            <label class="form-label">Supplier</label>
            <select id="prod-supplier" class="form-control">${supplierOptions}</select>
        </div>
        <div class="form-group">
            <label class="form-label">Storage Rack</label>
            <select id="prod-rack" class="form-control">${rackOptions}</select>
        </div>
    `;
    openModal('Add New Product', formHtml, 'saveProduct');
}

window.saveProduct = function() {
    const name = document.getElementById('prod-name').value;
    const category = document.getElementById('prod-category').value;
    const stock = Number(document.getElementById('prod-stock').value) || 0;
    const cost = Number(document.getElementById('prod-cost').value) || 0;
    const supplierId = document.getElementById('prod-supplier').value;
    const rackId = document.getElementById('prod-rack').value;

    if (!name) return alert('Product name is required');

    db.add('products', { name, category, stock, cost, supplierId, rackId });
    closeModal();
    loadPage('products');
}

// Add Supplier
window.openSupplierModal = function() {
    const formHtml = `
        <div class="form-group">
            <label class="form-label">Supplier Name</label>
            <input type="text" id="supp-name" class="form-control" required>
        </div>
        <div class="form-group">
            <label class="form-label">Contact Number</label>
            <input type="text" id="supp-contact" class="form-control">
        </div>
        <div class="form-group">
            <label class="form-label">Address</label>
            <textarea id="supp-address" class="form-control" rows="3"></textarea>
        </div>
    `;
    openModal('Add New Supplier', formHtml, 'saveSupplier');
}

window.saveSupplier = function() {
    const name = document.getElementById('supp-name').value;
    const contact = document.getElementById('supp-contact').value;
    const address = document.getElementById('supp-address').value;

    if (!name) return alert('Supplier name is required');

    db.add('suppliers', { name, contact, address });
    closeModal();
    loadPage('suppliers');
}

// Add Cost
window.openCostModal = function() {
    const formHtml = `
        <div class="form-group">
            <label class="form-label">Cost Description</label>
            <input type="text" id="cost-desc" class="form-control" required placeholder="e.g. Shipping Fee, Maintenace">
        </div>
        <div class="form-group">
            <label class="form-label">Amount ($)</label>
            <input type="number" id="cost-amount" class="form-control" required min="0" step="0.01">
        </div>
    `;
    openModal('Record New Cost', formHtml, 'saveCost');
}

window.saveCost = function() {
    const description = document.getElementById('cost-desc').value;
    const amount = Number(document.getElementById('cost-amount').value);

    if (!description || !amount) return alert('All fields are required');

    db.add('costs', { description, amount });
    closeModal();
    loadPage('costs');
}

// Add Branch
window.openBranchModal = function() {
    const formHtml = `
        <div class="form-group">
            <label class="form-label">Branch Name</label>
            <input type="text" id="branch-name" class="form-control" required>
        </div>
        <div class="form-group">
            <label class="form-label">Location</label>
            <input type="text" id="branch-location" class="form-control">
        </div>
    `;
    openModal('Add New Branch', formHtml, 'saveBranch');
}

window.saveBranch = function() {
    const name = document.getElementById('branch-name').value;
    const location = document.getElementById('branch-location').value;

    if (!name) return alert('Branch name is required');

    db.add('branches', { name, location });
    closeModal();
    loadPage('branches');
}

// Add Store
window.openStoreModal = function() {
    const branches = db.getAll('branches');
    let options = '<option value="">Select a Branch</option>';
    branches.forEach(b => options += `<option value="${b.id}">${b.name}</option>`);
    
    const formHtml = `
        <div class="form-group">
            <label class="form-label">Store Name</label>
            <input type="text" id="store-name" class="form-control" required>
        </div>
        <div class="form-group">
            <label class="form-label">Associated Branch</label>
            <select id="store-branch" class="form-control" required>
                ${options}
            </select>
        </div>
    `;
    openModal('Add New Store', formHtml, 'saveStore');
}

window.saveStore = function() {
    const name = document.getElementById('store-name').value;
    const branchId = document.getElementById('store-branch').value;

    if (!name || !branchId) return alert('Store Name and Branch are required');

    db.add('stores', { name, branchId });
    closeModal();
    loadPage('stores');
}

// Add Rack
window.openRackModal = function() {
    const stores = db.getAll('stores');
    let options = '<option value="">Select a Store</option>';
    stores.forEach(s => options += `<option value="${s.id}">${s.name}</option>`);
    
    const formHtml = `
        <div class="form-group">
            <label class="form-label">Rack Identifier/Name</label>
            <input type="text" id="rack-name" class="form-control" required placeholder="e.g. Rack A1">
        </div>
        <div class="form-group">
            <label class="form-label">Located In Store</label>
            <select id="rack-store" class="form-control" required>
                ${options}
            </select>
        </div>
    `;
    openModal('Add New Rack', formHtml, 'saveRack');
}

window.saveRack = function() {
    const name = document.getElementById('rack-name').value;
    const storeId = document.getElementById('rack-store').value;

    if (!name || !storeId) return alert('Rack Name and Store are required');

    db.add('racks', { name, storeId });
    closeModal();
    loadPage('racks');
}
