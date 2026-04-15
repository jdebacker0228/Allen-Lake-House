/**
 * Lake of the Ozarks — Cabin Scheduler
 * Google Apps Script Backend
 *
 * ── SETUP INSTRUCTIONS ────────────────────────────────────────────────────
 *
 * 1. CREATE THE GOOGLE SHEET
 *    a. Go to https://sheets.google.com and create a new sheet.
 *    b. Name the file "Cabin Scheduler".
 *    c. Leave it empty — the script creates the header row automatically.
 *    d. Copy the Sheet ID from the URL:
 *       https://docs.google.com/spreadsheets/d/ ← YOUR_SHEET_ID → /edit
 *
 * 2. OPEN APPS SCRIPT
 *    a. In the Sheet, click Extensions → Apps Script.
 *    b. Delete all existing code in the editor.
 *    c. Paste the entire contents of this file.
 *    d. Fill in SHEET_ID, ADMIN_PASSWORD, and APP_URL below.
 *    e. Click Save (Ctrl+S / Cmd+S).
 *
 * 3. DEPLOY AS WEB APP
 *    a. Click Deploy → New deployment.
 *    b. Click the gear icon → Web app.
 *    c. Execute as: Me  |  Who has access: Anyone
 *    d. Click Deploy → authorize when prompted.
 *    e. Copy the Web app URL (ends in /exec).
 *
 * 4. CONNECT TO THE REACT APP
 *    a. Copy .env.example → .env in the project root.
 *    b. Paste the Web app URL as VITE_SCRIPT_URL.
 *    c. Set VITE_ADMIN_PASSWORD to match ADMIN_PASSWORD below.
 *    d. npm install && npm run dev
 *
 * 5. RE-DEPLOYING AFTER CHANGES
 *    Deploy → Manage deployments → Edit → New version → Deploy.
 *    The URL stays the same.
 *
 * ──────────────────────────────────────────────────────────────────────────
 */

// ── Configuration — fill these in ─────────────────────────────────────────
const SHEET_ID       = 'YOUR_SHEET_ID_HERE'    // ← Google Sheet ID
const ADMIN_PASSWORD = 'lake2024!'              // ← must match .env VITE_ADMIN_PASSWORD
const APP_URL        = 'https://jdebacker0228.github.io/Allen-Lake-House/'      // ← e.g. https://your-site.netlify.app
                                                //   or http://localhost:5173 for local dev

// Admin email addresses that always receive copies
const ADMIN_EMAILS = ['trevaa66@gmail.com', 'keilalle@hotmail.com']

// ── Sheet column indices (0-based) ─────────────────────────────────────────
const COL = {
  ID:            0,
  FULL_NAME:     1,
  FAMILY:        2,
  START_DATE:    3,
  END_DATE:      4,
  ARRIVAL_TIME:  5,
  DEPART_TIME:   6,
  NUM_PEOPLE:    7,
  EXCLUSIVE:     8,
  STATUS:        9,
  SUBMITTED_AT:  10,
  EMAIL:         11,   // added — column L
}

// ── Entry points ───────────────────────────────────────────────────────────

function doGet(e) {
  const action = (e.parameter && e.parameter.action) || 'getApproved'
  try {
    let result
    if      (action === 'getApproved') result = queryByStatus('approved')
    else if (action === 'getAll')      result = queryAll()
    else if (action === 'getPending')  result = queryByStatus('pending')
    else                               result = { error: 'Unknown action: ' + action }
    return jsonResponse(result)
  } catch (err) {
    return jsonResponse({ error: err.message })
  }
}

function doPost(e) {
  try {
    const data   = JSON.parse(e.postData.contents)
    const action = data.action
    let result
    if      (action === 'submitBooking') result = submitBooking(data)
    else if (action === 'updateStatus')  result = updateStatus(data)
    else                                 result = { error: 'Unknown action: ' + action }
    return jsonResponse(result)
  } catch (err) {
    return jsonResponse({ error: err.message })
  }
}

// ── Sheet helpers ──────────────────────────────────────────────────────────

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON)
}

function getSheet() {
  const ss    = SpreadsheetApp.openById(SHEET_ID)
  let   sheet = ss.getSheetByName('Bookings')
  if (!sheet) {
    sheet = ss.insertSheet('Bookings')
    sheet.appendRow([
      'ID', 'Full Name', 'Family', 'Start Date', 'End Date',
      'Arrival Time', 'Departure Time', '# People',
      'Exclusive', 'Status', 'Submitted At', 'Email',
    ])
    const hdr = sheet.getRange(1, 1, 1, 12)
    hdr.setFontWeight('bold').setBackground('#1e3a5f').setFontColor('#ffffff')
    sheet.setFrozenRows(1)
    sheet.setColumnWidth(12, 200)
  }
  return sheet
}

