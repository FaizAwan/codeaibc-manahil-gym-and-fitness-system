/**
 * FitGym SaaS - Main Application Logic
 * Single-file vanilla JS app. All data lives in localStorage (demo mode).
 * No page reloads: views are swapped by showing/hiding sections.
 */

const app = {
  // ----------------------------------------------------------------
  // 1. STATE & DEMO DATA
  // ----------------------------------------------------------------
  state: {
    tenantId: null,
    user: null,
    tenants: [],
    members: [],
    plans: [],
    payments: [],
    attendance: [],
    contactMessages: [],
    currentView: 'home'
  },

  // Seed demo data if localStorage is empty
  initData() {
    const key = 'fitgym_data';
    const stored = localStorage.getItem(key);
    if (stored) {
      this.state = JSON.parse(stored);
      return;
    }

    const now = new Date();
    const future = new Date(now.getFullYear(), now.getMonth() + 6, now.getDate()).toISOString();
    const past = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate()).toISOString();

    this.state = {
      tenantId: null,
      user: null,
      tenants: [
        {
          id: 'tenant_demo',
          name: 'Demo Fitness Center',
          email: 'owner@demo.com',
          phone: '+92 300 0000000',
          city: 'Karachi',
          plan: 'pro',
          status: 'active',
          subscriptionStart: new Date().toISOString(),
          subscriptionEnd: future,
          paymentStatus: 'paid',
          createdAt: new Date().toISOString()
        }
      ],
      members: [
        { id: 'm1', tenantId: 'tenant_demo', name: 'Ali Ahmed', email: 'ali@demo.com', phone: '+92 300 1111111', planId: 'p1', joinDate: new Date().toISOString(), expiryDate: future, status: 'active' },
        { id: 'm2', tenantId: 'tenant_demo', name: 'Sara Khan', email: 'sara@demo.com', phone: '+92 300 2222222', planId: 'p2', joinDate: new Date().toISOString(), expiryDate: past, status: 'expired' }
      ],
      plans: [
        { id: 'p1', tenantId: 'tenant_demo', name: 'Monthly Basic', price: 3000, duration: '1 month', description: 'Gym access only' },
        { id: 'p2', tenantId: 'tenant_demo', name: 'Quarterly Pro', price: 8000, duration: '3 months', description: 'Gym + classes' }
      ],
      payments: [
        { id: 'py1', tenantId: 'tenant_demo', memberId: 'm1', amount: 3000, date: new Date().toISOString(), method: 'cash', status: 'paid' },
        { id: 'py2', tenantId: 'tenant_demo', memberId: 'm2', amount: 8000, date: new Date(Date.now() - 40 * 86400000).toISOString(), method: 'jazzcash', status: 'paid' }
      ],
      attendance: [
        { id: 'a1', tenantId: 'tenant_demo', memberId: 'm1', date: new Date().toISOString().split('T')[0], status: 'present' },
        { id: 'a2', tenantId: 'tenant_demo', memberId: 'm2', date: new Date().toISOString().split('T')[0], status: 'absent' }
      ],
      contactMessages: [],
      currentView: 'home'
    };
    this.save();
  },

  save() {
    localStorage.setItem('fitgym_data', JSON.stringify(this.state));
  },

  // ----------------------------------------------------------------
  // 2. ROUTING / VIEW SWITCHING (no reload)
  // ----------------------------------------------------------------
  show(viewId) {
    // Hide all page sections
    document.querySelectorAll('section[id], main[id]').forEach(el => el.classList.add('hidden'));
    // Show requested view
    const target = document.getElementById(viewId);
    if (target) target.classList.remove('hidden');
    this.state.currentView = viewId;
    window.scrollTo(0, 0);
  },

  navigate(hash) {
    const map = {
      '#home': 'home',
      '#about': 'about',
      '#features': 'features',
      '#services': 'services',
      '#contact': 'contact',
      '#login': null,      // handled by auth modal
      '#signup': null,     // handled by signup modal
      '#dashboard': 'dashboard',
      '#members': 'membersPage',
      '#plans': 'plansPage',
      '#payments': 'paymentsPage',
      '#attendance': 'attendancePage',
      '#reports': 'reportsPage',
      '#admin': 'adminPage',
      '#tenant-settings': 'tenantSettingsPage'
    };
    const target = map[hash];
    if (target) this.show(target);
  },

  // ----------------------------------------------------------------
  // 3. AUTH
  // ----------------------------------------------------------------
  auth: {
    open() {
      document.getElementById('authModal').classList.add('open');
      document.getElementById('authTitle').textContent = 'Login';
      document.getElementById('authBtn').textContent = 'Login';
    },
    close() {
      document.getElementById('authModal').classList.remove('open');
    },
    async submit(e) {
      e.preventDefault();
      const form = e.target;
      const email = form.email.value.trim();
      const password = form.password.value;
      const role = form.role.value;

      // Demo login: check against seeded tenant owner
      const tenant = app.state.tenants.find(t => t.email === email);
      if (tenant && role === 'owner') {
        app.state.user = { id: 'u1', tenantId: tenant.id, email, role: 'owner', name: tenant.name };
        app.state.tenantId = tenant.id;
        app.save();
        app.auth.close();
        app.updateUI();
        app.show('dashboard');
        app.showAlert('Login successful! Welcome, ' + tenant.name, 'success');
        return;
      }

      // Demo member login
      const member = app.state.members.find(m => m.email === email && m.tenantId === app.state.tenantId);
      if (member && role === 'member') {
        app.state.user = { id: member.id, tenantId: member.tenantId, email: member.email, role: 'member', name: member.name };
        app.state.tenantId = member.tenantId;
        app.save();
        app.auth.close();
        app.updateUI();
        app.show('dashboard');
        app.showAlert('Welcome back, ' + member.name, 'success');
        return;
      }

      app.showAlert('Invalid credentials or role for this demo.', 'danger');
    }
  },

  signup: {
    close() {
      document.getElementById('signupModal').classList.remove('open');
    },
    async submit(e) {
      e.preventDefault();
      const form = e.target;
      const gymName = form.gymName.value.trim();
      const email = form.email.value.trim();
      const password = form.password.value;
      const phone = form.phone.value.trim();
      const city = form.city.value.trim();

      if (app.state.tenants.find(t => t.email === email)) {
        app.showAlert('A gym with this email already exists.', 'danger');
        return;
      }

      const now = new Date();
      const end = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate()).toISOString();

      const tenant = {
        id: 'tenant_' + Date.now(),
        name: gymName,
        email,
        phone,
        city,
        plan: 'starter',
        status: 'trial',
        subscriptionStart: now.toISOString(),
        subscriptionEnd: end,
        paymentStatus: 'unpaid',
        createdAt: now.toISOString()
      };

      app.state.tenants.push(tenant);
      app.state.user = { id: 'u_new', tenantId: tenant.id, email, role: 'owner', name: gymName };
      app.state.tenantId = tenant.id;
      app.save();

      app.signup.close();
      app.updateUI();
      app.show('dashboard');
      app.showAlert('Account created! Your subscription is PKR 6,000/month. Please complete payment to activate.', 'info');
    }
  },

  logout() {
    app.state.user = null;
    app.state.tenantId = null;
    app.save();
    app.updateUI();
    app.show('home');
    app.showAlert('Logged out successfully.', 'info');
  },

  // ----------------------------------------------------------------
  // 4. TENANT / SUBSCRIPTION CHECKS
  // ----------------------------------------------------------------
  isSubscriptionActive() {
    if (!app.state.tenantId) return false;
    const tenant = app.state.tenants.find(t => t.id === app.state.tenantId);
    if (!tenant) return false;
    const now = new Date();
    const end = new Date(tenant.subscriptionEnd);
    return tenant.paymentStatus === 'paid' && end > now;
  },

  checkSubscriptionBlock() {
    if (!app.state.user || app.state.user.role !== 'owner') return true;
    if (!this.isSubscriptionActive()) {
      app.show('tenantSettingsPage');
      app.showAlert('Your subscription is expired or unpaid. Please pay PKR 6,000/month to continue using the system.', 'danger');
      return false;
    }
    return true;
  },

  // ----------------------------------------------------------------
  // 5. UI UPDATES
  // ----------------------------------------------------------------
  updateUI() {
    const user = app.state.user;
    const authLinks = document.getElementById('authLinks');
    const userLinks = document.getElementById('userLinks');
    const userName = document.getElementById('userName');
    const tenantBadge = document.getElementById('tenantBadge');
    const navOwner = document.getElementById('navOwner');
    const navTrainer = document.getElementById('navTrainer');
    const navMember = document.getElementById('navMember');

    if (user) {
      if (authLinks) authLinks.classList.add('hidden');
      if (userLinks) userLinks.classList.remove('hidden');
      if (userName) userName.textContent = user.name + ' (' + user.role + ')';
      if (tenantBadge) {
        const tenant = app.state.tenants.find(t => t.id === app.state.tenantId);
        tenantBadge.textContent = tenant ? tenant.name : '';
        tenantBadge.classList.remove('hidden');
      }
      if (navOwner) navOwner.classList.toggle('hidden', user.role !== 'owner');
      if (navTrainer) navTrainer.classList.toggle('hidden', user.role !== 'trainer');
      if (navMember) navMember.classList.toggle('hidden', user.role !== 'member');
    } else {
      if (authLinks) authLinks.classList.remove('hidden');
      if (userLinks) userLinks.classList.add('hidden');
      if (tenantBadge) tenantBadge.classList.add('hidden');
      if (navOwner) navOwner.classList.add('hidden');
      if (navTrainer) navTrainer.classList.add('hidden');
      if (navMember) navMember.classList.add('hidden');
    }
  },

  showAlert(msg, type = 'info') {
    const box = document.getElementById('globalAlert');
    if (!box) return;
    box.textContent = msg;
    box.className = 'alert alert-' + type;
    box.classList.remove('hidden');
    setTimeout(() => box.classList.add('hidden'), 5000);
  },

  // ----------------------------------------------------------------
  // 6. GENERIC CRUD HELPERS (tenant-scoped)
  // ----------------------------------------------------------------
  getByTenant(array) {
    return array.filter(item => item.tenantId === app.state.tenantId);
  },

  addItem(type, obj) {
    if (!app.state.tenantId) return null;
    obj.id = type + '_' + Date.now();
    obj.tenantId = app.state.tenantId;
    obj.createdAt = new Date().toISOString();
    app.state[type].push(obj);
    app.save();
    return obj;
  },

  editItem(type, id, updates) {
    const item = app.state[type].find(i => i.id === id && i.tenantId === app.state.tenantId);
    if (!item) return false;
    Object.assign(item, updates);
    item.updatedAt = new Date().toISOString();
    app.save();
    return true;
  },

  deleteItem(type, id) {
    const idx = app.state[type].findIndex(i => i.id === id && i.tenantId === app.state.tenantId);
    if (idx === -1) return false;
    app.state[type].splice(idx, 1);
    app.save();
    return true;
  },

  // ----------------------------------------------------------------
  // 7. MEMBERS PAGE
  // ----------------------------------------------------------------
  members: {
    render() {
      const list = document.getElementById('membersList');
      const search = document.getElementById('memberSearch').value.toLowerCase();
      const items = app.getByTenant(app.state.members).filter(m =>
        m.name.toLowerCase().includes(search) ||
        m.email.toLowerCase().includes(search) ||
        m.phone.includes(search)
      );

      list.innerHTML = '';
      if (items.length === 0) {
        list.innerHTML = '<div class="empty-state"><h3>No members found</h3><p>Add your first member below.</p></div>';
        return;
      }

      items.forEach(m => {
        const expired = new Date(m.expiryDate) < new Date();
        const rowClass = expired ? 'expired-row' : '';
        const badge = expired ? '<span class="badge badge-danger">Expired</span>' : '<span class="badge badge-success">Active</span>';
        const plan = app.state.plans.find(p => p.id === m.planId);
        const planName = plan ? plan.name : 'No plan';

        list.innerHTML += `
          <tr class="${rowClass}">
            <td>${m.name}</td>
            <td>${m.email}</td>
            <td>${m.phone}</td>
            <td>${planName}</td>
            <td>${new Date(m.expiryDate).toLocaleDateString()}</td>
            <td>${badge}</td>
            <td class="actions">
              <button class="btn btn-outline btn-sm" onclick="app.members.openEdit('${m.id}')">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="app.members.deleteMember('${m.id}')">Delete</button>
            </td>
          </tr>`;
      });
    },

    openAdd() {
      document.getElementById('memberModalTitle').textContent = 'Add Member';
      document.getElementById('memberForm').reset();
      document.getElementById('memberId').value = '';
      const planSelect = document.getElementById('memberPlanId');
      planSelect.innerHTML = app.state.plans.filter(p => p.tenantId === app.state.tenantId)
        .map(p => `<option value="${p.id}">${p.name} - PKR ${p.price}</option>`).join('');
      document.getElementById('memberModal').classList.add('open');
    },

    openEdit(id) {
      const m = app.state.members.find(i => i.id === id && i.tenantId === app.state.tenantId);
      if (!m) return;
      document.getElementById('memberModalTitle').textContent = 'Edit Member';
      document.getElementById('memberId').value = m.id;
      document.getElementById('memberName').value = m.name;
      document.getElementById('memberEmail').value = m.email;
      document.getElementById('memberPhone').value = m.phone;
      document.getElementById('memberPlanId').value = m.planId || '';
      document.getElementById('memberExpiry').value = m.expiryDate;
      document.getElementById('memberModal').classList.add('open');
    },

    submit(e) {
      e.preventDefault();
      const form = e.target;
      const id = form.memberId.value;
      const data = {
        name: form.memberName.value.trim(),
        email: form.memberEmail.value.trim(),
        phone: form.memberPhone.value.trim(),
        planId: form.memberPlanId.value,
        expiryDate: form.memberExpiry.value,
        status: new Date(form.memberExpiry.value) < new Date() ? 'expired' : 'active'
      };

      if (id) app.editItem('members', id, data);
      else app.addItem('members', data);

      document.getElementById('memberModal').classList.remove('open');
      app.members.render();
      app.showAlert('Member saved successfully.', 'success');
    },

    deleteMember(id) {
      if (!confirm('Delete this member?')) return;
      app.deleteItem('members', id);
      app.members.render();
      app.showAlert('Member deleted.', 'success');
    }
  },

  // ----------------------------------------------------------------
  // 8. PLANS PAGE
  // ----------------------------------------------------------------
  plans: {
    render() {
      const list = document.getElementById('plansList');
      const search = document.getElementById('planSearch').value.toLowerCase();
      const items = app.getByTenant(app.state.plans).filter(p =>
        p.name.toLowerCase().includes(search) ||
        p.description.toLowerCase().includes(search)
      );

      list.innerHTML = '';
      if (items.length === 0) {
        list.innerHTML = '<div class="empty-state"><h3>No plans found</h3><p>Add your first plan below.</p></div>';
        return;
      }

      items.forEach(p => {
        list.innerHTML += `
          <tr>
            <td>${p.name}</td>
            <td>PKR ${p.price}</td>
            <td>${p.duration}</td>
            <td>${p.description}</td>
            <td class="actions">
              <button class="btn btn-outline btn-sm" onclick="app.plans.openEdit('${p.id}')">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="app.plans.deletePlan('${p.id}')">Delete</button>
            </td>
          </tr>`;
      });
    },

    openAdd() {
      document.getElementById('planModalTitle').textContent = 'Add Plan';
      document.getElementById('planForm').reset();
      document.getElementById('planId').value = '';
      document.getElementById('planModal').classList.add('open');
    },

    openEdit(id) {
      const p = app.state.plans.find(i => i.id === id && i.tenantId === app.state.tenantId);
      if (!p) return;
      document.getElementById('planModalTitle').textContent = 'Edit Plan';
      document.getElementById('planId').value = p.id;
      document.getElementById('planName').value = p.name;
      document.getElementById('planPrice').value = p.price;
      document.getElementById('planDuration').value = p.duration;
      document.getElementById('planDesc').value = p.description;
      document.getElementById('planModal').classList.add('open');
    },

    submit(e) {
      e.preventDefault();
      const form = e.target;
      const id = form.planId.value;
      const data = {
        name: form.planName.value.trim(),
        price: parseFloat(form.planPrice.value) || 0,
        duration: form.planDuration.value.trim(),
        description: form.planDesc.value.trim()
      };

      if (id) app.editItem('plans', id, data);
      else app.addItem('plans', data);

      document.getElementById('planModal').classList.remove('open');
      app.plans.render();
      app.showAlert('Plan saved successfully.', 'success');
    },

    deletePlan(id) {
      if (!confirm('Delete this plan?')) return;
      app.deleteItem('plans', id);
      app.plans.render();
      app.showAlert('Plan deleted.', 'success');
    }
  },

  // ----------------------------------------------------------------
  // 9. PAYMENTS PAGE
  // ----------------------------------------------------------------
  payments: {
    render() {
      const list = document.getElementById('paymentsList');
      const search = document.getElementById('paymentSearch').value.toLowerCase();
      const items = app.getByTenant(app.state.payments).filter(py =>
        py.amount.toString().includes(search) ||
        py.method.toLowerCase().includes(search) ||
        py.status.toLowerCase().includes(search)
      );

      list.innerHTML = '';
      if (items.length === 0) {
        list.innerHTML = '<div class="empty-state"><h3>No payments found</h3><p>Record your first payment below.</p></div>';
        return;
      }

      items.forEach(py => {
        const member = app.state.members.find(m => m.id === py.memberId);
        list.innerHTML += `
          <tr>
            <td>${member ? member.name : 'Unknown'}</td>
            <td>PKR ${py.amount}</td>
            <td>${new Date(py.date).toLocaleDateString()}</td>
            <td>${py.method}</td>
            <td><span class="badge badge-${py.status === 'paid' ? 'success' : 'warning'}">${py.status}</span></td>
            <td class="actions">
              <button class="btn btn-outline btn-sm" onclick="app.payments.openEdit('${py.id}')">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="app.payments.deletePayment('${py.id}')">Delete</button>
            </td>
          </tr>`;
      });
    },

    openAdd() {
      document.getElementById('paymentModalTitle').textContent = 'Record Payment';
      document.getElementById('paymentForm').reset();
      document.getElementById('paymentId').value = '';
      const memberSelect = document.getElementById('paymentMemberId');
      memberSelect.innerHTML = app.getByTenant(app.state.members)
        .map(m => `<option value="${m.id}">${m.name}</option>`).join('');
      document.getElementById('paymentModal').classList.add('open');
    },

    openEdit(id) {
      const py = app.state.payments.find(i => i.id === id && i.tenantId === app.state.tenantId);
      if (!py) return;
      document.getElementById('paymentModalTitle').textContent = 'Edit Payment';
      document.getElementById('paymentId').value = py.id;
      document.getElementById('paymentMemberId').value = py.memberId;
      document.getElementById('paymentAmount').value = py.amount;
      document.getElementById('paymentDate').value = py.date.split('T')[0];
      document.getElementById('paymentMethod').value = py.method;
      document.getElementById('paymentStatus').value = py.status;
      document.getElementById('paymentModal').classList.add('open');
    },

    submit(e) {
      e.preventDefault();
      const form = e.target;
      const id = form.paymentId.value;
      const data = {
        memberId: form.paymentMemberId.value,
        amount: parseFloat(form.paymentAmount.value) || 0,
        date: form.paymentDate.value,
        method: form.paymentMethod.value,
        status: form.paymentStatus.value
      };

      if (id) app.editItem('payments', id, data);
      else app.addItem('payments', data);

      document.getElementById('paymentModal').classList.remove('open');
      app.payments.render();
      app.showAlert('Payment saved successfully.', 'success');
    },

    deletePayment(id) {
      if (!confirm('Delete this payment?')) return;
      app.deleteItem('payments', id);
      app.payments.render();
      app.showAlert('Payment deleted.', 'success');
    }
  },

  // ----------------------------------------------------------------
  // 10. ATTENDANCE PAGE
  // ----------------------------------------------------------------
  attendance: {
    render() {
      const list = document.getElementById('attendanceList');
      const search = document.getElementById('attendanceSearch').value.toLowerCase();
      const items = app.getByTenant(app.state.attendance).filter(a => {
        const member = app.state.members.find(m => m.id === a.memberId);
        return member && (member.name.toLowerCase().includes(search) || a.status.toLowerCase().includes(search));
      });

      list.innerHTML = '';
      if (items.length === 0) {
        list.innerHTML = '<div class="empty-state"><h3>No attendance records found</h3><p>Mark attendance below.</p></div>';
        return;
      }

      items.forEach(a => {
        const member = app.state.members.find(m => m.id === a.memberId);
        list.innerHTML += `
          <tr>
            <td>${member ? member.name : 'Unknown'}</td>
            <td>${a.date}</td>
            <td><span class="badge badge-${a.status === 'present' ? 'success' : 'danger'}">${a.status}</span></td>
            <td class="actions">
              <button class="btn btn-outline btn-sm" onclick="app.attendance.openEdit('${a.id}')">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="app.attendance.deleteAttendance('${a.id}')">Delete</button>
            </td>
          </tr>`;
      });
    },

    openAdd() {
      document.getElementById('attendanceModalTitle').textContent = 'Mark Attendance';
      document.getElementById('attendanceForm').reset();
      document.getElementById('attendanceId').value = '';
      document.getElementById('attendanceDate').value = new Date().toISOString().split('T')[0];
      const memberSelect = document.getElementById('attendanceMemberId');
      memberSelect.innerHTML = app.getByTenant(app.state.members)
        .map(m => `<option value="${m.id}">${m.name}</option>`).join('');
      document.getElementById('attendanceModal').classList.add('open');
    },

    openEdit(id) {
      const a = app.state.attendance.find(i => i.id === id && i.tenantId === app.state.tenantId);
      if (!a) return;
      document.getElementById('attendanceModalTitle').textContent = 'Edit Attendance';
      document.getElementById('attendanceId').value = a.id;
      document.getElementById('attendanceMemberId').value = a.memberId;
      document.getElementById('attendanceDate').value = a.date;
      document.getElementById('attendanceStatus').value = a.status;
      document.getElementById('attendanceModal').classList.add('open');
    },

    submit(e) {
      e.preventDefault();
      const form = e.target;
      const id = form.attendanceId.value;
      const data = {
        memberId: form.attendanceMemberId.value,
        date: form.attendanceDate.value,
        status: form.attendanceStatus.value
      };

      if (id) app.editItem('attendance', id, data);
      else app.addItem('attendance', data);

      document.getElementById('attendanceModal').classList.remove('open');
      app.attendance.render();
      app.showAlert('Attendance saved successfully.', 'success');
    },

    deleteAttendance(id) {
      if (!confirm('Delete this attendance record?')) return;
      app.deleteItem('attendance', id);
      app.attendance.render();
      app.showAlert('Attendance deleted.', 'success');
    }
  },

  // ----------------------------------------------------------------
  // 11. DASHBOARD
  // ----------------------------------------------------------------
  dashboard: {
    render() {
      if (!app.state.tenantId) return;
      const members = app.getByTenant(app.state.members);
      const plans = app.getByTenant(app.state.plans);
      const payments = app.getByTenant(app.state.payments);
      const attendance = app.getByTenant(app.state.attendance);

      const totalMembers = members.length;
      const activeMembers = members.filter(m => new Date(m.expiryDate) >= new Date()).length;
      const expiredMembers = members.filter(m => new Date(m.expiryDate) < new Date()).length;
      const totalRevenue = payments.reduce((sum, p) => sum + (p.status === 'paid' ? p.amount : 0), 0);
      const today = new Date().toISOString().split('T')[0];
      const todayAttendance = attendance.filter(a => a.date === today).length;

      document.getElementById('statTotalMembers').textContent = totalMembers;
      document.getElementById('statActiveMembers').textContent = activeMembers;
      document.getElementById('statExpiredMembers').textContent = expiredMembers;
      document.getElementById('statRevenue').textContent = 'PKR ' + totalRevenue;
      document.getElementById('statTodayAttendance').textContent = todayAttendance;

      // Expired members warning list
      const expiredList = document.getElementById('expiredMembersList');
      const expired = members.filter(m => new Date(m.expiryDate) < new Date());
      expiredList.innerHTML = '';
      if (expired.length === 0) {
        expiredList.innerHTML = '<p style="color:#065f46;">No expired memberships. All good!</p>';
      } else {
        expired.forEach(m => {
          expiredList.innerHTML += `<p><strong>${m.name}</strong> (${m.email}) - expired on ${new Date(m.expiryDate).toLocaleDateString()}</p>`;
        });
      }
    }
  },

  // ----------------------------------------------------------------
  // 12. REPORTS (printable)
  // ----------------------------------------------------------------
  reports: {
    render() {
      if (!app.state.tenantId) return;
      const members = app.getByTenant(app.state.members);
      const payments = app.getByTenant(app.state.payments);
      const attendance = app.getByTenant(app.state.attendance);

      const memberRows = members.map(m => `
        <tr>
          <td>${m.name}</td>
            <td>${m.email}</td>
          <td>${m.phone}</td>
          <td>${new Date(m.expiryDate).toLocaleDateString()}</td>
          <td>${new Date(m.expiryDate) < new Date() ? 'Expired' : 'Active'}</td>
        </tr>`).join('');

      const paymentRows = payments.map(p => {
        const member = app.state.members.find(m => m.id === p.memberId);
        return `
          <tr>
            <td>${member ? member.name : 'Unknown'}</td>
            <td>PKR ${p.amount}</td>
            <td>${new Date(p.date).toLocaleDateString()}</td>
            <td>${p.method}</td>
            <td>${p.status}</td>
          </tr>`;
      }).join('');

      const attendanceRows = attendance.map(a => {
        const member = app.state.members.find(m => m.id === a.memberId);
        return `
          <tr>
            <td>${member ? member.name : 'Unknown'}</td>
            <td>${a.date}</td>
            <td>${a.status}</td>
          </tr>`;
      }).join('');

      document.getElementById('reportMembers').innerHTML = memberRows;
      document.getElementById('reportPayments').innerHTML = paymentRows;
      document.getElementById('reportAttendance').innerHTML = attendanceRows;
    },

    print() {
      window.print();
    }
  },

  // ----------------------------------------------------------------
  // 13. ADMIN / SUPER ADMIN
  // ----------------------------------------------------------------
  admin: {
    render() {
      const list = document.getElementById('tenantsList');
      list.innerHTML = '';
      app.state.tenants.forEach(t => {
        const active = app.isSubscriptionActiveForTenant(t);
        list.innerHTML += `
          <tr>
            <td>${t.name}</td>
            <td>${t.email}</td>
            <td>${t.city}</td>
            <td>PKR 6,000/month</td>
            <td>${t.paymentStatus}</td>
            <td>${new Date(t.subscriptionEnd).toLocaleDateString()}</td>
            <td>
              <span class="badge badge-${active ? 'success' : 'danger'}">${active ? 'Active' : 'Blocked'}</span>
            </td>
            <td class="actions">
              <button class="btn btn-outline btn-sm" onclick="app.admin.approvePayment('${t.id}')">Approve Payment</button>
            </td>
          </tr>`;
      });
    },

    isSubscriptionActiveForTenant(t) {
      const now = new Date();
      return t.paymentStatus === 'paid' && new Date(t.subscriptionEnd) > now;
    },

    approvePayment(id) {
      const t = app.state.tenants.find(t => t.id === id);
      if (!t) return;
      t.paymentStatus = 'paid';
      t.status = 'active';
      const now = new Date();
      t.subscriptionEnd = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate()).toISOString();
      app.save();
      app.admin.render();
      app.showAlert('Payment approved for ' + t.name, 'success');
    }
  },

  // ----------------------------------------------------------------
  // 14. TENANT SETTINGS / SUBSCRIPTION PAYMENT
  // ----------------------------------------------------------------
  tenantSettings: {
    render() {
      const tenant = app.state.tenants.find(t => t.id === app.state.tenantId);
      if (!tenant) return;
      document.getElementById('tenantName').textContent = tenant.name;
      document.getElementById('tenantEmail').textContent = tenant.email;
      document.getElementById('tenantPlan').textContent = tenant.plan;
      document.getElementById('tenantStatus').textContent = tenant.paymentStatus;
      document.getElementById('tenantEnd').textContent = new Date(tenant.subscriptionEnd).toLocaleDateString();

      const active = app.isSubscriptionActive();
      const blockBox = document.getElementById('tenantBlocked');
      const payBox = document.getElementById('tenantPaymentOptions');
      if (active) {
        blockBox.classList.add('hidden');
        payBox.classList.add('hidden');
      } else {
        blockBox.classList.remove('hidden');
        payBox.classList.remove('hidden');
      }
    },

    simulatePayment(method) {
      const tenant = app.state.tenants.find(t => t.id === app.state.tenantId);
      if (!tenant) return;
      // Demo: mark as paid (in real app, verify with gateway webhook)
      tenant.paymentStatus = 'paid';
      tenant.status = 'active';
      const now = new Date();
      tenant.subscriptionEnd = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate()).toISOString();
      app.save();
      app.tenantSettings.render();
      app.updateUI();
      app.showAlert('Payment via ' + method + ' simulated. Subscription activated for 1 month.', 'success');
    }
  },

  // ----------------------------------------------------------------
  // 15. CONTACT FORM (public)
  // ----------------------------------------------------------------
  contactForm: {
    submit(e) {
      e.preventDefault();
      const form = e.target;
      const msg = {
        id: 'msg_' + Date.now(),
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        message: form.message.value.trim(),
        createdAt: new Date().toISOString()
      };
      app.state.contactMessages.push(msg);
      app.save();
      form.reset();
      const box = document.getElementById('contactMsg');
      box.textContent = 'Thank you! Your message has been sent.';
      box.className = 'alert alert-success';
      box.classList.remove('hidden');
      setTimeout(() => box.classList.add('hidden'), 5000);
    }
  },

  // ----------------------------------------------------------------
  // 16. INIT
  // ----------------------------------------------------------------
  init() {
    this.initData();
    this.updateUI();

    // Wire nav clicks
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', (e) => {
        const hash = a.getAttribute('href');
        if (hash === '#login' || hash === '#signup') return; // modals handled separately
        e.preventDefault();
        this.navigate(hash);
      });
    });

    // Auth modal triggers
    document.querySelectorAll('a[href="#login"]').forEach(a => a.addEventListener('click', (e) => { e.preventDefault(); app.auth.open(); }));
    document.querySelectorAll('a[href="#signup"]').forEach(a => a.addEventListener('click', (e) => { e.preventDefault(); app.signup.close(); app.auth.close(); document.getElementById('signupModal').classList.add('open'); }));

    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', (e) => { e.preventDefault(); app.logout(); });

    // Forms
    const mf = document.getElementById('memberForm');
    if (mf) mf.onsubmit = (e) => app.members.submit(e);
    const pf = document.getElementById('planForm');
    if (pf) pf.onsubmit = (e) => app.plans.submit(e);
    const payf = document.getElementById('paymentForm');
    if (payf) payf.onsubmit = (e) => app.payments.submit(e);
    const af = document.getElementById('attendanceForm');
    if (af) af.onsubmit = (e) => app.attendance.submit(e);

    // Search inputs
    ['memberSearch','planSearch','paymentSearch','attendanceSearch'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', () => {
        if (id === 'memberSearch') app.members.render();
        if (id === 'planSearch') app.plans.render();
        if (id === 'paymentSearch') app.payments.render();
        if (id === 'attendanceSearch') app.attendance.render();
      });
    });

    // Close modals on outside click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('open');
      });
    });

    // Start on home
    this.show('home');
  }
};

// Start app when DOM loads
document.addEventListener('DOMContentLoaded', () => app.init());