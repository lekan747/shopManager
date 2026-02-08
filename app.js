// ---------- TAB SWITCHING ----------
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    tabButtons.forEach(b => b.classList.remove('active'));
    tabContents.forEach(c => c.classList.remove('active'));

    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// ---------- STORAGE HELPERS ----------
function getData(key) {
  return JSON.parse(localStorage.getItem(key)) || [];
}

function setData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

// ---------- INITIAL DATA ----------
if (!localStorage.getItem('products')) setData('products', []);
if (!localStorage.getItem('sales')) setData('sales', []);
if (!localStorage.getItem('expenses')) setData('expenses', []);


// ---------- PRODUCTS LOGIC ----------
const productForm = document.getElementById('productForm');
const productTable = document.getElementById('productTable');

function loadProducts() {
  const products = getData('products');
  productTable.innerHTML = '';

  products.forEach(product => {
    const tr = document.createElement('tr');
    const isLowStock = product.quantity <= product.lowStock;

    tr.innerHTML = `
      <td>${product.name}</td>
      <td>${product.category || '-'}</td>
      <td>₦${product.costPrice}</td>
      <td>₦${product.sellPrice}</td>
      <td>${product.quantity}</td>
      <td class="${isLowStock ? 'low-stock' : ''}">
        ${isLowStock ? 'LOW' : 'OK'}
      </td>
      <td>
        <button class="action-btn edit" onclick="editProduct(${product.id})">Edit</button>
        <button class="action-btn restock" onclick="restockProduct(${product.id})">Restock</button>
        <button class="action-btn delete" onclick="deleteProduct(${product.id})">Delete</button>
      </td>
    `;

    productTable.appendChild(tr);
  });
}

productForm.addEventListener('submit', e => {
  e.preventDefault();

  const name = productName.value.trim();
  const category = productCategory.value.trim();
  const costPrice = Number(costPriceInput.value || costPrice.value);
  const sellPrice = Number(sellPriceInput.value || sellPrice.value);
  const quantity = Number(quantityInput.value || quantity.value);
  const lowStock = Number(lowStockInput.value || lowStock.value);

  if (sellPrice < costPrice) {
    alert('Selling price cannot be less than cost price');
    return;
  }

  const products = getData('products');

  if (editingProductId) {
  const product = products.find(p => p.id === editingProductId);

  if (sellPrice < costPrice) {
    alert('Selling price cannot be less than cost price');
    return;
  }

  product.name = name;
  product.category = category;
  product.costPrice = costPrice;
  product.sellPrice = sellPrice;
  product.quantity = quantity;
  product.lowStock = lowStock;

  editingProductId = null;
} else {
  products.push({
    id: Date.now(),
    name,
    category,
    costPrice,
    sellPrice,
    quantity,
    lowStock
  });
}

  setData('products', products);
  productForm.reset();
  loadProducts();
});


//RESTOCK PRODUCT (SAFE)
function restockProduct(id) {
  const amount = prompt('Enter quantity to add:');
  if (!amount) return;

  const qty = Number(amount);
  if (qty <= 0) {
    alert('Invalid quantity');
    return;
  }

  const products = getData('products');
  const product = products.find(p => p.id === id);
  if (!product) return;

  product.quantity += qty;

  setData('products', products);
  loadProducts();
  loadSaleProducts();
}

// DELETE PRODUCT (WITH CONFIRMATION)
function deleteProduct(id) {
  if (!confirm('Delete this product permanently?')) return;

  let products = getData('products');
  products = products.filter(p => p.id !== id);

  setData('products', products);
  loadProducts();
  loadSaleProducts();
}


// Fix for input references
const productName = document.getElementById('productName');
const productCategory = document.getElementById('productCategory');
const costPriceInput = document.getElementById('costPrice');
const sellPriceInput = document.getElementById('sellPrice');
const quantityInput = document.getElementById('quantity');
const lowStockInput = document.getElementById('lowStock');

