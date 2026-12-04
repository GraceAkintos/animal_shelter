<!--
Animal Shelter Website - CSC 448 Programming Assignment #2
Authors: Solomon Junnuri and Grace Akintoye
File: TEST_CASES.md
Maps requested assignment requirements to automated API tests and manual browser checks.
-->

# Test cases

## Run the automated tests

Complete the server dependency installation described in [README.md](README.md).
From the repository root:

```bash
cd server
npm test
```

The suite uses Node's built-in test runner and the real Express routes. It creates
a temporary SQLite database, applies migrations, seeds demo records, and starts a
separate API on an available local port. Test uploads also use a temporary folder.
The test server is stopped and temporary files are removed afterward. The normal
demo database, uploaded photos, and any running development server are preserved.

Each named test below contains assertions for its expected results. A successful
run exits with code 0 and reports all tests passing. No additional test packages
are required.

## Automated cases

Implementation: [server/tests/api.test.js](server/tests/api.test.js).
These cases exercise HTTP endpoints and verify returned data and database effects.
They do not replace browser layout or keyboard checks.

| ID | Requirement | Action and expected result |
| --- | --- | --- |
| R1-01 | 1: Registration/login | Register and receive a user session; duplicate email returns 409, invalid registration returns 400, wrong password returns 401, logout removes access, and correct login succeeds. Supplying an admin role in the registration body does not grant admin access. |
| R1-02 | 1: Profiles | Save name/email/phone, then retrieve the saved values and updated session. Email is normalized, duplicate email returns 409 without changing the account, and an empty optional phone is stored as null. |
| R1-03 | 1: Passwords | Short passwords and an incorrect current password return 400. After a valid change, the old password fails and the new password logs in successfully. |
| R1-04 | 1: Favorites | Save, list, and remove a favorite. Saving the same animal twice returns 409. |
| R2-01 | 2, 5: Volunteer applications | A new user initially has no application. Submit, retrieve, filter, approve, and reject applications; review dates persist. Missing fields return 400 and duplicate applications return 409. |
| R2-02 | 2: Volunteer schedule | Today's opportunities are included, past ones are excluded, and the schedule is ordered by date. Visitors have no signup flag or exposed signup records. Invalid slots, calendar dates, times, and reversed times return 400. |
| R2-03 | 2, 5: Volunteer participation | Unapproved users receive 403. An approved user can sign up; duplicates return 409 and a full opportunity returns 400. One user cannot cancel another's signup. Own cancellation frees the slot. Admin signup lists identify the volunteer; deleting the opportunity removes its signups. |
| R3-01 | 3, 7: Animal profiles | Fresh seed data has 12 animals and 7 users. Animal records have all required fields and valid statuses. All 12 bundled photos have JPEG signatures. Profiles include vaccination arrays and spay/neuter information. |
| R4-01 | 4: Search/filtering | Combined name/type/breed/age/size/gender filters find Max. Every age group returns the correct ages. Unknown, inherited-property, and repeated age values return 400. An empty age filter is accepted; an unmatched search returns an empty list. |
| R5-01 | 5: Admin permissions | Visitors receive 401 and regular users receive 403 on admin list and mutation routes, including animal, adoption, volunteer, message, photo, and vaccination management. |
| R5-02 | 3, 5: Animal management | Admin creation, editing, and deletion persist. Valid uploads are served with the original bytes. Unsupported and oversized uploads return 400. Replacement removes the old uploaded file; animal deletion removes the current uploaded photo. |
| R5-03 | 5: Manual status consistency | Both full animal edits and quick status updates reject Available while pending applications remain. Marking Adopted rejects pending applications with an explanation and reviewer/date metadata. A blocked update preserves the original animal fields. |
| R5-04 | 5: Dashboard | Total and per-status animal counts, pending adoption/volunteer counts, unread messages, and upcoming opportunities match the corresponding lists. |
| R6-01 | 1, 6: Adoption submission/tracking | Submit an application and retrieve it under Mine; the animal becomes Pending. Duplicate pending submissions return 409, another applicant gets 403 on details, visitors get 401, missing IDs return 404, invalid IDs return 400, and adopted animals reject new applications. |
| R6-02 | 6: Adoption validation | Missing or invalid applicant, housing, household, boolean, and experience fields return 400. Renters must provide landlord approval; false is accepted as an answer. |
| R6-03 | 5, 6: Adoption approval | Approval saves the note/review metadata, marks the animal Adopted, and rejects competing pending applications with the required explanation. Reviewing a completed application again returns 409. |
| R6-04 | 5, 6: Adoption rejection | Rejecting one application keeps the animal Pending while another remains. Rejecting the last pending application returns the animal to Available. |
| R7-01 | 7: Medical/care information | Profiles retain diet, behavior, special-care, and spay/neuter values. Impossible vaccination and next-due dates return 400 without creating records. A valid leap day is accepted, empty next-due dates remain optional, and vaccination removal persists. |
| R8-01 | 8: Contact | Visitors can submit without a phone/account/animal. Invalid email and short subject/message return 400; a missing animal returns 404. Logged-in animal questions retain account and animal links. The inbox is newest first. |
| R8-02 | 8: Message management | Read messages disappear from the unread filter; marking unread restores them. String booleans and invalid filters/IDs return 400, and missing messages return 404. |
| R10-01 | 10: Documentation | Source/config/test files and documentation contain both author names and correct file paths. Package manifests retain both authors. README and this test-case document are present. |

