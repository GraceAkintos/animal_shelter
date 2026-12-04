/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/tests/api.test.js
 * Tests the app requirements and functionality through the real API and an isolated database.
 */
import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { expectResponse as expect, projectDir, startHarness } from './helpers.js';

let app;
let admin;
let guest;
let userNumber = 0;
const PASSWORD = 'TestAccount123!';
const ANIMAL = {
  name: 'Test animal', species: 'dog', breed: 'Mixed', age: 3,
  gender: 'male', size: 'medium', description: 'A friendly animal used for testing.',
  status: 'available', spayed_neutered: true, dietary_needs: 'Dry food twice daily.',
  behavior_notes: 'Calm around people.', special_care: 'Brush daily.',
};
const ADOPTION = {
  phone: '417-555-0199', address: '123 Test Street', housing_type: 'house',
  own_or_rent: 'own', has_yard: false, num_adults: 1, num_children: 0,
  pet_experience: 'I have cared for family pets for several years.',
};
const VOLUNTEER = {
  availability: 'Saturday mornings', interests: 'Dog walking',
  reason: 'I want to help care for animals waiting for adoption.',
};
const OPPORTUNITY = {
  title: 'Test opportunity', description: 'Help with supervised dog walking.',
  location: 'Shelter yard', opportunity_date: '2099-01-02',
  start_time: '09:00', end_time: '10:00', slots: 1,
};
const MESSAGE = {
  name: 'Test visitor', email: 'visitor@example.com',
  subject: 'Visiting the shelter', message: 'When can I visit the shelter this week?',
};

before(async () => {
  app = await startHarness();
  admin = app.client();
  guest = app.client();
  await expect(admin, 'POST', '/auth/login', 200, {
    email: 'admin@demo.com', password: 'Demo123!',
  });
}, { timeout: 120_000 });

after(async () => { if (app) await app.stop(); });

async function register() {
  const client = app.client();
  const email = 'test-user-' + (++userNumber) + '@example.com';
  const { user } = await expect(client, 'POST', '/auth/register', 201, {
    full_name: 'Test User ' + userNumber, email, password: PASSWORD,
    role: 'admin', // Unrecognized body fields must not grant privileges.
  });
  assert.equal(user.role, 'user');
  return { client, user, email };
}

async function animal(overrides = {}) {
  return (await expect(admin, 'POST', '/animals', 201, { ...ANIMAL, ...overrides })).animal;
}

async function seedAnimal(name) {
  const { animals } = await expect(guest, 'GET', '/animals?status=all', 200);
  const found = animals.find((item) => item.name === name);
  assert.ok(found, 'Missing seeded animal: ' + name);
  return found;
}

async function apply(client, animalId, overrides = {}) {
  return (await expect(client, 'POST', '/adoptions', 201, {
    ...ADOPTION, animal_id: animalId, ...overrides,
  })).application;
}

async function approveVolunteer(client) {
  const { application } = await expect(client, 'POST', '/volunteers/apply', 201, VOLUNTEER);
  await expect(admin, 'PATCH', '/volunteers/applications/' + application.volunteer_application_id + '/status',
    200, { application_status: 'approved' });
}

test('R3-01: seeded animal fields, statuses, medical data, and local JPEG photos', async () => {
  const health = await expect(guest, 'GET', '/health', 200);
  assert.equal(health.animals, 12);
  assert.equal(health.users, 7);
  const { animals } = await expect(guest, 'GET', '/animals?status=all', 200);
  assert.equal(animals.length, 12);
  for (const item of animals) {
    for (const field of ['name', 'species', 'breed', 'age', 'gender', 'size', 'description', 'photo_url']) {
      assert.notEqual(item[field], null, item.name + ': ' + field);
      assert.notEqual(item[field], undefined, item.name + ': ' + field);
    }
    assert.ok(['available', 'pending', 'adopted'].includes(item.status));
    const bytes = await readFile(path.join(projectDir, 'client/public', item.photo_url));
    assert.ok(bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])), item.photo_url);
    const profile = (await expect(guest, 'GET', '/animals/' + item.animal_id, 200)).animal;
    assert.ok(Array.isArray(profile.vaccinations));
    assert.equal(typeof profile.spayed_neutered, 'boolean');
  }
  const available = await expect(guest, 'GET', '/animals', 200);
  assert.ok(available.animals.every((item) => item.status !== 'adopted'));
});

