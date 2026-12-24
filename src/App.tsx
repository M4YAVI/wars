import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Camera, Castle, Check, ChevronDown, ChevronUp, CircleHelp, Crosshair, Eye, EyeOff, Flag as FlagIcon,
  Focus, Maximize, Minimize, Mouse, MousePointer2, Pause, PersonStanding, Play, RotateCcw, Scan,
  Settings, Shuffle, SlidersHorizontal, Swords, Trophy, UsersRound, Volume2, VolumeX, X,
} from 'lucide-react';
import { Game, type Mode, type Stats, type Tool, type View } from './game/Game';
import { army, compTotal, type Gear, MAX_ARMY, PRESETS, type Projectile, SHOTS, type Team, UNIT_SPECS, UNIT_TYPES, type UnitType, WEAPONS, ZONE_NAMES } from './game/units';
import type { Clip } from './game/motion';
import { Brand, Flag, Helm, Portrait } from './components/Artwork';
import { ImpactTools, Meter, Roster, UnitPanel, WarriorDetails } from './components/Panels';

const tabs = [
  { id: 'showcase', label: 'Showcase', icon: <Helm /> },
  { id: 'duel', label: 'Duel', icon: <Swords strokeWidth={2.8} /> },
  { id: 'battle', label: 'Battle', icon: <Castle strokeWidth={2.6} /> },
] as const;
const views = [
  { id: 'overview', label: 'Overview', icon: <Scan /> },
  { id: 'ground', label: 'Low angle', icon: <Camera /> },
  { id: 'follow', label: 'Follow action', icon: <Focus /> },
] as const;
const blueRed: Team[] = ['blue', 'red'];
const times = [.25, .5, 1, 2];
const bloodLevels = [{ label: 'Off', value: 0 }, { label: 'Low', value: .4 }, { label: 'Normal', value: 1 }, { label: 'High', value: 1.81 }];
const randomPick = (avoid: UnitType) => {
  const list = UNIT_TYPES.filter(t => t !== avoid);
  return list[Math.floor(Math.random() * list.length)];
};
const time = (n: number) => [Math.floor(n / 60), Math.floor(n % 60)].map(x => x.toString().padStart(2, '0')).join(':');
type Dialog = 'settings' | 'details' | 'help' | null;
type Popover = 'camera' | 'preset' | 'tools' | null;

function IconButton({ label, children, click, active = false, extra = '' }: {
  label: string; children: ReactNode; click: () => void; active?: boolean; extra?: string;
}) {
  return <button title={label} type="button" className={`icon-button ${active ? 'active' : ''} ${extra}`} aria-label={label} onClick={click}>{children}</button>;
}

function Switch({ label, checked, toggle }: { label: string; checked: boolean; toggle: () => void }) {
  return <button className="config-switch" aria-checked={checked} role="switch" onClick={toggle}>{label}<span><i /></span></button>;
}

