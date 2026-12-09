/* The polish pass (29 Nov 2026), approved by Pastor Anthony on 30 Nov 2026 and now on for everyone. It started as a
   preview behind ?next=1; the styles still hang off html.nx (assets/next.css, linked in every page's head), so this
   script adds that class before the page draws. ?next=0 turns it off in this browser, to see the site as it was. */
(function () {
  var off = false;
  try {
    if (/[?&]next=0(&|$)/.test(location.search)) localStorage.setItem('htg.next', '0');
    if (/[?&]next=1(&|$)/.test(location.search)) localStorage.removeItem('htg.next');
    off = localStorage.getItem('htg.next') === '0';
  } catch (e) {}
  if (off) return;
  document.documentElement.classList.add('nx');
  // small moves the page's own code doesn't know about: "Use it offline" goes to the end of the page (before the
  // footer), and the Academy's notice opens on a tap
  function tidy() {
    var off = document.querySelector('.htg-offline'),
      foot = document.querySelector('footer');
    if (off && foot && !off.dataset.nx && !document.querySelector('.jm-side .htg-offline')) {
      off.dataset.nx = '1';
      foot.parentNode.insertBefore(off, foot);
      off.classList.add('wrap', 'nx-offline');
    }
    var n = document.querySelector('.sem-notice');
    if (n && !n.dataset.nx) {
      n.dataset.nx = '1';
      n.title = 'Tap to read it all';
      n.addEventListener('click', function () {
        n.classList.toggle('nx-open');
      });
    }
  }
  function ready() {
    tidy();
    setTimeout(tidy, 1500);
    setTimeout(tidy, 4000);
  }
  if (document.body) ready();
  else document.addEventListener('DOMContentLoaded', ready);
})();
