"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { enrolStudent } from "@/lib/actions";
import { enter, spring } from "@/lib/motion";
import type { Person } from "@/lib/types";
import { PageHeader } from "@/components/app/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";

/** The next number after the highest on the roll, e.g. 22B81A0512 → 22B81A0513. */
function nextRoll(people: Person[], section: string) {
  const last = people
    .filter((p) => p.section === section && p.rollNo)
    .map((p) => p.rollNo!)
    .sort()
    .at(-1);
  const match = last && /^(.*?)(\d+)$/.exec(last);
  return match ? match[1] + String(Number(match[2]) + 1).padStart(match[2].length, "0") : "";
}

/** What a section's students have in common, e.g. "CSE · 3rd yr". */
function sectionOf(people: Person[], section: string) {
  const member = people.find((p) => p.section === section);
  return member ? `${member.dept} · ${member.year}` : null;
}

function Waiting({ person, people, sections }: { person: Person; people: Person[]; sections: string[] }) {
  const [section, setSection] = useState(sections[0] ?? "");
  // Null until typed in, so the suggestion moves on when the previous student takes it.
  const [typed, setTyped] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const signedUpAs = `${person.dept} · ${person.year}`;
  const sectionIs = sectionOf(people, section);
  const rollNo = typed ?? nextRoll(people, section);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const result = await enrolStudent({ userId: person.id, section, rollNo });
          setError(result.ok ? null : result.error);
        });
      }}
      className="flex flex-wrap items-center gap-3 px-4 py-3 [&:has(select)]:items-end"
    >
      <div className="flex min-w-[220px] flex-1 items-center gap-3">
        <Avatar name={person.name} />
        <div className="min-w-0">
          <p className="truncate font-medium">{person.name}</p>
          <p className="meta truncate text-muted">{signedUpAs}</p>
        </div>
      </div>
      {!open ? (
        <Button size="sm" variant="secondary" aria-label={`Place in a section: ${person.name}`} onClick={() => setOpen(true)}>
          Place in a section
        </Button>
      ) : (
        <>
          <div className="w-[120px]">
            <Select label="Section" autoFocus value={section} onChange={(e) => setSection(e.target.value)}>
              {sections.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </div>
          <div className="w-[150px]">
            <Input label="Roll number" value={rollNo} maxLength={12} onChange={(e) => setTyped(e.target.value.toUpperCase())} />
          </div>
          <Button variant="accent" type="submit" disabled={pending} className="!h-9">
            {pending ? "Adding" : "Add to section"}
          </Button>
          {sectionIs && sectionIs !== signedUpAs ? (
            <p className="w-full text-sm text-muted">
              Check first: {section} is {sectionIs}, and they signed up as {signedUpAs}.
            </p>
          ) : null}
        </>
      )}
      {error ? (
        <p role="alert" className="w-full text-sm text-red-text">
          {error}
        </p>
      ) : null}
    </form>
  );
}

export function PeopleView({ people, sections }: { people: Person[]; sections: string[] }) {
  const [query, setQuery] = useState("");
  // Those who match an existing section come first; the rest keep the newest-first order.
  const fits = (p: Person) => sections.some((s) => sectionOf(people, s) === `${p.dept} · ${p.year}`);
  const waiting = people.filter((p) => !p.section).sort((a, b) => Number(fits(b)) - Number(fits(a)));
  const enrolled = people.filter((p) => p.section);
  const q = query.trim().toLowerCase();
  const shown = q
    ? enrolled.filter((p) => [p.name, p.rollNo, p.section].some((v) => v?.toLowerCase().includes(q)))
    : enrolled;

  return (
    <>
      <PageHeader
        kicker={`Office · ${enrolled.length} enrolled`}
        title={<em>People</em>}
        note={waiting.length ? `${waiting.length} without a section` : undefined}
      />

      <h2 className="meta mb-2.5 flex items-center gap-3 text-muted after:h-px after:flex-1 after:bg-line">
        Waiting for a section
      </h2>
      {waiting.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          <AnimatePresence initial={false}>
            {waiting.map((p) => (
              <motion.li key={p.id} layout="position" exit={enter.exit} transition={spring}>
                <Waiting person={p} people={people} sections={sections} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <p className="rounded-card border border-dashed border-line-strong px-4 py-5 text-sm text-muted">
          Everyone has a section. New sign-ups wait here until you place them.
        </p>
      )}

      <div className="mb-2.5 mt-8 flex flex-wrap items-end justify-between gap-3">
        <h2 className="meta text-muted">Enrolled students</h2>
        <div className="w-full sm:w-[240px]">
          <Input label="Find a student" placeholder="Name or roll number" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>
      <div className="overflow-x-auto rounded-card border border-line bg-surface">
        <table className="w-full min-w-[520px] text-left text-sm">
          <caption className="sr-only">Enrolled students</caption>
          <thead className="meta text-muted">
            <tr className="border-b border-line">
              <th scope="col" className="px-4 py-2.5 font-normal">Roll number</th>
              <th scope="col" className="px-4 py-2.5 font-normal">Name</th>
              <th scope="col" className="px-4 py-2.5 font-normal">Section</th>
              <th scope="col" className="px-4 py-2.5 font-normal">Department</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((p) => (
              <tr key={p.id}>
                <td className="meta px-4 py-3 text-muted">{p.rollNo}</td>
                <th scope="row" className="px-4 py-3 font-medium">{p.name}</th>
                <td className="meta px-4 py-3">{p.section}</td>
                <td className="px-4 py-3 text-muted">
                  {p.dept} · {p.year}
                </td>
              </tr>
            ))}
            {shown.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted">
                  No student matches “{query.trim()}”.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
