/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/Home.jsx
 * Landing page: what the shelter does and where to go next.
 */
import { Link } from 'react-router';
import { Card } from '../components/ui';
import { SHELTER } from '../shelterInfo';

const STEPS = [
  { title: 'Browse and search', text: 'Filter our dogs, cats and rabbits by type, breed, age, size and gender to find your match.' },
  { title: 'Apply online', text: 'Create a free account and submit an adoption application right from the animal\'s profile.' },
  { title: 'Meet and take home', text: 'Our team reviews your application and contacts you to arrange a meet-and-greet.' },
];

export default function Home() {
  return (
    <div className="space-y-12">
      <section className="rounded-2xl bg-slate-800 px-6 py-12 text-center text-white md:px-12 md:py-16">
        <h1 className="text-3xl font-bold md:text-4xl">Find your new best friend</h1>
        <p className="mx-auto mt-4 max-w-2xl text-slate-200">
          The animals at {SHELTER.name} are waiting for loving homes. Browse our animals, apply to adopt online,
          or join us as a volunteer.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/animals" className="rounded-md bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-100">
            Browse animals
          </Link>
          <Link to="/volunteer" className="rounded-md border border-white px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700">
            Become a volunteer
          </Link>
        </div>
      </section>

      <section aria-labelledby="how-heading">
        <h2 id="how-heading" className="mb-6 text-2xl font-bold">How adoption works</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-sm font-bold text-white">
                {index + 1}
              </span>
              <h3 className="mt-3 font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <Card title="Have a question?">
        <p className="text-sm text-slate-600">
          Call us at {SHELTER.phone}, visit us at {SHELTER.address}, or{' '}
          <Link to="/contact" className="font-medium text-slate-800 underline">send us a message</Link>.
        </p>
      </Card>
    </div>
  );
}