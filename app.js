'use strict';

// Application state and safe rendering helpers.
const $ = id => document.getElementById(id);
const storageKey = 'order-dashboard-demo-v1';
const copy = value => JSON.parse(JSON.stringify(value));
const escapeHTML = value => String(value ?? 'Not supplied').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const money = cents => (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const dateLabel = date => new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const groups = {
  status: ['Shipped', 'Pending', 'Processing', 'Cancelled'],
  priority: ['Standard', 'Express', 'Overnight', 'Unknown'],
  payment: ['Paid', 'Pending', 'Unknown']
};
const groupLabels = { status: 'Delivery Status', priority: 'Priority', payment: 'Payment Status' };
const statusIcons = { Shipped: 'local_shipping', Pending: 'schedule', Processing: 'inventory', Cancelled: 'cancel' };
let orders = copy(ORDER_DATA);
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved) && saved.length === ORDER_DATA.length && saved.every(o => ORDER_DATA.some(s => s.id === o.id) && groups.status.includes(o.status))) {
    orders = saved;
  }
} catch (error) {
  // Storage may be unavailable; the application still works in memory.
}
let selected = orders[0].id;
let noticeTimer;

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(orders));
  } catch (error) {
    notify('Changes saved in memory only; browser storage is unavailable.');
  }
}

function icon(name) {
  return `<span class="material-symbols-outlined" aria-hidden="true">${escapeHTML(name)}</span>`;
}

function badge(status) {
  return `<span class="status-badge status-${status.toLowerCase()}">${icon(statusIcons[status])} ${escapeHTML(status)}</span>`;
}

function button(label, symbol, action, primary = false, disabled = false) {
  return `<button type="button" class="btn ${primary ? 'btn-primary' : 'btn-secondary'}" data-action="${action}" ${disabled ? 'disabled' : ''}>${icon(symbol)} ${escapeHTML(label)}</button>`;
}

function infoRow(label, value) {
  return `<div class="info-row"><span class="info-label">${escapeHTML(label)}</span><span class="info-value">${escapeHTML(value)}</span></div>`;
}

// Filter controls use AND across groups and OR within each group.
function renderFilters() {
  $('filter-groups').innerHTML = Object.entries(groups).map(([key, values]) => `
    <fieldset class="filter-group">
      <legend class="filter-group-title">${groupLabels[key]}</legend>
      <label><input type="checkbox" data-all="${key}" checked /> All ${key === 'status' ? 'orders' : key === 'payment' ? 'payments' : 'priorities'}</label>
      ${values.map(value => `<label><input type="checkbox" name="${key}" value="${value}" checked /> ${value === 'Unknown' ? 'Not supplied' : value}</label>`).join('')}
    </fieldset>
  `).join('');
}

function syncFilters() {
  Object.keys(groups).forEach(key => {
    const items = [...document.querySelectorAll(`input[name="${key}"]`)];
    const master = document.querySelector(`[data-all="${key}"]`);
    const count = items.filter(input => input.checked).length;
    master.checked = count === items.length;
    master.indeterminate = count > 0 && count < items.length;
  });
}

function filteredOrders() {
  const query = $('search').value.trim().toLowerCase();
  const allowed = Object.fromEntries(Object.keys(groups).map(key => [key, [...document.querySelectorAll(`input[name="${key}"]:checked`)].map(input => input.value)]));
  const results = orders.filter(order => {
    const matches = [order.id, order.customer, order.tracking, money(order.amount)].join(' ').toLowerCase().includes(query);
    return matches && Object.keys(groups).every(key => allowed[key].includes(order[key]));
  });
  const sorters = {
    newest: (a, b) => b.ordered.localeCompare(a.ordered),
    oldest: (a, b) => a.ordered.localeCompare(b.ordered),
    high: (a, b) => b.amount - a.amount,
    low: (a, b) => a.amount - b.amount,
    name: (a, b) => a.customer.localeCompare(b.customer)
  };
  const sorter = sorters[$('sort').value];
  return sorter ? results.sort(sorter) : results;
}

