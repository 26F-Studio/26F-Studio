import type { PlatformId } from 'utils/downloads';
import techminoIcon from 'assets/images/games/techmino.webp';
import techminoGalaxyIcon from 'assets/images/games/techmino-galaxy.webp';
import techminoBootcampIcon from 'assets/images/games/techmino-bootcamp.webp';
import quatrackIcon from 'assets/images/games/quatrack.webp';

export type GameId = 'techmino' | 'techmino-galaxy' | 'techmino-bootcamp' | 'quatrack';

export interface GameMedia {
  kind: 'image' | 'video';
  /** Served from `public/media`, outside the service-worker precache. */
  src: string;
  /** Still frame shown before a video plays and in the gallery grid. */
  poster?: string;
  /** Key under `site.games.media` in the locale messages. */
  caption: string;
}

export interface Game {
  /** URL slug under /games. */
  id: GameId;
  /** Key under `site.games.catalog` in the locale messages. */
  key: 'techmino' | 'techminoGalaxy' | 'techminoBootcamp' | 'quatrack';
  name: string;
  /** Repository name in the 26F-Studio GitHub organization. */
  repo: string;
  icon: string;
  /** The latest GitHub release has every platform, named `<repo>_<platform file>`. */
  packaged: boolean;
  /** Exact release asset names when they do not follow `packaged`; only these platforms are offered. */
  releaseFiles?: Partial<Record<PlatformId, string>>;
  /** Separately hosted Web build; a plain link, never a router destination. */
  webPlay?: string;
  wiki?: string;
  media: GameMedia[];
  /** Kept in the catalogue but without a game page, listing or menu entry. */
  hidden?: boolean;
}

export const githubOrg = 'https://github.com/26F-Studio';

export const games: readonly Game[] = [
  {
    id: 'techmino',
    key: 'techmino',
    name: 'Techmino',
    repo: 'Techmino',
    icon: techminoIcon,
    packaged: true,
    webPlay: '/play/techmino/',
    wiki: `${githubOrg}/Techmino/wiki`,
    media: [
      { kind: 'video', src: '/media/games/techmino/battle.webm', poster: '/media/games/techmino/battle.webp', caption: 'techminoBattle' },
      { kind: 'image', src: '/media/games/techmino/sprint.webp', caption: 'techminoSprint' },
    ],
  },
  {
    id: 'techmino-galaxy',
    key: 'techminoGalaxy',
    name: 'Techmino Galaxy',
    repo: 'Techmino_Galaxy',
    icon: techminoGalaxyIcon,
    packaged: false,
    // Replaced on the site by Techmino Bootcamp; its Web build stays online.
    hidden: true,
    webPlay: '/play/techmino-galaxy/',
    media: [
      { kind: 'video', src: '/media/games/techmino-galaxy/marathon.webm', poster: '/media/games/techmino-galaxy/marathon.webp', caption: 'galaxyMarathon' },
      { kind: 'image', src: '/media/games/techmino-galaxy/gela.webp', caption: 'galaxyGela' },
      { kind: 'image', src: '/media/games/techmino-galaxy/acry.webp', caption: 'galaxyAcry' },
      { kind: 'video', src: '/media/games/techmino-galaxy/title.webm', poster: '/media/games/techmino-galaxy/title.webp', caption: 'galaxyTitle' },
    ],
  },
  {
    id: 'techmino-bootcamp',
    key: 'techminoBootcamp',
    name: 'Techmino Bootcamp',
    repo: 'Techmino-Bootcamp',
    icon: techminoBootcampIcon,
    packaged: false,
    releaseFiles: { windows64: 'Techmino_Bootcamp.zip' },
    media: [
      { kind: 'image', src: '/media/games/techmino-bootcamp/std.webp', caption: 'bootcampStd' },
      { kind: 'image', src: '/media/games/techmino-bootcamp/dig.webp', caption: 'bootcampDig' },
      { kind: 'image', src: '/media/games/techmino-bootcamp/vs.webp', caption: 'bootcampVs' },
      { kind: 'image', src: '/media/games/techmino-bootcamp/home.webp', caption: 'bootcampHome' },
    ],
  },
  {
    id: 'quatrack',
    key: 'quatrack',
    name: 'Quatrack',
    repo: 'Quatrack',
    icon: quatrackIcon,
    packaged: true,
    webPlay: '/play/quatrack/',
    media: [
      { kind: 'video', src: '/media/games/quatrack/rainbow.webm', poster: '/media/games/quatrack/rainbow.webp', caption: 'quatrackRainbow' },
      { kind: 'image', src: '/media/games/quatrack/logo.webp', caption: 'quatrackLogo' },
    ],
  },
];

/** The games shown on the site. */
export const listedGames = games.filter(game => !game.hidden);

export const repoUrl = (game: Game) => `${githubOrg}/${game.repo}`;
export const releasesUrl = (game: Game) => `${repoUrl(game)}/releases`;
export const issuesUrl = (game: Game) => `${repoUrl(game)}/issues`;