function Overlay({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog aria-label={title} className="overlay" ref={ref} onCancel={close} onClick={e => { if (e.target === ref.current) close(); }}>
    <div className="panel modal">
      <button type="button" className="bare close" onClick={close} aria-label="Close" autoFocus><X /></button>
      {children}
    </div>
  </dialog>;
}

function CombatHud({ stats, duel }: { stats: Stats; duel: Record<Team, UnitType> }) {
  const isDuel = stats.mode === 'duel';
  return <>
    <div className="combat-hud">
      {blueRed.map(team => <div key={team} className={`team-hud ${team}`}>
        {isDuel ? <div className="fighter-pic"><Portrait type={duel[team]} team={team} /></div> : <Flag team={team} />}
        <div className="team-stats">
          <div className="flex items-center justify-between">
            <strong>{isDuel ? UNIT_SPECS[duel[team]].name : team === 'blue' ? 'Blue army' : 'Red army'}</strong>
            <span>{isDuel ? `${Math.ceil(stats[team].hp)} HP` : `${stats[team].alive} / ${stats[team].total}`}</span>
          </div>
          <Meter kind={team} value={stats[team].hp} max={stats[team].max} />
        </div>
      </div>)}
    </div>
    <div className="event-feed" aria-live="polite">
      {stats.events.slice(-3).map(e => <div key={e.id} className={e.team}><FlagIcon size={15} fill="currentColor" />{e.text}</div>)}
    </div>
  </>;
}

export default function App() {
  const container = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [team, setTeam] = useState<Team>('blue');
  const [hero, setHero] = useState<UnitType>('spearman');
  const [clip, setClip] = useState<Clip>('idle');
  const [tool, setTool] = useState<Tool>('wound');
  const [melee, setMelee] = useState<Gear>('arming');
  const [shot, setShot] = useState<Projectile>('arrow');
  const [mapping, setMapping] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [pop, setPop] = useState<Popover>(null);
  const [hidden, setHidden] = useState(false);
  const [glError, setGlError] = useState(false);
  const [sound, setSound] = useState(true);
  const [shake, setShake] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [blood, setBlood] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [duel, setDuel] = useState({ blue: 'samurai' as UnitType, red: 'knight' as UnitType });
  const [formations, setFormations] = useState({ blue: PRESETS[0].blue, red: PRESETS[0].red });
  const [preset, setPreset] = useState(0);
  const [tray, setTray] = useState<'roster' | 'moves' | 'impact'>('roster');
  const [trayTeam, setTrayTeam] = useState<Team>('blue');
  const [notice, setNotice] = useState('');
  const timer = useRef(0);
  const mode = stats?.mode ?? 'showcase';
  const running = stats?.running ?? false;
  const winner = stats?.winner;
  const setup = mode !== 'showcase' && !running;
  const empty = !compTotal(formations.blue) || !compTotal(formations.red);

  useEffect(() => {
    let job = 0;
    const frame = requestAnimationFrame(() => {
      try {
        const g = new Game(container.current!);
        g.screenShake = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        gameRef.current = g;
        const sync = () => setStats(g.stats());
        g.onChange = sync;
        sync();
        job = window.setInterval(() => {
          if (!document.hidden && (g.running || (g.hero && (g.hero.hp !== g.hero.spec.hp || g.hero.manual === 'attack' || g.hero.stamina < 100 || g.hero.lastHit)))) sync();
        }, 112);
      } catch (e) {
        console.error(e);
        setGlError(true);
      }
    });
    const onFull = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFull);
    return () => {
      document.removeEventListener('fullscreenchange', onFull);
      cancelAnimationFrame(frame);
      clearInterval(job);
      clearTimeout(timer.current);
      gameRef.current?.dispose();
      gameRef.current = null;
    };
  }, []);

  const run = useCallback((action: (g: Game) => void) => {
    const g = gameRef.current;
    if (!g) return;
    action(g);
    setStats(g.stats());
  }, []);

  const inform = (text: string) => {
    setNotice(text);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(''), 2160);
  };
  const focusMode = () => {
    setHidden(!hidden);
    setPop(null);
    setDialog(null);
    gameRef.current?.setHUD(hidden);
  };
  const full = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { focusMode(); }
  };
  const mute = () => { run(g => { g.soundOn = !sound; }); setSound(!sound); };
  const pause = () => run(g => {
    if (setup && (mode !== 'battle' || !empty)) g.start();
    else if (!setup && !g.winner) g.paused = !g.paused;
  });
  const reset = (again = false) => {
    setPop(null);
    setClip('idle');
    setNotice('');
    run(g => g.reset(again));
  };
  const switchMode = (next: Mode, duelists = duel) => {
    setPop(null);
    setDialog(null);
    setClip('idle');
    setNotice('');
    setTray('roster');
    setTrayTeam('blue');
    setMapping(false);
    run(g => {
      if (next === 'showcase') g.showcaseUnit(hero, team);
      if (next === 'duel') g.duel(duelists.blue, duelists.red);
      if (next === 'battle') g.battle(formations.blue, formations.red);
    });
  };
  const choose = (t: UnitType, color = team) => {
    setHero(t);
    setTeam(color);
    setMapping(false);
    setClip('idle');
    setNotice('');
    run(g => g.showcaseUnit(t, color));
  };
  const startDuelWithHero = () => {
    const fighters = { ...duel, [team]: hero };
    setDuel(fighters);
    switchMode('duel', fighters);
  };
  const pickDuel = (next: typeof duel) => {
    setDuel(next);
    run(g => g.duel(next.blue, next.red));
  };
  const deploy = (next: typeof formations, presetId = -1) => {
    setPreset(presetId);
    setFormations(next);
    run(g => g.battle(next.blue, next.red));
    setPop(null);
  };
  const edit = (color: Team, t: UnitType, n: number) => {
    const comp = formations[color];
    if (comp[t] + n < 0 || compTotal(comp) + n > MAX_ARMY) return;
    deploy({ ...formations, [color]: { ...comp, [t]: comp[t] + n } });
  };
  const changeTool = (id: Tool) => {
    run(g => { g.tool = id; });
    setTool(id);
    if (!mapping) inform(`${id === 'arrow' ? 'Shoot' : id[0].toUpperCase() + id.slice(1)}: click a body part`);
  };
  const changeWeapon = (selection: Gear | Projectile) => {
    run(g => {
      if (selection in WEAPONS) {
        g.melee = selection as Gear;
        setMelee(g.melee);
        inform(`Impact: ${WEAPONS[g.melee].name}`);
      } else {
        g.shot = selection as Projectile;
        setShot(g.shot);
        inform(`Impact: ${SHOTS[g.shot].name}`);
      }
    });
  };
  const changeSpeed = (n: number) => {
    setSpeed(n);
    run(g => { g.speed = n; });
  };
  const camera = (v: View) => { setPop(null); run(g => g.setView(v)); };
  const openDialog = (id: Dialog) => { setPop(null); setDialog(id); };
  useEffect(() => { gameRef.current?.suspend(!!dialog); }, [dialog]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (e.key === 'Escape') {
        if (dialog) openDialog(null);
        else if (pop) setPop(null);
        else if (hidden) focusMode();
        else if (mapping) setMapping(false);
        else if (running) pause();
      } else if (!dialog) {
        if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))) { e.preventDefault(); pause(); }
        if (e.code === 'KeyH') focusMode();
        if (e.code === 'KeyR') reset();
        if (e.code === 'KeyC') camera('overview');
        if (e.code === 'KeyM') mute();
      }
    };
    const outside = (e: PointerEvent) => {
      if (!(e.target as Element)?.closest?.('.popover-anchor')) setPop(null);
    };
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('pointerdown', outside);
    };
  });

  const speedControls = <div className="speed-buttons" role="group" aria-label="Playback speed">
    {times.map(n => <button className={speed === n ? 'gold' : ''} key={n} onClick={() => changeSpeed(n)} aria-pressed={speed === n} title={`${n} times speed`}>{n}x</button>)}
  </div>;
  const cameraButtons = <>
    {views.map(v => <button key={v.id} className="menu-item" onClick={() => camera(v.id)}>{v.icon}{v.label}{stats?.view === v.id && <Check />}</button>)}
    <button className="menu-item" onClick={() => { setPop(null); run(g => g.resetCamera()); }}><RotateCcw />Reset camera</button>
  </>;

  return <main className={`game ${mode} ${hidden ? 'no-hud' : ''} ${running ? 'running' : ''} ${setup ? 'setup' : ''} ${stats ? 'ready' : ''}`} data-tray={tray} data-team={trayTeam}>
    <div ref={container} className="stage absolute inset-0" />
    <div className="vignette pointer-events-none absolute inset-0" />
    {glError && <div className="error-screen"><Brand /><h2>3D graphics unavailable</h2><p>Enable WebGL and hardware acceleration, then reload the game.</p><button className="raised gold" onClick={() => location.reload()}>Try again</button></div>}
    {!glError && !hidden && <div className="hud pointer-events-none absolute inset-0">
      <header className="game-header">
        <Brand />
        <nav className="modes shell" aria-label="Game modes">
          {tabs.map(tab => <button key={tab.id} className={tab.id === mode ? 'gold' : ''} aria-pressed={tab.id === mode}
            onClick={() => { if (mode !== tab.id) switchMode(tab.id); }}>{tab.icon}{tab.label}</button>)}
        </nav>
        <div className="utility flex items-center">
          <IconButton click={mute} label={sound ? 'Mute sound' : 'Enable sound'}>{sound ? <Volume2 /> : <VolumeX />}</IconButton>
          <IconButton label="Settings" click={() => openDialog('settings')}><Settings /></IconButton>
          <IconButton label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'} click={full}>{fullscreen ? <Minimize /> : <Maximize />}</IconButton>
        </div>
      </header>

      {mode === 'showcase' && <div className="side-panels" key="showcase">
        <Roster mode={mode} team={team} selected={hero} onSelect={t => choose(t)} onTeam={t => choose(hero, t)} />
        <UnitPanel stats={stats?.hero ?? null} unit={hero} clip={clip} tool={tool} mapping={mapping} setMap={setMapping} melee={melee} shot={shot} changeWeapon={changeWeapon}
          play={id => { setClip(id); run(g => g.playClip(id)); }} hit={z => run(g => g.target(z))}
          selectTool={changeTool} volley={() => run(g => g.arrowVolley())} inspect={() => openDialog('details')} reset={() => reset()} />
        <div className="phone-tabs">
          <button onClick={() => setTray('roster')} className={tray === 'roster' ? 'gold' : ''}><UsersRound />Warriors</button>
          <button onClick={() => { setTray('moves'); setMapping(false); }} className={tray === 'moves' ? 'gold' : ''}><PersonStanding />Actions</button>
          <button onClick={() => setTray('impact')} className={tray === 'impact' ? 'gold' : ''}><Crosshair />Impact</button>
          <button className="phone-reset" aria-label="Reset warrior" onClick={() => reset()}><RotateCcw /></button>
        </div>
      </div>}

      {setup && <div key={mode} className="side-panels">
        {mode === 'duel' && <span aria-hidden="true" className="versus">VS</span>}
        {blueRed.map(t => mode === 'duel' ? <Roster key={t} mode={mode} team={t} selected={duel[t]} onSelect={type => pickDuel({ ...duel, [t]: type })}
          shuffle={() => pickDuel({ ...duel, [t]: randomPick(duel[t]) })} /> :
          <Roster key={t} mode={mode} team={t} selected={hero} army={formations[t]} onSelect={type => edit(t, type, 1)} onRemove={type => edit(t, type, -1)}
            onClear={() => deploy({ ...formations, [t]: army() })} />)}
        <div className="phone-tabs team-tabs">
          {blueRed.map(t => <button key={t} className={trayTeam === t ? 'gold' : ''} onClick={() => setTrayTeam(t)}><Flag team={t} />{t}{mode === 'battle' ? ` (${compTotal(formations[t])})` : `: ${UNIT_SPECS[duel[t]].name}`}</button>)}
        </div>
      </div>}

      {setup && <div className="launch-area">
        {mode === 'battle' && <p className="stage-hint">{empty ? 'Add a warrior to both armies' : 'Select a warrior to add it'}</p>}
        <div className="launch-buttons">
          {mode === 'battle' ? <div className="popover-anchor">
            {pop === 'preset' && <div className="panel popover presets">
              <h3 className="panel-heading">Battle presets</h3>
              {PRESETS.map((item, i) => <button key={item.name} className="menu-item" onClick={() => deploy({ blue: item.blue, red: item.red }, i)}>
                {item.name}<span>{compTotal(item.blue)} vs {compTotal(item.red)}</span>{preset === i && <Check />}
              </button>)}
            </div>}
            <button className="shell preset-button" aria-expanded={pop === 'preset'} onClick={() => setPop(pop === 'preset' ? null : 'preset')}>
              <SlidersHorizontal /><span>{PRESETS[preset]?.name ?? 'Custom armies'}</span><ChevronUp />
            </button>
          </div> : <IconButton label="Random matchup" click={() => pickDuel({ blue: randomPick(duel.blue), red: randomPick(duel.red) })}><Shuffle /></IconButton>}
          <button className="launch gold" disabled={mode === 'battle' && empty} onClick={() => { setPop(null); run(g => g.start()); }}><Swords />Start {mode === 'duel' ? 'duel' : 'battle'}</button>
        </div>
      </div>}
      {running && stats && <CombatHud stats={stats} duel={duel} />}

      {!setup && <div className="bottom-area">
        {mode === 'showcase' && <div className="stage-hint hints">
          {stats?.hero?.lastHit && !stats.hero.dead && <span className="hit-phone">{stats.hero.lastHit.zone === 'shield' ? 'Shield' : ZONE_NAMES[stats.hero.lastHit.zone]}: -{Math.ceil(stats.hero.lastHit.lost)} {stats.hero.lastHit.zone === 'shield' ? 'durability' : 'HP'}</span>}
          {notice ? <span key={notice} className="feedback">{notice}</span> : <>
            <span><Mouse />Drag to rotate</span><b /><span><MoveVertical />Scroll to zoom</span><b /><span><MousePointer2 />Click to {tool === 'arrow' ? 'shoot' : tool}</span>
          </>}
        </div>}
        <div className="transport shell">
          <button className="pause-button" title={stats?.paused ? 'Resume (Space)' : 'Pause (Space)'} aria-label={stats?.paused ? 'Resume' : 'Pause'} onClick={pause} disabled={!!winner}>
            {stats?.paused ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
          </button>
          {speedControls}
          <i className="divider" />
          {running && <>
            <button className="reset-fight" title="Back to setup" aria-label="Back to setup" onClick={() => reset()}><RotateCcw /></button>
            <div className="popover-anchor">
              {pop === 'tools' && <div className="panel popover tool-pop"><h3 className="panel-heading">Click a fighter to apply</h3><ImpactTools tool={tool} shot={shot} onTool={id => { changeTool(id); setPop(null); }} /></div>}
              <button title="Impact tools" aria-label="Impact tools" onClick={() => setPop(pop === 'tools' ? null : 'tools')}><Crosshair /></button>
            </div>
            <i className="divider" />
          </>}
          <div className="popover-anchor camera-wrap">
            {pop === 'camera' && <div className="panel popover camera-menu">{cameraButtons}</div>}
            <button className="camera-button" onClick={() => setPop(pop === 'camera' ? null : 'camera')} aria-expanded={pop === 'camera'} aria-label="Camera" title="Camera angles">
              <Camera /><span>Camera</span><ChevronDown size={15} />
            </button>
          </div>
          <i className="divider" />
          <button className="hide-ui" aria-label="Hide UI" title="Hide UI (H)" onClick={focusMode}><EyeOff /></button>
        </div>
      </div>}

      {stats?.paused && !winner && <div className="paused-label">
        <Pause fill="currentColor" /> Paused
        {running && <span>{time(stats.duration)} &middot; {stats.counter.hits} impacts{stats.counter.fired > 0 && <> &middot; {stats.counter.fired} shots</>}</span>}
      </div>}
      {winner && stats && <div className="result">
        <div className="winner-info">
          <Trophy fill="#ffc335" />
          <h2 className={winner}>{winner === 'draw' ? 'Draw' : `${winner === 'blue' ? 'Blue' : 'Red'} wins!`}</h2>
          <p>{time(stats.duration)} <i /> {stats.counter.hits} impacts
            {stats.counter.fired > 0 && <> <i /> {stats.counter.fired} shots <i /> {stats.counter.blocked} blocked</>}</p>
        </div>
        <div className="win-actions">
          <button className="shell" onClick={() => reset()}><SlidersHorizontal />Edit {mode === 'duel' ? 'duel' : 'armies'}</button>
          <button className="launch gold" onClick={() => reset(true)}><RotateCcw />Rematch</button>
        </div>
      </div>}
    </div>}
    {!glError && hidden && <IconButton label="Show UI" click={focusMode} extra="restore"><Eye /></IconButton>}

    {dialog && <Overlay title={dialog === 'settings' ? 'Settings' : dialog === 'details' ? 'Warrior details' : 'Controls'} close={() => openDialog(null)}>
      {dialog === 'details' ? <WarriorDetails type={hero} team={team} stats={stats?.hero ?? null} duel={startDuelWithHero} /> : dialog === 'settings' ? <>
        <h2>Settings</h2>
        <Switch label="Sound effects" checked={sound} toggle={mute} />
        <Switch label="Impact shake" checked={shake} toggle={() => { run(g => { g.screenShake = !shake; }); setShake(!shake); }} />
        <h3 className="panel-heading">Blood effects</h3>
        <div className="settings-row inset">
          {bloodLevels.map(({ label, value }) => <button key={label} aria-pressed={blood === value} className={blood === value ? 'gold' : ''}
            onClick={() => { run(g => { g.goreMul = value; }); setBlood(value); }}>{label}</button>)}
        </div>
        <h3 className="panel-heading">Playback speed</h3>
        {speedControls}
        <button className="raised wide-action" onClick={() => openDialog('help')}><CircleHelp />How to play</button>
      </> : <>
        <h2>How to play</h2>
        <div className="help-copy">
          <p><b>Showcase</b> Pick a warrior and try an animation. Choose an impact tool and tap the warrior. Body map lets you change the incoming weapon, target a limb or fire a volley.</p>
          <p><b>Duel</b> Pick one fighter per team, then start the duel. Fighters attack and defend on their own.</p>
          <p><b>Battle</b> Tap portraits to add warriors. Use minus to remove them. Choose a preset to try a ready-made match.</p>
          <p><b>Camera</b> Drag to orbit. Scroll or pinch to zoom. Follow action tracks moving fighters.</p>
        </div>
        <dl className="shortcuts">{[['Space', 'Play / pause'], ['H', 'Hide UI'], ['C', 'Reset camera'], ['R', 'Reset'], ['M', 'Mute']].map(([key, label]) => <div key={key}><dt>{key}</dt><dd>{label}</dd></div>)}</dl>
        <button className="raised wide-action" onClick={() => openDialog('settings')}><Settings />Settings</button>
      </>}
    </Overlay>}
  </main>;
}

function MoveVertical() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m7 7 5-5 5 5M7 17l5 5 5-5M12 3v18" /></svg>;
}