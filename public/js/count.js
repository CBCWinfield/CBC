// Head count: the total adds up as the numbers are typed (src/checkin/headcount.js).
(function () {
  var form = document.getElementById('hc-form'), out = document.getElementById('hc-total');
  if (!form || !out) return;
  var sum = function () {
    var n = 0;
    form.querySelectorAll('[data-hc-n]').forEach(function (i) { var v = parseInt(i.value, 10); if (v > 0) n += v; });
    out.textContent = n;
  };
  form.addEventListener('input', sum);
  sum();
})();
