/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/shelterInfo.js
 * Shelter contact details, hours and social links, kept in one place so the footer,
 * home page and contact page always show the same information.
 */
export const SHELTER = {
  name: 'Paws & Hearts Animal Shelter',
  address: '1234 Shelter Lane, Springfield, MO 65897',
  phone: '(417) 555-0199',
  email: 'pawsandhearts@example.info',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=Springfield+MO',
  hours: [
    { days: 'Monday - Friday', time: '9:00 AM - 5:00 PM' },
    { days: 'Saturday', time: '10:00 AM - 5:00 PM' },
    { days: 'Sunday', time: '12:00 PM - 4:00 PM' },
  ],
  // Placeholder links to each site's home page (the shelter has no real accounts)
  social: [
    { name: 'Facebook', url: 'https://www.facebook.com/' },
    { name: 'Instagram', url: 'https://www.instagram.com/' },
    { name: 'X (Twitter)', url: 'https://x.com/' },
  ],
};