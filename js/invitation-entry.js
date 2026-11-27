(function () {
  var params = new URLSearchParams(window.location.search);
  var fromInternalNavigation = params.get('from') === 'nav';
  var fromEnvelope = params.get('from') === 'landing';
  var navigationEntries = window.performance.getEntriesByType('navigation');
  var navigationType = navigationEntries.length ? navigationEntries[0].type : 'navigate';

  if (fromInternalNavigation || fromEnvelope || navigationType === 'back_forward') {
    if (fromInternalNavigation || fromEnvelope) {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    }
    return;
  }

  window.location.replace('index.html');
})();
