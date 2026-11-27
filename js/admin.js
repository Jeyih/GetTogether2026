(function () {
  var C = window.APP_CONFIG;
  var client = null;
  var data = [];

  var login = document.getElementById('login');
  var board = document.getElementById('board');
  var loginErr = document.getElementById('loginErr');

  function configured() {
    return C && typeof C.supabaseUrl === 'string' && typeof C.supabaseKey === 'string' &&
      C.supabaseUrl.indexOf('YOUR') === -1 && C.supabaseKey.indexOf('YOUR') === -1;
  }

  if (configured() && window.supabase) {
    client = window.supabase.createClient(C.supabaseUrl, C.supabaseKey);
  } else {
    loginErr.textContent = configured()
      ? 'Hindi ma-load ang Supabase. Suriin ang koneksyon at subukan muli.'
      : 'Hindi pa nakakonekta ang Supabase. Ilagay ang URL at anon key sa js/config.js.';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  function render() {
    var attending = 0, declined = 0;
    var html = data.map(function (r) {
      var isAttending = r.attend_anniversary || r.attend_party;
      if (isAttending) attending += r.guests;
      else declined += 1;
      return '<tr><td>' + esc(r.full_name) + '</td><td>' + esc(r.contact) + '</td><td>' +
        esc(r.category) + '</td><td>' +
        (isAttending ? 'Oo' : 'Hindi') + '</td><td>' + r.guests + '</td><td>' +
        esc(r.note) + '</td><td>' + new Date(r.created_at).toLocaleDateString() + '</td></tr>';
    }).join('');
    document.getElementById('rows').innerHTML = html || '<tr><td colspan="7">Wala pang sumasagot.</td></tr>';
    document.getElementById('sTotal').textContent = data.length;
    document.getElementById('sAttending').textContent = attending;
    document.getElementById('sDeclined').textContent = declined;
  }

  function fetchRows() {
    client.from('rsvps').select('*').order('created_at', { ascending: false }).then(function (res) {
      if (res.error) { loginErr.textContent = 'Hindi mabasa ang listahan. Tiyaking admin ang account na ito.'; return; }
      data = res.data || [];
      login.classList.add('hide');
      board.classList.remove('hide');
      render();
    }).catch(function () {
      loginErr.textContent = 'Walang koneksyon. Subukan muli.';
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
      if (res.error) { loginErr.textContent = 'Mali ang email o password.'; return; }
      fetchRows();
    }).catch(function () {
      loginErr.textContent = 'Hindi makakonekta sa Supabase. Subukan muli.';
    });
  });

  document.getElementById('out').addEventListener('click', function () {
    if (!client) return;
    client.auth.signOut().then(function (res) {
      if (res.error) { loginErr.textContent = 'Hindi makapag-logout. Subukan muli.'; return; }
      data = [];
      board.classList.add('hide');
      login.classList.remove('hide');
    }).catch(function () {
      loginErr.textContent = 'Hindi makapag-logout. Subukan muli.';
    });
  });

  document.getElementById('csv').addEventListener('click', function () {
    var head = ['full_name', 'contact', 'category', 'attending', 'guests', 'note', 'created_at'];
    var lines = [head.join(',')].concat(data.map(function (r) {
      var row = {
        full_name: r.full_name,
        contact: r.contact,
        category: r.category,
        attending: r.attend_anniversary || r.attend_party,
        guests: r.guests,
        note: r.note,
        created_at: r.created_at
      };
      return head.map(function (k) { return '"' + String(row[k] == null ? '' : row[k]).replace(/"/g, '""') + '"'; }).join(',');
    }));
    var blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'rsvp-guests.csv';
    a.click();
  });

  if (client) {
    client.auth.getSession().then(function (res) {
      if (res.error) { loginErr.textContent = 'Hindi masuri ang kasalukuyang login. Mag-login muli.'; return; }
      if (res.data && res.data.session) fetchRows();
    }).catch(function () {
      loginErr.textContent = 'Hindi masuri ang kasalukuyang login. Mag-login muli.';
    });
  }
})();
