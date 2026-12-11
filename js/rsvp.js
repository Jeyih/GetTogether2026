(function () {
  var C = window.APP_CONFIG;
  var KEY = 'church-rsvp-2026-get-together';
  var client = null;

  document.getElementById('churchName').textContent = C.churchName;

  function configured() {
    return C && typeof C.supabaseUrl === 'string' && typeof C.supabaseKey === 'string' &&
      C.supabaseUrl.indexOf('YOUR') === -1 && C.supabaseKey.indexOf('YOUR') === -1;
  }
  if (configured() && window.supabase) {
    client = window.supabase.createClient(C.supabaseUrl, C.supabaseKey);
  }

  var form = document.getElementById('form');
  var formWrap = document.getElementById('formWrap');
  var done = document.getElementById('done');
  var err = document.getElementById('err');
  var attendYes = document.getElementById('attendYes');
  var attendNo = document.getElementById('attendNo');
  var categoryBox = document.getElementById('categoryBox');
  var submit = document.getElementById('submit');
  var firstNameInput = document.getElementById('firstName');
  var lastNameInput = document.getElementById('lastName');
  var noteInput = document.getElementById('note');
  var noteLabel = document.getElementById('noteLabel');
  var noteError = document.getElementById('noteError');
  var firstNameError = document.getElementById('firstNameError');
  var lastNameError = document.getElementById('lastNameError');
  var contactError = document.getElementById('contactError');
  var categoryError = document.getElementById('categoryError');

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function load() {
    try { var v = localStorage.getItem(KEY); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function save(d) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
  }
  function clear() {
    try { localStorage.removeItem(KEY); } catch (e) {}
  }

  var contact = document.getElementById('contact');
  contact.addEventListener('input', function () {
    var entered = contact.value;
    contact.value = entered.replace(/\D/g, '');
    if (entered !== contact.value) {
      contactError.textContent = 'Numero lamang ang ilagay sa contact number.';
      contact.setAttribute('aria-invalid', 'true');
    } else {
      contactError.textContent = '';
      contact.removeAttribute('aria-invalid');
    }
  });

  function validateName(input, error, label, showEmpty) {
    var length = input.value.trim().length;
    var invalid = length < 3;
    var showError = invalid && (showEmpty || input.dataset.touched === 'true');
    error.textContent = showError
      ? label + ' ay dapat may hindi bababa sa 3 character.'
      : '';
    if (showError) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    return !invalid;
  }

  [firstNameInput, lastNameInput].forEach(function (input) {
    var error = input === firstNameInput ? firstNameError : lastNameError;
    var label = input === firstNameInput ? 'Pangalan' : 'Apelyido';
    input.addEventListener('input', function () {
      input.dataset.touched = 'true';
      validateName(input, error, label, false);
    });
    input.addEventListener('blur', function () {
      input.dataset.touched = 'true';
      validateName(input, error, label, true);
    });
  });

  function ticket(d) {
    var yes = d.attend_anniversary || d.attend_party;
    done.innerHTML =
      '<div class="ticket">' +
      '<h2>' + (yes ? 'Salamat, nakatala ka na!' : 'Salamat sa pagsagot') + '</h2>' +
      '<div class="who">' + esc(d.full_name) + '</div>' +
      (yes
        ? '<p>Get Together · Ika-10 Anibersaryo at Year-End Celebration</p><p>Hinihintay ka namin.</p>'
        : '<p>Naiintindihan namin. Sana ay magkita tayo sa susunod.</p>') +
      '</div>' +
      '<div class="actions"><button class="btn ghost block" id="edit" type="button">Magpadala ng bagong sagot</button></div>';
    formWrap.classList.add('hide');
    done.classList.remove('hide');
    document.getElementById('edit').addEventListener('click', function () {
      clear();
      done.classList.add('hide');
      formWrap.classList.remove('hide');
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstName = firstNameInput.value.trim();
    var lastName = lastNameInput.value.trim();
    var fullName = firstName + ' ' + lastName;
    var phone = contact.value.trim();
    var note = noteInput.value.trim();
    err.textContent = '';
    if (!validateName(firstNameInput, firstNameError, 'Pangalan', true)) { firstNameInput.focus(); return; }
    if (!validateName(lastNameInput, lastNameError, 'Apelyido', true)) { lastNameInput.focus(); return; }
    if (fullName.length > 120) {
      lastNameError.textContent = 'Masyadong mahaba ang pinagsamang pangalan.';
      lastNameInput.setAttribute('aria-invalid', 'true');
      lastNameInput.focus();
      return;
    }
    if (phone && !/^\d+$/.test(phone)) {
      contactError.textContent = 'Numero lamang ang ilagay sa contact number.';
      contact.setAttribute('aria-invalid', 'true');
      contact.focus();
      return;
    }
    var going = attendYes.checked;
    if (!going && !note) {
      noteError.textContent = 'Ilagay kung bakit hindi ka makakadalo.';
      noteInput.setAttribute('aria-invalid', 'true');
      noteInput.focus();
      return;
    }
    var selectedCategory = form.querySelector('input[name="category"]:checked');
    if (!selectedCategory) {
      categoryError.textContent = 'Pumili ng kategorya.';
      categoryBox.querySelector('input').focus();
      return;
    }
    if (!client) {
      err.textContent = configured()
        ? 'Hindi ma-load ang Supabase. Suriin ang koneksyon at subukan muli.'
        : 'Hindi pa nakakonekta ang Supabase. Ilagay ang URL at anon key sa js/config.js.';
      return;
    }
    var row = {
      full_name: fullName,
      contact: phone || null,
      guests: going ? 1 : 0,
      attend_anniversary: going,
      attend_party: going,
      category: selectedCategory.value,
      note: note || null
    };
    submit.disabled = true;
    submit.textContent = 'Ipinapadala...';
    client.from('rsvps').insert(row).then(function (res) {
      submit.disabled = false;
      submit.textContent = 'Ipadala ang RSVP';
      if (res.error) { err.textContent = 'Hindi naipadala ang RSVP. Subukan muli.'; return; }
      save(row);
      ticket(row);
    }, function () {
      submit.disabled = false;
      submit.textContent = 'Ipadala ang RSVP';
      err.textContent = 'Walang koneksyon. Subukan muli.';
    });
  });

  function toggleCategory() {
    noteInput.required = attendNo.checked;
    noteInput.placeholder = attendNo.checked
      ? 'Bakit hindi ka makakadalo?'
      : 'May nais ka bang idagdag?';
    noteLabel.textContent = attendNo.checked ? 'Dahilan (kinakailangan)' : 'Tala (opsyonal)';
    if (!attendYes.checked) {
      categoryError.textContent = '';
    } else {
      noteError.textContent = '';
      noteInput.removeAttribute('aria-invalid');
    }
  }
  noteInput.addEventListener('input', function () {
    if (noteInput.value.trim()) {
      noteError.textContent = '';
      noteInput.removeAttribute('aria-invalid');
    }
  });
  categoryBox.addEventListener('change', function () {
    categoryError.textContent = '';
  });
  attendYes.addEventListener('change', toggleCategory);
  attendNo.addEventListener('change', toggleCategory);
  toggleCategory();

  var prev = load();
  if (prev) ticket(prev);
})();