// Metric and order card components.
function metricCard(label, value, description, symbol, tone = '') {
  return `
    <article class="metric-card ${tone}">
      <div class="metric-top"><h3 class="metric-label">${escapeHTML(label)}</h3>${icon(symbol)}</div>
      <p class="metric-value">${escapeHTML(value)}</p>
      <p class="metric-change">${escapeHTML(description)}</p>
    </article>`;
}

function renderMetrics() {
  const count = status => orders.filter(order => order.status === status).length;
  const share = status => `${(count(status) / orders.length * 100).toFixed(1)}% of loaded orders`;
  const value = orders.filter(order => order.status !== 'Cancelled').reduce((sum, order) => sum + order.amount, 0);
  $('metrics').innerHTML = [
    metricCard('Total Orders', orders.length, 'Loaded sample orders', 'inventory_2'),
    metricCard('Shipped', count('Shipped'), share('Shipped'), 'local_shipping', 'success'),
    metricCard('Processing', count('Processing'), share('Processing'), 'inventory', 'info'),
    metricCard('Cancelled', count('Cancelled'), share('Cancelled'), 'cancel', 'danger'),
    metricCard('Pending Review', count('Pending'), 'Pending fulfillment', 'schedule', 'warning'),
    metricCard('Active Order Value', money(value), 'Excludes cancelled; not collected revenue', 'payments')
  ].join('');
  const progress = count('Shipped') / orders.length * 100;
  $('progress').value = progress;
  $('progress-label').textContent = `${progress.toFixed(1)}%`;
  $('progress-note').textContent = `${count('Shipped')} of ${orders.length} loaded orders are marked shipped (including the delivered sample).`;
}

function orderCard(order) {
  const deliveryIcon = order.status === 'Shipped' ? 'local_shipping' : statusIcons[order.status];
  return `
    <button class="order-item" type="button" data-order="${order.id}" aria-pressed="${selected === order.id}">
      <span class="order-info">
        <span class="order-meta">
          <span class="order-header">${icon('receipt_long')}<span class="order-id">#${order.id}</span></span>
          <span class="order-customer">${escapeHTML(order.customer)}</span>
          <span class="order-details">
            <span>${icon('calendar_today')} Ordered: ${dateLabel(order.ordered)}</span>
            <span>${icon(deliveryIcon)} ${escapeHTML(order.delivery)}</span>
          </span>
        </span>
      </span>
      <span class="order-right">${badge(order.status)}<span class="order-amount">${money(order.amount)}</span></span>
    </button>`;
}

function timelineItem(event) {
  return `
    <div class="timeline-item ${event.state}">
      <div class="timeline-dot">${icon(event.icon)}</div>
      <div class="timeline-content">
        <p class="timeline-title">${escapeHTML(event.title)}</p>
        <p class="timeline-time">${escapeHTML(event.time)}</p>
      </div>
    </div>`;
}

function renderDetail(order) {
  if (!order) {
    $('detail').innerHTML = '<p>No order selected. Adjust your filters to view an order.</p>';
    return;
  }
  const stats = order.customerStats;
  const events = order.timeline.length ? order.timeline : [{ title: `Recorded status: ${order.status}`, time: 'Detailed event history was not supplied.', state: 'current', icon: statusIcons[order.status] }];
  $('detail').innerHTML = `
    <div class="section-heading"><h3>Order details</h3>${badge(order.status)}</div>
    <div class="order-hero"><div><p class="eyebrow">#${order.id}</p><h2>${escapeHTML(order.customer)}</h2></div><strong>${money(order.amount)}</strong></div>
    <div class="customer-header">
      <div class="customer-info">
        <h4 class="customer-name">${icon('person')} ${escapeHTML(order.customer)}</h4>
        ${infoRow('Email', order.email)}
        ${infoRow('Phone', order.phone)}
        ${infoRow('Customer Since', order.since)}
        ${infoRow('Priority', order.priority === 'Unknown' ? 'Not supplied' : order.priority)}
        ${infoRow('Payment Status', order.payment === 'Unknown' ? 'Not supplied' : order.payment)}
      </div>
      <div class="customer-info">
        <h4 class="customer-name">${icon('bar_chart')} Order Statistics</h4>
        ${infoRow('Total Orders', stats?.orders)}
        ${infoRow('Total Spent', stats ? money(stats.spent) : null)}
        ${infoRow('Avg Order Value', stats ? money(stats.average) : null)}
        ${infoRow('Tracking', order.tracking)}
        ${infoRow('Return Request', order.returnRequested ? 'Demo request recorded' : 'None recorded')}
      </div>
    </div>
    <div class="order-timeline">
      <h4>Order Timeline &amp; Status</h4>
      ${events.map(timelineItem).join('')}
    </div>
    <div class="action-buttons">
      ${button('Send status update', 'mail', 'update', false, !order.email)}
      ${button('Print label preview', 'print', 'print')}
      ${button('Contact Customer', 'call', 'contact', false, !order.email && !order.phone)}
      ${button('Process Return', 'assignment_return', 'return', false, order.status !== 'Shipped' || order.returnRequested)}
      ${button('Manage order', 'edit', 'manage', true)}
    </div>
    <p class="scope-note">Actions are local demonstrations. No carrier, payment or messaging service is connected.</p>`;
}

