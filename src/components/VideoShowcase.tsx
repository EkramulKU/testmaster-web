import { PlayCircle } from "lucide-react";
import type { VideoItem } from "@/lib/types";
import { extractYoutubeVideoId, toYoutubeEmbedUrl } from "@/lib/utils";
import LiteYoutubeEmbed from "@/components/LiteYoutubeEmbed";

export default function VideoShowcase({ videos }: { videos: VideoItem[] }) {
  return (
    <section id="videos" className="py-16 sm:py-20 bg-cream">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-block text-xs font-bold tracking-wider uppercase text-cobalt bg-cobalt/10 px-3.5 py-1 rounded-full mb-3">
            ভিডিও পরিচিতি ও ক্লাস
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-navy">
            বই পরিচিতি ও সমাধান কৌশল ভিডিও
          </h2>
          <p className="text-muted mt-2 text-sm sm:text-base">
            বইয়ের রিভিউ, পাজল সমাধানের কৌশল এবং লেখকের দিকনির্দেশনামূলক ভিডিও।
          </p>
        </div>

        {videos.length === 0 ? (
          <div className="bg-white border border-dashed border-[#B9BDE0] rounded-2xl p-10 text-center max-w-2xl mx-auto shadow-tile">
            <PlayCircle className="w-12 h-12 text-cobalt mx-auto mb-3" />
            <h3 className="font-bold text-navy text-lg">
              ভিডিও শীঘ্রই যুক্ত করা হচ্ছে
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              অ্যাডমিন প্যানেলের <strong>ভিডিও গ্যালারি</strong> ট্যাব থেকে যেকোনো
              ইউটিউব ভিডিওর লিংক যোগ করলেই এখানে সরাসরি প্রদর্শিত হবে।
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-6 ${
              videos.length === 1
                ? "max-w-3xl mx-auto"
                : "grid-cols-1 md:grid-cols-2"
            }`}
          >
            {videos.map((video) => {
              const embedUrl = toYoutubeEmbedUrl(video.youtube_url);
              const videoId = extractYoutubeVideoId(video.youtube_url);
              return (
                <div
                  key={video.id}
                  className="bg-white rounded-2xl border border-[#DFE1F0]/80 overflow-hidden shadow-card transition"
                >
                  <div className="aspect-video bg-navy-dark">
                    {embedUrl ? (
                      <LiteYoutubeEmbed
                        videoId={videoId}
                        embedUrl={embedUrl}
                        title={video.title}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gold-light text-sm p-4 text-center">
                        <a
                          href={video.youtube_url}
                          target="_blank"
                          rel="noreferrer"
                          className="underline"
                        >
                          ভিডিওটি দেখতে এখানে ক্লিক করুন
                        </a>
                      </div>
                    )}
                  </div>
                  <div className="p-4 sm:p-5">
                    <h3 className="font-bold text-navy text-base sm:text-lg">
                      {video.title}
                    </h3>
                    {video.description && (
                      <p className="text-sm text-slate-600 mt-1.5">
                        {video.description}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