test('R1-01: registration, login/logout, validation, duplicate email, and user role', async () => {
  const account = await register();
  assert.equal((await expect(account.client, 'GET', '/auth/me', 200)).user.id, account.user.id);
  await expect(guest, 'POST', '/auth/register', 409, {
    full_name: 'Duplicate', email: account.email, password: PASSWORD,
  });
  await expect(guest, 'POST', '/auth/register', 400, {
    full_name: 'A', email: 'invalid', password: 'short',
  });
  await expect(account.client, 'POST', '/auth/logout', 200);
  await expect(account.client, 'GET', '/auth/me', 401);
  await expect(account.client, 'POST', '/auth/login', 401, { email: account.email, password: 'wrong' });
  const login = await expect(account.client, 'POST', '/auth/login', 200, {
    email: account.email, password: PASSWORD,
  });
  assert.equal(login.user.role, 'user');
  assert.equal(login.user.password_hash, undefined);
});

test('R1-02: profile edits persist, update the session, and reject duplicate emails', async () => {
  const { client, user } = await register();
  const email = 'updated-' + user.id + '@example.com';
  await expect(client, 'PATCH', '/auth/profile', 200, {
    full_name: ' Updated User ', email: email.toUpperCase(), phone: ' 417-555-0100 ',
  });
  const profile = (await expect(client, 'GET', '/auth/profile', 200)).profile;
  assert.equal(profile.full_name, 'Updated User');
  assert.equal(profile.email, email);
  assert.equal(profile.phone, '417-555-0100');
  assert.equal((await expect(client, 'GET', '/auth/me', 200)).user.name, 'Updated User');
  await expect(client, 'PATCH', '/auth/profile', 409, {
    full_name: 'Updated User', email: 'admin@demo.com',
  });
  assert.equal((await expect(client, 'GET', '/auth/profile', 200)).profile.email, email);
  await expect(client, 'PATCH', '/auth/profile', 200, { full_name: 'Updated User', email, phone: '' });
  assert.equal((await expect(client, 'GET', '/auth/profile', 200)).profile.phone, null);
});

test('R1-03: password validation, incorrect current password, and login after a change', async () => {
  const { client, email } = await register();
  await expect(client, 'PATCH', '/auth/password', 400, {
    current_password: PASSWORD, new_password: 'short',
  });
  await expect(client, 'PATCH', '/auth/password', 400, {
    current_password: 'incorrect', new_password: 'NewTestPassword123!',
  });
  await expect(client, 'PATCH', '/auth/password', 200, {
    current_password: PASSWORD, new_password: 'NewTestPassword123!',
  });
  await expect(client, 'POST', '/auth/logout', 200);
  await expect(client, 'POST', '/auth/login', 401, { email, password: PASSWORD });
  await expect(client, 'POST', '/auth/login', 200, { email, password: 'NewTestPassword123!' });
});

test('R1-04: save/list/remove favorites and prevent duplicates', async () => {
  const { client } = await register();
  const item = await seedAnimal('Max');
  await expect(client, 'POST', '/favorites/' + item.animal_id, 201);
  await expect(client, 'POST', '/favorites/' + item.animal_id, 409);
  assert.deepEqual((await expect(client, 'GET', '/favorites', 200)).animals.map((row) => row.animal_id),
    [item.animal_id]);
  await expect(client, 'DELETE', '/favorites/' + item.animal_id, 200);
  assert.equal((await expect(client, 'GET', '/favorites', 200)).animals.length, 0);
});

