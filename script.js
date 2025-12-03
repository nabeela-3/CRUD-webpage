// script.js — modern CRUD UI with client-side search + view modal + nav wiring
const API = '/employees';
const tableBody = document.getElementById('tableBody');
const employeeModalEl = document.getElementById('employeeModal');
const employeeModal = new bootstrap.Modal(employeeModalEl);
const viewModalEl = document.getElementById('viewModal');
const viewModal = new bootstrap.Modal(viewModalEl);
const form = document.getElementById('employeeForm');
const modalTitle = document.getElementById('modalTitle');
const formError = document.getElementById('formError');

let lastRows = []; // cache latest fetched rows
let filteredRows = []; // rows after search filter
let pageSize = 10; // rows per page
let currentPage = 1;

function showSection(id) {
  const navHome = document.getElementById('nav-home');
  const navDashboard = document.getElementById('nav-dashboard');
  const homeSection = document.getElementById('homeSection');
  const dashboardSection = document.getElementById('dashboardSection');

  if (!homeSection || !dashboardSection) return;

  if (id === 'home') {
    homeSection.style.display = '';
    dashboardSection.style.display = 'none';
    if (navHome) navHome.classList.add('active');
    if (navDashboard) navDashboard.classList.remove('active');

    // hide sidebar on home
    document.body.classList.add('no-sidebar');
  } else {
    homeSection.style.display = 'none';
    dashboardSection.style.display = '';
    if (navHome) navHome.classList.remove('active');
    if (navDashboard) navDashboard.classList.add('active');

    // show sidebar on dashboard
    document.body.classList.remove('no-sidebar');
  }

  // accessibility focus
  const target = (id === 'home') ? homeSection : dashboardSection;
  target.setAttribute('tabindex', '-1');
  target.focus();
}

// expose so other inline scripts can call
window.showSection = showSection;

document.addEventListener('DOMContentLoaded', () => {
  const openAddBtn = document.getElementById('openAddBtn');
  if (openAddBtn) openAddBtn.addEventListener('click', openAdd);
  const addTopBtn = document.getElementById('addTopBtn');
  if (addTopBtn) addTopBtn.addEventListener('click', openAdd);
  const refreshBtn = document.getElementById('refreshBtn');
  if (refreshBtn) refreshBtn.addEventListener('click', loadEmployees);
  form.addEventListener('submit', onSave);
  const searchEl = document.getElementById('tableSearch');
  if (searchEl) {
    searchEl.addEventListener('input', onSearch);
  }

  // navigation wiring
  const navHome = document.getElementById('nav-home');
  const navDashboard = document.getElementById('nav-dashboard');
  if (navHome) navHome.addEventListener('click', () => showSection('home'));
  if (navDashboard) navDashboard.addEventListener('click', () => showSection('dashboard'));

  // Get Started / See Dashboard CTA in HTML may exist
  const ctaSeeDemo = document.getElementById('ctaSeeDemo');
  if (ctaSeeDemo) ctaSeeDemo.addEventListener('click', () => showSection('dashboard'));

  // wire duplicate header Add button (if present)
  const addTopBtnHeader = document.getElementById('addTopBtnHeader');
  if (addTopBtn && addTopBtnHeader) {
    addTopBtnHeader.addEventListener('click', () => addTopBtn.click());
  }

    // default to home view and ensure sidebar hidden initially
  showSection('home');
  if (!document.body.classList.contains('no-sidebar')) document.body.classList.add('no-sidebar');

  loadEmployees();
});

