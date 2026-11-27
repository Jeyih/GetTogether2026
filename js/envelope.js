(function () {
  var env = document.getElementById('env');

  setTimeout(function () { env.classList.add('open'); }, 2500);
  setTimeout(function () {
    document.getElementById('envelope').classList.add('leaving');
    setTimeout(function () { window.location.replace('invitation.html?from=landing'); }, 400);
  }, 4600);
})();
