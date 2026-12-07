import { Platform } from 'quasar';
import { Game, repoUrl } from 'constants/games';

export type PlatformId = 'windows64' | 'windows32' | 'macosDmg' | 'macosPkg' | 'linux' | 'android';

export interface DownloadOption {
  platform: PlatformId;
  icon: string;
  /** Asset on the game's latest GitHub release. */
  url: string;
  /** Proxy for networks where GitHub release downloads are slow. */
  mirror: string;
  /** Built for the visitor's own device. */
  recommended: boolean;
}

// Display order; the standard asset of each platform is `<repo>_<file>` on the latest release.
const platforms: Record<PlatformId, { file: string; icon: string }> = {
  windows64: { file: 'Windows_x64.zip', icon: 'mdi-microsoft-windows' },
  windows32: { file: 'Windows_x86.zip', icon: 'mdi-microsoft-windows-classic' },
  macosDmg: { file: 'macOS_portable.dmg', icon: 'mdi-apple' },
  macosPkg: { file: 'macOS_portable.pkg', icon: 'mdi-apple' },
  linux: { file: 'Linux.AppImage', icon: 'mdi-penguin' },
  android: { file: 'Android.apk', icon: 'mdi-android' },
};

/** `null` where no native build exists, as on iOS. */
function visitorPlatform(): PlatformId | null {
  if (Platform.is.android) return 'android';
  if (Platform.is.ios) return null;
  if (Platform.is.mac) return 'macosDmg';
  if (Platform.is.linux) return 'linux';
  return 'windows64';
}

/** Every released download of a game, the visitor's own platform first. */
export function downloadOptions(game: Game): DownloadOption[] {
  const own = visitorPlatform();
  return (Object.keys(platforms) as PlatformId[])
    .flatMap(platform => {
      const file = game.releaseFiles ? game.releaseFiles[platform] : game.packaged ? `${game.repo}_${platforms[platform].file}` : undefined;
      if (!file) return [];
      const url = `${repoUrl(game)}/releases/latest/download/${file}`;
      return [{ platform, icon: platforms[platform].icon, url, mirror: `https://gh-proxy.com/${url}`, recommended: platform === own }];
    })
    .sort((a, b) => Number(b.recommended) - Number(a.recommended));
}

export interface LatestRelease {
  tag: string;
  publishedAt: string;
}

const releaseFlights = new Map<string, Promise<LatestRelease | null>>();

/** Latest published GitHub release; `null` when GitHub is unreachable or rate-limited. */
export function latestRelease(game: Game): Promise<LatestRelease | null> {
  let flight = releaseFlights.get(game.repo);
  if (!flight) {
    flight = fetch(`https://api.github.com/repos/26F-Studio/${game.repo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
      .then(async response => {
        if (!response.ok) return null;
        const data = await response.json();
        return typeof data.tag_name === 'string' ? { tag: data.tag_name, publishedAt: String(data.published_at ?? '') } : null;
      })
      .catch(() => null);
    releaseFlights.set(game.repo, flight);
  }
  return flight;
}