function rowToBooking(row) {
  return {
    id:            String(row[COL.ID]),
    fullName:      row[COL.FULL_NAME],
    email:         row[COL.EMAIL] || '',
    family:        row[COL.FAMILY],
    startDate:     row[COL.START_DATE],
    endDate:       row[COL.END_DATE],
    arrivalTime:   row[COL.ARRIVAL_TIME],
    departureTime: row[COL.DEPART_TIME],
    numPeople:     String(row[COL.NUM_PEOPLE]),
    exclusive:     row[COL.EXCLUSIVE] === true || row[COL.EXCLUSIVE] === 'true',
    status:        row[COL.STATUS],
    submittedAt:   row[COL.SUBMITTED_AT],
  }
}

function getAllRows() {
  const sheet = getSheet()
  const data  = sheet.getDataRange().getValues()
  return data.length <= 1 ? [] : data.slice(1)
}

// ── Queries ────────────────────────────────────────────────────────────────

function queryByStatus(status) {
  return { bookings: getAllRows().filter(r => r[COL.STATUS] === status).map(rowToBooking) }
}

function queryAll() {
  return { bookings: getAllRows().map(rowToBooking) }
}

// ── Submit booking ─────────────────────────────────────────────────────────

function submitBooking(data) {
  const sheet       = getSheet()
  const id          = String(Date.now())
  const submittedAt = new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })

  sheet.appendRow([
    id,
    data.fullName      || '',
    data.family        || '',
    data.startDate     || '',
    data.endDate       || '',
    data.arrivalTime   || '',
    data.departureTime || '',
    data.numPeople     || '',
    data.exclusive === true || data.exclusive === 'true',
    'pending',
    submittedAt,
    data.email         || '',
  ])

  // Send confirmation emails
  try {
    sendSubmissionEmail(data, submittedAt)
  } catch (emailErr) {
    console.error('Email error (submission):', emailErr.message)
    // Don't fail the whole request just because email errored
  }

  return { success: true, id }
}

// ── Update status (approve / deny) ─────────────────────────────────────────

function updateStatus(data) {
  if (data.adminPassword !== ADMIN_PASSWORD) {
    return { error: 'Unauthorized' }
  }

  const sheet = getSheet()
  const rows  = sheet.getDataRange().getValues()

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][COL.ID]) === String(data.id)) {
      sheet.getRange(i + 1, COL.STATUS + 1).setValue(data.status)

      // Send approval email
      if (data.status === 'approved') {
        try {
          const booking = rowToBooking(rows[i])
          sendApprovalEmail(booking)
        } catch (emailErr) {
          console.error('Email error (approval):', emailErr.message)
        }
      }

      return { success: true }
    }
  }

  return { error: 'Booking not found' }
}

// ── Email helpers ──────────────────────────────────────────────────────────

function formatTimeDisplay(t) {
  if (!t) return ''
  const parts = t.split(':')
  const h = parseInt(parts[0], 10)
  const m = parts[1]
  return (h % 12 || 12) + ':' + m + ' ' + (h >= 12 ? 'PM' : 'AM')
}

function bookingDetailsTable(b) {
  const rows = [
    ['Name',          b.fullName],
    ['Email',         b.email || '—'],
    ['Family',        (b.family || '') + ' family'],
    ['Arrival Date',  b.startDate],
    ['Departure Date',b.endDate],
    ['Arrival Time',  formatTimeDisplay(b.arrivalTime)],
    ['Departure Time',formatTimeDisplay(b.departureTime)],
    ['# of People',   b.numPeople],
    ['Booking Type',  b.exclusive ? '★ Exclusive' : 'Non-Exclusive'],
    ['Submitted',     b.submittedAt || ''],
  ]
  return `
    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      ${rows.map(([label, value]) => `
        <tr>
          <td style="padding:8px 12px;background:#f1f5f9;font-weight:600;color:#334155;
                     border-bottom:1px solid #e2e8f0;width:40%;">${label}</td>
          <td style="padding:8px 12px;color:#1e293b;border-bottom:1px solid #e2e8f0;">${value}</td>
        </tr>`).join('')}
    </table>`
}

