/* Letter.render(q): the letter, with q already written. Letter.send(box): it goes into the envelope. */
window.Letter = {
  render: function (q) {
    return '<article class="ltr" id="ltr"><div class="to">To hello@rejectly.pro<br>A person reads every one.</div><div class="dear">Dear Rejectly,</div>' +
      '<textarea id="lbody" rows="4" aria-label="Your letter">' + (q || '') + '</textarea>' +
      '<div class="sig"><span>From</span><input id="lmail" type="email" placeholder="your email, so we can write back" aria-label="Your email"></div></article>';
  },
  valid: function () { var m = document.getElementById('lmail'), b = document.getElementById('lbody'); return !!(m && b && /.+@.+\..+/.test(m.value) && b.value.trim().length > 3); },
  send: function (box) {
    var b = document.getElementById('lbody').value.trim(), m = document.getElementById('lmail').value.trim();
    var d = new Date(), mo = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][d.getMonth()];
    var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    box.innerHTML = '<div class="env"><div class="bk"></div><div class="lt">Dear Rejectly,<br><br>' + esc(b).replace(/\n/g, '<br>') + '</div><div class="fr"></div><div class="fl"></div><div class="ad">Rejectly<br>hello@rejectly.pro</div><div class="pm">SENT<br>' + mo + ' ' + d.getDate() + '<br>' + d.getFullYear() + '</div></div>' +
      '<div class="sent"><h2 class="h3">Sent.</h2><p>We’ll write back to <b>' + esc(m) + '</b>.</p></div>';
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
};