test('R2-01: volunteer application submission, tracking, approval/rejection, and filters', async () => {
  const { client, user } = await register();
  assert.equal((await expect(client, 'GET', '/volunteers/my-application', 200)).application, null);
  await expect(client, 'POST', '/volunteers/apply', 400, {});
  const { application } = await expect(client, 'POST', '/volunteers/apply', 201, VOLUNTEER);
  assert.equal(application.application_status, 'pending');
  await expect(client, 'POST', '/volunteers/apply', 409, VOLUNTEER);
  const pending = await expect(admin, 'GET', '/volunteers/applications?status=pending', 200);
  assert.ok(pending.applications.some((row) => row.user_id === user.id));
  await expect(admin, 'PATCH', '/volunteers/applications/' + application.volunteer_application_id + '/status',
    200, { application_status: 'approved' });
  const updated = (await expect(client, 'GET', '/volunteers/my-application', 200)).application;
  assert.equal(updated.application_status, 'approved');
  assert.ok(updated.reviewed_at);
  const second = await register();
  const other = (await expect(second.client, 'POST', '/volunteers/apply', 201, VOLUNTEER)).application;
  await expect(admin, 'PATCH', '/volunteers/applications/' + other.volunteer_application_id + '/status',
    200, { application_status: 'rejected' });
  assert.equal((await expect(second.client, 'GET', '/volunteers/my-application', 200))
    .application.application_status, 'rejected');
  await expect(admin, 'GET', '/volunteers/applications?status=invalid', 400);
});

test('R2-02: upcoming schedule, today boundary, date/time validation, and ordering', async () => {
  const today = new Date().toISOString().slice(0, 10); // The isolated server uses UTC.
  const current = (await expect(admin, 'POST', '/volunteers/opportunities', 201,
    { ...OPPORTUNITY, opportunity_date: today })).opportunity;
  const past = (await expect(admin, 'POST', '/volunteers/opportunities', 201,
    { ...OPPORTUNITY, opportunity_date: '2000-01-01' })).opportunity;
  const schedule = (await expect(guest, 'GET', '/volunteers/opportunities', 200)).opportunities;
  assert.ok(schedule.some((row) => row.opportunity_id === current.opportunity_id));
  assert.ok(!schedule.some((row) => row.opportunity_id === past.opportunity_id));
  assert.ok(schedule.every((row) => row.signed_up === false && !('signups' in row)));
  assert.ok(schedule.every((row, index) => index === 0 ||
    schedule[index - 1].opportunity_date <= row.opportunity_date));
  for (const changes of [
    { slots: 0 }, { opportunity_date: '2026-02-30' }, { start_time: '25:00' }, { end_time: '08:00' },
  ]) {
    await expect(admin, 'POST', '/volunteers/opportunities', 400, { ...OPPORTUNITY, ...changes });
  }
});

test('R2-03: approved-only signup, duplicates, capacity, ownership, cancellation, and deletion', async () => {
  const a = await register();
  const b = await register();
  const opportunity = (await expect(admin, 'POST', '/volunteers/opportunities', 201, OPPORTUNITY)).opportunity;
  const endpoint = '/volunteers/opportunities/' + opportunity.opportunity_id;
  await expect(a.client, 'POST', endpoint + '/signup', 403);
  const pending = (await expect(a.client, 'POST', '/volunteers/apply', 201, VOLUNTEER)).application;
  await expect(a.client, 'POST', endpoint + '/signup', 403);
  await expect(admin, 'PATCH', '/volunteers/applications/' + pending.volunteer_application_id + '/status',
    200, { application_status: 'approved' });
  await approveVolunteer(b.client);
  await expect(a.client, 'POST', endpoint + '/signup', 201);
  await expect(a.client, 'POST', endpoint + '/signup', 409);
  await expect(b.client, 'POST', endpoint + '/signup', 400);
  const own = (await expect(a.client, 'GET', '/volunteers/opportunities', 200)).opportunities
    .find((row) => row.opportunity_id === opportunity.opportunity_id);
  assert.equal(own.spots_left, 0);
  assert.equal(own.signed_up, true);
  await expect(b.client, 'DELETE', endpoint + '/signup', 200);
  assert.equal((await expect(admin, 'GET', endpoint + '/signups', 200)).signups.length, 1);
  await expect(a.client, 'DELETE', endpoint + '/signup', 200);
  await expect(b.client, 'POST', endpoint + '/signup', 201);
  const signups = (await expect(admin, 'GET', endpoint + '/signups', 200)).signups;
  assert.equal(signups[0].user.email, b.email);
  await expect(admin, 'DELETE', endpoint, 200);
  assert.equal(await app.prisma.volunteerSignup.count({ where: { opportunity_id: opportunity.opportunity_id } }), 0);
  await expect(admin, 'GET', endpoint + '/signups', 404);
});