function emailWrapper(bodyContent) {
  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:600px;margin:32px auto;background:#ffffff;border-radius:12px;
              overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">

    <!-- Header -->
    <div style="background:#1e3a5f;padding:24px 28px;">
      <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:700;letter-spacing:-0.3px;">
        Lake of the Ozarks
      </h1>
      <p style="margin:4px 0 0;color:#93c5fd;font-size:13px;">Family Cabin Scheduler</p>
    </div>

    <!-- Body -->
    <div style="padding:28px;">
      ${bodyContent}
    </div>

    <!-- Footer -->
    <div style="background:#f1f5f9;padding:16px 28px;border-top:1px solid #e2e8f0;">
      <p style="margin:0;font-size:12px;color:#94a3b8;text-align:center;">
        Lake of the Ozarks Family Cabin &nbsp;|&nbsp;
        <a href="${APP_URL}" style="color:#3b82f6;text-decoration:none;">Open Cabin Scheduler</a>
      </p>
    </div>
  </div>
</body>
</html>`
}

// ── Submission confirmation email ──────────────────────────────────────────

function sendSubmissionEmail(data, submittedAt) {
  const booking = {
    fullName:      data.fullName,
    email:         data.email,
    family:        data.family,
    startDate:     data.startDate,
    endDate:       data.endDate,
    arrivalTime:   data.arrivalTime,
    departureTime: data.departureTime,
    numPeople:     data.numPeople,
    exclusive:     data.exclusive === true || data.exclusive === 'true',
    submittedAt:   submittedAt,
  }

  const appLinkBtn = `
    <p style="text-align:center;margin:24px 0;">
      <a href="${APP_URL}"
         style="background:#1e3a5f;color:#ffffff;padding:12px 28px;border-radius:8px;
                text-decoration:none;font-weight:700;font-size:14px;display:inline-block;">
        Open Cabin Scheduler
      </a>
    </p>`

  const body = `
    <p style="font-size:15px;color:#1e293b;margin-top:0;">Hi ${booking.fullName},</p>

    <p style="font-size:14px;color:#475569;line-height:1.6;">
      Thank you for booking your time at the Lake! Grandpa and Treva will take a look at
      the request and approve the request or contact you with information as to why there
      may be an issue. Please use the below link to access the application for additional
      bookings.
    </p>

    ${appLinkBtn}

    <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;">
    <h3 style="margin:0 0 12px;color:#1e3a5f;font-size:15px;">Your Booking Request</h3>
    ${bookingDetailsTable(booking)}

    <p style="font-size:12px;color:#94a3b8;margin-top:20px;">
      This is an automated message. The admin team will review your request shortly.
    </p>`

  const recipients = [
    ...(booking.email ? [booking.email] : []),
    ...ADMIN_EMAILS,
  ].join(',')

  MailApp.sendEmail({
    to:       recipients,
    subject:  `Cabin Booking Request Received — ${booking.fullName}`,
    htmlBody: emailWrapper(body),
  })
}

// ── Approval email ─────────────────────────────────────────────────────────

function sendApprovalEmail(booking) {
  const appLinkBtn = `
    <p style="text-align:center;margin:24px 0;">
      <a href="${APP_URL}"
         style="background:#16a34a;color:#ffffff;padding:12px 28px;border-radius:8px;
                text-decoration:none;font-weight:700;font-size:14px;display:inline-block;">
        View Calendar &amp; Make More Bookings
      </a>
    </p>`

  const body = `
    <div style="text-align:center;margin-bottom:24px;">
      <div style="font-size:48px;">✅</div>
      <h2 style="margin:8px 0 0;color:#16a34a;font-size:20px;">Booking Approved!</h2>
    </div>

    <p style="font-size:15px;color:#1e293b;">Hi ${booking.fullName},</p>

    <p style="font-size:14px;color:#475569;line-height:1.6;">
      Great news — your cabin booking request has been <strong>approved</strong>!
      We look forward to seeing you at the lake. Please use the link below to view the
      calendar or submit additional booking requests.
    </p>

    ${appLinkBtn}

    <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;">
    <h3 style="margin:0 0 12px;color:#1e3a5f;font-size:15px;">Approved Booking Details</h3>
    ${bookingDetailsTable(booking)}

    <p style="font-size:12px;color:#94a3b8;margin-top:20px;">
      This is an automated approval notification from the Lake of the Ozarks Cabin Scheduler.
    </p>`

  const recipients = [
    ...(booking.email ? [booking.email] : []),
    ...ADMIN_EMAILS,
  ].join(',')

  MailApp.sendEmail({
    to:       recipients,
    subject:  `Cabin Booking Approved! — ${booking.fullName} (${booking.startDate} – ${booking.endDate})`,
    htmlBody: emailWrapper(body),
  })
}
