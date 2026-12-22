import { BookOpen, Users } from "lucide-react";
import Image from "next/image";
import type { PublicationPerson } from "@/lib/types";

export default function PublicationPeople({
  people,
}: {
  people: PublicationPerson[];
}) {
  const authors = people.filter((person) => person.person_type === "author");
  const researchers = people.filter((person) => person.person_type === "researcher");

  return (
    <section id="team" className="border-y border-gold/20 bg-cream py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <span className="mb-3 inline-block rounded-full bg-navy/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-navy">
            লেখক ও গবেষণা পর্ষদ
          </span>
          <h2 className="text-2xl font-bold text-navy sm:text-3xl">
            বইটির পেছনের মানুষগুলো
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            লেখকদের বিস্তারিত পরিচিতি এবং গবেষণা দলের সদস্যদের সংক্ষিপ্ত পরিচয়।
          </p>
        </div>

        <div className="mb-12">
          <h3 className="mb-5 flex items-center gap-2 text-xl font-bold text-navy">
            <BookOpen className="h-5 w-5 text-burgundy" />
            লেখক
          </h3>
          {authors.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gold/50 bg-white p-6 text-center text-slate-600">
              লেখকের পরিচিতি শীঘ্রই যুক্ত করা হবে।
            </p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {authors.map((author) => (
                <article
                  key={author.id}
                  className="overflow-hidden rounded-2xl border border-gold/30 bg-white shadow-sm"
                >
                  <div className="flex flex-col gap-5 p-5 sm:flex-row sm:p-7">
                    {author.image_url ? (
                      <Image
                        src={author.image_url}
                        alt={author.full_name}
                        width={160}
                        height={192}
                        unoptimized
                        className="h-44 w-full shrink-0 rounded-xl object-cover sm:h-48 sm:w-40"
                      />
                    ) : (
                      <div className="flex h-44 w-full shrink-0 items-center justify-center rounded-xl bg-navy text-gold-light sm:h-48 sm:w-40">
                        <BookOpen className="h-12 w-12" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="text-xl font-bold text-navy">
                        {author.full_name}
                      </h4>
                      {author.role && (
                        <p className="mt-1 text-sm font-semibold text-burgundy">
                          {author.role}
                        </p>
                      )}
                      {author.bio && (
                        <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-700">
                          {author.bio}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="mb-5 flex items-center gap-2 text-xl font-bold text-navy">
            <Users className="h-5 w-5 text-burgundy" />
            গবেষণা পর্ষদ
          </h3>
          {researchers.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gold/50 bg-white p-6 text-center text-slate-600">
              গবেষণা দলের পরিচিতি শীঘ্রই যুক্ত করা হবে।
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {researchers.map((researcher) => (
                <article
                  key={researcher.id}
                  className="rounded-xl border border-gold/25 bg-white p-4"
                >
                  <h4 className="font-bold text-navy">{researcher.full_name}</h4>
                  {researcher.role && (
                    <p className="mt-1 text-sm text-slate-600">{researcher.role}</p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
