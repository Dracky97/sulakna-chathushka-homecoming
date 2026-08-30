const SHEET_NAME = 'RSVPs';
const HEADERS = ['Timestamp', 'Invited As', 'Full Name', 'Contact Number', 'Attending', 'Guests'];

function doPost(e) {
  if (!e || !e.postData) {
    // Happens when doPost is run manually from the editor (no request = no e.postData).
    // Submit the actual RSVP form on the site to test this for real.
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: 'No request data received.' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const sheet = getOrCreateSheet();
  const data = JSON.parse(e.postData.contents);

  sheet.appendRow([
    new Date(),
    data.invitedGuest || '',
    data.name || '',
    data.contact || '',
    data.attending || '',
    data.guests || '',
  ]);

  return ContentService
    .createTextOutput(JSON.stringify({ status: 'ok' }))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
  }
  return sheet;
}