async function loadEmployees() {
  try {
    const res = await fetch(API);
    const rows = await res.json();
    lastRows = Array.isArray(rows) ? rows : [];
    filteredRows = lastRows.slice();
    currentPage = 1;
    renderCurrentPage();
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="8" class="text-center text-danger">Failed to load employees</td></tr>`;
    console.error(err);
  }
}

function renderCurrentPage() {
  const total = filteredRows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (currentPage > totalPages) currentPage = totalPages;
  const start = (currentPage - 1) * pageSize;
  const pageRows = filteredRows.slice(start, start + pageSize);
  renderTable(pageRows, start);
  renderPagination(totalPages);
}

function renderPagination(totalPages) {
  const pagWrap = document.querySelector('.table-footer .pagination');
  if (!pagWrap) return;
  // build pagination HTML: Prev, page numbers, Next
  let html = '';
  html += `<button class="page-btn" data-page="prev" ${currentPage===1? 'disabled': ''}>&lt; Prev</button>`;
  for (let i=1;i<=totalPages;i++){
    const active = i===currentPage ? 'active' : '';
    html += `<button class="page-num ${active}" data-page="${i}">${i}</button>`;
  }
  html += `<button class="page-btn" data-page="next" ${currentPage===totalPages? 'disabled': ''}>Next &gt;</button>`;
  pagWrap.innerHTML = html;

  // attach listeners
  pagWrap.querySelectorAll('button[data-page]').forEach(btn => {
    btn.addEventListener('click', (e)=>{
      const p = btn.getAttribute('data-page');
      if (p === 'prev') { if (currentPage>1) currentPage--; }
      else if (p === 'next') { if (currentPage<totalPages) currentPage++; }
      else { currentPage = Number(p); }
      renderCurrentPage();
    });
  });
}

function renderTable(rows, startIndex = 0) {
  const tbody = document.getElementById('tableBody');
  if (!rows || rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted-small">No employees found</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map((r, index) => {
    const globalIndex = startIndex + index + 1;
    const salaryText = r.salary != null ? Number(r.salary).toLocaleString() : '-';
    const ageText = (r.age !== null && r.age !== undefined && r.age !== '') ? r.age : '-';
    const phoneText = r.phone ? r.phone : '-';
    return `
      <tr>
        <td class="col-id">${globalIndex}</td>
        <td class="col-name"><strong>${escapeHtml(r.name || '')}</strong></td>
        <td class="col-age">${escapeHtml(ageText)}</td>
        <td class="col-email" title="${escapeHtml(r.email || '')}">${escapeHtml(r.email || '')}</td>
        <td class="col-phone">${escapeHtml(phoneText)}</td>
        <td class="col-pos">${escapeHtml(r.position || '')}</td>
        <td class="col-sal">${salaryText}</td>
        <td class="col-actions">
          <button class="action-btn action-edit" onclick="onEdit(${r.id})">Edit</button>
          <button class="action-btn action-view" onclick="onView(${r.id})">View</button>
          <button class="action-btn action-delete" onclick="onDelete(${r.id})">Delete</button>
        </td>
      </tr>
    `;
  }).join('');
}

function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function openAdd() {
  clearForm();
  modalTitle.textContent = 'Add Employee';
  document.getElementById('saveBtn').textContent = 'Add';
  employeeModal.show();
}

function clearForm() {
  document.getElementById('empId').value = '';
  document.getElementById('name').value = '';
  document.getElementById('email').value = '';
  document.getElementById('phone').value = '';
  document.getElementById('position').value = '';
  document.getElementById('salary').value = '';
  document.getElementById('age').value = '';
  formError.classList.add('d-none');
}

async function onEdit(id) {
  try {
    const res = await fetch(`${API}/${id}`);
    if (!res.ok) throw new Error('Not found');
    const emp = await res.json();
    document.getElementById('empId').value = emp.id;
    document.getElementById('name').value = emp.name;
    document.getElementById('email').value = emp.email || '';
    document.getElementById('phone').value = emp.phone || '';
    document.getElementById('position').value = emp.position || '';
    document.getElementById('salary').value = emp.salary || '';
    document.getElementById('age').value = emp.age || '';
    modalTitle.textContent = 'Edit Employee';
    document.getElementById('saveBtn').textContent = 'Update';
    formError.classList.add('d-none');
    employeeModal.show();
  } catch (err) {
    alert('Failed to fetch employee for edit');
    console.error(err);
  }
}

async function onView(id) {
  try {
    const res = await fetch(`${API}/${id}`);
    if (!res.ok) throw new Error('Not found');
    const emp = await res.json();
    document.getElementById('v-name').textContent = emp.name || '-';
    document.getElementById('v-age').textContent = (emp.age || '-') ;
    document.getElementById('v-email').textContent = emp.email || '-';
    document.getElementById('v-phone').textContent = emp.phone || '-';
    document.getElementById('v-position').textContent = emp.position || '-';
    document.getElementById('v-salary').textContent = (emp.salary != null ? Number(emp.salary).toLocaleString() : '-');
    viewModal.show();
  } catch (err) {
    alert('Failed to fetch employee details');
    console.error(err);
  }
}

async function onDelete(id) {
  if (!confirm('Delete this employee?')) return;
  try {
    const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
    const text = await res.text();
    if (!res.ok) throw new Error(text || 'Delete failed');
    await loadEmployees();
  } catch (err) {
    alert('Delete failed: ' + err.message);
  }
}

/* safe parse */
async function safeParseResponse(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function onSave(e) {
  e.preventDefault();
  const id = document.getElementById('empId').value;
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const position = document.getElementById('position').value.trim();
  const salary = document.getElementById('salary').value;
  const age = document.getElementById('age').value;
  const phone = document.getElementById('phone').value.trim();

  if (!name || !email) {
    formError.textContent = 'Name and email are required.';
    formError.classList.remove('d-none');
    return;
  }
  formError.classList.add('d-none');

  const payload = { name, email, position: position || null, salary: salary ? Number(salary) : null };
  if (age) payload.age = Number(age);
  const cleanedPhone = phone.replace(/\D/g, '');
  if (cleanedPhone) {
    if (cleanedPhone.length !== 10) {
      formError.textContent = 'Phone number must be exactly 10 digits.';
      formError.classList.remove('d-none');
      return;
    }
    payload.phone = cleanedPhone;
  }

  try {
    let res;
    if (id) {
      res = await fetch(`${API}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    const parsed = await safeParseResponse(res);

    if (!res.ok) {
      const message = (parsed && typeof parsed === 'object' && parsed.error) ? parsed.error :
                      (typeof parsed === 'string' ? parsed : 'Request failed');
      throw new Error(message);
    }

    employeeModal.hide();
    setTimeout(loadEmployees, 200);
  } catch (err) {
    console.error('Save error:', err);
    formError.textContent = 'Error: ' + err.message;
    formError.classList.remove('d-none');
  }
}

/* SEARCH — filters lastRows into filteredRows and re-renders */
function onSearch(e) {
  const q = (e.target.value || '').trim().toLowerCase();
  if (!q) {
    filteredRows = lastRows.slice();
  } else {
    filteredRows = lastRows.filter(r => {
      return (r.name && String(r.name).toLowerCase().includes(q))
        || (r.email && String(r.email).toLowerCase().includes(q))
        || (r.phone && String(r.phone).toLowerCase().includes(q))
        || (r.position && String(r.position).toLowerCase().includes(q))
        || (r.salary && String(r.salary).toLowerCase().includes(q))
        || (String(r.age || '').toLowerCase().includes(q));
    });
  }
  currentPage = 1;
  renderCurrentPage();
}
// helper: sync years
document.getElementById('year').textContent = new Date().getFullYear();
document.getElementById('year-small').textContent = new Date().getFullYear();

// wire hero CTA to show dashboard (uses showSection which toggles sidebar)
document.getElementById('ctaGetStarted').addEventListener('click', () => showSection('dashboard'));