function render() {
  renderMetrics();
  const visible = filteredOrders();
  if (!visible.some(order => order.id === selected)) selected = visible[0]?.id ?? null;
  $('orders').innerHTML = visible.length ? visible.map(orderCard).join('') : '<p class="customer-panel">No matching orders. Try resetting your filters.</p>';
  $('count').textContent = `Showing ${visible.length} of ${orders.length} orders`;
  $('export').disabled = !visible.length;
  renderDetail(visible.find(order => order.id === selected));
}

// Dialogs and local business workflows.
function notify(message) {
  $('notice').textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 4500);
}

function openDialog(title, content) {
  $('dialog-title').textContent = title;
  $('dialog-body').innerHTML = content;
  $('dialog').showModal();
}

function addEvent(order, title) {
  order.timeline = order.timeline.map(event => event.state === 'current' ? { ...event, state: 'completed' } : event);
  // Preserve historical facts, including uncompleted future milestones.
  order.timeline.push({ title, time: `Demo change: ${new Date().toLocaleString()}`, state: 'current', icon: 'edit_note' });
}

function commit(order, event, message) {
  addEvent(order, event);
  $('dialog').close();
  save();
  render();
  notify(message);
}

function options(values, current) {
  return values.map(value => `<option ${value === current ? 'selected' : ''}>${escapeHTML(value)}</option>`).join('');
}

function manage(order) {
  openDialog('Manage order', `
    <form id="manage-form">
      <p>Update demo fulfillment, priority and payment labels. No real shipment or payment will occur.</p>
      <label>Status<select name="status">${options(groups.status, order.status)}</select></label>
      <label>Priority<select name="priority">${options(groups.priority, order.priority)}</select></label>
      <label>Payment<select name="payment">${options(groups.payment, order.payment)}</select></label>
      <button class="btn btn-primary" type="submit">Save changes</button>
    </form>`);
  $('manage-form').addEventListener('submit', event => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const previous = order.status;
    Object.assign(order, fields);
    if (previous !== order.status) order.delivery = `Demo status: ${order.status}`;
    commit(order, `Order updated: ${order.status} / ${order.priority} / ${order.payment}`, 'Demo order updated.');
  });
}

function handleAction(action, order) {
  if (action === 'manage') return manage(order);
  if (action === 'update' && order.email) {
    openDialog('Send status update', `<p>To: ${escapeHTML(order.email)}</p><p>Order #${order.id} is currently ${escapeHTML(order.status)}.</p><p>No real email will be sent.</p><button class="btn btn-primary" id="confirm-action">Record demo update</button>`);
    $('confirm-action').onclick = () => commit(order, 'Status update simulated', 'Demo status update recorded. No email sent.');
  }
  if (action === 'contact') {
    openDialog('Customer contact', `${infoRow('Email', order.email)}${infoRow('Phone', order.phone)}<p>Sample contact details only. No call or email will be initiated.</p>`);
  }
  if (action === 'return' && order.status === 'Shipped' && !order.returnRequested) {
    openDialog('Process return', `<p>Record a simulated return request for #${order.id}? This does not issue a refund or change shipment status.</p><button class="btn btn-primary" id="confirm-action">Confirm demo return</button>`);
    $('confirm-action').onclick = () => {
      order.returnRequested = true;
      commit(order, 'Return requested (demo)', 'Demo return request recorded.');
    };
  }
  if (action === 'print') {
    openDialog('Order label preview — not for shipping', `<p>DEMO LABEL — NOT VALID FOR SHIPPING</p>${infoRow('Order', order.id)}${infoRow('Customer', order.customer)}${infoRow('Tracking', order.tracking)}<p>Shipping address and carrier label were not supplied.</p><button class="btn btn-primary" id="print-label">Print preview</button>`);
    $('print-label').onclick = () => {
      document.body.classList.add('print-label');
      window.print();
      document.body.classList.remove('print-label');
    };
  }
}