test('R4-01: combined search filters, every age group, and malformed age values', async () => {
  const combined = await expect(guest, 'GET',
    '/animals?search=Max&species=dog&breed=Labrador&age=adult&size=large&gender=male&status=all', 200);
  assert.deepEqual(combined.animals.map((row) => row.name), ['Max']);
  const baseline = (await expect(guest, 'GET', '/animals?status=all', 200)).animals;
  const groups = {
    baby: (age) => age === 0, young: (age) => age >= 1 && age <= 2,
    adult: (age) => age >= 3 && age <= 7, senior: (age) => age >= 8,
  };
  for (const [age, matches] of Object.entries(groups)) {
    const result = await expect(guest, 'GET', '/animals?status=all&age=' + age, 200);
    assert.deepEqual(result.animals.map((row) => row.animal_id).sort(),
      baseline.filter((row) => matches(row.age)).map((row) => row.animal_id).sort());
  }
  for (const value of ['constructor', 'toString', '__proto__', 'unknown']) {
    await expect(guest, 'GET', '/animals?age=' + value, 400);
  }
  await expect(guest, 'GET', '/animals?age=young&age=adult', 400);
  assert.equal((await expect(guest, 'GET', '/animals?status=all&age=', 200)).count, baseline.length);
  assert.equal((await expect(guest, 'GET', '/animals?search=NoMatchingAnimalXYZ', 200)).count, 0);
});

test('R5-01: visitors and regular users cannot access admin reads or mutations', async () => {
  const { client } = await register();
  const paths = [
    ['GET', '/admin/stats'], ['GET', '/adoptions'], ['GET', '/volunteers/applications'],
    ['GET', '/contact'], ['GET', '/volunteers/opportunities/1/signups'],
    ['POST', '/animals'], ['PUT', '/animals/1'], ['DELETE', '/animals/1'],
    ['PATCH', '/animals/1/status'], ['POST', '/animals/1/photo'],
    ['POST', '/animals/1/vaccinations'], ['DELETE', '/animals/1/vaccinations/1'],
    ['PATCH', '/adoptions/1/status'], ['PATCH', '/volunteers/applications/1/status'],
    ['POST', '/volunteers/opportunities'], ['DELETE', '/volunteers/opportunities/1'],
    ['PATCH', '/contact/1/read'],
  ];
  for (const [method, endpoint] of paths) {
    await expect(guest, method, endpoint, 401);
    await expect(client, method, endpoint, 403);
  }
});

test('R5-02: animal creation/editing/removal and isolated photo upload/replacement', async () => {
  const item = await animal();
  const endpoint = '/animals/' + item.animal_id;
  await expect(admin, 'PUT', endpoint, 200, { ...ANIMAL, name: 'Edited animal', age: 5 });
  assert.equal((await expect(guest, 'GET', endpoint, 200)).animal.name, 'Edited animal');
  const bytes = await readFile(path.join(projectDir, 'client/public/animals/max.jpg'));
  async function upload(type, contents, filename, status) {
    const form = new FormData();
    form.append('photo', new Blob([contents], { type }), filename);
    return expect(admin, 'POST', endpoint + '/photo', status, form);
  }
  await upload('text/plain', 'not an image', 'file.txt', 400);
  await upload('image/jpeg', Buffer.alloc(5 * 1024 * 1024 + 1), 'oversized.jpg', 400);
  const first = (await upload('image/jpeg', bytes, 'first.jpg', 200)).animal.photo_url;
  const response = await fetch(app.baseUrl + first);
  assert.equal(response.status, 200);
  assert.ok(Buffer.from(await response.arrayBuffer()).equals(bytes));
  const second = (await upload('image/jpeg', bytes, 'second.jpg', 200)).animal.photo_url;
  assert.notEqual(first, second);
  assert.equal((await fetch(app.baseUrl + first)).status, 404);
  await expect(admin, 'DELETE', endpoint, 200);
  await expect(guest, 'GET', endpoint, 404);
  assert.equal((await fetch(app.baseUrl + second)).status, 404);
});

