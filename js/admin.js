(function () {
  var C = window.APP_CONFIG;
  var client = null;
  var data = [];

  var login = document.getElementById('login');
  var board = document.getElementById('board');
  var loginErr = document.getElementById('loginErr');
  var signOut = document.getElementById('out');
  var categoryFilters = document.getElementById('categoryFilters');
  var attendanceFilters = document.getElementById('attendanceFilters');
  var activeCategory = 'all';
  var activeAttendance = 'all';

  function configured() {
    return C && typeof C.supabaseUrl === 'string' && typeof C.supabaseKey === 'string' &&
      C.supabaseUrl.indexOf('YOUR') === -1 && C.supabaseKey.indexOf('YOUR') === -1;
  }

  if (configured() && window.supabase) {
    client = window.supabase.createClient(C.supabaseUrl, C.supabaseKey);
  } else {
    loginErr.textContent = configured()
      ? 'Could not load Supabase. Check your connection and try again.'
      : 'Supabase is not configured. Add the project URL and publishable key in js/config.js.';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  function render() {
    var attending = 0, declined = 0;
    data.forEach(function (r) {
      var isAttending = r.attend_anniversary || r.attend_party;
      if (isAttending) attending += r.guests;
      else declined += 1;
    });

    var visibleRows = data.filter(function (r) {
      var isAttending = r.attend_anniversary || r.attend_party;
      var matchesCategory = activeCategory === 'all' || r.category === activeCategory;
      var matchesAttendance = activeAttendance === 'all' ||
        (activeAttendance === 'attending' ? isAttending : !isAttending);
      return matchesCategory && matchesAttendance;
    });
    var html = visibleRows.map(function (r) {
      var isAttending = r.attend_anniversary || r.attend_party;
      return '<tr><td data-label="Name">' + esc(r.full_name) + '</td><td data-label="Contact">' +
        esc(r.contact) + '</td><td data-label="Category">' + esc(r.category) +
        '</td><td data-label="Attending">' + (isAttending ? 'Yes' : 'No') +
        '</td><td data-label="Guests">' + r.guests + '</td><td data-label="Note">' +
        esc(r.note) + '</td><td data-label="Date">' +
        new Date(r.created_at).toLocaleDateString() + '</td></tr>';
    }).join('');
    document.getElementById('rows').innerHTML = html ||
      '<tr class="empty-row"><td colspan="7">' +
      (data.length ? 'No RSVPs match these filters.' : 'No responses yet.') + '</td></tr>';
    document.getElementById('sTotal').textContent = data.length;
    document.getElementById('sAttending').textContent = attending;
    document.getElementById('sDeclined').textContent = declined;
  }

  Array.prototype.forEach.call(categoryFilters.querySelectorAll('button[data-category]'), function (button) {
    button.addEventListener('click', function () {
      activeCategory = button.getAttribute('data-category');
      Array.prototype.forEach.call(categoryFilters.querySelectorAll('button[data-category]'), function (filter) {
        filter.setAttribute('aria-pressed', filter === button ? 'true' : 'false');
      });
      render();
    });
  });

  Array.prototype.forEach.call(attendanceFilters.querySelectorAll('button[data-attendance]'), function (button) {
    button.addEventListener('click', function () {
      activeAttendance = button.getAttribute('data-attendance');
      Array.prototype.forEach.call(attendanceFilters.querySelectorAll('button[data-attendance]'), function (filter) {
        filter.setAttribute('aria-pressed', filter === button ? 'true' : 'false');
      });
      render();
    });
  });

  function fetchRows() {
    client.from('rsvps').select('*').order('created_at', { ascending: false }).then(function (res) {
      if (res.error) { loginErr.textContent = 'Could not load RSVPs. Make sure this account has admin access.'; return; }
      data = res.data || [];
      login.classList.add('hide');
      board.classList.remove('hide');
      signOut.classList.remove('hide');
      render();
    }).catch(function () {
      loginErr.textContent = 'Connection error. Please try again.';
    });
  }

  login.addEventListener('submit', function (e) {
    e.preventDefault();
    loginErr.textContent = '';
    if (!client) return;
    client.auth.signInWithPassword({
      email: document.getElementById('email').value.trim(),
      password: document.getElementById('pass').value
    }).then(function (res) {
      if (res.error) { loginErr.textContent = 'Incorrect email or password.'; return; }
      signOut.classList.remove('hide');
      fetchRows();
    }).catch(function () {
      loginErr.textContent = 'Could not connect to Supabase. Please try again.';
    });
  });

  signOut.addEventListener('click', function () {
    if (!client) return;
    client.auth.signOut().then(function (res) {
      if (res.error) { loginErr.textContent = 'Could not sign out. Please try again.'; return; }
      data = [];
      board.classList.add('hide');
      login.classList.remove('hide');
      signOut.classList.add('hide');
    }).catch(function () {
      loginErr.textContent = 'Could not sign out. Please try again.';
    });
  });

  if (client) {
    client.auth.getSession().then(function (res) {
      if (res.error) { loginErr.textContent = 'Could not check the current session. Please sign in again.'; return; }
      if (res.data && res.data.session) {
        signOut.classList.remove('hide');
        fetchRows();
      }
    }).catch(function () {
      loginErr.textContent = 'Could not check the current session. Please sign in again.';
    });
  }
})();
