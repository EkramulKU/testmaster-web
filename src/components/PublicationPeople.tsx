import { BookOpen, Users } from "lucide-react";
import Image from "next/image";
import type { PublicationPerson } from "@/lib/types";
import { sanitizeRichTextHtml } from "@/lib/rich-text";
import { isLocalStaticAsset } from "@/lib/utils";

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
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-navy sm:text-4xl">
            লেখক পরিচিতি
          </h2>
          <div className="mx-auto mt-3 h-1 w-20 rounded-full bg-gold" />
        </div>

        {/* Highlighted Authors — Large Name/Role/Bio on LEFT, Large Photo on RIGHT */}
        <div className="mb-14 space-y-8">
          {authors.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gold/50 bg-white p-8 text-center text-slate-600">
              লেখকের পরিচিতি শীঘ্রই যুক্ত করা হবে।
            </p>
          ) : (
            authors.map((author) => (
              <article
                key={author.id}
                className="relative overflow-hidden rounded-3xl border border-gold/40 bg-white shadow-xl shadow-navy/5"
              >
                <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-gold/15 blur-3xl" />
                <div className="relative grid grid-cols-1 items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12">
                  {/* LEFT: Large Name, Designation, Rich Bio */}
                  <div className="order-2 min-w-0 lg:order-1 lg:col-span-7 space-y-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-burgundy/10 px-3 py-1 text-xs font-bold text-burgundy mb-3">
                        <BookOpen className="h-3.5 w-3.5" />
                        লেখক
                      </span>
                      <h3 className="text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
                        {author.full_name}
                      </h3>
                      {author.role && (
                        <p className="mt-2 text-lg font-semibold text-burgundy sm:text-xl">
                          {author.role}
                        </p>
                      )}
                    </div>

                    {author.bio && (
                      <div
                        className="border-t border-gold/25 pt-4 text-sm leading-8 text-slate-700 sm:text-base [&_a]:text-blue-600 [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-gold [&_blockquote]:pl-3 [&_blockquote]:italic [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-navy [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-navy [&_h4]:text-base [&_h4]:font-bold [&_h4]:text-navy [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
                        dangerouslySetInnerHTML={{
                          __html: sanitizeRichTextHtml(author.bio),
                        }}
                      />
                    )}
                  </div>

                  {/* RIGHT: Large Highlighted Photo */}
                  <div className="order-1 flex justify-center lg:order-2 lg:col-span-5 lg:justify-end">
                    {author.image_url ? (
                      <div className="relative w-full max-w-[360px] overflow-hidden rounded-2xl border-4 border-gold/50 bg-cream shadow-2xl">
                        <Image
                          src={author.image_url}
                          alt={author.full_name}
                          width={420}
                          height={500}
                          unoptimized={!isLocalStaticAsset(author.image_url)}
                          className="aspect-[4/5] w-full object-cover object-top"
                        />
                      </div>
                    ) : (
                      <div className="flex aspect-[4/5] w-full max-w-[360px] items-center justify-center rounded-2xl border-4 border-gold/50 bg-navy text-gold-light shadow-2xl">
                        <BookOpen className="h-20 w-20" />
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Research Team */}
        {researchers.length > 0 && (
          <div>
            <h3 className="mb-5 flex items-center gap-2 text-xl font-bold text-navy">
              <Users className="h-5 w-5 text-burgundy" />
              গবেষণা পর্ষদ
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {researchers.map((researcher) => (
                <article
                  key={researcher.id}
                  className="rounded-xl border border-gold/25 bg-white p-4 shadow-sm"
                >
                  <h4 className="font-bold text-navy">{researcher.full_name}</h4>
                  {researcher.role && (
                    <p className="mt-1 text-sm text-slate-600">{researcher.role}</p>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