// EDIT PRODUCT LOGIC
function editProduct(id) {
  const products = getData('products');
  const product = products.find(p => p.id === id);
  if (!product) return;

  productName.value = product.name;
  productCategory.value = product.category;
  costPriceInput.value = product.costPrice;
  sellPriceInput.value = product.sellPrice;
  quantityInput.value = product.quantity;
  lowStockInput.value = product.lowStock;

  editingProductId = id;
}

// Load on startup
loadProducts();


// ---------- SALES LOGIC ----------
const saleProduct = document.getElementById('saleProduct');
const availableStock = document.getElementById('availableStock');
const saleCost = document.getElementById('saleCost');
const salePrice = document.getElementById('salePrice');
const saleQty = document.getElementById('saleQty');
const paymentType = document.getElementById('paymentType');
const customerName = document.getElementById('customerName');
const saleNote = document.getElementById('saleNote');
const salesForm = document.getElementById('salesForm');
const salesTable = document.getElementById('salesTable');

// Load products into sales dropdown
function loadSaleProducts() {
  const products = getData('products');
  saleProduct.innerHTML = '<option value="">Select product</option>';

  products.forEach(p => {
    if (p.quantity > 0) {
      const option = document.createElement('option');
      option.value = p.id;
      option.textContent = `${p.name} (${p.quantity} left)`;
      saleProduct.appendChild(option);
    }
  });
}

// When product is selected
saleProduct.addEventListener('change', () => {
  const products = getData('products');
  const product = products.find(p => p.id == saleProduct.value);

  if (!product) return;

  availableStock.value = product.quantity;
  saleCost.value = product.costPrice;
  salePrice.value = product.sellPrice;
  saleQty.value = 1;
});

// Handle sale submission
salesForm.addEventListener('submit', e => {
  e.preventDefault();

  const products = getData('products');
  const sales = getData('sales');

  const product = products.find(p => p.id == saleProduct.value);
  if (!product) return;

  const qty = Number(saleQty.value);
  const price = Number(salePrice.value);

  if (qty > product.quantity) {
    alert('Not enough stock');
    return;
  }

  if (price < product.costPrice) {
    alert('Selling price cannot be below cost price');
    return;
  }

  if (paymentType.value === 'credit' && customerName.value.trim() === '') {
    alert('Customer name required for credit sales');
    return;
  }

  // Reduce stock
  product.quantity -= qty;

  // Save sale
  sales.push({
    id: Date.now(),
    date: new Date().toLocaleString(),
    product: product.name,
    qty,
    price,
    total: qty * price,
    payment: paymentType.value,
    customer: paymentType.value === 'credit' ? customerName.value : '-',
    note: saleNote.value
  });

  setData('products', products);
  setData('sales', sales);

  salesForm.reset();
  loadProducts();
  loadSaleProducts();
  loadSales();
});

