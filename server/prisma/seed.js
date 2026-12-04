/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/prisma/seed.js
 * Fills the database with demo data. Runs on every reset, so the demo always starts the same.
 * All demo accounts use the password: Demo123!
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// A date relative to today, e.g. daysFromNow(3, 14) = 3 days from now at 2:00 PM
function daysFromNow(days, hour = 9, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

// Delete children before parents, so no foreign key points at a deleted row
async function clearDatabase() {
  await prisma.volunteerSignup.deleteMany();
  await prisma.volunteerOpportunity.deleteMany();
  await prisma.volunteerApplication.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.adoptionApplication.deleteMany();
  await prisma.vaccination.deleteMany();
  await prisma.animal.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();
}

async function main() {
  await clearDatabase();

  // Roles
  const adminRole = await prisma.role.create({ data: { role_name: 'admin', description: 'Shelter staff who manage animals, applications and volunteers' } });
  const userRole = await prisma.role.create({ data: { role_name: 'user', description: 'Registered visitor who can adopt, volunteer and save favorites' } });

  // Users
  const password_hash = await bcrypt.hash('Demo123!', 12);
  const makeUser = (full_name, email, role_id, phone) =>
    prisma.user.create({ data: { full_name, email, role_id, phone, password_hash } });

  const admin = await makeUser('Demo Admin', 'admin@demo.com', adminRole.role_id, '417-555-0100');
  const demoUser = await makeUser('Demo User', 'user@demo.com', userRole.role_id, '417-555-0101');
  const demoVolunteer = await makeUser('Demo Volunteer', 'volunteer@demo.com', userRole.role_id, '417-555-0102');
  const taylor = await makeUser('Taylor Brooks', 'taylor.brooks@example.com', userRole.role_id, '417-555-0110');
  const sarah = await makeUser('Sarah Johnson', 'sarah.johnson@example.com', userRole.role_id, '417-555-0111');
  const john = await makeUser('John Smith', 'john.smith@example.com', userRole.role_id, '417-555-0112');
  const emma = await makeUser('Emma Brown', 'emma.brown@example.com', userRole.role_id, '417-555-0113');

  // Animals
  const animalData = [
    { name: 'Max', species: 'dog', breed: 'Labrador Retriever', age: 3, gender: 'male', size: 'large', color: 'Yellow', weight: 70,
      description: 'Max is a goofy, loyal Lab who loves fetch and swimming. He would thrive with an active family.',
      spayed_neutered: true, dietary_needs: 'Adult large-breed dry food, twice daily.',
      behavior_notes: 'Friendly and energetic. Great with kids and other dogs.' },
    { name: 'Luna', species: 'cat', breed: 'Domestic Shorthair', age: 2, gender: 'female', size: 'small', color: 'Gray', weight: 9,
      description: 'Luna is a gentle lap cat who loves sunny windowsills.', status: 'adopted',
      spayed_neutered: true, behavior_notes: 'Calm and affectionate. Prefers a quiet home.' },
    { name: 'Bella', species: 'dog', breed: 'Beagle', age: 4, gender: 'female', size: 'medium', color: 'Tricolor', weight: 24,
      description: 'Bella is a curious Beagle with a happy tail and a great nose.', status: 'pending',
      spayed_neutered: true, dietary_needs: 'Measured portions; prone to overeating.',
      behavior_notes: 'Loves sniffing walks. May howl when left alone for long periods.' },
    { name: 'Charlie', species: 'dog', breed: 'German Shepherd', age: 5, gender: 'male', size: 'large', color: 'Black and tan', weight: 80,
      description: 'Charlie is a smart, protective shepherd who already knows sit, stay and down.', status: 'pending',
      spayed_neutered: true, behavior_notes: 'Best as the only dog. Needs an experienced owner.' },
    { name: 'Milo', species: 'cat', breed: 'Siamese', age: 6, gender: 'male', size: 'small', color: 'Seal point', weight: 11,
      description: 'Milo is a talkative Siamese who will greet you at the door every day.',
      spayed_neutered: true, dietary_needs: 'Prescription kidney-support wet food.',
      behavior_notes: 'Very social and vocal.', special_care: 'Daily thyroid medication given with food.' },
    { name: 'Daisy', species: 'dog', breed: 'Golden Retriever', age: 1, gender: 'female', size: 'large', color: 'Golden', weight: 55,
      description: 'Daisy is a sweet young Golden still learning her manners. She loves everyone she meets.',
      spayed_neutered: false, dietary_needs: 'Large-breed puppy food until 18 months.',
      behavior_notes: 'Playful and eager to please. Needs basic training.', special_care: 'Scheduled to be spayed before adoption.' },
    { name: 'Rocky', species: 'dog', breed: 'Boxer', age: 8, gender: 'male', size: 'large', color: 'Fawn', weight: 65,
      description: 'Rocky is a senior Boxer with a big heart who enjoys short walks and long naps.',
      spayed_neutered: true, dietary_needs: 'Senior formula dry food.',
      behavior_notes: 'Gentle and relaxed. Good with older children.', special_care: 'Daily joint supplement. Avoid long runs.' },
    { name: 'Cleo', species: 'cat', breed: 'Maine Coon', age: 3, gender: 'female', size: 'medium', color: 'Brown tabby', weight: 13,
      description: 'Cleo is a fluffy Maine Coon who loves feather toys.',
      spayed_neutered: true, behavior_notes: 'Playful and gets along with other cats.', special_care: 'Brush her long coat 2-3 times a week.' },
    { name: 'Oliver', species: 'cat', breed: 'Tabby', age: 0, gender: 'male', size: 'small', color: 'Orange tabby', weight: 3,
      description: 'Oliver is a 4-month-old kitten full of energy and curiosity.',
      spayed_neutered: false, dietary_needs: 'Kitten food four times daily.',
      behavior_notes: 'Very playful. Would love a feline friend.', special_care: 'Must be neutered at 6 months (included in adoption fee).' },
    { name: 'Pepper', species: 'rabbit', breed: 'Holland Lop', age: 2, gender: 'female', size: 'small', color: 'Black and white', weight: 4,
      description: 'Pepper is a curious lop-eared bunny who loves to explore.',
      spayed_neutered: true, dietary_needs: 'Unlimited timothy hay, fresh leafy greens and a small portion of pellets.',
      behavior_notes: 'Shy at first, then very affectionate.', special_care: 'Needs a large indoor pen and daily time out to exercise.' },
    { name: 'Biscuit', species: 'dog', breed: 'Chihuahua', age: 10, gender: 'male', size: 'small', color: 'Tan', weight: 6,
      description: 'Biscuit is a little senior gentleman who loves blankets and quiet company.',
      spayed_neutered: true, dietary_needs: 'Soft, dental-friendly food.',
      behavior_notes: 'Bonds closely with one person. Best in an adult-only home.', special_care: 'Needs a sweater in cold weather.' },
    { name: 'Shadow', species: 'cat', breed: 'Bombay', age: 4, gender: 'male', size: 'medium', color: 'Black', weight: 12,
      description: 'Shadow is a sleek, confident cat who follows his people from room to room.', status: 'adopted',
      spayed_neutered: true, behavior_notes: 'Outgoing and good with dogs.' },
  ];

  const animals = {}; // look up animals by name below
  for (const [index, data] of animalData.entries()) {
    animals[data.name] = await prisma.animal.create({
      data: { ...data, photo_url: `/animals/${data.name.toLowerCase()}.jpg`, intake_date: daysFromNow(-90 + index * 5) },
    });
  }

  // Vaccinations
  const vaccinesBySpecies = {
    dog: ['Rabies', 'DHPP', 'Bordetella'],
    cat: ['Rabies', 'FVRCP'],
    rabbit: ['RHDV2'],
  };
  for (const animal of Object.values(animals)) {
    const vaccines = animal.age === 0 ? ['FVRCP'] : vaccinesBySpecies[animal.species];
    for (const vaccine_name of vaccines) {
      await prisma.vaccination.create({
        data: {
          animal_id: animal.animal_id,
          vaccine_name,
          vaccination_date: daysFromNow(-60),
          next_due_date: animal.age === 0 ? daysFromNow(21) : daysFromNow(305),
        },
      });
    }
  }

  // Adoption applications
  const application = (applicant, animal, extra) =>
    prisma.adoptionApplication.create({
      data: {
        applicant_id: applicant.user_id,
        animal_id: animal.animal_id,
        phone: applicant.phone,
        address: '123 Main St, Springfield, MO 65897',
        housing_type: 'house',
        own_or_rent: 'own',
        has_yard: true,
        num_adults: 2,
        num_children: 0,
        pet_experience: 'I have had dogs and cats for over 10 years.',
        ...extra,
      },
    });

  await application(demoUser, animals.Bella, { submitted_at: daysFromNow(-3) });
  await application(taylor, animals.Charlie, {
    housing_type: 'apartment', own_or_rent: 'rent', landlord_approval: true, has_yard: false, num_children: 1,
    pet_experience: 'First dog, but I grew up with German Shepherds.', submitted_at: daysFromNow(-2),
  });
  await application(sarah, animals.Luna, {
    application_status: 'approved', reviewed_by: admin.user_id, reviewed_at: daysFromNow(-20), submitted_at: daysFromNow(-25),
  });
  await application(emma, animals.Shadow, {
    application_status: 'approved', reviewed_by: admin.user_id, reviewed_at: daysFromNow(-10), submitted_at: daysFromNow(-14),
  });
  await application(taylor, animals.Max, {
    application_status: 'rejected', reviewed_by: admin.user_id, reviewed_at: daysFromNow(-5), submitted_at: daysFromNow(-8),
    admin_notes: 'Max needs a home with a yard.', housing_type: 'apartment', own_or_rent: 'rent', has_yard: false,
  });

  // Favorites
  for (const animal of [animals.Max, animals.Daisy, animals.Cleo]) {
    await prisma.favorite.create({ data: { user_id: demoUser.user_id, animal_id: animal.animal_id } });
  }
  await prisma.favorite.create({ data: { user_id: taylor.user_id, animal_id: animals.Pepper.animal_id } });

  // Volunteer applications
  await prisma.volunteerApplication.create({
    data: {
      user_id: demoVolunteer.user_id, availability: 'Weekends and Tuesday evenings', interests: 'Dog walking, adoption events',
      experience: 'Volunteered at a rescue in college.', reason: 'I love animals and want to help them find homes.',
      application_status: 'approved', submitted_at: daysFromNow(-30), reviewed_at: daysFromNow(-28),
    },
  });
  await prisma.volunteerApplication.create({
    data: {
      user_id: john.user_id, availability: 'Weekday mornings', interests: 'Cat socialization, cleaning',
      reason: 'Recently retired and want to give back to the community.', submitted_at: daysFromNow(-1),
    },
  });
  await prisma.volunteerApplication.create({
    data: {
      user_id: emma.user_id, availability: 'Saturdays', interests: 'Adoption events, photography',
      experience: 'Amateur pet photographer.', reason: 'Good photos help animals get adopted faster.', submitted_at: daysFromNow(-2),
    },
  });

  // Volunteer opportunities and schedule
  const opportunityData = [
    { title: 'Morning Dog Walking', description: 'Walk and exercise our dogs on the shelter trail.', location: 'Shelter dog yard', opportunity_date: daysFromNow(2), start_time: '08:00', end_time: '10:00', slots: 4 },
    { title: 'Cat Socialization', description: 'Play with and brush our cats so they stay friendly and calm.', location: 'Cat room', opportunity_date: daysFromNow(3), start_time: '14:00', end_time: '16:00', slots: 3 },
    { title: 'Kennel Cleaning Crew', description: 'Clean kennels and refresh bedding and water.', location: 'Dog kennels', opportunity_date: daysFromNow(4), start_time: '07:00', end_time: '09:00', slots: 5 },
    { title: 'Weekend Adoption Event', description: 'Help visitors meet animals and answer questions at our adoption event.', location: 'Springfield Pet Supply parking lot', opportunity_date: daysFromNow(6), start_time: '10:00', end_time: '15:00', slots: 6 },
    { title: 'Laundry & Supply Sorting', description: 'Wash towels and sort donated food and toys.', location: 'Supply room', opportunity_date: daysFromNow(8), start_time: '13:00', end_time: '15:00', slots: 2 },
  ];
  const opportunities = [];
  for (const data of opportunityData) {
    opportunities.push(await prisma.volunteerOpportunity.create({ data }));
  }
  // The demo volunteer is signed up for dog walking and the adoption event
  for (const opportunity of [opportunities[0], opportunities[3]]) {
    await prisma.volunteerSignup.create({ data: { opportunity_id: opportunity.opportunity_id, user_id: demoVolunteer.user_id } });
  }

  // Contact messages
  await prisma.contactMessage.create({
    data: { user_id: taylor.user_id, animal_id: animals.Max.animal_id, name: taylor.full_name, email: taylor.email,
      subject: 'Question about Max', message: 'Is Max good with cats? I have one at home.', created_at: daysFromNow(-1) },
  });
  await prisma.contactMessage.create({
    data: { name: 'Jordan Miles', email: 'jordan.miles@example.com', phone: '417-555-0150',
      subject: 'Weekend hours', message: 'Are you open on Sundays for adoption visits?', is_read: true, created_at: daysFromNow(-4) },
  });
  await prisma.contactMessage.create({
    data: { user_id: emma.user_id, animal_id: animals.Pepper.animal_id, name: emma.full_name, email: emma.email,
      subject: 'Question about Pepper', message: 'What size pen does Pepper need?', created_at: daysFromNow(-2) },
  });

  console.log('Seed complete:', {
    users: await prisma.user.count(),
    animals: await prisma.animal.count(),
    vaccinations: await prisma.vaccination.count(),
    adoptionApplications: await prisma.adoptionApplication.count(),
    favorites: await prisma.favorite.count(),
    volunteerApplications: await prisma.volunteerApplication.count(),
    volunteerOpportunities: await prisma.volunteerOpportunity.count(),
    contactMessages: await prisma.contactMessage.count(),
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());