## Manual browser cases

Start both development servers using the README. Use a fresh registered test
account for changes to email or password. Use a separate private/incognito window
for admin so the two sessions stay independent. For predictable seeded records,
the README explains how to reset demo data; that reset deletes local test changes.

Run these cases in order. Record Pass or Fail in the last column; Pending means
the result has not yet been recorded for this checklist.

| ID | Requirement | Steps | Expected result | Result |
| --- | --- | --- | --- | --- |
| M01 | 3, 4, 7 | Logged out, open Adopt. Search/filter, clear filters, select All animals, and open profiles with Available, Pending, and Adopted statuses. | Photos and all required animal/care fields are readable. Filters change results, Clear restores them, and statuses match the selected profiles. | Pass |
| M02 | 1 | Register a test account, log out/in, save/remove a favorite, edit Profile, and refresh. Try mismatched password confirmation, then a valid password change and login with the new password. | Session and saved details persist. Favorites update. Mismatched passwords show a useful error; successful password changes clear the fields and permit the new login. | Pass |
| M03 | 1, 6 | Apply for an available/pending animal. Choose Rent and then Own. Try empty required fields, zero adults, and short experience; then submit valid answers. Revisit and submit a duplicate. | Labels focus their inputs; landlord approval appears only for renting; invalid answers block submission. Success opens My Applications with a Pending card. A duplicate shows an error and preserves answers. | Pass |
| M04 | 1, 5, 6 | As admin, use dashboard links and adoption filters. Open details near the bottom of the table. Review the M03 application with a note; refresh the applicant's tracking page. | Links work, counts match lists, details open directly below the selected row, and the saved decision/note/review date appear to the applicant. Completed applications have no review buttons. | Pass |
| M05 | 2, 5 | As the test user, submit a volunteer application. As admin, approve it and create a future opportunity with one slot. As the approved user, refresh and sign up. Check the admin signup list, then cancel. A second approved account can check Full while the slot is occupied. Delete the test opportunity. | Pending/approved notices appear correctly. Approval exposes signup controls. Counts, volunteer details, Full, cancellation, and deletion stay consistent across pages. | Pass |
| M06 | 8 | Submit a visitor contact message. Logged in, use Ask about this animal from a profile. Open the admin inbox, filter unread, mark read, then mark unread. Also try /contact?animal=999999. | Account details and animal subject prefill correctly. Confirmation appears. Animal questions link to the animal; unread highlighting/filtering follow changes. A missing animal shows an error and a general-question link. | Pass |
| M07 | 5, 9 | Open /admin while logged out, then as a regular user. As admin, inspect navigation and management links. | Visitors are sent to login; regular users see Access denied. Admin management links are visibly clickable and reach the intended pages. | Pass |
| M08 | 9 | At about 375px browser width, inspect the header menu, forms, cards, tables, footer, and dashboard. Use Tab/Shift+Tab and Enter, activate the skip link, and click field labels. | Text remains readable; menus open/close; fields fit; table scrolling stays inside its container. Focus is visible, controls are reachable, labels focus inputs, and the skip link reaches main content. | Pass |
| M09 | 9 | On the public animal list, search for an unmatched name. Use browser Network throttling to observe loading, then offline mode for a new filter request. Restore networking and search again. | Empty, loading, and useful error states appear. Restoring networking allows a new successful request. | Pass |
| M10 | 5, 7 | As admin, add a temporary animal, edit its details, upload/replace its photo, add/remove a vaccination, and delete the animal. | The saved public profile shows the edits and photo. Care information is readable; vaccination changes persist; deletion removes the animal from the list. | Pass |

## Recorded results

- Automated suite: **21 passed, 0 failed** on December 3, 2026, using Node.js 24.
- Frontend production build: **passed** on December 3, 2026.
- Manual browser cases: Completed final checklist confirmation on Dec 3, 2026.
- Browser/accessibility results are recorded separately from API results; an API
  pass alone does not claim visual or keyboard verification.
