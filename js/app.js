(function () {
  var C = window.APP_CONFIG;

  document.getElementById('churchName').textContent = C.churchName;

  function addText(parent, tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = text;
    parent.appendChild(element);
    return element;
  }

  function addCountdown(parent, target) {
    var targetTime = Date.parse(target);
    if (!Number.isFinite(targetTime)) return;

    var countdown = document.createElement('div');
    countdown.className = 'countdown';
    countdown.setAttribute('role', 'timer');
    countdown.setAttribute('aria-label', 'Time remaining until the event');
    countdown.setAttribute('aria-live', 'off');

    var units = [
      { name: 'days', label: 'days' },
      { name: 'hours', label: 'hours' },
      { name: 'minutes', label: 'minutes' },
      { name: 'seconds', label: 'seconds' }
    ];
    var values = {};

    units.forEach(function (unit) {
      var item = document.createElement('div');
      item.className = 'countdown-unit';
      values[unit.name] = addText(item, 'span', 'countdown-value', '00');
      addText(item, 'span', 'countdown-label', unit.label);
      countdown.appendChild(item);
    });

    parent.appendChild(countdown);

    var interval = null;
    function update() {
      var remaining = Math.max(0, targetTime - Date.now());
      var totalSeconds = Math.floor(remaining / 1000);
      values.days.textContent = String(Math.floor(totalSeconds / 86400)).padStart(2, '0');
      values.hours.textContent = String(Math.floor((totalSeconds % 86400) / 3600)).padStart(2, '0');
      values.minutes.textContent = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
      values.seconds.textContent = String(totalSeconds % 60).padStart(2, '0');

      if (remaining === 0 && interval) {
        clearInterval(interval);
        interval = null;
      }
    }

    update();
    if (targetTime > Date.now()) interval = setInterval(update, 1000);
  }

  var box = document.getElementById('events');
  C.events.forEach(function (ev) {
    var el = document.createElement('div');
    el.className = 'panel event';

    var meta = document.createElement('div');
    meta.className = 'event-meta';
    if (ev.month) addText(meta, 'span', 'badge', ev.month);
    if (ev.startsAt) addCountdown(meta, ev.startsAt);
    el.appendChild(meta);

    addText(el, 'h2', '', ev.title);
    if (ev.subtitle) addText(el, 'p', 'event-subtitle', ev.subtitle);

    if (ev.date || ev.time) {
      var date = document.createElement('p');
      if (ev.date) addText(date, 'b', '', ev.date);
      if (ev.date && ev.time) date.appendChild(document.createTextNode(', '));
      if (ev.time) date.appendChild(document.createTextNode(ev.time));
      el.appendChild(date);
    }

    var location = [ev.venue, ev.address].filter(Boolean).join(', ');
    if (location) addText(el, 'p', 'muted', location);

    var image = document.createElement('img');
    image.className = 'event-image';
    image.src = 'pic/GetTogether.jpg';
    image.alt = 'Get Together event';
    el.appendChild(image);

    box.appendChild(el);
  });

  window.App = window.App || {};
  window.App.enter = function () {
    var envelope = document.getElementById('envelope');
    envelope.classList.add('leaving');
    setTimeout(function () {
      envelope.classList.remove('active');
      document.getElementById('app').classList.add('active');
    }, 400);
  };

})();