// CSV export: filtered records with quoted cells.
function exportCSV() {
  const quote = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const rows = [['Order ID', 'Customer', 'Amount USD', 'Order date', 'Delivery status', 'Priority', 'Payment status', 'Tracking', 'Return requested'], ...filteredOrders().map(order => [order.id, order.customer, (order.amount / 100).toFixed(2), order.ordered, order.status, order.priority, order.payment, order.tracking, order.returnRequested ? 'Yes' : 'No'])];
  const url = URL.createObjectURL(new Blob([rows.map(row => row.map(quote).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'orders-demo.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Appearance preference is separate from order data.
const themeKey = 'dispatch-theme-v1';
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let explicitTheme = null;
try {
  const savedTheme = localStorage.getItem(themeKey);
  if (savedTheme === 'light' || savedTheme === 'dark') explicitTheme = savedTheme;
} catch (error) {
  // Appearance still works when storage is blocked.
}

function applyTheme(theme) {
  const dark = theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('theme-toggle').setAttribute('aria-pressed', String(dark));
  $('theme-toggle').title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  $('theme-icon').textContent = dark ? 'light_mode' : 'dark_mode';
  $('theme-label').textContent = dark ? 'Light mode' : 'Dark mode';
}

applyTheme(explicitTheme || (systemTheme.matches ? 'dark' : 'light'));
$('theme-toggle').addEventListener('click', () => {
  explicitTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(explicitTheme);
  try {
    localStorage.setItem(themeKey, explicitTheme);
  } catch (error) {
    // The selected appearance is retained for this page session.
  }
});
systemTheme.addEventListener('change', event => {
  if (!explicitTheme) applyTheme(event.matches ? 'dark' : 'light');
});

// Event delegation and initialization.
renderFilters();
$('filters').addEventListener('change', event => {
  const key = event.target.dataset.all;
  if (key) document.querySelectorAll(`input[name="${key}"]`).forEach(input => { input.checked = event.target.checked; });
  syncFilters();
  render();
});
$('filters').addEventListener('reset', event => {
  event.preventDefault();
  renderFilters();
  $('search').value = '';
  $('sort').value = 'original';
  render();
});
$('search').addEventListener('input', render);
$('sort').addEventListener('change', render);
$('orders').addEventListener('click', event => {
  const card = event.target.closest('[data-order]');
  if (!card) return;
  selected = card.dataset.order;
  render();
  if (window.matchMedia('(min-width: 1024px)').matches) {
    document.querySelector(`[data-order="${selected}"]`)?.focus();
  } else {
    $('detail').focus({ preventScroll: true });
    $('detail').scrollIntoView({ block: 'start' });
  }
});
$('detail').addEventListener('click', event => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  const order = orders.find(item => item.id === selected);
  if (action && order) handleAction(action, order);
});
$('close-dialog').addEventListener('click', () => $('dialog').close());
$('export').addEventListener('click', exportCSV);
$('restore').addEventListener('click', () => {
  openDialog('Restore demo data', '<p>Discard all local changes and restore the six original orders?</p><button class="btn btn-primary" id="confirm-restore">Restore</button>');
  $('confirm-restore').onclick = () => {
    orders = copy(ORDER_DATA);
    selected = orders[0].id;
    $('dialog').close();
    save();
    $('filters').reset();
    notify('Original demo data restored.');
  };
});
render();
