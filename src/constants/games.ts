import techminoIcon from 'assets/images/games/techmino.webp';
import techminoGalaxyIcon from 'assets/images/games/techmino-galaxy.webp';
import quatrackIcon from 'assets/images/games/quatrack.webp';

export type GameId = 'techmino' | 'techmino-galaxy' | 'quatrack';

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
  key: 'techmino' | 'techminoGalaxy' | 'quatrack';
  name: string;
  /** Repository name in the 26F-Studio GitHub organization. */
  repo: string;
  icon: string;
  /** Release assets follow `<repo>_<platform file>` on the latest GitHub release. */
  packaged: boolean;
  /** Separately hosted Web build; a plain link, never a router destination. */
  webPlay?: string;
  wiki?: string;
  media: GameMedia[];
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
    webPlay: '/play/techmino-galaxy/',
    media: [
      { kind: 'video', src: '/media/games/techmino-galaxy/marathon.webm', poster: '/media/games/techmino-galaxy/marathon.webp', caption: 'galaxyMarathon' },
      { kind: 'image', src: '/media/games/techmino-galaxy/gela.webp', caption: 'galaxyGela' },
      { kind: 'image', src: '/media/games/techmino-galaxy/acry.webp', caption: 'galaxyAcry' },
      { kind: 'video', src: '/media/games/techmino-galaxy/title.webm', poster: '/media/games/techmino-galaxy/title.webp', caption: 'galaxyTitle' },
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

export const repoUrl = (game: Game) => `${githubOrg}/${game.repo}`;
export const releasesUrl = (game: Game) => `${repoUrl(game)}/releases`;
export const issuesUrl = (game: Game) => `${repoUrl(game)}/issues`;
