import { EmailBlock } from '../components/email-block';
import { EpisodeCard } from '../components/episode-card';
import { container, primaryButton, secondaryButton, sectionLabel } from '../components/styles';
import { VideoBox } from '../components/video-box';
import { episodes, latestEpisode } from '../data/episodes';
import { useFakePlayer } from '../hooks/use-fake-player';
import { formatDate, minutesLabel } from '../lib/format';
import { wordIndexAt } from '../lib/word-timing';
import { Link } from '../router';

const EARLIER_COUNT = 6;

export function HomePage() {
  const player = useFakePlayer(latestEpisode.durationMs);
  const activeIndex = player.hasStarted ? wordIndexAt(latestEpisode.words, player.currentMs) : -1;
  const episodeHref = `/episodes/${latestEpisode.slug}`;

  return (
    <>
      <main>
        <div className={container}>
          <div className="flex flex-col gap-2.5 pt-8 pb-6 lg:pt-12 lg:pb-8">
            <h1 className="text-[28px]/[1.2] font-bold lg:text-[40px]/[1.15]">
              Brazilian news in slow, clear Portuguese
            </h1>
            <p className="text-base/5 text-muted">
              Short news stories from Brazil, with a transcript you can click for translations.
            </p>
          </div>

          <section className="grid gap-5 pb-12 lg:grid-cols-2 lg:gap-10">
            <VideoBox
              player={player}
              words={latestEpisode.words}
              activeIndex={activeIndex}
              className="rounded-lg"
            />
            <div className="flex flex-col gap-3">
              <p className={sectionLabel}>LATEST EPISODE</p>
              <Link to={episodeHref} className="text-[24px]/[1.2] font-bold">
                {latestEpisode.title}
              </Link>
              <p className="text-[15px]/4.5 text-muted">
                {formatDate(latestEpisode.date)} · {minutesLabel(latestEpisode.durationMs)} · AI
                voice
              </p>
              <div className="flex flex-col gap-2 py-1">
                <p className="text-[15px]/4.5 font-semibold">In this episode</p>
                <ul className="flex list-disc flex-col gap-2 pl-5">
                  {latestEpisode.stories.map((story) => (
                    <li key={story.id} className="text-base/5">
                      {story.title}
                    </li>
                  ))}
                </ul>
              </div>
              <Link to={episodeHref} className={`${primaryButton} lg:w-fit`}>
                Read the transcript
              </Link>
            </div>
          </section>
        </div>

        <section className="border-t border-line">
          <div className={`${container} flex flex-col gap-6 pt-10 pb-12`}>
            <h2 className="text-[22px]/7 font-bold">Earlier episodes</h2>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {episodes.slice(1, EARLIER_COUNT + 1).map((episode) => (
                <EpisodeCard key={episode.slug} episode={episode} />
              ))}
            </div>
            <Link to="/episodes" className={`${secondaryButton} border-ink md:w-fit`}>
              Older episodes
            </Link>
          </div>
        </section>
      </main>
      <EmailBlock />
    </>
  );
}
