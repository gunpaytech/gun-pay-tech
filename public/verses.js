/* Home page: rotates the scripture on the pistol (one engraved photo per verse,
   cross-faded) and the caption below it every minute. Without JavaScript,
   Psalm 144:1 simply stays in place. */
(function () {
  var VERSES = [
    { ref: 'Psalm 144:1', text: 'Praise be to the Lord my Rock, who trains my hands for war, my fingers for battle.' },
    { ref: 'Ephesians 6:13', text: 'Therefore put on the full armor of God, so that when the day of evil comes, you may be able to stand your ground, and after you have done everything, to stand.' },
    { ref: 'Colossians 3:17', text: 'And whatever you do, whether in word or deed, do it all in the name of the Lord Jesus, giving thanks to God the Father through him.' }
  ];
  var INTERVAL_MS = 60000;
  var FADE_MS = 600;

  function init() {
    var figure = document.querySelector('.verse-plate');
    if (!figure) return;
    figure = figure.parentNode;
    var images = figure.querySelectorAll('.verse-img');
    var text = figure.querySelector('.verse-text');
    var ref = figure.querySelector('.verse-ref');
    if (images.length !== VERSES.length || !text || !ref) return;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var index = 0;

    function show(i) {
      var v = VERSES[i];
      text.textContent = '“' + v.text + '”';
      ref.textContent = v.ref.toUpperCase();
    }

    function showImage(i) {
      for (var k = 0; k < images.length; k++) {
        images[k].classList.toggle('is-active', k === i);
      }
    }

    function next() {
      index = (index + 1) % VERSES.length;
      showImage(index);
      if (reduceMotion) { show(index); return; }
      figure.classList.add('verse-fading');
      setTimeout(function () {
        show(index);
        figure.classList.remove('verse-fading');
      }, FADE_MS);
    }

    // Reserve room for the longest verse so the page below doesn't shift
    // each time the caption changes.
    var caption = text.parentNode;
    function reserveHeight() {
      caption.style.minHeight = '';
      var tallest = 0;
      for (var i = 0; i < VERSES.length; i++) {
        show(i);
        tallest = Math.max(tallest, caption.offsetHeight);
      }
      show(index);
      caption.style.minHeight = tallest + 'px';
    }
    reserveHeight();
    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(reserveHeight, 200);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserveHeight);

    setInterval(next, INTERVAL_MS);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
