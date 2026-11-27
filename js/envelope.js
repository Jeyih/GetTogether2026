(function () {
  var env = document.getElementById('env');

  setTimeout(function () { env.classList.add('open'); }, 1);
  setTimeout(function () { window.App.enter(); }, 1);
})();