test('R6-01: adoption submission/tracking, duplicate prevention, and owner-only details', async () => {
  const a = await register();
  const b = await register();
  const item = await animal();
  const application = await apply(a.client, item.animal_id);
  assert.equal(application.application_status, 'pending');
  assert.equal((await expect(guest, 'GET', '/animals/' + item.animal_id, 200)).animal.status, 'pending');
  await expect(a.client, 'POST', '/adoptions', 409, { ...ADOPTION, animal_id: item.animal_id });
  const mine = await expect(a.client, 'GET', '/adoptions/mine', 200);
  assert.deepEqual(mine.applications.map((row) => row.application_id), [application.application_id]);
  assert.equal(mine.applications[0].animal.name, item.name);
  await expect(b.client, 'GET', '/adoptions/' + application.application_id, 403);
  await expect(guest, 'GET', '/adoptions/' + application.application_id, 401);
  const details = await expect(a.client, 'GET', '/adoptions/' + application.application_id, 200);
  assert.equal(details.application.applicant.email, a.email);
  assert.equal(details.application.address, ADOPTION.address);
  await expect(admin, 'GET', '/adoptions/99999999', 404);
  await expect(admin, 'GET', '/adoptions/invalid', 400);
  const adopted = await seedAnimal('Luna');
  await expect(a.client, 'POST', '/adoptions', 400, { ...ADOPTION, animal_id: adopted.animal_id });
  await expect(a.client, 'POST', '/adoptions', 404, { ...ADOPTION, animal_id: 99999999 });
});

test('R6-02: required applicant/living/experience fields and rental approval validation', async () => {
  const { client } = await register();
  const item = await animal();
  const base = { ...ADOPTION, animal_id: item.animal_id };
  for (const changes of [
    { phone: '' }, { address: '' }, { housing_type: 'castle' }, { num_adults: 0 },
    { num_children: -1 }, { has_yard: 'yes' }, { pet_experience: 'short' }, { own_or_rent: 'rent' },
  ]) {
    await expect(client, 'POST', '/adoptions', 400, { ...base, ...changes });
  }
  const valid = await apply(client, item.animal_id, { own_or_rent: 'rent', landlord_approval: false });
  assert.equal(valid.landlord_approval, false);
});

test('R6-03: approval adopts the animal and rejects competing pending applications', async () => {
  const a = await register();
  const b = await register();
  const item = await animal();
  const winner = await apply(a.client, item.animal_id);
  const competitor = await apply(b.client, item.animal_id);
  await expect(admin, 'PATCH', '/adoptions/' + winner.application_id + '/status', 200,
    { application_status: 'approved', admin_notes: 'Suitable home.' });
  assert.equal((await expect(guest, 'GET', '/animals/' + item.animal_id, 200)).animal.status, 'adopted');
  const approved = (await expect(a.client, 'GET', '/adoptions/' + winner.application_id, 200)).application;
  assert.equal(approved.application_status, 'approved');
  assert.equal(approved.admin_notes, 'Suitable home.');
  assert.ok(approved.reviewed_by && approved.reviewed_at);
  const rejected = (await expect(b.client, 'GET', '/adoptions/' + competitor.application_id, 200)).application;
  assert.equal(rejected.application_status, 'rejected');
  assert.equal(rejected.admin_notes, 'Animal adopted by another applicant');
  await expect(admin, 'PATCH', '/adoptions/' + winner.application_id + '/status', 409,
    { application_status: 'rejected' });
});

