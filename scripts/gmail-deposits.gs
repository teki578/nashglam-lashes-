/**
 * NashGlam Lashes: confirms bookings when an Interac e-Transfer deposit arrives.
 * Runs in Google Apps Script (script.google.com). Setup steps are in README.md.
 *
 * Rule: when anything is unclear, do not confirm. Email the owner instead.
 */

var SEARCH = 'from:interac.ca newer_than:7d';

/**
 * Reads one Interac email. The amount and the "deposited" wording come only from
 * the subject, which Interac writes. The body contains the client's own message,
 * so it is trusted for the booking number and nothing else.
 */
function readDeposit(subject, body) {
  var deposited = /automatically deposited|d[ée]pos[ée]e?s? automatiquement|automatiquement d[ée]pos[ée]/i.test(subject);
  var money = /\$\s?(\d[\d,\s]*(?:\.\d{2})?)|(\d[\d\s.]*(?:,\d{2})?)\s?\$/.exec(subject.replace(/\u00a0|\u202f/g, ' '));
  var amount = null;
  if (money) {
    amount = money[1]
      ? Number(money[1].replace(/[,\s]/g, ''))
      : Number(money[2].replace(/[.\s]/g, '').replace(',', '.'));
  }
  var ids = {};
  var pattern = /LASH[\s-]*([A-Z0-9]{8})(?![A-Z0-9])/gi;
  var match;
  while ((match = pattern.exec(body))) ids['LASH-' + match[1].toUpperCase()] = true;
  var found = Object.keys(ids);
  return { deposited: deposited, amount: amount, bookingId: found.length === 1 ? found[0] : null };
}

/** Anyone can type "interac.ca" as a sender, so require Gmail's own check that it is real. */
function isFromInterac(from, authResults) {
  var address = (/<([^>]+)>\s*$/.exec(from) || [null, from])[1].trim().toLowerCase();
  return /@([a-z0-9-]+\.)*interac\.ca$/.test(address)
    && /^\s*mx\.google\.com;/i.test(authResults)
    && /\bdmarc=pass\b[^;]*header\.from=([a-z0-9-]+\.)*interac\.ca\b/i.test(authResults);
}

function properties_() {
  return PropertiesService.getScriptProperties();
}

function interacMessages_() {
  var weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  var messages = [];
  GmailApp.search(SEARCH, 0, 100).forEach(function (thread) {
    thread.getMessages().forEach(function (m) {
      if (m.getDate().getTime() > weekAgo && isFromInterac(m.getFrom(), m.getHeader('Authentication-Results') || '')) {
        messages.push(m);
      }
    });
  });
  return messages;
}

function reportDeposit_(deposit) {
  var p = properties_();
  var response = UrlFetchApp.fetch(p.getProperty('SITE_URL').replace(/\/+$/, '') + '/api/deposit-received', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + p.getProperty('DEPOSIT_SECRET') },
    payload: JSON.stringify({ bookingId: deposit.bookingId, amount: deposit.amount }),
    muteHttpExceptions: true,
  });
  if (response.getResponseCode() !== 200) {
    throw new Error('Website answered ' + response.getResponseCode() + ': ' + response.getContentText().slice(0, 200));
  }
  return JSON.parse(response.getContentText()).result;
}

var PROBLEMS = {
  not_deposited: 'This email mentions a booking, but does not clearly say the money was deposited. Check that Autodeposit is on.',
  no_booking_number: 'The message has no booking number (or more than one).',
  no_amount: 'The amount could not be read.',
  not_found: 'No booking has that number.',
  cancelled: 'That booking was cancelled.',
  amount_too_low: 'The amount is less than the deposit.',
};

function askOwner_(message, problem) {
  MailApp.sendEmail(
    Session.getEffectiveUser().getEmail(),
    'NashGlam: please check an e-Transfer',
    PROBLEMS[problem] + '\n\nEmail: ' + message.getSubject() + '\nReceived: ' + message.getDate()
      + '\n\nIf it is a booking deposit, open the dashboard and press "Deposit received":\n'
      + properties_().getProperty('SITE_URL').replace(/\/+$/, '') + '/#admin'
  );
}

/** Runs every 5 minutes. An email is only marked as done once it was handled. */
function checkDeposits() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    var p = properties_();
    var startedAt = Number(p.getProperty('STARTED_AT') || 0);
    var done = JSON.parse(p.getProperty('DONE') || '[]');
    var messages = interacMessages_().filter(function (m) { return m.getDate().getTime() >= startedAt; });
    var current = messages.map(function (m) { return m.getId(); });
    done = done.filter(function (id) { return current.indexOf(id) >= 0; });

    messages.forEach(function (m) {
      if (done.indexOf(m.getId()) >= 0) return;
      var deposit = readDeposit(m.getSubject(), m.getPlainBody());
      if (deposit.deposited) {
        var result = !deposit.bookingId ? 'no_booking_number' : !deposit.amount ? 'no_amount' : null;
        try {
          result = result || reportDeposit_(deposit);
        } catch (err) {
          console.error(err); // website unreachable: try this email again next time
          return;
        }
        if (PROBLEMS[result]) askOwner_(m, result);
        console.log((deposit.bookingId || '-') + ': ' + result);
      } else if (deposit.bookingId) {
        askOwner_(m, 'not_deposited');
      }
      done.push(m.getId());
      p.setProperty('DONE', JSON.stringify(done));
    });
  } finally {
    lock.releaseLock();
  }
}

/** Shows what the script understands from recent emails. Confirms nothing. */
function checkSetup() {
  ['SITE_URL', 'DEPOSIT_SECRET'].forEach(function (name) {
    console.log(name + ': ' + (properties_().getProperty(name) ? 'set' : 'MISSING, add it in Project Settings > Script properties'));
  });
  var messages = interacMessages_();
  console.log('Interac emails in the last 7 days: ' + messages.length);
  messages.slice(0, 10).forEach(function (m) {
    console.log(m.getDate() + ' ' + JSON.stringify(readDeposit(m.getSubject(), m.getPlainBody())));
  });
}

/** Turns on automatic checking, from this moment on. */
function start() {
  if (!properties_().getProperty('SITE_URL') || !properties_().getProperty('DEPOSIT_SECRET')) {
    throw new Error('Add SITE_URL and DEPOSIT_SECRET in Project Settings > Script properties first.');
  }
  stop();
  if (!properties_().getProperty('STARTED_AT')) properties_().setProperty('STARTED_AT', String(Date.now()));
  ScriptApp.newTrigger('checkDeposits').timeBased().everyMinutes(5).create();
  console.log('On. Checking every 5 minutes.');
}

/** Turns off automatic checking. */
function stop() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'checkDeposits') ScriptApp.deleteTrigger(t);
  });
}
