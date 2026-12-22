import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, DOCUMENT, Inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom, interval, map, Subscription, switchMap } from 'rxjs';
import { Loader } from '../components/loader/loader';
import { Title } from '@angular/platform-browser';

@Component({
  selector: 'app-player',
  imports: [CommonModule, Loader],
  templateUrl: './player.html',
  styleUrl: './player.scss',
})
export class Player {
  target: string = '';
  configConte: any = false;
  play: boolean = false;
  artist = '';
  title = '';
  previousArtist?: string;
  previousTitle?: string;
  private htmlAudio?: HTMLAudioElement;
  private subscription?: Subscription;
  loader: boolean = true;

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private titleService: Title,
    @Inject(DOCUMENT) private document: Document,
  ) {}

  async ngOnInit() {
    this.target =
      this.route.snapshot.paramMap.get('target') ?? (window as any).__BRAND_CASTING_PLAYER__ ?? '';

    this.configConte = await this.loadConfig();

    this.htmlAudio = new Audio(`https://streams.exeamedia.com/${this.target}`);
    this.htmlAudio.preload = 'none';
    this.htmlAudio.crossOrigin = 'anonymous';

    this.titleService.setTitle(`Radio | ${this.configConte.title}`);
    this.setFavicon(`./images/${this.target}/favicon.ico`);

    // Google Analytics por emisora
    this.initAnalytics(this.configConte.analytics_id);

    this.htmlAudio.addEventListener('play', () => (this.play = true));
    this.htmlAudio.addEventListener('pause', () => (this.play = false));
    this.htmlAudio.addEventListener('error', () => (this.play = false));

    this.subscription = interval(2000)
      .pipe(switchMap(() => this.getMetadata()))
      .subscribe(({ artist, title }) => {
        this.updateMetadata(artist, title);
      });
  }

  async loadConfig(): Promise<any> {
    const config = await firstValueFrom(this.http.get<any>(`./configs/${this.target}.json`));
    return config;
  }

  // Inicializar Google Analytics
  private initAnalytics(measurementId?: string): void {
    if (!measurementId || !/^G-[A-Z0-9]+$/.test(measurementId)) {
      return;
    }

    const win = window as any;

    win.dataLayer = win.dataLayer || [];

    win.gtag = win.gtag || function () {
      win.dataLayer.push(arguments);
    };

    if (!this.document.getElementById('google-analytics')) {
      const script = this.document.createElement('script');

      script.id = 'google-analytics';
      script.async = true;
      script.src =
        `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;

      this.document.head.appendChild(script);

      win.gtag('js', new Date());
    }

    win.gtag('config', measurementId);
  }

  playMusic() {
    this.play = true;
    this.htmlAudio?.play();
  }

  pauseMusic() {
    this.play = false;
    this.htmlAudio?.pause();
  }

  getMetadata() {
    return this.http.get<any>('https://streams.exeamedia.com/status-json.xsl').pipe(
      map((res) => {
        const source = Array.isArray(res.icestats.source)
          ? res.icestats.source.find((s: any) => s.listenurl?.includes(this.target))
          : res.icestats.source;

        const [artist, title] = source.title.split(' - ');

        return {
          artist,
          title,
        };
      }),
    );
  }

  private updateMetadata(artist: string, title: string): void {
    if (artist !== this.artist || title !== this.title) {
      this.previousArtist = this.artist;
      this.previousTitle = this.title;

      this.artist = artist;
      this.title = title;
      this.loader = false;
    }
  }

  setFavicon(icon: string): void {
    let link: HTMLLinkElement | null = this.document.querySelector("link[rel~='icon']");

    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'icon';
      this.document.head.appendChild(link);
    }

    link.href = icon;
  }
}