test('R6-04: rejection preserves pending status until the last pending application is reviewed', async () => {
  const a = await register();
  const b = await register();
  const item = await animal();
  const first = await apply(a.client, item.animal_id);
  const second = await apply(b.client, item.animal_id);
  await expect(admin, 'PATCH', '/adoptions/' + first.application_id + '/status', 200,
    { application_status: 'rejected' });
  assert.equal((await expect(guest, 'GET', '/animals/' + item.animal_id, 200)).animal.status, 'pending');
  await expect(admin, 'PATCH', '/adoptions/' + second.application_id + '/status', 200,
    { application_status: 'rejected' });
  assert.equal((await expect(guest, 'GET', '/animals/' + item.animal_id, 200)).animal.status, 'available');
});

test('R5-03: both animal edit paths keep application statuses consistent', async () => {
  const a = await register();
  const b = await register();
  for (const method of ['PATCH', 'PUT']) {
    const item = await animal();
    const first = await apply(a.client, item.animal_id);
    const second = await apply(b.client, item.animal_id);
    const endpoint = '/animals/' + item.animal_id + (method === 'PATCH' ? '/status' : '');
    const body = (status) => method === 'PATCH' ? { status } : { ...ANIMAL, status, name: 'Edited name' };
    await expect(admin, method, endpoint, 409, body('available'));
    assert.equal((await expect(guest, 'GET', '/animals/' + item.animal_id, 200)).animal.name, item.name);
    await expect(admin, method, endpoint, 200, body('adopted'));
    for (const id of [first.application_id, second.application_id]) {
      const reviewed = (await expect(admin, 'GET', '/adoptions/' + id, 200)).application;
      assert.equal(reviewed.application_status, 'rejected');
      assert.equal(reviewed.admin_notes, 'Animal marked adopted by an administrator');
      assert.ok(reviewed.reviewed_by && reviewed.reviewed_at);
    }
  }
});

test('R7-01: medical/care data, valid leap dates, impossible dates, and vaccination removal', async () => {
  const item = await animal();
  const endpoint = '/animals/' + item.animal_id;
  const profile = (await expect(guest, 'GET', endpoint, 200)).animal;
  for (const field of ['spayed_neutered', 'dietary_needs', 'behavior_notes', 'special_care']) {
    assert.equal(profile[field], ANIMAL[field]);
  }
  const count = await app.prisma.vaccination.count();
  for (const date of ['2026-02-30', '2026-02-29', '1900-02-29', '2026-04-31']) {
    await expect(admin, 'POST', endpoint + '/vaccinations', 400,
      { vaccine_name: 'Rabies', vaccination_date: date });
  }
  await expect(admin, 'POST', endpoint + '/vaccinations', 400,
    { vaccine_name: 'Rabies', vaccination_date: '2024-02-29', next_due_date: '2026-02-30' });
  assert.equal(await app.prisma.vaccination.count(), count);
  const { vaccination } = await expect(admin, 'POST', endpoint + '/vaccinations', 201,
    { vaccine_name: 'Rabies', vaccination_date: '2024-02-29', next_due_date: '' });
  assert.ok(vaccination.vaccination_date.startsWith('2024-02-29'));
  assert.equal(vaccination.next_due_date, null);
  await expect(admin, 'DELETE', endpoint + '/vaccinations/' + vaccination.vaccination_id, 200);
  assert.equal((await expect(guest, 'GET', endpoint, 200)).animal.vaccinations.length, 0);
});

test('R8-01: public contact, optional phone, validation, and animal/account association', async () => {
  const general = (await expect(guest, 'POST', '/contact', 201, MESSAGE)).contactMessage;
  assert.equal(general.user_id, null);
  assert.equal(general.animal_id, null);
  assert.equal(general.phone, null);
  assert.equal(general.is_read, false);
  for (const changes of [{ email: 'bad' }, { subject: 'Hi' }, { message: 'Short' }]) {
    await expect(guest, 'POST', '/contact', 400, { ...MESSAGE, ...changes });
  }
  await expect(guest, 'POST', '/contact', 404, { ...MESSAGE, animal_id: 99999999 });
  const { client, user } = await register();
  const item = await seedAnimal('Max');
  const related = (await expect(client, 'POST', '/contact', 201,
    { ...MESSAGE, animal_id: item.animal_id })).contactMessage;
  assert.equal(related.user_id, user.id);
  const inbox = await expect(admin, 'GET', '/contact', 200);
  assert.equal(inbox.messages.find((row) => row.message_id === related.message_id).animal.name, item.name);
  assert.ok(inbox.messages.every((row, index) => index === 0 ||
    inbox.messages[index - 1].created_at >= row.created_at));
});

