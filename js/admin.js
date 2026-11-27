(function () {
  var C = window.APP_CONFIG;
  var client = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey);
  var data = [];

  var login = document.getElementById('login');
  var board = document.getElementById('board');
  var loginErr = document.getElementById('loginErr');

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
        (isAttending ? 'Oo' : 'Hindi') + '</td><td>' + r.guests + '</td><td>' +
        esc(r.note) + '</td><td>' + new Date(r.created_at).toLocaleDateString() + '</td></tr>';
    }).join('');
    document.getElementById('rows').innerHTML = html || '<tr><td colspan="6">Wala pang sumasagot.</td></tr>';
    document.getElementById('sTotal').textContent = data.length;
    document.getElementById('sAttending').textContent = attending;
    document.getElementById('sDeclined').textContent = declined;
  }

  function fetchRows() {
    client.from('rsvps').select('*').order('created_at', { ascending: false }).then(function (res) {
      if (res.error) { loginErr.textContent = 'Hindi mabasa ang listahan.'; return; }
      data = res.data;
      login.classList.add('hide');
      board.classList.remove('hide');
      render();
    });
  }

  login.addEventListener('submit', function (e) {
    e.preventDefault();
    loginErr.textContent = '';
    client.auth.signInWithPassword({
      email: document.getElementById('email').value.trim(),
      password: document.getElementById('pass').value
    }).then(function (res) {
      if (res.error) { loginErr.textContent = 'Mali ang email o password.'; return; }
      fetchRows();
    });
  });

  document.getElementById('out').addEventListener('click', function () {
    client.auth.signOut().then(function () {
      board.classList.add('hide');
      login.classList.remove('hide');
    });
  });

  document.getElementById('csv').addEventListener('click', function () {
    var head = ['full_name', 'contact', 'attending', 'guests', 'note', 'created_at'];
    var lines = [head.join(',')].concat(data.map(function (r) {
      var row = {
        full_name: r.full_name,
        contact: r.contact,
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

  client.auth.getSession().then(function (res) {
    if (res.data && res.data.session) fetchRows();
  });
})();