// Display sales
function loadSales() {
  const sales = getData('sales');
  salesTable.innerHTML = '';

  sales.forEach(sale => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${sale.date}</td>
      <td>${sale.product}</td>
      <td>${sale.qty}</td>
      <td>₦${sale.price}</td>
      <td>₦${sale.total}</td>
      <td>${sale.payment}</td>
      <td>${sale.customer}</td>
    `;
    salesTable.appendChild(tr);
  });
}

// Init
loadSaleProducts();
loadSales();
loadReports();


// ---------- REPORTS ----------
let salesChart;
let productChart;

function loadReports() {
  const sales = getData('sales');
  const products = getData('products');

  let totalSales = 0;
  let totalProfit = 0;
  let totalExpenses = 0;

  const productMap = {};
  const dateMap = {};

  sales.forEach(s => {
    totalSales += s.total;

    const product = products.find(p => p.name === s.product);
    if (product) {
      totalProfit += (s.price - product.costPrice) * s.qty;
    }

    // Product count
    productMap[s.product] = (productMap[s.product] || 0) + s.qty;

    // Daily sales
    const day = s.date.split(',')[0];
    dateMap[day] = (dateMap[day] || 0) + s.total;
  });

  const expenses = getData('expenses');
  expenses.forEach(e => totalExpenses += e.amount);

  totalProfit -= totalExpenses;

  document.getElementById('totalSales').textContent = `₦${totalSales}`;
  document.getElementById('totalProfit').textContent = `₦${totalProfit}`;
  document.getElementById('totalTransactions').textContent = sales.length;
  document.getElementById('totalExpenses').textContent = `₦${totalExpenses}`;


  drawSalesChart(dateMap);
  drawProductChart(productMap);
}

// SALES TREND CHART
function drawSalesChart(data) {
  const ctx = document.getElementById('salesChart').getContext('2d');

  if (salesChart) salesChart.destroy();

  salesChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: Object.keys(data),
      datasets: [{
        label: 'Daily Sales (₦)',
        data: Object.values(data),
        borderWidth: 2,
        fill: false
      }]
    }
  });
}

// PRODUCT PERFORMANCE
function drawProductChart(data) {
  const ctx = document.getElementById('productChart').getContext('2d');

  if (productChart) productChart.destroy();

  productChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: Object.keys(data),
      datasets: [{
        label: 'Units Sold',
        data: Object.values(data),
        borderWidth: 1
      }]
    }
  });
}

// Auto-load reports
loadReports();


// ---------- EXPENSES ----------
const expenseForm = document.getElementById('expenseForm');
const expenseTable = document.getElementById('expenseTable');

function loadExpenses() {
  const expenses = getData('expenses');
  expenseTable.innerHTML = '';

  expenses.forEach(exp => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${exp.date}</td>
      <td>${exp.category}</td>
      <td>₦${exp.amount}</td>
      <td>${exp.note || '-'}</td>
    `;
    expenseTable.appendChild(tr);
  });
}

expenseForm.addEventListener('submit', e => {
  e.preventDefault();

  const expenses = getData('expenses');

  expenses.push({
    id: Date.now(),
    date: expenseDate.value,
    category: expenseCategory.value.trim(),
    amount: Number(expenseAmount.value),
    note: expenseNote.value.trim()
  });

  setData('expenses', expenses);
  expenseForm.reset();
  loadExpenses();
  loadReports(); // 🔥 Expenses now affect reports
});

// Init
loadExpenses();


// ---------- CREDIT SYSTEM ----------
const creditTable = document.getElementById('creditTable');
const totalCreditEl = document.getElementById('totalCredit');
const paymentForm = document.getElementById('paymentForm');

function loadCreditDashboard() {
  const sales = getData('sales');
  const payments = getData('payments');

  const creditMap = {};
  let totalCredit = 0;

  // Collect credit sales
  sales.forEach(s => {
    if (s.payment === 'credit') {
      if (!creditMap[s.customer]) {
        creditMap[s.customer] = {
          owed: 0,
          paid: 0
        };
      }
      creditMap[s.customer].owed += s.total;
    }
  });

  // Apply payments
  payments.forEach(p => {
    if (creditMap[p.customer]) {
      creditMap[p.customer].paid += p.amount;
    }
  });

  creditTable.innerHTML = '';

  Object.keys(creditMap).forEach(customer => {
    const data = creditMap[customer];
    const balance = data.owed - data.paid;
    totalCredit += balance;

    let status = 'Unpaid';
    let statusClass = 'unpaid';

    if (data.paid > 0 && balance > 0) {
      status = 'Part-paid';
      statusClass = 'partial';
    }

    if (balance <= 0) {
      status = 'Cleared';
      statusClass = 'paid';
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${customer}</td>
      <td>₦${balance}</td>
      <td class="${statusClass}">${status}</td>
      <td>${balance > 0 ? 'Awaiting' : '✔'}</td>
    `;
    creditTable.appendChild(tr);
  });

  totalCreditEl.textContent = `₦${totalCredit}`;
}

// Handle payment
paymentForm.addEventListener('submit', e => {
  e.preventDefault();

  const payments = getData('payments');

  payments.push({
    id: Date.now(),
    customer: payCustomer.value.trim(),
    amount: Number(payAmount.value),
    date: new Date().toLocaleDateString()
  });

  setData('payments', payments);
  paymentForm.reset();
  loadCreditDashboard();
  loadReports(); // payments affect profit view
});

// Init
loadCreditDashboard();

let editingProductId = null;