test('R8-02: unread filtering and read/unread updates persist', async () => {
  const message = (await expect(guest, 'POST', '/contact', 201, MESSAGE)).contactMessage;
  const endpoint = '/contact/' + message.message_id + '/read';
  await expect(admin, 'PATCH', endpoint, 400, { is_read: 'true' });
  await expect(admin, 'PATCH', endpoint, 200, { is_read: true });
  assert.ok(!(await expect(admin, 'GET', '/contact?unread=true', 200))
    .messages.some((row) => row.message_id === message.message_id));
  await expect(admin, 'PATCH', endpoint, 200, { is_read: false });
  assert.ok((await expect(admin, 'GET', '/contact?unread=true', 200))
    .messages.some((row) => row.message_id === message.message_id));
  await expect(admin, 'GET', '/contact?unread=invalid', 400);
  await expect(admin, 'PATCH', '/contact/invalid/read', 400, { is_read: true });
  await expect(admin, 'PATCH', '/contact/99999999/read', 404, { is_read: true });
});

test('R5-04: dashboard counts agree with the corresponding lists', async () => {
  const stats = await expect(admin, 'GET', '/admin/stats', 200);
  const animals = (await expect(guest, 'GET', '/animals?status=all', 200)).animals;
  assert.equal(stats.animals.total, animals.length);
  for (const status of ['available', 'pending', 'adopted']) {
    assert.equal(stats.animals[status], animals.filter((row) => row.status === status).length);
  }
  assert.equal(stats.pendingAdoptions,
    (await expect(admin, 'GET', '/adoptions?status=pending', 200)).applications.length);
  assert.equal(stats.pendingVolunteerApplications,
    (await expect(admin, 'GET', '/volunteers/applications?status=pending', 200)).applications.length);
  assert.equal(stats.unreadMessages, (await expect(admin, 'GET', '/contact?unread=true', 200)).messages.length);
  assert.equal(stats.upcomingOpportunities,
    (await expect(guest, 'GET', '/volunteers/opportunities', 200)).opportunities.length);
});

test('R10-01: source author headers, README, test cases, and package author metadata', async () => {
  async function sourceFiles(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    const nested = await Promise.all(entries.map((entry) => {
      const file = path.join(directory, entry.name);
      return entry.isDirectory() ? sourceFiles(file) : [file];
    }));
    return nested.flat().filter((file) => ['.js', '.jsx', '.css'].includes(path.extname(file)));
  }
  const files = [
    ...await sourceFiles(path.join(projectDir, 'client/src')),
    ...await sourceFiles(path.join(projectDir, 'server/src')),
    ...await sourceFiles(path.join(projectDir, 'server/tests')),
    ...['README.md', 'TEST_CASES.md', 'client/index.html', 'client/vite.config.js',
      'client/eslint.config.js', 'server/prisma/seed.js', 'server/prisma/schema.prisma',
      'server/prisma.config.ts'].map((file) => path.join(projectDir, file)),
  ];
  for (const file of files) {
    const relative = path.relative(projectDir, file).split(path.sep).join('/');
    const header = (await readFile(file, 'utf8')).split('\n').slice(0, 10).join('\n');
    assert.ok(header.includes('Authors: Solomon Junnuri and Grace Akintoye'), relative);
    assert.ok(header.includes('File: ' + relative), relative);
  }
  for (const folder of ['client', 'server']) {
    const json = JSON.parse(await readFile(path.join(projectDir, folder, 'package.json'), 'utf8'));
    assert.equal(json.author, 'Solomon Junnuri and Grace Akintoye');
  }
});
