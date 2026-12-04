import {
  AnimationMixer, BackSide, Box3, CircleGeometry, Color, DirectionalLight, DoubleSide, FrontSide, Group, HemisphereLight, InstancedMesh, LoopOnce, LoopRepeat, PointLight,
  MeshDepthMaterial, Plane, Raycaster, RepeatWrapping, Texture, Vector2, WebGLRenderTarget, type Material, type Side,
  Matrix4, Mesh, MeshStandardMaterial, OrthographicCamera, Quaternion, Scene, SkinnedMesh, Vector3, type AnimationAction, type Camera, type Object3D,
  type WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createRenderer } from '../core/renderer';
import { QUALITY, defaultQuality, nextPixelRatio, ratioRange, type QualityId } from '../core/quality.ts';
import { mergeSkinnedMeshes, mergeStaticMeshes } from '../scene/mergeStatic.ts';
import {
  CHARACTER_RADIUS, CLIP_ALTERNATIVES, CharacterController, DEFAULT_GAIT_CLIPS, JUMP, RUN_CLIP_SPEED, STRIKE_CHARGE, STRIKE_MIN_POWER, STRIKES,
  THROW_CLIP, THROW_HAND, THROW_RELEASE, WALK_CLIP_SPEED, RUN_SPEED, throwDirection, throwSpeed, WALK_SPEED, strikeCharge, strikeLaunch, strikePower, type Gait, type Locomotion, type StrikeKind,
} from '../character/CharacterController';
import { getLanguage, onLanguage, t } from '../core/i18n.ts';
import { KeyboardInput, type HoldAction, type PressAction } from '../input/KeyboardInput';
import {
  EXPECTED_BYTES, boxingFile, circuitFile, colombiaFile, disposeObjects, loadBoxing, loadColombia, laptopFile, loadCharacter, loadChick, loadModelFile, loadCircuit, loadLaptop, loadOutside, loadRoom,
  loadUnivalle, modelVersions, outsideFile, roomFile, univalleFile, experienceFile, loadExperience, halloweenFile, loadHalloween,
  christmasFile, loadChristmas, easterFile, loadEaster, type ModelVersionId, type SceneId,
} from '../core/loadAssets';
import { EGG, crackStage, eggState, readEggHatched, rollWear, saveEggHatched } from '../core/easterEgg.ts';
import { EasterEggView, takeEaster } from '../scene/EasterEgg.ts';
import { DOWNLOAD_SHARE, ProgressMeter } from '../core/loadProgress.ts';
import { distanceGain, type SoundName, type Sounds } from '../audio/Sounds.ts';
import { pieceSound } from '../audio/pieceSounds.ts';
import { InteractionController } from '../interactions/InteractionController.ts';
import { readRoom, type RoomData } from '../scene/roomData.ts';
import { groundAt, readOutside, type OutsideData, type Piece, type PunchBag, type Sign } from '../scene/outsideData.ts';
import { SignAreas, signText } from '../scene/SignAreas.ts';
import { FloorTexts } from '../scene/FloorTexts.ts';
import { Signpost } from '../scene/Signpost.ts';
import { CineCamera, type CineShot } from '../scene/CineCamera.ts';
import { SeatBubble } from '../scene/SeatBubble.ts';
import { ShoutBurst } from '../scene/ShoutBurst.ts';
import { shoutAt, shoutSpots, type ShoutId, type ShoutSpot } from '../world/shouts.ts';
import { ChargeMeter } from '../scene/ChargeMeter.ts';
import { InfiniteFloor } from '../scene/InfiniteFloor.ts';
import { SnowPrints } from '../scene/SnowPrints.ts';
import { setGroundInk } from '../scene/groundInk.ts';
import { BlobShadows } from '../scene/BlobShadows.ts';
import { PieceMeshes } from '../scene/PieceMeshes.ts';
import { AboutPlaza } from '../scene/AboutPlaza.ts';
import { RubikMonument } from '../scene/RubikMonument.ts';
import { experienceYears } from '../core/experience.ts';
import { TargetsView } from '../scene/TargetsView.ts';
import { CircuitView } from '../scene/CircuitView.ts';
import { DRIVE, NITRO, PUSH, chairAt, driveStep, forwardSpeed, pushChair, strikeChair, type ChairState } from '../world/chairDrive.ts';
import { leanStep, leanTarget, restLean, type Lean } from '../character/riderPose.ts';
import { BREW, SODA, SNOW_JET, SodaSpray } from '../scene/SodaSpray.ts';
import { RIDER_BONES, SLEIGH_FLOOR, clipModel, hangVessel, mountRider, poseRider, type ChairRig } from '../character/riderSeat.ts';
import type { LaptopPlace, SeatSpot } from '../interactions/InteractionController.ts';
import type { FloorBlock } from '../scene/outsideData.ts';
import { RoomReveal } from '../scene/RoomReveal.ts';
import { dressPieces, ghostBag, takeHalloween, wearMask, type HalloweenDress } from '../scene/halloweenDress.ts';
import { Graffiti, paintGraffiti, type Paintings } from '../scene/Graffiti.ts';
import { GRAFFITI, graffitiForChristmas, graffitiForHalloween, graffitiForTouch, type GraffitiSpot } from '../scene/graffitiData.ts';
import { SNOWY, bulbPositions, christmasBag, dressChristmasPieces, hideCap, snowOnTop, takeChristmas, type ChristmasDress, dressBust } from '../scene/christmasDress.ts';
import { ChristmasLights } from '../scene/ChristmasLights.ts';
import { SNOWFALL, SnowFall } from '../scene/SnowFall.ts';
import { SnowGround } from '../scene/SnowGround.ts';
import { SnowPlay } from '../scene/SnowPlay.ts';
import { CountdownBoard } from '../scene/CountdownBoard.ts';
import { SILVER_BOARD, SNOW_BOARD, STANCE_TURN, boardAt, boardJump, boardSpeed, boardStep, deckHeight, hopFraction, riseStep, type BoardSpec, type BoardState, type BoardWorld } from '../world/boardDrive.ts';
import { HoverRipples } from '../scene/HoverRipples.ts';
import { BOARD_BONES, poseBoard } from '../character/boardPose.ts';
import { SnowmenHunt } from '../world/snowmenHunt.ts';
import { availableBoards, pickBoard, readBoardChoice, readBoardUnlocked, saveBoardChoice, saveBoardUnlocked, type BoardKind } from '../core/hoverboard.ts';
import { printSpot, snowAt, type BareGround } from '../world/snowPrints.ts';
import { pompomAt, pompomStep, type PompomState } from '../character/pompom.ts';
import { HatTail, type TailBinding } from '../character/hatTail.ts';
import { hiddenBehind, revealStep, type Bounds3 } from '../world/reveal.ts';
import { TargetGame, type Lane } from '../world/targets.ts';
import { signAt } from '../world/signs.ts';
import { KEY_SINK, onKey, pressStep, type FloorKey } from '../world/keyPress.ts';
import { ChickRain } from '../scene/ChickRain.ts';
import { DogView } from '../scene/DogView.ts';
import { Baseballs, DustPuff } from '../scene/Baseballs.ts';
import { DOG, dogAt, dogStep, fetchBall, followSpot, placeDog, toggleStay, type DogBall, type DogRest, type DogState } from '../world/dogFollow.ts';
import { BAG_PUSH, BASEBALL, GIFT, LAPTOP, MAX_CHICKS, PropPhysics, type ChairPusher, type StaticBox, type TargetDisc, type TargetHit, type Thrown, type ThrownLaptop, type ThrownPumpkin } from '../world/PropPhysics.ts';
import { CandyBurst } from '../scene/CandyBurst.ts';
import { HalloweenSky } from '../scene/HalloweenSky.ts';
import { sweep, type Box2, type Floor } from '../world/collisions.ts';
import { fontsReady } from '../core/fonts.ts';
import { LIKE_KEY, LikeKey } from '../scene/LikeKey.ts';
import { SeasonPins } from '../scene/SeasonPins.ts';
import { pinReached, type SeasonPin } from '../core/pins.ts';
import type { LikeCounter } from '../core/likes.ts';

export type ViewPreset = 'front' | 'left' | 'right' | 'back' | 'three-quarter';
export type LightPreset = 'neutral' | 'violet';
export type MovementState = 'ready' | 'unavailable' | 'seated' | 'interacting';
/** Room camera: 'follow' keeps the isometric angle and widest zoom and only tracks the character; 'free' also orbits and zooms. */
export type CameraMode = 'follow' | 'free';
export type SignLink = { id: string; link: string; label: string };
export type ViewerStatus = { kind: 'loading' | 'ready' | 'error'; title: string; detail: string };
export type ModelStats = { meshes: number; triangles: number };
/** Measured rendering cost, sampled about twice a second. */
export type RenderStats = { fps: number; frameMs: number; pixelRatio: number; drawCalls: number; triangles: number };
export type AnimationState = {
  clips: string[];
  clip: string;
  playing: boolean;
  speed: number;
  time: number;
  duration: number;
};

type ViewerOptions = {
  modelId: ModelVersionId;
  view: ViewPreset;
  light: LightPreset;
  wireframe: boolean;
  scene?: SceneId;
  quality?: QualityId;
  /** Decorative motion off: no camera inertia and a still laptop screen. Character animation is content and stays. */
  reducedMotion?: boolean;
  /** Room only; defaults to 'free' (the studio's limited orbit). */
  cameraMode?: CameraMode;
  /** Room only: where the character starts (and Restablecer returns it) instead of the room's Spawn anchor. */
  spawn?: { position: { x: number; z: number }; yaw: number };
  /** Room only: the page's sound effects (the studio is silent). */
  sounds?: Sounds;
  /** Room only: a touch screen. The intro's keyboard keys and the controls panel are left off the floor (the controls are on screen). */
  touch?: boolean;
  /**
   * Room only: the Halloween dress-up (src/core/halloween.ts): halloween.glb's pumpkins, spiders, webs and graves, a
   * pumpkin thrown instead of the laptop, the cauldron instead of the office chair, the hockey mask, ghost bags, pumpkin
   * pins, the eye ball, dark bricks, Halloween graffiti, a moonlit night with bats and ghosts.
   */
  halloween?: boolean;
  /**
   * Room only: the Christmas dress-up (src/core/christmas.ts): christmas.glb's snowmen, pines, the giant tree and the
   * decorations, snow on the ground with footprints, falling snow, snowy trees, the Santa hat, the sleigh instead of the
   * office chair, snowballs instead of laptops, Christmas pins, ball and bags, Christmas graffiti and a winter dusk.
   */
  christmas?: boolean;
  /** Room only: the shared like counter, shown on the like key on the ground (stepping on it likes the project). */
  likes?: LikeCounter;
  /** Room only: the season pins lying on the map to be picked up (src/core/pins.ts pinsOnMap). */
  pins?: readonly SeasonPin[];
  /** Room only: Canela, the pet, is already with the character from the start (brought on an earlier visit). */
  dog?: boolean;
};

/** Canela's model, fetched the first time she comes. */
export const DOG_FILE = 'models/canela.glb';
/** Canela's place on the bed while the character sits on it, in the seat's frame (m): to their left, back on the
 * duvet, its top's height, and the floor spot in front of the bed she jumps up from. */
const BED_REST = { left: 0.75, back: 0.75, height: 0.63, from: 0.2 } as const;
/** Her place beside any other seat (the desk chair, a park bench): on the character's right in the seat's frame, which
 * the isometric view shows on the left of the screen, a little ahead, on the floor. */
const FLOOR_REST = { left: -0.85, ahead: 0.45 } as const;

/** Where the like key stands on the outside ground (three.js x, z), past the end of the intro sentence. */
export const LIKE_SPOT = { x: 17.4, z: -1.3 };

// Isometric diorama: the camera stays on the open side of the two room walls.
const ROOM_AZIMUTH = [0.14, Math.PI / 2 - 0.14] as const;
const ROOM_POLAR = [0.72, 1.22] as const;
const ROOM_VIEW = new Vector3(1, 0.95, 1);

type ViewerEvents = {
  status: (status: ViewerStatus) => void;
  stats: (stats: ModelStats | null) => void;
  orbit: () => void;
  animation: (state: AnimationState | null) => void;
  movement?: (state: MovementState | null, text?: string) => void;
  render?: (stats: RenderStats | null) => void;
  /** Shift switched running on or off. */
  run?: (running: boolean) => void;
  /** The character walked into a sign's floor zone (Enter opens its link) or left it. */
  sign?: (sign: SignLink | null) => void;
  /** How much of the scene has loaded, 0…1 (downloads, then building it); 1 when it is ready. */
  progress?: (fraction: number) => void;
  /** The laptop in use finished opening (true) or closing (false). */
  laptop?: (open: boolean, place: LaptopPlace) => void;
  /** Christmas: every snowman was destroyed and the snow hoverboard is unlocked (once, when it happens). */
  board?: () => void;
  /** The easter egg behind the room broke and let out the silver hoverboard (once, when it happens). */
  easter?: () => void;
  /** A season pin was walked over and picked up (once each). */
  pin?: (id: string) => void;
  /** Canela came (jumping in beside the character, or there from the start) or went home. */
  dog?: (present: boolean) => void;
};

const LOCOMOTION = new Set(['idle', 'walk', 'run', 'jump']);
/** How quickly the camera catches up with the character (1/s); frame-rate independent. */
const FOLLOW_RATE = 4;
/** On a hoverboard the follow camera trails the character by at most about this much (m) at any speed. */
const BOARD_LAG = 1.1;
/** On a touch screen the room camera starts this much closer than the widest zoom (the zoom limits stay the same). */
const TOUCH_ZOOM = 1.2;
/** How fast the zoom buttons ease the camera to their zoom (per second; instant with reduced motion). */
const ZOOM_RATE = 12;
/** Longest stretch of first-frame GPU work done at once while loading (ms), see warmUp. */
const WARM_SLICE_MS = 12;
/** Lets the page paint between the steps of putting the scene together (see load). */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
const SHADOWLESS = /^(FloorPlank|Platform|Wall|Baseboard|Poster|NightCity|WindowGlass)/;
/** How quickly the character steps down to the outside ground or back up onto the room floor (1/s). */
const STEP_RATE = 25;
/** Radius of the round grass bed at the crossroads (CROSSROADS_GREEN in create_outside.py): footsteps there sound of grass. */
const CROSSROADS_GREEN = 4;
/**
 * Open a link in a new tab the way a link click does (a real <a target=_blank>), which browsers and blockers treat as a
 * navigation from the press, from Enter as from a click; window.open from a key press is blocked by some of them.
 */
function openLink(href: string): void {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.click();
}

/**
 * Christmas: gifts fall off the sleigh's sack every `every` seconds while its thrusters blow, thrown back (m/s) and up
 * off the sack.
 */
const XMAS = { every: 0.55, back: 1.6, up: 2.2 } as const;
const UP = new Vector3(0, 1, 0);
type BoardPhase = 'locked' | 'ready' | 'mounting' | 'riding' | 'dismounting';
/** A hoverboard in the slot: its object, the feet's places on the deck, its jet lights and how it rides. */
type BoardRig = { kind: BoardKind; object: Object3D; front: Object3D; back: Object3D; jets: MeshStandardMaterial[]; spec: BoardSpec };
/**
 * Christmas: the sleigh's footprint round its base (m): to each side (its thrusters included), ahead to the curl of its
 * runners and behind to the end of its thrusters (create_christmas.py SLEIGH and THRUSTER).
 */
const SLEIGH_BOX = { across: 0.93, ahead: 1.1, behind: 0.92 } as const;
/** Christmas: the red of the arrow on the ground that points at the sleigh. */
const SLEIGH_ARROW = 0xd8202c;
/** Blob shadow slots: the character first, then the signs, then the loose pieces, then the thrown laptops. */
const CHARACTER_SHADOW = 0;
/** cannon-es sleepState of a sleeping body. */
const FLAP_SLEEPING = 2;
/** Blob shadow slots of the thrown laptops, after the pieces. */
const THROWN_SHADOWS = 3;
/** Seconds a retired thrown laptop takes to shrink away. */
const SHRINK_TIME = 0.3;
/** Head height for the seat bubble's tail, above the character's feet. */
const BUBBLE_HEIGHT = 2.45;
/** Seated, the bubble's tail sits this far above the head bone (it follows the head down onto the seat). */
const SEATED_BUBBLE_LIFT = 0.55;
/** A released strike plays its blow up to this much faster at full power: a charged hit is also a snappier one. */
const STRIKE_SNAP = 0.7;
/** Feet around the character's centre that press a floor key. */
const FOOT_RADIUS = 0.15;
/** Rotation about +Y of a turned object (its local +X on the ground). */
const yawOf = (quaternion: Quaternion) => {
  const x = new Vector3(1, 0, 0).applyQuaternion(quaternion);
  return Math.atan2(-x.z, x.x);
};

export class CharacterViewer {
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-2, 2, 2, -2, 0.01, 100);
  private readonly abort = new AbortController();
  private readonly key = new DirectionalLight(0xfff2e5, 3.4);
  private readonly fill = new DirectionalLight(0xdbe4ff, 2.3);
  private readonly rim = new DirectionalLight(0xe0d1ff, 3);
  private readonly ambient = new HemisphereLight(0xf2edff, 0x82768f, 2.2);
  private renderer?: WebGLRenderer;
  private controls?: OrbitControls;
  private observer?: ResizeObserver;
  private model?: Group;
  private assetRoots: Group[] = [];
  private floor?: Mesh<CircleGeometry, MeshStandardMaterial>;
  private room?: Group;
  private readonly roomLights: PointLight[] = [];
  private readonly standPoints = new Map<string, { position: Vector3; quaternion: Quaternion }>();
  private controller?: CharacterController;
  private keyboard?: KeyboardInput;
  /** True while keyboard movement owns the clip choice; a clip picked by hand is left alone otherwise. */
  private driving = false;
  private movementState: MovementState | null = null;
  private movementText = '';
  private roomData?: RoomData;
  private interaction?: InteractionController;
  private outside?: Group;
  private outsideData?: OutsideData;
  private areas?: SignAreas;
  private sign?: string;
  /** The office chair's rider: trunk lean, how much the pose holds (0 standing … 1 seated), and the chair's last forward speed and heading. */
  private riderLean: Lean = restLean();
  private riderWeight = 0;
  private riderAccel = 0;
  private riderLast?: { forward: number; yaw: number };
  /**
   * Bones the rider pose turned last frame: their clip pose and what was written over it. A bone the seated clip has no
   * track for keeps what was written, so it is put back before posing again (otherwise the lean would pile up).
   */
  private readonly riderBones = new Map<Object3D, { clip: Quaternion; posed: Quaternion }>();
  /** The nitro: Space held while riding, the soda spray, where each bottle cap belongs, and whether it sprayed last frame. */
  private nitroHeld = false;
  /** What the sign zones' labels show to open them (setOpenKey). */
  private openKeyLabel = 'ENTER';
  private spray?: SodaSpray;
  private readonly capHomes = new Map<Object3D, { parent: Object3D; position: Vector3; quaternion: Quaternion }>();
  private capsPopped = false;
  private wasBoosting = false;
  /** Sound state followed frame by frame (see updateSounds). */
  private wasAirborne = false;
  private stepHalf?: number;
  private lastStage = 'idle';
  private typingIn = 0;
  private rolling = 0;
  private chairAirborne = false;
  private lastLight = -1;
  /** Loading progress for the loading screen (`data-progress`, the progress event). */
  private readonly progress = new ProgressMeter((fraction) => {
    this.host.dataset.progress = fraction.toFixed(2);
    this.events.progress?.(fraction);
  });
  private ground?: InfiniteFloor;
  private shadows?: BlobShadows;
  private pieces?: PieceMeshes;
  private pieceList: Piece[] = [];
  /** The arrow keys of the intro: fixed on the floor, they sink while the character stands on them. */
  private floorKeys: { index: number; name: string; piece: Piece; area: FloorKey; depth: number }[] = [];
  private pressedKeys = '';
  /** The like key: how far it is pressed, and whether this press already liked. */
  private likeKey?: { view: LikeKey; depth: number; counted: boolean };
  private seasonPins?: SeasonPins;
  private likeShadow = -1;
  private floorTexts?: FloorTexts;
  private signpost?: Signpost;
  /** Blob shadows of things that never move (the character's, the signs', the lamppost's), before the pieces' ones. */
  private staticShadows = 0;
  private bubble?: SeatBubble;
  /** The rig's head bone, for the seated bubble (found on first use). */
  private headBone?: Object3D;
  private readonly bubblePoint = new Vector3();
  /** What the character exclaims near the bust, the Colombian corner, the Univalle logo or the experience cube, and where those stand. */
  private shout?: ShoutBurst;
  private shoutSpots: ShoutSpot[] = [];
  /** The about-me plaza's plaques and globe. */
  private about?: AboutPlaza;
  /** The years-of-experience Rubik's cube that solves itself when the character comes near. */
  private rubik?: RubikMonument;
  /** The easter egg behind the room (and, once broken, its halves and the silver hoverboard coming out of it). */
  private easter?: EasterEggView;
  /** Kicks the egg has taken this visit, and whether it is broken (on this visit or an earlier one). */
  /** How worn the easter egg is, in kicks: one per kick plus what moving it wore (rollWear). */
  private eggKicks = 0;
  /** Where the egg's base was last frame, and how long the roll from the last kick still wears nothing (s). */
  private eggLast?: { x: number; z: number };
  private eggKickRoll = 0;
  private eggHatched = false;
  private eggShadow = -1;
  /** Spray-painted words and symbols on the outside's surfaces and ground (graffitiData.ts). */
  private graffiti?: Graffiti;
  /** The standing targets and their scoreboard, and the round being played on their lane. */
  private targetsView?: TargetsView;
  private circuit?: CircuitView;
  /** The office chair: its driving state, where it stood at first, the seat spot offered to the character and the rider's root. */
  private chairDrive?: ChairState;
  private chairRest?: { x: number; z: number; yaw: number };
  private chairSpot?: SeatSpot;
  private chairRider?: Group;
  private chairPusher?: ChairPusher;
  /** The chair standing free stops the character (PUSH.block, turned with it) when it cannot roll away; far off while ridden. */
  private readonly chairBlock: Box2 = { name: 'OfficeChair', minX: 1e6, maxX: 1e6, minZ: 1e6, maxZ: 1e6 };
  /** Where the character stood last frame, for the speed it pushes the free chair with. */
  private chairPushFrom?: { x: number; z: number };
  private circuitClock = 0;
  private chairShadow = -1;
  /**
   * The punching bags: each swings round its hook with its physics body (`rest` its turn hanging still), with a blob
   * shadow from `bagShadow` on, and stops the character at `block`, moved with the bag at chest height.
   */
  private bags: { bag: PunchBag; rest: Quaternion; block: Box2 }[] = [];
  private readonly bagRoot = new Group();
  private bagShadow = -1;
  private bagSwing = '';
  /** The traffic light's sequence starts when the rider sits down. */
  private lightsAt = -Infinity;
  private wasRiding = false;
  /** Start and finish lines (the painted checker blocks), the lap in progress and the best one. */
  private lines?: { start: FloorBlock; finish: FloorBlock };
  private lap: { start?: number; time?: number; best?: number } = {};
  /** Where the chair or the character was last frame, for the tapes and the lines. */
  private circuitLast?: { x: number; z: number };
  private readonly targetGame = new TargetGame();
  private targetLane?: Lane;
  /** Thrown laptops whose throw counts for the targets round (thrown from behind the line). */
  private countedThrows = new WeakSet<Thrown>();
  /** Labels over the tech tower's cubes as they fall; the cubes (piece indices) already labelled since the last reset. */
  /** The see-through window in the room while it hides the character, and the room's bounds it is tested against. */
  private reveal?: RoomReveal;
  private roomBounds?: Bounds3;
  private revealAmount = 0;
  /** Cardboard boxes (piece indices): their flaps follow their own bodies. */
  private boxes: number[] = [];
  /** Link signs and playground reset zones: the floor zones the character can step into. */
  private zones: Sign[] = [];
  private physics?: PropPhysics;
  /** christmas.glb split up while the Christmas dress-up is on (its world joins the outside). */
  private xmas?: ChristmasDress;
  /** Christmas: the blinking bulbs, the falling snow, the snow on the ground and what is thrown and falls in it. */
  private lights?: ChristmasLights;
  private snowFall?: SnowFall;
  private snowGround?: SnowGround;
  private snowPlay?: SnowPlay;
  private snowPrints?: SnowPrints;
  /** Christmas: where there is no snow to step in (the road, the room, the green). */
  private bare: BareGround = {};
  /** Christmas: the feet's bones, whose ankles place the sole prints. */
  private feet?: { left: Object3D; right: Object3D };
  /** Christmas: the Santa hat's bobble and its swing. */
  private pompom?: { object: Object3D; state?: PompomState };
  /** Christmas: the hat's red tail swinging and resting on the head, and the hat's meshes tied to it. */
  private hatTail?: { tail: HatTail; hat: Object3D; bindings: TailBinding[] };
  /** Christmas: the sleigh ridden instead of the office chair, its runners' last marks, the gift timer. */
  private sleigh?: Object3D;
  private runners?: Vector3[];
  private giftIn = 0;
  private xmasClock = 0;
  /** Christmas: the big sign counting the days to Christmas, and when it was last checked against the date. */
  private countdown?: CountdownBoard;
  private countdownAt = 0;
  /** Christmas: snowman balls drawn hidden (crumbled into snow). */
  private crumbledShown = new Set<number>();
  /**
   * Christmas: the snow hoverboard. Locked until every snowman is destroyed (`hunt`), then H (the pad's R3, the touch
   * button) jumps on it and off again. `boardTime` counts through the jump clip while getting on or off; `boardFrom` is
   * the character's facing when it jumped; `boardWeight` how much of the stance pose holds.
   */
  private hunt?: SnowmenHunt;
  /**
   * The hoverboards (one slot: H calls only the active one, `boardKind`): the snow one (Christmas) and the silver one
   * (the easter egg's), each with its object, feet, jet lights and riding numbers; which are unlocked, and the choice
   * made in the menu (or the last unlocked). The choice is taken at the next jump on, never while riding.
   */
  private readonly boards: Partial<Record<BoardKind, BoardRig>> = {};
  private readonly boardUnlocked: Record<BoardKind, boolean> = { snow: false, silver: false };
  private boardChoice?: BoardKind;
  private boardKind?: BoardKind;
  private ripples?: HoverRipples;
  private boardPhase: BoardPhase = 'locked';
  private boardPopped = false;
  private boardState?: BoardState;
  private boardTime = 0;
  private boardFrom = 0;
  private boardWeight = 0;
  private boardLean: Lean = restLean();
  private boardTrail?: Vector3[];
  private boardWasAirborne = false;
  /** Bones the stance pose turned (and the pelvis it moved) last frame, put back before posing again (like `riderBones`). */
  private readonly boardBones = new Map<Object3D, { clip: Quaternion; posed: Quaternion }>();
  private boardPelvis?: { bone: Object3D; clip: Vector3; posed: Vector3 };
  /** halloween.glb split up while the Halloween dress-up is on (its world joins the outside). */
  private dress?: HalloweenDress;
  /** Halloween: the thrown pumpkins, their shards and candies; the bats, ghosts and mist. */
  private candyBurst?: CandyBurst;
  private sky?: HalloweenSky;
  /**
   * Halloween: the cauldron ridden instead of the office chair, and the plane at its brew's surface below which the
   * rider is not drawn (only the trunk and head show out of the brew); far below everything while nobody rides.
   */
  private cauldron?: Object3D;
  private readonly brewPlane = new Plane(new Vector3(0, 1, 0), 1e4);
  /**
   * The box round the free chair that stops the character: how far it reaches to each side, ahead of the chair's base
   * and behind it (PUSH.block every way for the chair, more round the cauldron, the sleigh's own length for Christmas).
   */
  private chairBlock3 = { across: PUSH.block as number, ahead: PUSH.block as number, behind: PUSH.block as number };
  /** How far the character reaches to push the free chair: its own radius, more round the wide cauldron. */
  private chairPushReach = CHARACTER_RADIUS;
  /** A throw is under way and its laptop has not appeared yet: it shows up only at THROW_RELEASE, already leaving the hand. */
  private pendingThrow = false;
  /** A seat is in reach of the character moving freely: the speech bubble shows over its head. */
  private nearSeat = false;
  /** Thrown laptops on screen: base and lid follow their bodies; retired ones shrink away. */
  private thrown: { laptop: ThrownLaptop; base: Group; lid: Object3D; shrink: number }[] = [];
  /** The Konami code's chick shower (the chick model is fetched the first time the code is typed). */
  private chickRain?: ChickRain;
  private chickLoading = false;
  /** Canela: wanted here, her behaviour and her body (canela.glb, fetched when she first comes), coming in once the
   * character stands up (`dogPending`), the ball she is after, the baseballs and the dust she lands in. */
  private dogWanted = false;
  private dogPending = false;
  private dogLoading = false;
  private dog?: DogState;
  private dogView?: DogView;
  private dogBall?: ThrownPumpkin;
  private dogShadow = -1;
  private dogBoxes: readonly Box2[] = [];
  private dogFloor: Floor = 10;
  private readonly baseballs = new Baseballs();
  private readonly dust = new DustPuff();
  private fallenLetters = -1;
  /** Height of the character's feet: 0 on the room floor, the outside ground elsewhere. */
  private elevation = 0;
  private readonly raycaster = new Raycaster();
  private readonly pointer = new Vector2();
  private pointerStart?: { x: number; y: number };
  private hover?: { x: number; y: number };
  private cameraMode: CameraMode = 'free';
  /** The recording camera (`?cine` on the room page), and whether it draws the picture instead of the game camera. */
  private cine?: CineCamera;
  private cineOn = false;
  /** Recording mode: the game camera looks this far from the character (to keep it and what it plays with in the picture). */
  private focusOffset = { x: 0, z: 0 };
  /** The room camera's zoom chosen with the zoom buttons (the follow camera keeps it), and the zoom it is easing to. */
  private roomZoom?: number;
  private zoomGoal?: number;
  /** Point the room camera looks at; it follows the character. */
  private readonly focus = new Vector3();
  /** The desk laptop always stands on the desk; the lap one only exists while it is used on the bed. */
  private deskLaptop?: Group;
  private lapLaptop?: Group;
  private readonly laptopHinges = new Map<Group, Object3D | undefined>();
  private laptopOpen = 0;
  private laptopScreen?: Texture;
  /** A refused E/L press is explained in the HUD for a moment. */
  private notice = { text: '', until: 0 };
  /** Adaptive resolution: drop the pixel ratio when frames are slow (fill-rate bound), raise it back when there is headroom. */
  private quality: QualityId = defaultQuality;
  private reducedMotion = false;
  private pixelRatio = 1;
  private frameAverage = 1000 / 60;
  private framesSinceAdjust = 0;
  private sample = { frames: 0, time: 0, calls: 0, triangles: 0 };
  private readonly bounds = new Vector3(1, 2.5, 1);
  private readonly center = new Vector3(0, 1.25, 0);
  private cameraDistance = 7;
  private disposed = false;
  private contextLost = false;
  private paused = false;
  private ready = false;
  /**
   * The scene is being put together and warmed up behind the loading screen (see load and warmUp): frames are skipped
   * meanwhile, since a frame would draw a half-built scene, wait for every shader, and make the adaptive resolution react
   * to the loading work.
   */
  private preparing = false;
  /** Depth stand-ins that compiled the shadow pass ahead of the first frame (see compileShadowPass). */
  private readonly shadowStandIns: MeshDepthMaterial[] = [];
  private wireframe = false;
  private mixer?: AnimationMixer;
  private readonly actions = new Map<string, AnimationAction>();
  private activeClip = '';
  /** Clips that play while walking, running and jumping with the keyboard: procedural or one of CLIP_ALTERNATIVES. */
  private readonly gait: Record<Gait, string> = { ...DEFAULT_GAIT_CLIPS };
  /** F plays the throw in place, charged like a strike (`strike` kind 'throw'); movement keys wait until it ends. */
  private throwing = false;
  /**
   * J (punch) or K (kick) in progress: the limb draws back while the key is down (charge in seconds), then strikes
   * on release with strikePower(charge); `launched` once the clip jumped into the swing, `hit` once the blow pushed
   * what is in front.
   */
  private strike?: { kind: StrikeKind; held: boolean; charge: number; power: number; launched: boolean; hit: boolean };
  private chargeMeter?: ChargeMeter;
  private playing = true;
  private speed = 1;
  private lastFrame?: number;
  private fadeRemaining = 0;

  constructor(
    private readonly host: HTMLElement,
    private readonly events: ViewerEvents,
    private readonly options: ViewerOptions,
  ) {
    this.wireframe = options.wireframe;
    this.quality = options.quality ?? defaultQuality;
    this.reducedMotion = options.reducedMotion ?? false;
    this.cameraMode = options.cameraMode ?? 'free';
    this.host.dataset.halloween = this.halloween ? 'on' : 'off';
    this.host.dataset.christmas = this.christmas ? 'on' : 'off';
    this.pixelRatio = ratioRange(this.quality, window.devicePixelRatio).max;
    const version = modelVersions[options.modelId];
    this.events.status({ kind: 'loading', title: t('viewer.loading', { label: version.label }), detail: t('viewer.preparing', { file: version.file, copy: version.copy }) });
    this.events.stats(null);
    this.events.animation(null);
    try {
      document.addEventListener('visibilitychange', this.resetDelta, { signal: this.abort.signal });
      const stopLanguage = onLanguage(this.onLanguage);
      this.abort.signal.addEventListener('abort', () => { stopLanguage(); });
      if (this.inRoom) this.keyboard = new KeyboardInput(window, this.abort.signal);
      this.renderer = createRenderer();
      this.host.append(this.renderer.domElement);
      this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
      this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
      if (this.inRoom) {
        const canvas = this.renderer.domElement;
        canvas.addEventListener('pointerdown', this.onPointerDown, { signal: this.abort.signal });
        canvas.addEventListener('pointerup', this.onPointerUp, { signal: this.abort.signal });
        canvas.addEventListener('pointermove', this.onPointerMove, { signal: this.abort.signal });
      }
      this.controls = new OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enablePan = false;
      this.controls.enableDamping = !this.reducedMotion;
      this.controls.dampingFactor = 0.08;
      this.controls.minZoom = 0.65;
      this.controls.maxZoom = 2.4;
      this.controls.minPolarAngle = 0.12;
      this.controls.maxPolarAngle = Math.PI / 2 + 0.12;
      if (this.inRoom) {
        [this.controls.minAzimuthAngle, this.controls.maxAzimuthAngle] = ROOM_AZIMUTH;
        [this.controls.minPolarAngle, this.controls.maxPolarAngle] = ROOM_POLAR;
        this.controls.minZoom = 0.9;
        this.controls.maxZoom = 3.2;
      }
      this.controls.enabled = false;
      this.applyCameraMode();
      this.controls.addEventListener('start', this.onOrbit);
      this.controls.addEventListener('change', this.onCameraChange);
      this.configureLights();
      this.setQuality(this.quality);
      this.setReducedMotion(this.reducedMotion);
      this.setView(this.options.view);
      this.setLight(this.options.light);
      this.observer = new ResizeObserver(this.resize);
      this.observer.observe(this.host);
      this.resize();
      this.renderer.setAnimationLoop(this.animate);
      void this.load();
    } catch (error) {
      this.dispose();
      const unavailable = error instanceof Error && error.message === 'WEBGL_UNAVAILABLE';
      this.events.status({
        kind: 'error',
        title: unavailable ? t('viewer.webgl') : t('viewer.start'),
        detail: unavailable
          ? t('viewer.webglDetail')
          : t('viewer.startDetail'),
      });
    }
  }

  private configureLights(): void {
    this.key.position.set(3, 6, 5);
    this.key.castShadow = true;
    this.key.shadow.normalBias = 0.018;
    this.key.shadow.bias = -0.00015;
    this.key.shadow.radius = 4;
    this.fill.position.set(-4, 3, 3);
    this.rim.position.set(2, 5, -4);
    this.scene.add(this.key, this.fill, this.rim, this.ambient);
    this.scene.add(this.key.target, this.fill.target, this.rim.target);
  }

  /**
   * The graffiti as this screen shows them (on a touch screen the Konami code names the on-screen buttons; for Halloween
   * some spots get a Halloween painting).
   */
  private get graffitiSpots(): readonly GraffitiSpot[] {
    const spots = this.christmas ? graffitiForChristmas(GRAFFITI) : this.halloween ? graffitiForHalloween(GRAFFITI) : GRAFFITI;
    return this.options.touch ? graffitiForTouch(spots) : spots;
  }

  private get inRoom(): boolean {
    return this.options.scene === 'room';
  }

  /** The Halloween dress-up is on (room only). */
  private get halloween(): boolean {
    return this.inRoom && (this.options.halloween ?? false) && !this.christmas;
  }

  /** The Christmas dress-up is on (room only; it wins over Halloween). */
  private get christmas(): boolean {
    return this.inRoom && (this.options.christmas ?? false);
  }

  private async load(): Promise<void> {
    try {
      const meter = this.progress;
      const track = (file: string) => meter.file(file, EXPECTED_BYTES[file] ?? 1_000_000);
      // The graffiti are painted in a worker meanwhile (seconds of canvas work that would freeze the loading screen).
      const paintings = this.inRoom && GRAFFITI.length ? paintGraffiti(this.graffitiSpots) : Promise.resolve([]);
      const [, gltf, roomGltf, laptopGltf, outsideGltf, circuitGltf, colombiaGltf, boxingGltf, univalleGltf, experienceGltf, easterGltf, halloweenGltf, christmasGltf, graffitiPaintings] = await Promise.all([
        // The canvas labels below are painted once, so the typeface must be loaded first (fontsReady never rejects).
        fontsReady(),
        loadCharacter(this.options.modelId, this.abort.signal, track(modelVersions[this.options.modelId].file)),
        this.inRoom ? loadRoom(this.abort.signal, track(roomFile)) : Promise.resolve(undefined),
        this.inRoom ? loadLaptop(this.abort.signal, track(laptopFile)) : Promise.resolve(undefined),
        this.inRoom ? loadOutside(this.abort.signal, track(outsideFile)) : Promise.resolve(undefined),
        this.inRoom ? loadCircuit(this.abort.signal, track(circuitFile)) : Promise.resolve(undefined),
        this.inRoom ? loadColombia(this.abort.signal, track(colombiaFile)) : Promise.resolve(undefined),
        this.inRoom ? loadBoxing(this.abort.signal, track(boxingFile)) : Promise.resolve(undefined),
        this.inRoom ? loadUnivalle(this.abort.signal, track(univalleFile)) : Promise.resolve(undefined),
        this.inRoom ? loadExperience(this.abort.signal, track(experienceFile)) : Promise.resolve(undefined),
        this.inRoom ? loadEaster(this.abort.signal, track(easterFile)) : Promise.resolve(undefined),
        this.halloween ? loadHalloween(this.abort.signal, track(halloweenFile)) : Promise.resolve(undefined),
        this.christmas ? loadChristmas(this.abort.signal, track(christmasFile)) : Promise.resolve(undefined),
        paintings,
      ]);
      meter.report(DOWNLOAD_SHARE);
      this.preparing = true;
      // Parts of the outside in their own files: read and merged as one outside.
      // Halloween: its world (pumpkins, spiders, graves, cobwebs) is read with the outside; the rest is kept aside.
      if (halloweenGltf) this.dress = takeHalloween(halloweenGltf.scene);
      // Christmas: its world (snowmen, pines, the giant tree, gifts, decorations) is read with the outside too.
      if (christmasGltf) this.xmas = takeChristmas(christmasGltf.scene);
      // On the snow the words and marks on the ground are painted dark grey instead of violet.
      setGroundInk(!!this.xmas);
      const extras = [circuitGltf, colombiaGltf, boxingGltf, univalleGltf, experienceGltf, this.dress ? { scene: this.dress.world, scenes: [] } : undefined,
        this.xmas ? { scene: this.xmas.world, scenes: [] } : undefined];
      const scenes = [...gltf.scenes, ...(roomGltf?.scenes ?? []), ...(laptopGltf?.scenes ?? []), ...(outsideGltf?.scenes ?? []), ...extras.flatMap((extra) => extra?.scenes ?? []),
        ...(halloweenGltf?.scenes ?? []), ...(christmasGltf?.scenes ?? []), ...(easterGltf?.scenes ?? [])];
      if (this.disposed) {
        disposeObjects(scenes);
        return;
      }
      this.assetRoots = scenes;
      this.model = gltf.scene;
      this.headBone = undefined;
      if (roomGltf) {
        // The circuit is read as part of the outside: its pieces, decor, floors and zones join the outside's.
        for (const extra of extras) if (outsideGltf && extra) outsideGltf.scene.add(extra.scene as Object3D);
        if (outsideGltf) await this.addOutside(outsideGltf.scene, graffitiPaintings);
        if (easterGltf) this.addEaster(easterGltf.scene);
        this.placeInRoom(roomGltf.scene);
        // Everything receives shadows; only furniture casts them. Floor, walls, posters and the
        // window backdrop cannot shadow anything visible, so they stay out of the shadow pass.
        roomGltf.scene.traverse((object) => {
          if (!(object instanceof Mesh)) return;
          object.receiveShadow = true;
          object.castShadow = !SHADOWLESS.test(object.name);
        });
        mergeStaticMeshes(roomGltf.scene);
        this.reveal = new RoomReveal(roomGltf.scene);
        const bounds = new Box3().setFromObject(roomGltf.scene);
        this.roomBounds = { min: bounds.min.clone(), max: bounds.max.clone() };
        if (laptopGltf) this.addLaptop(laptopGltf.scene);
        await breathe();
      }
      // Fewer draw calls: static and skinned parts are merged by material (they render identically).
      mergeStaticMeshes(this.model);
      mergeSkinnedMeshes(this.model);
      // Halloween: Jason's hockey mask on the head bone, and the rider cut at the cauldron's brew (before the shaders are warmed up).
      if (this.dress?.mask) this.host.dataset.mask = wearMask(this.model, this.dress.mask) ? 'on' : 'none';
      // Christmas: the cap comes off and the Santa hat goes on the head bone; its bobble swings on its own.
      if (this.xmas?.hat) {
        hideCap(this.model);
        this.host.dataset.hat = wearMask(this.model, this.xmas.hat) ? 'santa' : 'none';
        // The hat's cloth folds over itself where it flops back: drawn from both sides, no face shows the hair through it.
        this.xmas.hat.traverse((object) => {
          if (object instanceof Mesh) for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.side = DoubleSide;
        });
        if (this.xmas.pompom) this.pompom = { object: this.xmas.pompom };
        this.bindHatTail(this.xmas.hat);
      }
      this.clipRider();
      await breathe();
      if (gltf.animations.length) {
        this.mixer = new AnimationMixer(this.model);
        // One-shot seat clips advance the interaction when they end (no timers).
        this.mixer.addEventListener('finished', (event) => {
          if (event.action !== this.actions.get(this.activeClip)) return;
          if (this.throwing) this.endThrow();
          else if (this.strike) this.endStrike();
          else this.interaction?.clipFinished();
        });
        for (const [index, clip] of gltf.animations.entries()) {
          const name = clip.name || `Clip ${index + 1}`;
          const key = this.actions.has(name) ? `${name} (${index + 1})` : name;
          this.actions.set(key, this.mixer.clipAction(clip).setLoop(LoopRepeat, Infinity));
        }
        const names = [...this.actions.keys()];
        this.selectClip(names.find((name) => name.toLowerCase() === 'idle') ?? names[0]);
        this.model.updateMatrixWorld(true);
      }
      const box = new Box3().setFromObject(this.model, true);
      if (box.isEmpty() || ![...box.min.toArray(), ...box.max.toArray()].every(Number.isFinite)) {
        throw new Error('MODEL_EMPTY');
      }
      if (this.room) box.setFromObject(this.room, true);
      box.getSize(this.bounds);
      box.getCenter(this.center);
      if (this.bounds.length() <= 0) throw new Error('MODEL_EMPTY');
      const stats: ModelStats = { meshes: 0, triangles: 0 };
      const count = (object: Object3D) => {
        if (!(object instanceof Mesh)) return;
        if (!this.room || !(this.isInRoom(object) || this.isInRoom(object, this.outside))) {
          object.castShadow = true; // room and outside pieces got their shadow flags before merging
          object.receiveShadow = true;
        }
        if (object instanceof SkinnedMesh && this.mixer) object.frustumCulled = false;
        stats.meshes += 1;
        const geometry = object.geometry;
        const count = geometry.index?.count ?? geometry.getAttribute('position')?.count ?? 0;
        const start = geometry.drawRange.start;
        const drawn = Math.max(0, Math.min(count - start, geometry.drawRange.count));
        stats.triangles += Math.floor(drawn / 3) * (object instanceof InstancedMesh ? object.count : 1);
      };
      this.model.traverse(count);
      if (stats.meshes === 0 || stats.triangles === 0) throw new Error('MODEL_EMPTY');
      this.room?.traverse(count);
      this.outside?.traverse(count);
      this.scene.add(this.model);
      if (this.room) this.scene.add(this.room);
      if (this.outside) this.scene.add(this.outside);
      for (const object of [this.bags.length ? this.bagRoot : undefined, this.ground?.mesh, this.shadows?.mesh, this.areas?.root, this.floorTexts?.mesh, this.signpost?.root, this.pieces?.root, this.about?.root, this.rubik?.root, this.targetsView?.root, this.circuit?.root, this.graffiti?.root, this.candyBurst?.root, this.sky?.root, this.likeKey?.view.root, this.seasonPins?.root, this.easter?.root,
        this.lights?.mesh, this.snowFall?.points, this.snowPlay?.root, this.snowPrints?.mesh, this.countdown?.mesh]) if (object) this.scene.add(object);
      if (!this.ground) this.createFloor(this.mixer ? 0 : box.min.y);
      this.frameLights();
      this.cameraDistance = Math.max(this.bounds.length() * 2.5, 1);
      this.camera.far = this.cameraDistance * 10;
      this.camera.near = this.cameraDistance / 1000;
      this.focus.copy(this.focusTarget());
      this.setView(this.options.view);
      this.setLight(this.options.light);
      this.setWireframe(this.wireframe);
      this.resize();
      await this.warmUp();
      if (this.disposed) return;
      this.ready = true;
      this.progress.report(1);
      if (this.controls) this.controls.enabled = !this.contextLost;
      this.events.stats(stats);
      if (!this.contextLost) this.showReady();
      void this.loadPhysics();
    } catch (error) {
      if (this.disposed || this.abort.signal.aborted) return;
      this.dispose();
      this.events.stats(null);
      const message = error instanceof Error ? error.message : '';
      if (message.startsWith('ROOM_')) {
        const files = `${roomFile}, ${laptopFile} ${t('word.or')} ${outsideFile}`;
        this.events.status({
          kind: 'error',
          title: t('viewer.room'),
          detail: message === 'ROOM_HTTP_404'
            ? t('viewer.roomMissing', { files })
            : t('viewer.roomInvalid', { files }),
        });
        return;
      }
      this.events.status({
        kind: 'error',
        title: t('viewer.model', { label: modelVersions[this.options.modelId].label }),
        detail: message === 'MODEL_HTTP_404'
          ? t('viewer.modelMissing', { file: modelVersions[this.options.modelId].file })
          : t('viewer.modelInvalid', { file: modelVersions[this.options.modelId].file }),
      });
    }
  }

  /**
   * Gets the GPU work of the first frame done beforehand, a little at a time, so the page (and the loading screen over
   * it) never freezes: the shaders compile in the background where the browser can (KHR_parallel_shader_compile), then
   * each program's first use (reading its uniforms, which waits for the driver) and each texture upload happen in
   * slices of WARM_SLICE_MS with the page free in between. Frames are not rendered meanwhile.
   */
  private async warmUp(): Promise<void> {
    const renderer = this.renderer;
    if (!renderer) return;
    try {
      await renderer.compileAsync(this.scene, this.camera);
      await this.compileShadowPass(renderer);
      const textures = new Set<Texture>();
      this.scene.traverse((object) => {
        const materials = (object as Mesh).material;
        for (const material of Array.isArray(materials) ? materials : materials ? [materials] : []) {
          for (const value of Object.values(material)) if (value instanceof Texture) textures.add(value);
        }
      });
      const jobs: (() => void)[] = [
        ...(renderer.info.programs ?? []).map((program) => () => { program.getUniforms(); program.getAttributes(); }),
        ...[...textures].map((texture) => () => renderer.initTexture(texture)),
      ];
      let slice = performance.now();
      for (const job of jobs) {
        if (this.disposed) return;
        job();
        if (performance.now() - slice < WARM_SLICE_MS) continue;
        await new Promise((resolve) => setTimeout(resolve, 0));
        slice = performance.now();
      }
    } catch {
      // The first frame does whatever is left.
    } finally {
      this.preparing = false;
    }
  }

  /**
   * The shadow pass draws every caster with depth materials of its own, which compileAsync does not see. For a moment
   * each caster wears a stand-in made the way three's shadow map makes its depth material (side flipped, the same
   * map, alpha test and displacement) and the scene compiles into an off-screen target like the shadow map: three
   * shares programs by their key, so the shadow pass then finds them ready. The stand-ins stay alive until the first
   * full frame has taken the programs over (disposing them sooner would release them).
   */
  private async compileShadowPass(renderer: WebGLRenderer): Promise<void> {
    if (!renderer.shadowMap.enabled || !this.key.castShadow) return;
    const flipped: Record<number, Side> = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide };
    const standIn = (material: Material) => {
      const source = material as Material & Partial<Pick<MeshStandardMaterial, 'map' | 'alphaMap' | 'displacementMap' | 'displacementScale' | 'displacementBias' | 'wireframe'>>;
      const depth = new MeshDepthMaterial({
        side: material.shadowSide ?? flipped[material.side], alphaTest: material.alphaToCoverage ? 0.5 : material.alphaTest,
        map: source.map ?? null, alphaMap: source.alphaMap ?? null, displacementMap: source.displacementMap ?? null,
        displacementScale: source.displacementScale ?? 1, displacementBias: source.displacementBias ?? 0, wireframe: source.wireframe ?? false,
      });
      depth.clippingPlanes = material.clippingPlanes;
      depth.clipShadows = material.clipShadows;
      this.shadowStandIns.push(depth);
      return depth;
    };
    const worn: [Mesh, Material | Material[]][] = [];
    this.scene.traverse((object) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh || !mesh.castShadow || !mesh.material) return;
      worn.push([mesh, mesh.material]);
      mesh.material = mesh.customDepthMaterial ?? (Array.isArray(mesh.material) ? mesh.material.map(standIn) : standIn(mesh.material));
    });
    const target = new WebGLRenderTarget(1, 1);
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    // compile() is synchronous inside compileAsync: the materials go back before anything renders.
    const compiled = renderer.compileAsync(this.scene, this.camera);
    renderer.setRenderTarget(previous);
    for (const [mesh, material] of worn) mesh.material = material;
    await compiled;
    target.dispose();
  }

  /** Puts the character on the room's Spawn anchor and turns the Light_* anchors into point lights. */
  private placeInRoom(room: Group): void {
    this.room = room;
    // Spawn, seats (approach, stand point, facing), laptop spots and colliders from the room anchors.
    const data = readRoom(room);
    this.roomData = data;
    const spawn = this.options.spawn ?? data.spawn;
    this.standPoints.set('spawn', {
      position: new Vector3(spawn.position.x, 0, spawn.position.z),
      quaternion: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), spawn.yaw),
    });
    for (const [seat, placement] of data.seatPlacements) this.standPoints.set(seat, placement);
    // With the outside ground the character can leave the room through its two open sides.
    const floor = this.outsideData?.bounds ?? data.halfSize;
    const boxes = [...data.boxes, ...(this.outsideData?.boxes ?? []), this.chairBlock];
    this.controller = new CharacterController(spawn, boxes, floor);
    this.dogBoxes = boxes;
    this.dogFloor = floor;
    // The park benches outside are seats too (the bed's clips, the laptop on the lap).
    this.interaction = new InteractionController([...data.seats, ...(this.outsideData?.benches ?? [])], boxes, floor, CHARACTER_RADIUS);
    this.interaction.onLaptop = (open, place) => this.events.laptop?.(open, place);
    this.setupChair();
    if (this.keyboard) {
      this.keyboard.onPress = this.onPress;
      this.keyboard.onRelease = this.onRelease;
      this.chargeMeter ??= new ChargeMeter(this.host);
      this.host.dataset.strike = 'none';
      this.keyboard.onRunChange = (running) => {
        this.host.dataset.run = String(running);
        this.events.run?.(running);
      };
      this.host.dataset.run = String(this.keyboard.run);
    }
    this.placeForClip('');
    room.traverse((object) => {
      const data = object.userData as { light?: string; color?: number[]; intensity?: number };
      if (data.light !== 'point' || !data.color) return;
      const light = new PointLight(new Color().setRGB(data.color[0], data.color[1], data.color[2]), (data.intensity ?? 1) * 1.6, 6.5, 1.6);
      light.name = `${object.name}_Point`;
      object.getWorldPosition(light.position);
      this.roomLights.push(light);
      this.scene.add(light);
    });
  }

  private placeForClip(clip: string): void {
    if (!this.room || !this.model) return;
    const spot = this.interaction?.seat;
    const seat = clip.endsWith('_chair') ? (spot?.seat === 'office' ? 'office' : 'chair')
      : clip.endsWith('_bed') ? (spot?.seat === 'bench' ? 'bench' : 'bed') : 'spawn';
    if (seat === 'bench' && spot) {
      // A bench's clips start on the outside ground at its stand point, facing its front.
      this.standPoints.set('bench', {
        position: new Vector3(spot.stand.x, this.elevation, spot.stand.z),
        quaternion: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), spot.yaw),
      });
    }
    const point = this.standPoints.get(seat) ?? this.standPoints.get('spawn');
    if ((seat === 'bed' || seat === 'bench') && point) this.placeLapLaptop(point);
    if (seat === 'spawn' && this.controller) {
      this.applyController();
    } else if (point) {
      this.model.position.copy(point.position);
      this.model.quaternion.copy(point.quaternion);
    }
    this.host.dataset.seat = seat;
  }

  /** The lap laptop sits where it does on the bed relative to the bed's stand point, from this stand point. */
  private placeLapLaptop(point: { position: Vector3; quaternion: Quaternion }): void {
    const bed = this.standPoints.get('bed');
    const spot = this.roomData?.laptopSpots.get('lap');
    if (!this.lapLaptop || !bed || !spot) return;
    const one = new Vector3(1, 1, 1);
    const offset = new Matrix4().compose(bed.position, bed.quaternion, one).invert()
      .multiply(new Matrix4().compose(spot.position, spot.quaternion, one));
    new Matrix4().compose(point.position, point.quaternion, one).multiply(offset)
      .decompose(this.lapLaptop.position, this.lapLaptop.quaternion, new Vector3());
  }

  private isInRoom(object: Object3D, root: Object3D | undefined = this.room): boolean {
    for (let node: Object3D | null = object; node; node = node.parent) if (node === root) return true;
    return false;
  }

  /**
   * Everything outside the room: the endless ground, the signs and reset zones, the painted floor, the name
   * letters and the playground pieces. None of it is in the shadow map; blob shadows stand in for it on the ground.
   */
  private async addOutside(outside: Group, paintings: Paintings[]): Promise<void> {
    this.outside = outside;
    const data = readOutside(outside);
    this.outsideData = data;
    // The loose pieces move on their own: they leave the static GLB before it is merged.
    for (const group of ['Letters', 'Tagline', 'Keys', 'Bowling', 'Bricks', 'Clutter', 'Tech', 'CircuitPieces', 'HalloweenPieces', 'ChristmasPieces']) outside.getObjectByName(group)?.removeFromParent();
    // The chair, the tapes and the traffic light's lenses move or change: the circuit view keeps them out of the merge.
    this.circuit = new CircuitView(data);
    // The flag waves: its cloth stays out of the merge, keeping where it hangs.
    const flag = outside.getObjectByName('ColombiaFlag_Cloth');
    if (flag) {
      outside.updateMatrixWorld(true);
      flag.matrixWorld.decompose(flag.position, flag.quaternion, flag.scale);
      flag.removeFromParent();
    }
    // The punching bags swing round their hooks: out of the merge, each keeping where it hangs.
    if (data.bags.length) outside.updateMatrixWorld(true);
    this.bags = data.bags.map((bag) => {
      bag.object.matrixWorld.decompose(bag.object.position, bag.object.quaternion, bag.object.scale);
      bag.object.removeFromParent();
      bag.object.traverse((object) => {
        if (object instanceof Mesh) object.castShadow = object.receiveShadow = false;
      });
      // Halloween: white ghosts with black eyes instead of the JS and TS bags. Christmas: a snowman and a candy cane.
      if (this.dress) ghostBag(bag);
      else if (this.xmas) christmasBag(bag, bag.id === 'js' ? 'snowman' : 'candy');
      mergeStaticMeshes(bag.object);
      this.bagRoot.add(bag.object);
      // The character leans into the bag rather than walking through it (BAG_PUSH): a collider that follows the bag.
      const block: Box2 = { name: `Bag_${bag.id}`, minX: 1e6, maxX: 1e6, minZ: 1e6, maxZ: 1e6 };
      data.boxes.push(block);
      return { bag, rest: bag.object.quaternion.clone(), block };
    });
    this.bagRoot.name = 'PunchBags';
    // The targets rock when hit: they leave the static scene too, drawn by their own view.
    const targets = outside.getObjectByName('Targets');
    targets?.removeFromParent();
    // Christmas: the bust in the about-me plaza swaps its stone cap for the Santa hat.
    if (this.xmas?.hat) dressBust(outside, this.xmas.hat);
    outside.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.receiveShadow = false;
      object.castShadow = false;
      // Christmas: snow on the tops of the canopies, branches, rocks and pines (in their shaders, nothing added).
      if (this.xmas) {
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          // The decorated pines keep most of their green (their baubles and lights must show).
          if (material instanceof MeshStandardMaterial && SNOWY.test(material.name)) {
            if (/^Pine/.test(material.name)) snowOnTop(material, 0.85, 0.7, 0.95);
            else snowOnTop(material);
          }
        }
      }
    });
    mergeStaticMeshes(outside);
    await breathe();
    this.ground = new InfiniteFloor(data.groundY);
    // Loose pieces first (their order matches the physics bodies), then the floor keys, which stay put and only sink.
    // On a touch screen there are no keys on the floor: being last, leaving them out keeps the physics indices.
    const fixed = this.options.touch ? [] : data.props.filter((piece) => piece.group === 'keys');
    this.pieceList = [...data.letters, ...data.props.filter((piece) => piece.group !== 'keys'), ...fixed];
    // Halloween: pumpkin pins, an eye for a ball and dark stone bricks (the same sizes: the bodies do not change).
    if (this.dress) dressPieces(this.pieceList, this.dress);
    // Christmas: red pins with a green ribbon, a red ball with little drawings, the tree's gifts each in its own paper.
    if (this.xmas) dressChristmasPieces(this.pieceList, this.xmas);
    this.floorKeys = fixed.map((piece, i) => ({
      index: this.pieceList.length - fixed.length + i,
      name: piece.name.replace(/^Key_/, '').toLowerCase(),
      piece,
      area: { center: { x: piece.position.x, z: piece.position.z }, yaw: yawOf(piece.quaternion), halfX: piece.half[0], halfZ: piece.half[2] },
      depth: 0,
    }));
    const pieceShadows = 1 + data.signs.length + data.decor.length + (data.lamppost ? 1 : 0);
    this.staticShadows = pieceShadows;
    // The last slot is the office chair's.
    this.chairShadow = pieceShadows + this.pieceList.length + THROWN_SHADOWS;
    // Then one slot per raining chick, then one per punching bag.
    this.bagShadow = this.chairShadow + 1 + MAX_CHICKS;
    // And the like key's last.
    this.likeShadow = this.options.likes ? this.bagShadow + this.bags.length : -1;
    // Canela's after everything else.
    this.dogShadow = this.bagShadow + this.bags.length + (this.options.likes ? 1 : 0);
    // Then three for the easter egg and its two halves.
    this.eggShadow = this.dogShadow + 1;
    this.shadows = new BlobShadows(this.eggShadow + 3, data.groundY);
    this.shadows.hide(this.dogShadow);
    for (let k = 0; k < 3; k++) this.shadows.hide(this.eggShadow + k);
    this.scene.add(this.baseballs.root, this.dust.root);
    if (this.options.dog) this.dogWanted = true;
    for (const [index, sign] of data.signs.entries()) {
      this.shadows.set(1 + index, sign.position.x, sign.position.z, sign.yaw, (sign.board?.width ?? 2) + 0.5, 0.55, 0.45);
    }
    for (const [index, item] of data.decor.entries()) {
      this.shadows.set(1 + data.signs.length + index, item.position.x, item.position.z, item.yaw, item.shadow[0], item.shadow[1], 0.45);
    }
    if (data.lamppost) {
      const { position } = data.lamppost;
      this.shadows.set(pieceShadows - 1, position.x, position.z, 0, 0.8, 0.8, 0.5);
      // Its arrows stay readable from the default isometric view (ROOM_VIEW).
      this.signpost = new Signpost(data.lamppost, { x: ROOM_VIEW.x, z: ROOM_VIEW.z });
      this.host.dataset.signpost = this.signpost.arrows.map((arrow) => arrow.id).join(',');
    }
    // Graffiti: on the merged static surfaces, and on loose pieces (a brick wall) whose poses it then follows. Built
    // before the pieces' source geometry is released.
    if (GRAFFITI.length) this.graffiti = new Graffiti(this.graffitiSpots, [outside], data.groundY, this.pieceList, getLanguage(), paintings);
    this.host.dataset.graffiti = this.graffiti?.painted.join(',') || 'none';
    await breathe();
    if (this.pieceList.length) {
      this.pieces = new PieceMeshes(this.pieceList, this.shadows, pieceShadows, data.groundY);
      if (this.graffiti) {
        const graffiti = this.graffiti;
        this.pieces.onPose = (index, matrix) => graffiti.followPiece(index, matrix);
      }
      // The batched mesh holds its own copy of the pieces' geometry.
      for (const geometry of new Set(this.pieceList.flatMap((piece) => [...piece.parts, ...(piece.flaps ?? [])].map((part) => part.geometry)))) geometry.dispose();
      this.boxes = this.pieceList.flatMap((piece, index) => (piece.flaps?.length ? [index] : []));
    }
    this.shadows.flush();
    if (this.dress) {
      this.candyBurst = new CandyBurst(this.dress.library, data.groundY);
      this.sky = new HalloweenSky(this.dress.library, data.groundY);
    }
    if (this.xmas) this.addChristmas(data);
    this.zones = [...data.signs, ...data.zones];
    this.areas = new SignAreas(this.zones, data.groundY);
    this.areas.setOpenKey(this.openKeyLabel);
    this.areas.setReducedMotion(this.reducedMotion);
    if (this.options.likes) {
      const counter = this.options.likes;
      const view = new LikeKey(LIKE_SPOT, data.groundY);
      this.likeKey = { view, depth: 0, counted: false };
      this.shadows.set(this.likeShadow, LIKE_SPOT.x, LIKE_SPOT.z, 0, LIKE_KEY.size + 0.35, LIKE_KEY.size + 0.35, 0.45);
      const show = () => {
        view.setCount(counter.likes, counter.liked);
        this.host.dataset.likes = counter.likes === undefined ? 'none' : String(counter.likes);
        this.host.dataset.liked = String(counter.liked);
      };
      counter.onChange = show;
      show();
    }
    if (this.options.pins?.length) this.seasonPins = new SeasonPins(this.options.pins, data.groundY, import.meta.env.BASE_URL);
    this.reportPins();
    // Christmas: the painted footprints give way to real ones in the snow.
    const floors = data.floors.filter((floor) => !(this.options.touch && floor.id === 'controls') && !(this.xmas && (floor.id === 'footprints' || floor.id === 'prints')));
    this.floorTexts = new FloorTexts(floors, data.groundY, !!this.options.touch);
    // Christmas: the arrow to the sleigh in red, clear on the snow and on the bare road.
    if (this.xmas) this.floorTexts.tint('chairhint', SLEIGH_ARROW, 0.95);
    await breathe();
    this.about = new AboutPlaza(data.plaques);
    if (flag) this.about.waveFlag(flag);
    if (data.experience) {
      this.rubik = new RubikMonument(data.experience);
      this.host.dataset.rubik = this.rubik.phase;
    }
    if (data.targets.length) {
      this.targetsView = new TargetsView(data.targets, data.scoreboard);
      if (targets) this.targetsView.root.add(targets);
      const lane = data.floors.find((floor) => floor.id === 'targets');
      // Throws count from behind the painted line, between the lane's sides (the lane keeps the block yaw, 0).
      if (lane) this.targetLane = { minX: lane.position.x - lane.size[0] / 2, maxX: lane.position.x + lane.size[0] / 2, lineZ: lane.position.z + lane.line, depth: 3 };
    }
    this.bubble = new SeatBubble(this.host);
    this.shout = new ShoutBurst(this.host);
    this.shoutSpots = shoutSpots(data.decor);
    this.host.dataset.sign = 'none';
    this.host.dataset.signArea = 'none';
    this.host.dataset.letters = '0';
    this.host.dataset.pins = '0';
    this.host.dataset.thrown = '0';
    this.host.dataset.score = '0';
    this.host.dataset.throws = '0';
    this.host.dataset.targetsHit = '0';
    this.host.dataset.tech = '0';
  }

  /**
   * Christmas: the snow on the ground (bare on the road, the room's platform and the crossroads green), the
   * falling snow, the blinking bulbs, the snowballs, gifts and lumps of snow, and the sign counting the days to Christmas.
   */
  private addChristmas(data: OutsideData): void {
    const xmas = this.xmas!;
    const circuit = data.floors.find((floor) => floor.id === 'circuit');
    const road = circuit && circuit.targets.length > 1 ? { line: circuit.targets, width: circuit.gap } : undefined;
    const lamp = data.lamppost?.position;
    this.bare = { road, platform: data.platform, spots: lamp ? [{ x: lamp.x, z: lamp.z, radius: CROSSROADS_GREEN }] : [] };
    // The rig's side names are mirrored: foot_L is the character's right foot.
    const right = this.model?.getObjectByName('foot_L');
    const left = this.model?.getObjectByName('foot_R');
    if (left && right) this.feet = { left, right };
    this.snowGround = new SnowGround(data.bounds, road);
    this.ground?.setSnow(this.snowGround.texture, this.snowGround.road, this.snowGround.min, this.snowGround.size);
    this.snowFall = new SnowFall(this.snowCount());
    this.snowPrints = new SnowPrints(data.groundY);
    this.snowPlay = new SnowPlay(xmas.library, data.groundY);
    this.lights = new ChristmasLights(bulbPositions(xmas));
    this.host.dataset.bulbs = String(this.lights.count);
    if (data.countdownBoard) {
      this.countdown = new CountdownBoard(data.countdownBoard);
      this.countdown.paint();
    }
    this.host.dataset.gifts = '0';
    this.host.dataset.snowmen = 'standing';
    this.setupBoard();
  }

  /** How many flakes fall for the current quality and motion setting. */
  private snowCount(): number {
    if (this.reducedMotion) return SNOWFALL.count.reduced;
    return SNOWFALL.count[this.quality];
  }

  /** Christmas: tie the Santa hat's meshes to its tail's chain (the spine Blender left on ChristmasHat_Cap). */
  private bindHatTail(hat: Object3D): void {
    const cap = hat.getObjectByName('ChristmasHat_Cap');
    const data = cap?.userData as { spine?: number[]; radii?: number[]; tail_free?: number; head?: number[]; cuff?: number[] } | undefined;
    if (!cap || !data?.spine || !data.radii || !data.head) return;
    const tail = new HatTail({ spine: data.spine, radii: data.radii, free: data.tail_free ?? 1, head: data.head, cuff: data.cuff });
    const bindings: TailBinding[] = [];
    // Only the red cloth: the white fur cuff stays on the head (its back is right by where the tail hangs).
    cap.traverse((object) => {
      if (!(object instanceof Mesh) || !/^SantaHat/.test((object.material as Material).name)) return;
      object.frustumCulled = false;
      bindings.push(tail.bind(object.geometry));
    });
    this.hatTail = { tail, hat, bindings };
  }

  /**
   * A foot came down: the print of the sneaker's sole in the snow under it (none on the road, in the room or on the
   * green). Without a side, the lower of the two feet (the one on the ground at a step of the walk or run).
   */
  private printStep(side?: 'left' | 'right'): void {
    if (!this.snowGround || !this.model || !this.controller || this.controller.airborne || !this.feet) return;
    const left = this.feet.left.getWorldPosition(new Vector3());
    const right = this.feet.right.getWorldPosition(new Vector3());
    const foot = side ?? (left.y <= right.y ? 'left' : 'right');
    const ankle = foot === 'left' ? left : right;
    const spot = printSpot({ x: ankle.x, z: ankle.z }, this.controller.yaw, foot === 'left');
    if (snowAt(spot, this.bare)) this.snowPrints?.add(spot.x, spot.z, spot.heading, foot === 'left');
  }

  /**
   * Christmas, every frame: the bulbs blink, the snow falls and fades from the prints, the sleigh's runners mark the
   * snow, snowballs burst, snowmen crumble, gifts are counted under the tree and the bobble swings.
   */
  private updateChristmas(delta: number): void {
    if (!this.xmas || !this.model) return;
    this.xmasClock += delta;
    // The day may turn over while the page is open: the sign checks the date now and then (it repaints only on a change).
    if (this.countdown && this.xmasClock - this.countdownAt > 30) {
      this.countdownAt = this.xmasClock;
      this.countdown.paint();
    }
    this.lights?.update(this.xmasClock, this.reducedMotion);
    const physics = this.physics;
    // A burst snowball is gone: its lumps fly (SnowPlay) and it leaves nothing on the ground.
    if (physics?.bursts.length) this.sound('snowSplat', 6, physics.bursts[physics.bursts.length - 1].position);
    if (physics && this.snowPlay) {
      this.snowPlay.update(delta, physics, this.reducedMotion);
      const bursts = String(this.snowPlay.bursts);
      if (this.host.dataset.snowballs !== bursts) this.host.dataset.snowballs = bursts;
    }
    // Snowmen: crumbled balls are hidden (and shown again after a reset).
    if (physics && this.pieces) {
      let crumbled = 0;
      for (const [index, piece] of this.pieceList.entries()) {
        if (piece.prop !== 'snowman') continue;
        const gone = physics.crumbled(index);
        if (gone) crumbled++;
        if (gone && !this.crumbledShown.has(index)) {
          this.crumbledShown.add(index);
          this.pieces.setHidden(index, true);
          this.sound('snowBreak', 0, piece.position);
        } else if (!gone && this.crumbledShown.has(index)) {
          this.crumbledShown.delete(index);
          this.pieces.setHidden(index, false);
        }
      }
      // Every snowman destroyed (all three balls crumbled, over the whole visit) unlocks the hoverboard.
      if (this.hunt && this.hunt.update((index) => physics.crumbled(index)).length) this.host.dataset.snowmenDown = `${this.hunt.count}/${this.hunt.total}`;
      const { loose } = physics.snowmen;
      const state = crumbled ? `crumbled:${crumbled}` : loose ? `broken:${loose}` : 'standing';
      if (this.host.dataset.snowmen !== state) this.host.dataset.snowmen = state;
      const gifts = String(physics.gifts.length);
      if (this.host.dataset.gifts !== gifts) this.host.dataset.gifts = gifts;
    }
    // The sleigh's runners leave two grooves in the snow while it slides on the ground.
    const chair = this.chairDrive;
    if (this.sleigh && chair && this.snowGround) {
      const moving = Math.hypot(chair.vx, chair.vz) > 0.2 && !chair.airborne;
      const now = [-0.5, 0.5].map((x) => this.sleigh!.localToWorld(new Vector3(x, 0, 0)));
      if (moving && this.runners) {
        for (const [i, point] of now.entries()) {
          const last = this.runners[i];
          const dx = point.x - last.x;
          const dz = point.z - last.z;
          const length = Math.hypot(dx, dz);
          if (length < 0.02 || length > 3) continue;
          const middle = { x: (point.x + last.x) / 2, z: (point.z + last.z) / 2 };
          if (snowAt(middle, this.bare)) this.snowGround.stamp('stroke', middle.x, middle.z, Math.atan2(dx, dz), 0.1, length + 0.06);
        }
      }
      this.runners = now;
    }
    if (this.snowGround && this.renderer) this.snowGround.update(this.renderer, delta, this.reducedMotion);
    this.snowPrints?.update(delta, this.reducedMotion);
    if (this.snowFall && this.renderer) this.snowFall.update(delta, this.focus, this.renderer.domElement.height, this.reducedMotion);
    // The Santa hat's red tail swings and rests on the head; the bobble hangs from its tip.
    const hatTail = this.hatTail;
    if (hatTail?.hat.parent) {
      const { tail, hat, bindings } = hatTail;
      hat.updateWorldMatrix(true, false);
      if (this.reducedMotion) tail.reset(hat.matrixWorld);
      else tail.step(delta, hat.matrixWorld);
      const at = tail.local(hat.matrixWorld);
      for (const binding of bindings) tail.deform(binding, at);
      if (this.pompom) {
        const end = at[at.length - 1];
        this.pompom.object.position.copy(end).addScaledVector(HatTail.tangent(at, at.length - 1), 0.01);
      }
    }
    const pompom = this.pompom;
    if (pompom?.object.parent) {
      const parent = pompom.object.parent;
      parent.updateWorldMatrix(true, false);
      const tip = pompom.object.getWorldPosition(new Vector3());
      if (!pompom.state || this.reducedMotion) pompom.state = pompomAt(tip);
      const hang = pompomStep(pompom.state, tip, delta);
      const local = new Vector3(hang.x, hang.y, hang.z).applyQuaternion(parent.getWorldQuaternion(new Quaternion()).invert());
      pompom.object.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), local.normalize());
    }
  }

  /**
   * Physics for the loose pieces and thrown laptops, loaded after the scene is up (cannon-es is its own
   * chunk); until then the pieces stand still and F only plays the throw.
   */
  private async loadPhysics(): Promise<void> {
    const data = this.outsideData;
    if (!data || this.physics) return;
    const { platform, groundY } = data;
    // The room platform (top at the room floor), the sign boards, and the room's furniture and walls: pieces bounce off them.
    const statics: StaticBox[] = [{
      center: { x: (platform.minX + platform.maxX) / 2, y: -0.17, z: (platform.minZ + platform.maxZ) / 2 },
      half: [(platform.maxX - platform.minX) / 2, 0.17, (platform.maxZ - platform.minZ) / 2],
      yaw: 0,
    }];
    // The floor keys are fixed: thrown laptops and rolling pieces bounce off their caps.
    for (const key of this.floorKeys) {
      const { position, half } = key.piece;
      statics.push({ center: { x: position.x, y: position.y, z: position.z }, half, yaw: key.area.yaw });
    }
    if (this.likeKey) {
      const { x, z } = LIKE_SPOT;
      statics.push({ center: { x, y: groundY + LIKE_KEY.height / 2, z }, half: [LIKE_KEY.size / 2, LIKE_KEY.height / 2, LIKE_KEY.size / 2], yaw: 0 });
    }
    for (const sign of data.signs) {
      if (!sign.board) continue;
      const height = sign.board.bottom + sign.board.height;
      statics.push({ center: { x: sign.position.x, y: sign.position.y + height / 2, z: sign.position.z }, half: [sign.board.width / 2 + 0.1, height / 2, 0.08], yaw: sign.yaw });
    }
    if (data.lamppost) {
      const { position, height } = data.lamppost;
      statics.push({ center: { x: position.x, y: position.y + height / 2, z: position.z }, half: [0.12, height / 2, 0.12], yaw: 0 });
    }
    // Trees, rocks, benches, the bust, the Colombian corner and the scoreboard.
    for (const item of data.decor) {
      if (!item.solid) continue;
      const [w, h, d] = item.solid;
      statics.push({ center: { x: item.position.x, y: item.position.y + h / 2, z: item.position.z }, half: [w / 2, h / 2, d / 2], yaw: item.yaw });
    }
    // The circuit's ramps: a sloped board each, rising along the ramp's local +Z.
    for (const ramp of data.ramps) {
      if (ramp.profile !== 'up') continue;
      const slope = Math.atan2(ramp.height, ramp.length);
      const length = Math.hypot(ramp.height, ramp.length);
      statics.push({ center: { x: ramp.position.x, y: ramp.position.y + ramp.height / 2 - 0.05, z: ramp.position.z }, half: [ramp.width / 2, 0.05, length / 2], yaw: ramp.yaw, pitch: -slope });
    }
    // The targets' posts; their discs are reported when a thrown laptop hits them.
    const discs: TargetDisc[] = [];
    for (const target of data.targets) {
      const { position, yaw, centre, radius } = target;
      statics.push({ center: { x: position.x, y: position.y + (centre - radius) / 2, z: position.z - 0.05 }, half: [0.05, (centre - radius) / 2, 0.05], yaw });
      discs.push({ center: { x: position.x + Math.sin(yaw) * 0.025, y: position.y + centre, z: position.z + Math.cos(yaw) * 0.025 }, radius, yaw });
    }
    this.room?.traverse((object) => {
      const extras = object.userData as { collider?: string; size?: number[] };
      if (extras.collider !== 'box' || extras.size?.length !== 3) return;
      // Blender sizes: X, Y (three.js Z) and Z (height); the anchor sits at the box centre.
      const [sx, sy, sz] = extras.size;
      const center = object.getWorldPosition(new Vector3());
      statics.push({ center: { x: center.x, y: center.y, z: center.z }, half: [sx / 2, sz / 2, sy / 2], yaw: 0 });
    });
    try {
      const loose = this.pieceList.length - this.floorKeys.length;
      const bags = this.bags.map(({ bag }) => ({ pivot: bag.pivot, centre: bag.centre, radius: bag.radius, length: bag.length, mass: bag.mass }));
      const physics = await PropPhysics.load(this.pieceList.slice(0, loose), statics, groundY, discs, bags);
      if (this.disposed) return;
      physics.onTargetHit = this.onTargetHit;
      physics.onImpact = (impact) => {
        const source = impact.source;
        const name: SoundName = source === 'laptop' ? 'laptop' : source === 'pumpkin' ? 'splat' : source === 'candy' ? 'candy' : source === 'chick' ? 'chirp'
          : source === 'bag' || source === 'baseball' ? 'rubber' : source === 'snowball' ? 'snowSplat' : source === 'gift' ? 'cardboard'
          : source === 'egg' ? 'plastic' : pieceSound(this.pieceList[source]);
        this.sound(name, impact.speed, impact.position);
      };
      // The easter egg (or its halves, broken on an earlier visit) take part from now on.
      if (this.easter) {
        if (this.eggHatched) {
          for (const kind of ['bottom', 'top'] as const) physics.addEggPart(kind, this.easter.restPose(kind));
        } else {
          physics.addEggPart('egg', this.easter.restPose('egg'));
        }
        physics.onEggKick = (point) => this.kickEgg(new Vector3(point.x, point.y, point.z));
      }
      // A fence breaking cracks like wood; a snowman coming apart thuds softly in the snow.
      physics.onBreak = (key) => this.sound(key.startsWith('snowman') ? 'snowBreak' : 'woodHeavy', 6);
      // The sleigh knocks things over along its whole length, not just round its seat.
      if (this.sleigh) physics.shapeChair([SLEIGH_BOX.across, 0.6, (SLEIGH_BOX.ahead + SLEIGH_BOX.behind) / 2], (SLEIGH_BOX.ahead - SLEIGH_BOX.behind) / 2);
      this.physics = physics;
      this.host.dataset.physics = 'ready';
    } catch {
      // Without the physics chunk the pieces simply stay where they stand.
    }
  }

  /** The easter egg behind the room, read from easter.glb: whole, or its halves when it was broken on an earlier visit. */
  private addEaster(scene: Object3D): void {
    const parts = takeEaster(scene);
    if (!parts) return;
    this.eggHatched = readEggHatched(boardStorage());
    this.easter = new EasterEggView(parts, { renderer: this.renderer, shadows: this.shadows, shadowStart: this.eggShadow, hatched: this.eggHatched });
    this.host.dataset.easter = eggState(0, this.eggHatched);
    this.setupSilverBoard(parts.board);
  }

  /** A kick reached the egg: it cracks more, and the last kick breaks it. */
  private kickEgg(point: Vector3): void {
    if (!this.easter || this.eggHatched) return;
    this.eggKickRoll = EGG.kickRoll;
    this.crackEgg(point, crackStage(this.eggKicks) + 1, 0.45);
  }

  /** The egg is worn to `kicks`: it cracks from `point` when that reaches a new stage, and breaks at the last one. */
  private crackEgg(point: Vector3, kicks: number, loud: number): void {
    if (!this.easter || this.eggHatched) return;
    const before = crackStage(this.eggKicks);
    this.eggKicks = kicks;
    this.host.dataset.eggWear = this.eggKicks.toFixed(2);
    const stage = crackStage(kicks);
    if (stage <= before) return;
    this.sound('crack', Math.min(1, loud + stage * 0.12), point);
    if (stage < EGG.kicks) {
      this.easter.crack(point, stage, this.view.getWorldDirection(new Vector3()).negate());
      this.host.dataset.easter = eggState(stage, false);
      return;
    }
    this.hatchEgg();
  }

  /**
   * Moving the egg wears it slowly (rollWear): when that reaches a new stage it cracks on the side it was going
   * towards, more quietly than a kick.
   */
  private wearEgg(delta: number): void {
    const physics = this.physics;
    const egg = this.eggHatched ? undefined : physics?.eggParts.find((part) => part.kind === 'egg');
    if (!physics || !egg || !this.easter) return;
    const base = physics.eggPose(egg).position;
    const last = this.eggLast;
    this.eggLast = { x: base.x, z: base.z };
    this.eggKickRoll = Math.max(0, this.eggKickRoll - delta);
    if (!last || this.eggKickRoll > 0) return;
    const dx = base.x - last.x;
    const dz = base.z - last.z;
    const wear = rollWear(dx, dz, delta);
    if (!wear) return;
    const length = Math.hypot(dx, dz);
    const point = this.easter.middle().add(new Vector3(dx / length, 0, dz / length).multiplyScalar(this.easter.radius));
    this.crackEgg(point, this.eggKicks + wear, 0.25);
  }

  /** The egg breaks: its halves fly apart, the silver hoverboard comes out, and it stays broken from now on. */
  private hatchEgg(): void {
    const easter = this.easter;
    if (!easter || this.eggHatched) return;
    this.eggHatched = true;
    saveEggHatched(boardStorage());
    const pose = easter.eggPose();
    const physics = this.physics;
    if (physics) {
      const egg = physics.eggParts.find((part) => part.kind === 'egg');
      if (egg) physics.removeEggPart(egg);
      const away = this.model ? new Vector3(pose.position.x - this.model.position.x, 0, pose.position.z - this.model.position.z).normalize() : new Vector3(1, 0, 0);
      const side = new Vector3(-away.z, 0, away.x);
      const both = { position: { x: pose.position.x, y: pose.position.y, z: pose.position.z }, quaternion: { x: pose.quaternion.x, y: pose.quaternion.y, z: pose.quaternion.z, w: pose.quaternion.w } };
      physics.addEggPart('bottom', both, { x: away.x * 0.8, y: 1.2, z: away.z * 0.8 }, { x: side.x * 2, y: 0, z: side.z * 2 }, easter.restPose('bottom'));
      physics.addEggPart('top', both, { x: away.x * 1.6 + side.x * 1.4, y: 4.2, z: away.z * 1.6 + side.z * 1.4 }, { x: side.x * 7, y: 3, z: side.z * 7 }, easter.restPose('top'));
    }
    easter.hatch(this.reducedMotion);
    this.sound('pop', 1, pose.position);
    this.sound('splat', 0.7, pose.position);
    this.sound('chime', 1, pose.position);
    this.host.dataset.easter = 'hatched';
    this.unlockBoard('silver');
    this.events.easter?.();
  }

  /** Development: break the egg at once, as if kicked five times. */
  hatchEggNow(): void {
    if (!this.easter || this.eggHatched) return;
    this.eggKicks = EGG.kicks - 1;
    this.kickEgg(this.easter.middle());
  }

  private addLaptop(laptop: Group): void {
    this.laptopOpen = Number(laptop.getObjectByName('Laptop')?.userData.hinge_open_radians ?? 1.85);
    laptop.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.castShadow = object.receiveShadow = true;
      const material = object.material as MeshStandardMaterial;
      if (object.name === 'Display' && material.map) {
        // The screen scrolls its code while typing; emission uses the same image.
        this.laptopScreen = material.map;
        this.laptopScreen.wrapT = RepeatWrapping;
        if (material.emissiveMap) material.emissiveMap = this.laptopScreen;
        this.laptopScreen.needsUpdate = true;
      }
    });
    // The lap copy shares geometry, materials and the scrolling screen texture with the desk one.
    const lap = laptop.clone(true);
    for (const copy of [laptop, lap]) {
      this.laptopHinges.set(copy, copy.getObjectByName('LaptopHinge'));
      this.scene.add(copy);
    }
    this.deskLaptop = laptop;
    this.lapLaptop = lap;
    for (const [place, copy] of [['desk', laptop], ['lap', lap]] as const) {
      const spot = this.roomData?.laptopSpots.get(place);
      if (spot) {
        copy.position.copy(spot.position);
        copy.quaternion.copy(spot.quaternion);
      }
    }
    this.syncLaptop(0);
  }

  /** The desk laptop opens while used at the chair; the lap one appears, opens, closes and disappears on the bed. */
  private syncLaptop(delta: number): void {
    if (!this.deskLaptop || !this.lapLaptop || !this.interaction) return;
    const { laptop: place, lid, shown } = this.interaction;
    const hinge = (copy: Group, amount: number) => {
      const node = this.laptopHinges.get(copy);
      if (node) node.rotation.x = this.laptopOpen * amount;
    };
    hinge(this.deskLaptop, place === 'desk' ? lid : 0);
    hinge(this.lapLaptop, place === 'lap' ? lid : 0);
    const size = place === 'lap' ? shown * shown * (3 - 2 * shown) : 0;
    this.lapLaptop.visible = size > 0.001;
    this.lapLaptop.scale.setScalar(Math.max(size, 0.001));
    const typing = this.interaction.phase === 'seated' && this.interaction.state.stage === 'typing';
    if (this.laptopScreen && typing && !this.reducedMotion) this.laptopScreen.offset.y = (this.laptopScreen.offset.y - delta * 0.035) % 1;
    const state = place === 'none' ? 'closed' : lid >= 0.999 ? 'open' : lid <= 0.001 ? 'closed' : 'moving';
    if (this.host.dataset.laptop !== place) this.host.dataset.laptop = place;
    if (this.host.dataset.lid !== state) this.host.dataset.lid = state;
  }

  private readonly onPress = (action: PressAction): void => {
    if (action === 'konami') {
      void this.rainChicks();
      return;
    }
    if (action === 'dog') {
      if (this.ready) this.toggleDogStay();
      return;
    }
    if (action === 'open') {
      if (this.ready) this.openSign(this.sign);
      return;
    }
    if (action === 'reset') {
      if (this.ready) this.resetPosition();
      return;
    }
    if (action === 'board') {
      if (this.ready) this.toggleBoard();
      return;
    }
    if (this.onBoard) {
      // On the hoverboard Space hops it; nothing else (seats, the laptop, throws, blows) until getting off.
      if (action === 'jump' && this.boardPhase === 'riding' && this.boardState && boardJump(this.boardState, this.boardSpec)) this.sound('whoosh');
      return;
    }
    if (action === 'jump' && this.riding) {
      // On the office chair Space is the nitro, held as long as the key is down.
      this.nitroHeld = true;
      return;
    }
    const interaction = this.interaction;
    if (!interaction || !this.controller || !this.ready || this.controller.jumping || this.throwing || this.strike) return;
    if (action === 'punch' || action === 'kick') {
      // Like the throw: only from free keyboard movement, in place; movement keys wait until it ends.
      const clip = STRIKES[action].clip;
      if (interaction.phase !== 'free' || !this.isLocomotion(this.activeClip) || !this.actions.has(clip)) return;
      this.strike = { kind: action, held: true, charge: 0, power: 0, launched: false, hit: false };
      this.controller.speed = 0;
      this.driving = true;
      if (!this.playing) this.setPlaying(true);
      this.selectClip(clip, false);
      this.host.dataset.locomotion = action;
      this.host.dataset.strike = 'charging';
      return;
    }
    if (action === 'throw') {
      // Like the jump: only from free keyboard movement, never from a seat or a clip picked by hand. While F is down
      // the throwing arm draws back with the charge; on release the laptop flies further the longer it charged.
      if (interaction.phase !== 'free' || !this.isLocomotion(this.activeClip) || !this.actions.has(THROW_CLIP)) return;
      this.throwing = true;
      this.strike = { kind: 'throw', held: true, charge: 0, power: 0, launched: false, hit: false };
      this.host.dataset.strike = 'charging';
      this.controller.speed = 0;
      this.driving = true;
      if (!this.playing) this.setPlaying(true);
      this.selectClip(THROW_CLIP, false);
      this.host.dataset.locomotion = 'throw';
      this.holdLaptop();
      return;
    }
    if (action === 'jump') {
      // Only from free keyboard movement, never from a seat or a clip picked by hand.
      if (interaction.phase !== 'free' || !this.isLocomotion(this.activeClip) || !this.actions.has('jump')) return;
      this.controller.jump();
      this.sound('cloth');
      this.driving = true;
      if (!this.playing) this.setPlaying(true);
      this.selectClip(this.gaitClip('jump'), false);
      // A jump while walking or running starts just before take-off instead of crouching from a standstill.
      const start = this.controller.jumpStart;
      if (start > 0) {
        this.actions.get(this.activeClip)!.time = start;
        this.mixer?.update(0);
      }
      this.host.dataset.locomotion = 'jump';
      return;
    }
    if (!this.hasSeatClips()) return;
    if (interaction.phase === 'free' && !this.isLocomotion(this.activeClip)) return; // a seat clip picked by hand
    const accepted = action === 'interact'
      ? interaction.interact(this.controller.position, this.controller.yaw)
      : interaction.laptopPress();
    if (accepted && interaction.phase === 'approaching') {
      this.driving = false;
      this.controller.speed = 0;
      if (!this.playing) this.setPlaying(true);
    }
    this.notice = accepted ? { text: '', until: 0 } : { text: interaction.message, until: performance.now() + 2500 };
  };

  /** J, K or F let go: the held wind-up turns into the blow or the throw, stronger the longer it charged. */
  private readonly onRelease = (action: HoldAction): void => {
    if (action === 'jump') {
      this.nitroHeld = false;
      return;
    }
    const strike = this.strike;
    if (!strike || strike.kind !== action || !strike.held) return;
    strike.held = false;
    strike.power = strikePower(strike.charge);
    this.host.dataset.strike = 'striking';
    this.host.dataset.strikePower = strike.power.toFixed(2);
  };

  /**
   * While the key is down the fist or leg draws back with the charge; once let go (and ready) the blow continues
   * from the matching pose in the swing, and at the hit time it knocks away what is in front of the fist or foot.
   */
  private updateStrike(delta: number): void {
    const strike = this.strike;
    if (!strike || !this.model || !this.controller) return;
    const spec = STRIKES[strike.kind];
    const action = this.actions.get(spec.clip);
    if (!action) return;
    if (strike.held) {
      if (action.time >= spec.ready) {
        strike.charge += delta * this.speed;
        action.time = strikeCharge(spec, strike.charge);
        action.setEffectiveTimeScale(0);
      }
      return;
    }
    if (!strike.launched) {
      // A tap before the stance is ready lets the clip get there first.
      if (action.time < spec.ready) return;
      strike.launched = true;
      this.sound('whoosh', strike.power);
      action.time = strikeLaunch(spec, strike.charge);
      const snap = (strike.power - STRIKE_MIN_POWER) / (1 - STRIKE_MIN_POWER);
      action.setEffectiveTimeScale(1 + STRIKE_SNAP * snap);
      return;
    }
    if (strike.hit || action.time < spec.hit) return;
    strike.hit = true;
    // The throw's `hit` is the laptop leaving the hand (updateThrow).
    if (!this.physics || strike.kind === 'throw') return;
    this.model.updateMatrixWorld(true);
    const bone = this.model.getObjectByName(spec.bone);
    if (!bone) return;
    const yaw = this.controller.yaw;
    const forward = { x: Math.sin(yaw), z: Math.cos(yaw) };
    const point = bone.getWorldPosition(new Vector3()).add(new Vector3(forward.x * spec.reach, 0, forward.z * spec.reach));
    let hits = this.physics.strike(this.controller.position, point, forward, strike.power, strike.kind === 'kick');
    const ground = this.outsideData?.groundY ?? 0;
    if (!this.riding && this.chairDrive && strikeChair(this.chairDrive, { x: point.x, y: point.y - ground, z: point.z }, forward, strike.power)) hits++;
    this.host.dataset.strikeHits = String(hits);
    if (hits) this.sound('punch', strike.power);
    // Christmas: a kick sprays the snow at the foot.
    if (this.snowPlay && strike.kind === 'kick' && !this.reducedMotion && point.y - ground < 0.6 && snowAt(point, this.bare)) {
      this.snowPlay.puff({ x: point.x, y: ground + 0.05, z: point.z }, 7, 0.055, { x: forward.x * 3, y: 0, z: forward.z * 3 }, 1.5);
    }
  }

  private cancelStrike(): void {
    this.strike = undefined;
    if (this.host.dataset.strike) this.host.dataset.strike = 'none';
  }

  /** The strike clip ended: back to idle, and the keys move the character again. */
  private endStrike(): void {
    this.cancelStrike();
    this.driving = false;
    if (this.actions.has('idle')) this.selectClip('idle');
    this.host.dataset.locomotion = 'idle';
  }

  /** The charge bar over the head while a strike key is held. */
  private updateChargeMeter(): void {
    if (!this.chargeMeter || !this.model) return;
    if (!this.strike?.held) {
      this.chargeMeter.update(false);
      return;
    }
    const point = this.model.position.clone().setY(this.model.position.y + BUBBLE_HEIGHT).project(this.view);
    this.chargeMeter.update(true, this.strike.charge / STRIKE_CHARGE, (point.x + 1) / 2 * this.host.clientWidth, (1 - point.y) / 2 * this.host.clientHeight);
  }

  private hasSeatClips(): boolean {
    return this.actions.has('sit_down_chair') && this.actions.has('sit_down_bed');
  }

  private noticeText(): string {
    return performance.now() < this.notice.until ? this.notice.text : '';
  }

  /** Phase 5: the interaction walks the character to a seat and runs the seat/laptop clips. */
  private driveInteraction(delta: number): void {
    this.nearSeat = false;
    const interaction = this.interaction!;
    interaction.update(delta);
    const request = interaction.clip();
    // The scripted walk to and from a seat uses the keyboard's walk clip and pace.
    const walking = request?.name === 'walk';
    const name = walking ? this.gaitClip('walk') : request?.name;
    if (request && name && name !== this.activeClip && this.actions.has(name)) this.selectClip(name, request.loop);
    if (walking && this.fadeRemaining <= 0) this.actions.get(this.activeClip)?.setEffectiveTimeScale(WALK_SPEED / this.controller!.walkClipSpeed);
    if (interaction.phase === 'free') {
      // Back on the approach point: hand control back to the keyboard there.
      this.controller!.position = { ...interaction.position };
      this.controller!.yaw = interaction.yaw;
      this.controller!.speed = 0;
      this.driving = false;
      if (this.activeClip !== 'idle') this.selectClip('idle');
      this.applyController();
      this.host.dataset.locomotion = 'idle';
    } else if (interaction.phase === 'seated') {
      this.placeForClip(this.activeClip);
    } else if (this.model) {
      this.model.position.set(interaction.position.x, this.elevation, interaction.position.z);
      this.model.quaternion.setFromAxisAngle(new Vector3(0, 1, 0), interaction.yaw);
    }
    this.host.dataset.interaction = interaction.phase === 'seated' ? interaction.state.stage : interaction.phase;
    this.setMovement('interacting', this.noticeText() || interaction.prompt(interaction.position));
  }

  private applyController(): void {
    if (!this.model || !this.controller) return;
    this.model.position.set(this.controller.position.x, this.elevation, this.controller.position.z);
    this.model.quaternion.setFromAxisAngle(new Vector3(0, 1, 0), this.controller.yaw);
    const position = `${this.controller.position.x.toFixed(2)},${this.controller.position.z.toFixed(2)}`;
    if (this.host.dataset.position !== position) this.host.dataset.position = position;
  }

  private setMovement(state: MovementState | null, text = ''): void {
    if (state === this.movementState && text === this.movementText) return;
    this.movementState = state;
    this.movementText = text;
    this.host.dataset.movement = state ?? 'none';
    this.events.movement?.(state, text || undefined);
  }

  /** The throw clip ended: back to idle, and the keys move the character again. */
  private endThrow(): void {
    this.throwing = false;
    this.cancelStrike();
    this.driving = false;
    this.dropHeldLaptop();
    if (this.actions.has('idle')) this.selectClip('idle');
    this.host.dataset.locomotion = 'idle';
  }

  /** A closed copy of the room laptop (it shares geometry and materials) for the throw. */
  private laptopCopy(): Group | undefined {
    if (!this.deskLaptop) return undefined;
    const copy = this.deskLaptop.clone(true);
    const hinge = copy.getObjectByName('LaptopHinge');
    if (hinge) hinge.rotation.x = 0;
    copy.position.set(0, 0, 0);
    copy.quaternion.identity();
    copy.scale.setScalar(1);
    copy.visible = true;
    return copy;
  }

  /** F: nothing shows in the hand during the wind-up; the laptop appears at THROW_RELEASE, leaving it (updateThrow). */
  private holdLaptop(): void {
    this.pendingThrow = !!this.physics && !!this.model?.getObjectByName(THROW_HAND);
  }

  private dropHeldLaptop(): void {
    this.pendingThrow = false;
  }

  /** Base centre and orientation of the laptop in the hand: closed, level, facing where the character faces. */
  private heldPose(): { position: Vector3; quaternion: Quaternion } | undefined {
    const hand = this.model?.getObjectByName(THROW_HAND);
    if (!hand || !this.controller) return undefined;
    const position = hand.getWorldPosition(new Vector3());
    // Held by its back edge, the keys facing up.
    const quaternion = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), this.controller.yaw);
    position.add(new Vector3(0, 0.02, -LAPTOP.depth / 2 + 0.04).applyQuaternion(quaternion));
    return { position, quaternion };
  }

  /** At the release time (after the charge was let go) the laptop appears at the hand and goes straight to the physics. */
  private updateThrow(): void {
    const action = this.actions.get(THROW_CLIP);
    if (!this.throwing || !this.pendingThrow || !action || !this.model || this.strike?.held || !this.strike?.launched) return;
    if (action.time < THROW_RELEASE) return;
    this.model.updateMatrixWorld(true);
    const pose = this.heldPose();
    if (!pose) return;
    this.pendingThrow = false;
    this.throwLaptop(pose, this.strike.power);
  }

  /** Put a laptop copy (origin at the foot of its base) so its base centre is at `center`. */
  private placeLaptop(copy: Group, center: Vector3, quaternion: Quaternion): void {
    copy.quaternion.copy(quaternion);
    copy.position.copy(center).sub(new Vector3(0, LAPTOP.base / 2, 0).applyQuaternion(quaternion));
  }

  private throwLaptop(pose: { position: Vector3; quaternion: Quaternion }, power: number): void {
    if (!this.physics || !this.controller) return;
    const yaw = this.controller.yaw;
    const forward = throwDirection(this.controller.position, yaw, pose.position);
    const speed = throwSpeed(power);
    const jitter = () => (Math.random() - 0.5) * 2;
    if (this.dog && this.dogWanted) {
      // With Canela a baseball leaves the hand instead, and she runs after it at once.
      const ball = this.physics.throwBaseball(pose.position, { x: forward.x * speed.forward, y: speed.up, z: forward.z * speed.forward },
        { x: jitter() * 8, y: jitter() * 4, z: jitter() * 8 });
      if (this.targetLane && this.targetGame.throwFrom(this.controller.position, this.targetLane)) {
        this.countedThrows.add(ball);
        this.reportTargets();
      }
      this.chaseBall(ball);
      return;
    }
    if (this.snowPlay) {
      // Christmas: a snowball leaves the hand instead, from the same place and as fast; it bursts where it lands.
      const ball = this.physics.throwSnowball(pose.position, { x: forward.x * speed.forward, y: speed.up, z: forward.z * speed.forward },
        { x: jitter() * 3, y: jitter() * 2, z: jitter() * 3 });
      if (this.targetLane && this.targetGame.throwFrom(this.controller.position, this.targetLane)) {
        this.countedThrows.add(ball);
        this.reportTargets();
      }
      return;
    }
    if (this.candyBurst) {
      // Halloween: a pumpkin leaves the hand instead, from the same place and as fast; it bursts where it lands.
      const pumpkin = this.physics.throwPumpkin(pose.position, { x: forward.x * speed.forward, y: speed.up, z: forward.z * speed.forward },
        { x: jitter() * 3, y: jitter() * 2, z: jitter() * 3 });
      if (this.targetLane && this.targetGame.throwFrom(this.controller.position, this.targetLane)) {
        this.countedThrows.add(pumpkin);
        this.reportTargets();
      }
      return;
    }
    const laptop = this.physics.throwLaptop(
      { position: pose.position, quaternion: pose.quaternion },
      { x: forward.x * speed.forward, y: speed.up, z: forward.z * speed.forward },
      { x: jitter() * 0.6, y: jitter() * 1.5, z: jitter() * 0.6 },
      4 + Math.random() * 4,
    );
    // A throw from behind the targets' line counts for the round (the first one after a full round starts a new one).
    if (this.targetLane && this.targetGame.throwFrom(this.controller.position, this.targetLane)) {
      this.countedThrows.add(laptop);
      this.reportTargets();
    }
    const base = this.laptopCopy();
    const lid = base?.getObjectByName('LaptopHinge');
    if (!base || !lid) return;
    // The lid follows its own body: it leaves the copy and goes straight into the scene.
    this.scene.add(base, lid);
    this.thrown.push({ laptop, base, lid, shrink: 0 });
    this.syncThrown(0);
  }

  /** Canela is here (or on her way in). */
  get dogHere(): boolean {
    return this.dogWanted;
  }

  /** Bring Canela: she jumps in beside the character, with a puff of dust, as soon as they stand free (after the laptop). */
  inviteDog(): void {
    if (this.dogWanted && this.dog) return;
    this.dogWanted = true;
    this.dogPending = true;
  }

  /** Send Canela home: she vanishes in a puff of dust. */
  dismissDog(): void {
    if (!this.dogWanted) return;
    this.dogWanted = false;
    this.dogPending = false;
    if (this.dog && this.outsideData) this.dust.burst(new Vector3(this.dog.x, groundAt(this.dog, this.outsideData), this.dog.z));
    this.dog = undefined;
    this.dogBall = undefined;
    this.baseballs.letGo();
    if (this.dogView) {
      this.dogView.root.removeFromParent();
      this.dogView.hideShadow();
    }
    this.host.dataset.dog = 'none';
    this.events.dog?.(false);
  }

  /** G: Canela sits and stays where she is, or gets up and follows again. */
  private toggleDogStay(): void {
    if (!this.dog) return;
    toggleStay(this.dog);
    this.host.dataset.dogStay = String(this.dog.stay);
    if (!this.dog.stay) this.sound('bark', 1, new Vector3(this.dog.x, this.elevation, this.dog.z));
  }

  /** Where Canela rests while the character sits: up on the bed beside them (on the side away from the pillows), or
   * on the floor beside any other seat that stays put. None while they stand or ride. */
  private dogRest(): DogRest | undefined {
    const interaction = this.interaction;
    const spot = interaction?.seat;
    if (!interaction || !spot || interaction.phase !== 'seated' || spot.seat === 'office') return undefined;
    // In the seat's frame: ahead (sin, cos) the way the character faces, their left (cos, -sin).
    const sin = Math.sin(spot.yaw);
    const cos = Math.cos(spot.yaw);
    const place = (left: number, ahead: number) => ({ x: spot.stand.x + cos * left + sin * ahead, z: spot.stand.z - sin * left + cos * ahead });
    if (spot.seat === 'bed') {
      return { at: place(BED_REST.left, -BED_REST.back), height: BED_REST.height, yaw: spot.yaw, from: place(BED_REST.left, BED_REST.from) };
    }
    const want = place(FLOOR_REST.left, FLOOR_REST.ahead);
    // Slid out from the seat's nearest way in (the desk chair has one each side), so the seat itself is not in the way.
    const from = [...spot.approaches].sort((a, b) => Math.hypot(a.x - want.x, a.z - want.z) - Math.hypot(b.x - want.x, b.z - want.z))[0] ?? spot.stand;
    const at = sweep(from, { x: want.x - from.x, z: want.z - from.z }, DOG.radius, this.dogBoxes, this.dogFloor);
    return { at, height: 0, yaw: spot.yaw, from: at };
  }

  /** The character's place and facing, for Canela to keep to. */
  private dogCharacter(): { x: number; z: number; yaw: number } | undefined {
    if (!this.model) return undefined;
    return { x: this.model.position.x, z: this.model.position.z, yaw: this.facing() };
  }

  /** Canela beside the character: where she can stand there, out of walls and furniture. */
  private dogSpot(): { x: number; z: number } | undefined {
    const character = this.dogCharacter();
    if (!character) return undefined;
    const spot = followSpot(character);
    return sweep(character, { x: spot.x - character.x, z: spot.z - character.z }, DOG.radius, this.dogBoxes, this.dogFloor);
  }

  /** Put Canela beside the character (or at `rest`, her place while they sit), jumping in with a puff of dust
   * (`appear`) or quietly sitting there. */
  private bringDog(appear: boolean, rest?: DogRest): void {
    const character = this.dogCharacter();
    const spot = rest?.at ?? this.dogSpot();
    if (!character || !spot || !this.outsideData) return;
    const yaw = rest?.yaw ?? character.yaw;
    if (!this.dog) this.dog = dogAt(spot, yaw, appear ? 'appearing' : 'following');
    placeDog(this.dog, spot, yaw, appear, rest);
    this.baseballs.letGo();
    this.dogBall = undefined;
    const y = groundAt(spot, this.outsideData) + this.dog.lift;
    this.dogView?.place(this.dog, y);
    if (this.dogView && !this.dogView.root.parent) this.scene.add(this.dogView.root);
    if (appear) {
      this.dust.burst(new Vector3(spot.x, y, spot.z));
      this.sound('whoosh', 1, new Vector3(spot.x, y, spot.z));
    }
  }

  /** The baseball just thrown: Canela runs after it. */
  private chaseBall(ball: ThrownPumpkin): void {
    if (!this.dog) return;
    fetchBall(this.dog);
    if (this.dog.mode === 'fetching' || this.dog.hop?.then === 'fetching') this.dogBall = ball;
  }

  private async loadDog(): Promise<void> {
    if (this.dogLoading || this.dogView) return;
    this.dogLoading = true;
    try {
      const gltf = await loadModelFile(DOG_FILE, this.abort.signal);
      if (this.disposed || !this.shadows) return;
      this.assetRoots.push(gltf.scene);
      this.dogView = new DogView(gltf.scene, gltf.animations, this.shadows, this.dogShadow);
    } catch {
      this.dogWanted = false;
    } finally {
      this.dogLoading = false;
    }
  }

  /** Canela: comes in when wanted, follows, fetches and brings back the baseball; her body follows what she does. */
  private updateDog(delta: number): void {
    this.dust.update(delta);
    this.baseballs.update(delta, this.reducedMotion);
    const physics = this.physics;
    if (physics) this.baseballs.sync(physics.baseballs, physics.retiredBalls);
    const balls = String(physics?.baseballs.length ?? 0);
    if (this.host.dataset.baseballs !== balls) this.host.dataset.baseballs = balls;
    if (!this.dogWanted || !this.outsideData) return;
    if (!this.dogView) {
      void this.loadDog();
      return;
    }
    const character = this.dogCharacter();
    if (!character) return;
    if (!this.dog) {
      // Coming in after the laptop: straight to her place by the seat (up on the bed) while the character still sits,
      // or beside them once they stand free again (not while they walk on or off a seat). There from the start: quietly.
      const rest = this.dogRest();
      if (this.dogPending && this.interaction && this.interaction.phase !== 'free' && !rest) return;
      this.bringDog(this.dogPending, rest);
      this.dogPending = false;
      this.host.dataset.dogStay = 'false';
      this.events.dog?.(true);
      if (!this.dog) return;
    }
    const dog = this.dog;
    // A ball still rolling about (thrown while she was busy) is the next one she goes after.
    if (physics && !this.dogBall && !dog.carrying && (dog.mode === 'following' || dog.mode === 'staying') && physics.baseballs.length) {
      this.chaseBall(physics.baseballs[physics.baseballs.length - 1]);
    }
    let ball: DogBall | null = null;
    if (this.dogBall && physics?.baseballs.includes(this.dogBall)) {
      const { position: p, velocity: v } = this.dogBall.body;
      ball = { x: p.x, y: p.y - BASEBALL.radius - groundAt({ x: p.x, z: p.z }, this.outsideData), z: p.z, speed: v.length() };
    } else if (this.dogBall) {
      this.dogBall = undefined;
    }
    const events = dogStep(dog, { character, ball, delta, rest: this.dogRest(), spot: this.dogSpot() }, (from, step) => sweep(from, step, DOG.radius, this.dogBoxes, this.dogFloor));
    // Bending down to it, her nose stops the last of its roll.
    if (dog.mode === 'picking' && this.dogBall) {
      this.dogBall.body.velocity.scale(Math.exp(-12 * delta), this.dogBall.body.velocity);
      this.dogBall.body.angularVelocity.scale(Math.exp(-12 * delta), this.dogBall.body.angularVelocity);
    }
    const y = groundAt(dog, this.outsideData) + dog.lift;
    const at = new Vector3(dog.x, y, dog.z);
    for (const event of events) {
      if (event === 'grab' && this.dogBall && physics && this.dogView.mouth) {
        physics.takeBaseball(this.dogBall);
        this.baseballs.grab(this.dogBall, this.dogView.mouth);
        this.dogBall = undefined;
      } else if (event === 'drop') {
        // Halfway through the bend, as her mouth reaches the ground (the clip itself started when she began dropping).
        this.baseballs.drop(y);
      } else if (event === 'lost') {
        this.baseballs.letGo();
        this.dogBall = undefined;
      } else if (event === 'teleport') {
        this.dogView.place(dog, y);
        this.dust.burst(at);
      } else if (event === 'landed') {
        this.sound('bark', 1, at);
      }
    }
    // The pickup clip plays again to put the ball down.
    if (dog.mode === 'dropping' && dog.timer < delta * 1.5) this.dogView.replay();
    this.dogView.update(delta, dog, y, this.reducedMotion);
    const state = dog.mode === 'following' || dog.mode === 'staying' ? (dog.sitting ? 'sitting' : dog.speed > 0.05 ? 'following' : 'standing') : dog.mode;
    if (this.host.dataset.dog !== state) this.host.dataset.dog = state;
    const position = `${dog.x.toFixed(1)},${dog.z.toFixed(1)}`;
    if (this.host.dataset.dogPosition !== position) this.host.dataset.dogPosition = position;
    const carrying = dog.carrying ? 'carrying' : this.dogBall ? 'chasing' : 'none';
    if (this.host.dataset.dogBall !== carrying) this.host.dataset.dogBall = carrying;
  }

  /** ↑ ↑ ↓ ↓ ← → ← → B A: chicks in sunglasses rain round the character (outside, once the physics is ready). */
  private async rainChicks(): Promise<void> {
    if (!this.ready || !this.physics || !this.model || !this.outsideData || this.chickLoading) return;
    this.sound('konami');
    if (!this.chickRain) {
      this.chickLoading = true;
      try {
        const gltf = await loadChick(this.abort.signal);
        if (this.disposed) return;
        this.assetRoots.push(gltf.scene);
        this.chickRain = new ChickRain(gltf.scene, this.shadows, this.chairShadow + 1, this.outsideData.groundY);
        this.scene.add(this.chickRain.root);
      } catch {
        return;
      } finally {
        this.chickLoading = false;
      }
    }
    this.chickRain.start({ x: this.model.position.x, z: this.model.position.z });
    this.host.dataset.konami = String(Number(this.host.dataset.konami ?? 0) + 1);
  }

  /** Thrown laptops follow their bodies; ones the physics retired shrink away, then leave the scene. */
  private syncThrown(delta: number): void {
    const physics = this.physics;
    if (!physics) return;
    for (const laptop of physics.retired.splice(0)) {
      const entry = this.thrown.find((item) => item.laptop === laptop);
      if (entry) entry.shrink = this.reducedMotion ? SHRINK_TIME : Math.max(entry.shrink, 1e-6);
    }
    const shadowStart = this.staticShadows + this.pieceList.length;
    const center = new Vector3();
    const quaternion = new Quaternion();
    this.thrown = this.thrown.filter((entry) => {
      if (entry.shrink >= SHRINK_TIME) {
        entry.base.removeFromParent();
        entry.lid.removeFromParent();
        return false;
      }
      return true;
    });
    for (const [index, entry] of this.thrown.entries()) {
      const { base, lid } = entry.laptop;
      if (entry.shrink > 0) entry.shrink = Math.min(SHRINK_TIME, entry.shrink + delta);
      const size = entry.shrink > 0 ? Math.max(0.001, 1 - entry.shrink / SHRINK_TIME) : 1;
      center.set(base.position.x, base.position.y, base.position.z);
      quaternion.set(base.quaternion.x, base.quaternion.y, base.quaternion.z, base.quaternion.w);
      this.placeLaptop(entry.base, center, quaternion);
      // The hinge node sits on the lid's back edge, turned like the lid (rotation 0 is closed on the keys).
      const hinge = new Vector3(0, -LAPTOP.lid / 2 - 0.001, LAPTOP.depth / 2 - 0.005);
      quaternion.set(lid.quaternion.x, lid.quaternion.y, lid.quaternion.z, lid.quaternion.w);
      entry.lid.position.set(lid.position.x, lid.position.y, lid.position.z).add(hinge.applyQuaternion(quaternion));
      entry.lid.quaternion.copy(quaternion);
      entry.base.scale.setScalar(size);
      entry.lid.scale.setScalar(size);
      if (this.shadows && index < THROWN_SHADOWS) {
        const lift = Math.max(0, base.position.y - (this.outsideData?.groundY ?? 0));
        const yaw = Math.atan2(2 * (quaternion.w * quaternion.y + quaternion.x * quaternion.z), 1 - 2 * (quaternion.y ** 2 + quaternion.z ** 2));
        this.shadows.set(shadowStart + index, base.position.x, base.position.z, yaw, LAPTOP.width * size + 0.15, LAPTOP.depth * size + 0.15,
          0.45 * Math.max(0, 1 - lift / 2) ** 2 * size);
      }
    }
    if (this.shadows) for (let index = this.thrown.length; index < THROWN_SHADOWS; index++) this.shadows.hide(shadowStart + index);
    const count = String(physics.laptops.length);
    if (this.host.dataset.thrown !== count) this.host.dataset.thrown = count;
    const last = physics.laptops.at(-1);
    const lid = last ? physics.lidAngle(last).toFixed(2) : 'none';
    if (this.host.dataset.thrownLid !== lid) this.host.dataset.thrownLid = lid;
  }

  /** A thrown laptop touched a target: it rocks, and a counted throw scores by the ring it hit. */
  private readonly onTargetHit = (hit: TargetHit): void => {
    const target = this.outsideData?.targets[hit.target];
    if (!target) return;
    let ring = -1;
    for (const [index, radius] of target.rings.entries()) if (hit.distance <= radius) ring = index;
    if (this.countedThrows.has(hit.laptop)) this.targetGame.hit(hit.distance, target.rings, target.points);
    this.targetsView?.hit(hit.target, ring);
    // The album's bullseye sticker: hits in the ring worth the most (data-bullseyes counts them).
    if (ring >= 0 && target.points[ring] === Math.max(...target.points)) this.host.dataset.bullseyes = String(Number(this.host.dataset.bullseyes ?? 0) + 1);
    // The rings ring brighter towards the centre.
    if (ring >= 0) this.sound('bell', (ring + 1) / target.rings.length, target.position);
    this.reportTargets();
  };

  /** Score, throws and hits of the targets round (data-score, data-throws, data-targets-hit) and the scoreboard. */
  private reportTargets(): void {
    const { score, throws, hits } = this.targetGame;
    this.targetsView?.setScore(score, throws);
    if (!this.outside) return;
    this.host.dataset.score = String(score);
    this.host.dataset.throws = String(throws);
    this.host.dataset.targetsHit = String(hits);
  }

  /** data-tech counts the tech tower's cubes that are down. */
  private checkTech(): void {
    const physics = this.physics;
    if (!physics) return;
    const value = String(physics.fallen(['tech']));
    if (this.host.dataset.tech !== value) this.host.dataset.tech = value;
  }

  /** Box flaps follow their bodies (only the awake ones, or all of them); data-boxes-open counts the ones standing open. */
  private syncFlaps(all = false): void {
    const physics = this.physics;
    if (!physics || !this.pieces || !this.boxes.length) return;
    let open = 0;
    for (const index of this.boxes) {
      for (const [k, flap] of (physics.flaps[index] ?? []).entries()) {
        if (all || flap.body.sleepState !== FLAP_SLEEPING) this.pieces.setFlap(index, k, flap.body);
        if (physics.flapAngle(index, k) > 0.6) open++;
      }
    }
    const value = String(open);
    if (this.host.dataset.boxesOpen !== value && this.outside) this.host.dataset.boxesOpen = value;
  }

  /** While the room stands between the camera and the character, a window opens in it around the character. */
  private updateReveal(delta: number): void {
    if (!this.reveal || !this.roomBounds || !this.model || !this.renderer) return;
    const view = this.view;
    // The recording camera is a perspective one: the ray runs from the character to where it stands.
    const toCamera = view === this.camera
      ? this.camera.getWorldDirection(new Vector3()).negate()
      : view.position.clone().sub(this.model.position).normalize();
    const hidden = hiddenBehind(this.model.position, toCamera, this.roomBounds);
    this.revealAmount = revealStep(this.revealAmount, hidden, delta, this.reducedMotion);
    const size = this.renderer.getDrawingBufferSize(new Vector2());
    const chest = this.model.position.clone().setY(this.model.position.y + 1.2);
    this.reveal.update(view, chest, this.revealAmount, size.x, size.y);
    const value = this.revealAmount > 0.5 ? 'open' : 'none';
    if (this.host.dataset.reveal !== value) this.host.dataset.reveal = value;
  }

  private resetTargets(): void {
    this.physics?.clearThrown();
    this.targetGame.reset();
    this.targetsView?.reset();
    this.reportTargets();
  }

  private clearThrown(): void {
    for (const entry of this.thrown) {
      entry.base.removeFromParent();
      entry.lid.removeFromParent();
    }
    this.thrown = [];
    this.dropHeldLaptop();
  }

  /**
   * Put the character standing at a ground point facing `yaw` (0 faces +Z), leaving the world as it is: for the
   * recording mode, which films each shot where it happens. A seat or a ride is left first.
   */
  placeCharacter(x: number, z: number, yaw: number): void {
    if (!this.controller || this.disposed) return;
    this.endBoard();
    this.throwing = false;
    this.cancelStrike();
    this.interaction?.reset();
    this.syncLaptop(0);
    this.driving = false;
    this.keyboard?.clear();
    this.controller.reset();
    this.controller.position = { x, z };
    this.controller.yaw = yaw;
    if (this.actions.has('idle')) this.selectClip('idle');
    this.placeForClip(this.activeClip);
    this.host.dataset.locomotion = 'idle';
    this.physics?.jumpPusher();
  }

  /**
   * Recording mode: move the office chair (when nobody rides it) to a ground point facing `yaw`. Returns the point
   * beside it where the character can stand to sit down.
   */
  placeChair(x: number, z: number, yaw: number): { x: number; z: number } | undefined {
    if (this.riding || !this.chairSpot) return undefined;
    this.chairDrive = chairAt(x, z, yaw);
    this.poseChair();
    this.placeChairBlock(false);
    return this.chairSpot.approaches[0];
  }

  /** Back to the spawn point, standing idle. */
  resetPosition(): void {
    if (!this.controller || this.disposed) return;
    this.endBoard();
    this.throwing = false;
    this.cancelStrike();
    this.clearThrown();
    this.controller.reset();
    this.interaction?.reset();
    this.syncLaptop(0);
    this.driving = false;
    this.keyboard?.clear();
    if (this.actions.has('idle')) this.selectClip('idle');
    this.elevation = 0;
    this.placeForClip(this.activeClip);
    this.host.dataset.locomotion = 'idle';
    this.physics?.reset();
    this.baseballs.clear();
    this.dogBall = undefined;
    if (this.dog && !this.dog.stay) this.bringDog(true);
    else if (this.dog) this.dog.carrying = false;
    this.chickRain?.clear();
    this.candyBurst?.clear();
    this.snowPlay?.clear();
    this.snowPrints?.clear();
    this.crumbledShown.clear();
    this.pieces?.reset();
    this.syncFlaps(true);
    this.targetGame.reset();
    this.targetsView?.reset();
    this.reportTargets();
    this.checkTech();
    for (const key of this.floorKeys) key.depth = 0;
    this.resetCircuit();
    this.syncThrown(0);
    this.reportLetters();
  }

  /** Keyboard locomotion for the room: camera-relative movement with colliders and matched clip rates. */
  private drive(delta: number): void {
    if (!this.controller || !this.controls) return;
    if (!this.mixer || !this.actions.has('walk') || !this.actions.has('idle')) {
      this.setMovement('unavailable');
      return;
    }
    if (this.throwing || this.strike) return;
    if (!this.isLocomotion(this.activeClip)) {
      this.setMovement('seated');
      return;
    }
    const seat = this.hasSeatClips() ? this.interaction?.available(this.controller.position)?.seat : undefined;
    const prompt = seat ? this.interaction!.prompt(this.controller.position) : '';
    this.setMovement('ready', this.noticeText() || prompt);
    this.host.dataset.interaction = 'free';
    this.syncGait();
    this.host.dataset.prompt = seat ?? 'none';
    this.nearSeat = !!seat;
    const keys = this.keyboard?.active ?? false;
    if (!keys && !this.driving && !this.controller.jumping) return;
    if (keys && !this.driving) {
      this.driving = true;
      if (!this.playing) this.setPlaying(true);
    }
    const mode: Locomotion = this.controller.update(delta, this.keyboard!.intent, this.controls.getAzimuthalAngle());
    const clip = mode === 'idle' ? 'idle' : this.gaitClip(mode);
    if (clip !== this.activeClip) this.selectClip(clip, mode !== 'jump');
    if (this.fadeRemaining <= 0) this.actions.get(clip)?.setEffectiveTimeScale(this.controller.clipRate());
    this.applyController();
    this.host.dataset.locomotion = mode;
    if (!keys && mode === 'idle') this.driving = false;
  }

  /** Whether the character sits on the office chair (sitting down, riding or getting up). */
  private get riding(): boolean {
    return this.interaction?.phase === 'seated' && this.interaction.seat?.seat === 'office';
  }

  /** The office chair: its driving state, the rider's root on its seat and the seat offered to the character. */
  private setupChair(): void {
    const rig = this.circuit?.chair;
    const data = this.outsideData;
    if (!rig || !data?.chair || !this.interaction) return;
    const { position, yaw } = data.chair;
    this.chairRest = { x: position.x, z: position.z, yaw };
    this.chairDrive = chairAt(position.x, position.z, yaw);
    // The seat clips start from the stand point: on the ground, stand_offset in front of the seat.
    const { rider, offset } = mountRider(rig);
    this.chairRider = rider;
    this.chairSpot = { seat: 'office', approaches: [], stand: { x: 0, z: 0 }, yaw };
    this.lap = { best: readBestLap() };
    this.interaction.setSeat(this.chairSpot);
    if (this.dress?.cauldron) this.dressChair(rig, rider, offset, this.dress.cauldron);
    if (this.xmas?.sleigh) this.dressSleigh(rig, rider, offset, this.xmas.sleigh);
    this.spray = new SodaSpray(this.cauldron ? BREW : this.sleigh ? SNOW_JET : SODA);
    this.spray.density = this.nitroDensity();
    this.scene.add(this.spray.mesh);
    for (const bottle of rig.bottles) {
      if (bottle.cap?.parent) this.capHomes.set(bottle.cap, { parent: bottle.cap.parent, position: bottle.cap.position.clone(), quaternion: bottle.cap.quaternion.clone() });
    }
    const checkers = data.floors.filter((floor) => floor.id === 'checker');
    if (checkers.length === 2) {
      const near = (floor: FloorBlock) => Math.hypot(floor.position.x - position.x, floor.position.z - position.z);
      const [start, finish] = [...checkers].sort((a, b) => near(a) - near(b));
      this.lines = { start, finish };
    }
    this.poseChair();
  }

  /**
   * Halloween: the office chair becomes a black cauldron with a glowing green brew. The chair's parts stay as the pivots
   * (the cauldron hangs from its upper part, so it sways the same) but are not drawn; the test tubes on its sides take
   * the soda bottles' place for the nitro and its rim the arm pads' for the hands. It is got into and out of in a blink
   * (the sitting clips would show the legs going over the rim), and the rider shows only above the brew.
   */
  private dressChair(rig: ChairRig, rider: Group, offset: number, cauldron: Object3D): void {
    hangVessel(rig, rider, offset, cauldron, 'cauldron');
    this.cauldron = cauldron;
    this.chairBlock3 = { across: 0.5, ahead: 0.5, behind: 0.5 };
    this.chairPushReach = CHARACTER_RADIUS + 0.22;
    if (this.renderer) this.renderer.localClippingEnabled = true;
    this.interaction!.instant.add('office');
    this.interaction!.onInstant = this.onCauldron;
    this.host.dataset.cauldron = 'ready';
  }

  /**
   * Christmas: the office chair becomes Santa's red sleigh. The chair's parts stay as the pivots (the sleigh hangs from
   * its upper part, so it sways the same) but are not drawn; the two thrusters on its sides take the soda bottles' place
   * for the nitro, blowing snow, and the sides' top edges the arm pads' for the hands. Like the cauldron it is got into
   * and out of in a blink (the sitting clips would take the legs through its sides).
   */
  private dressSleigh(rig: ChairRig, rider: Group, offset: number, sleigh: Object3D): void {
    hangVessel(rig, rider, offset, sleigh, 'sleigh');
    this.sleigh = sleigh;
    this.chairBlock3 = { ...SLEIGH_BOX };
    // The seated legs reach the ground, below the sleigh's floor: the rider is cut at the floor.
    if (this.renderer) this.renderer.localClippingEnabled = true;
    this.clipRider();
    this.chairPushReach = CHARACTER_RADIUS + 0.5;
    this.interaction!.instant.add('office');
    this.interaction!.onInstant = this.onCauldron;
    this.host.dataset.vehicle = 'sleigh';
  }

  /** Christmas: a gift falls off the back of the sleigh's sack, tossed back and up, while the thruster blows. */
  private dropGift(state: ChairState): void {
    const mouth = this.sleigh?.getObjectByName('SleighSack_Mouth');
    if (!mouth || !this.physics) return;
    const at = mouth.getWorldPosition(new Vector3());
    const back = { x: -Math.sin(state.yaw), z: -Math.cos(state.yaw) };
    const side = (Math.random() - 0.5) * 1.6;
    const velocity = {
      x: state.vx * 0.55 + back.x * XMAS.back + back.z * side, y: XMAS.up * (0.8 + Math.random() * 0.4), z: state.vz * 0.55 + back.z * XMAS.back - back.x * side,
    };
    const spin = { x: (Math.random() - 0.5) * 8, y: (Math.random() - 0.5) * 8, z: (Math.random() - 0.5) * 8 };
    this.physics.dropGift({ x: at.x, y: at.y, z: at.z }, velocity, spin, Math.floor(Math.random() * GIFT.sizes.length), state.yaw);
  }

  /**
   * The character popped into the cauldron or the sleigh, or out of it, no clips: for the cauldron a splash of brew and
   * its blurp, for the sleigh a jingle of its bells.
   */
  private readonly onCauldron = (inside: boolean): void => {
    const interaction = this.interaction;
    if (!interaction || !this.controller) return;
    this.driving = false;
    this.controller.speed = 0;
    if (!this.playing) this.setPlaying(true);
    if (inside) {
      if (this.actions.has(interaction.state.clip)) this.selectClip(interaction.state.clip, true);
    } else {
      // Standing next to it at once: the keys move the character from there.
      this.controller.position = { ...interaction.position };
      this.controller.yaw = interaction.yaw;
      if (this.actions.has('idle')) this.selectClip('idle');
      this.elevation = groundAt(interaction.position, this.outsideData!);
      this.applyController();
      this.host.dataset.locomotion = 'idle';
    }
    if (this.sleigh) {
      this.sound('jingle', 0.8);
      return;
    }
    this.sound('bubble');
    const rig = this.circuit?.chair;
    if (rig && this.spray && !this.reducedMotion) {
      // A splash of brew out of the cauldron: a short burst from the rim, upwards.
      const top = this.cauldron!.localToWorld(new Vector3(0, this.dress!.brew.height + 0.05, 0));
      this.spray.emit([top], new Vector3(0, 1, 0), new Vector3(), 0.05, true);
    }
    this.host.dataset.cauldron = inside ? 'inside' : 'ready';
  };

  /**
   * The rider's materials are cut at a plane (renderer clipping): the cauldron's brew, or the sleigh's floor so the
   * seated legs do not poke out under it. Set before the shaders compile, or they are rebuilt.
   */
  private clipRider(): void {
    if ((!this.cauldron && !this.sleigh) || !this.model) return;
    clipModel(this.model, this.brewPlane);
  }

  /** Put the chair's parts where its state says, and keep its seat spot and the rider's stand point up to date. */
  private poseChair(): void {
    const rig = this.circuit?.chair;
    const state = this.chairDrive;
    if (!rig || !state || !this.outsideData) return;
    rig.root.position.set(state.x, this.outsideData.groundY + state.y, state.z);
    rig.root.rotation.set(0, state.yaw, 0);
    rig.upper.rotation.set(state.pitch, 0, state.roll);
    for (const caster of rig.casters) caster.rotation.y = state.casterYaw - state.yaw;
    for (const wheel of rig.wheels) wheel.rotation.x = state.rolled / 0.05;
    rig.root.updateMatrixWorld(true);
    if (this.shadows && this.chairShadow >= 0) {
      const lift = Math.min(state.y, 1.5);
      this.shadows.set(this.chairShadow, state.x, state.z, state.yaw, 1.2 - lift * 0.3, 1.2 - lift * 0.3, 0.5 * (1 - lift * 0.4));
    }
    const vessel = this.cauldron ?? this.sleigh;
    if (vessel) {
      // Only what shows out of the brew, or above the sleigh's floor; nothing is cut while nobody rides.
      if (this.riding) {
        const surface = vessel.localToWorld(new Vector3(0, this.cauldron ? this.dress!.brew.height : SLEIGH_FLOOR, 0));
        const up = new Vector3(0, 1, 0).applyQuaternion(vessel.getWorldQuaternion(new Quaternion()));
        this.brewPlane.setFromNormalAndCoplanarPoint(up, surface);
      } else this.brewPlane.set(new Vector3(0, 1, 0), 1e4);
    }
    const rider = this.chairRider;
    const spot = this.chairSpot;
    if (!rider || !spot) return;
    const position = rider.getWorldPosition(new Vector3());
    this.standPoints.set('office', { position, quaternion: rider.getWorldQuaternion(new Quaternion()) });
    const forward = { x: Math.sin(state.yaw), z: Math.cos(state.yaw) };
    const left = { x: Math.cos(state.yaw), z: -Math.sin(state.yaw) };
    spot.stand = { x: position.x, z: position.z };
    spot.yaw = state.yaw;
    // Its sides first (where the character steps off to), then the front; always outside the block round it (the
    // sleigh's is much bigger than the chair's), or the character could never reach them.
    const { across, ahead } = this.chairBlock3;
    const aside = Math.max(0.85, across + CHARACTER_RADIUS + 0.12);
    const front = Math.max(0.75, ahead + CHARACTER_RADIUS + 0.12);
    spot.approaches = [
      { x: position.x + left.x * aside + forward.x * 0.15, z: position.z + left.z * aside + forward.z * 0.15 },
      { x: position.x - left.x * aside + forward.x * 0.15, z: position.z - left.z * aside + forward.z * 0.15 },
      { x: position.x + forward.x * front, z: position.z + forward.z * front },
    ];
  }

  /**
   * The circuit each frame: drive the office chair while it is ridden (W/S, A/D), let the tapes drop when something fast
   * goes through, run the traffic light when the rider sits down, and time a lap from the start line to the finish.
   */
  private updateCircuit(delta: number): void {
    const state = this.chairDrive;
    const data = this.outsideData;
    if (!state || !data || !this.circuit) return;
    this.circuitClock += delta;
    const riding = this.riding;
    const driving = riding && this.interaction!.state.stage === 'seated';
    if (riding && !this.wasRiding) this.lightsAt = this.circuitClock;
    this.wasRiding = riding;
    const world = {
      boxes: [...(this.roomData?.boxes ?? []), ...data.boxes],
      floor: data.bounds,
      ground: (x: number, z: number) => groundAt({ x, z }, data) - data.groundY,
    };
    if (driving) {
      const intent = this.keyboard?.intent ?? { forward: 0, right: 0, run: false };
      const knock = driveStep(state, { throttle: intent.forward, steer: -intent.right, nitro: this.nitroHeld }, delta, world);
      if (knock > 1) this.sound('crash', knock);
      this.setMovement('interacting', t('prompt.driving'));
    } else {
      // Standing free, the character walking into it pushes it away (it rolls, it never tips over).
      const here = this.model && this.interaction?.phase === 'free' ? { x: this.model.position.x, z: this.model.position.z } : undefined;
      const from = this.chairPushFrom;
      // A jump in place (reset, recording placement) is no push.
      if (!riding && here && from && delta > 0 && Math.hypot(here.x - from.x, here.z - from.z) < 0.5) {
        const pushed = pushChair(state, { ...here, vx: (here.x - from.x) / delta, vz: (here.z - from.z) / delta, radius: this.chairPushReach });
        if (pushed > 1.5) this.sound('crash', pushed * 0.5, state);
      }
      this.chairPushFrom = here;
      if (Math.hypot(state.vx, state.vz) > 0.01 || state.airborne || Math.abs(state.pitch) > 1e-3) {
        // Nobody pedalling: it rolls to a stop (quickly once the rider gets up) and the seat settles.
        const damping = Math.exp(-delta * (riding ? 6 : 2.5));
        state.vx *= damping;
        state.vz *= damping;
        driveStep(state, { throttle: 0, steer: 0, free: !riding }, delta, world);
      }
    }
    if (!driving) {
      this.nitroHeld = false;
      state.boosting = false;
    }
    this.poseChair();
    this.placeChairBlock(riding);
    this.updateNitro(delta);
    // Ridden, or rolling on its own after a push or a kick, it knocks the pieces it runs into.
    const rolling = !riding && Math.hypot(state.vx, state.vz) > 0.3;
    this.chairPusher = driving || rolling ? { x: state.x, y: data.groundY + state.y, z: state.z, yaw: state.yaw } : undefined;
    // What goes through a tape or a line: the chair while ridden, otherwise the character.
    const mover = riding ? { x: state.x, z: state.z } : this.model ? { x: this.model.position.x, z: this.model.position.z } : undefined;
    const speed = riding ? Math.hypot(state.vx, state.vz) : this.controller?.speed ?? 0;
    const last = this.circuitLast;
    if (mover && last) {
      for (const [index, tape] of this.circuit.tapes.entries()) {
        if (tape.cut !== undefined || speed < 1.2) continue;
        const half = tape.length / 2;
        const ax = { x: Math.cos(tape.yaw), z: -Math.sin(tape.yaw) };
        const a = { x: tape.position.x - ax.x * half, z: tape.position.z - ax.z * half };
        const b = { x: tape.position.x + ax.x * half, z: tape.position.z + ax.z * half };
        if (!crosses(last, mover, a, b)) continue;
        // Where along the tape it was cut, and the push of what went through (its speed along its way).
        const at = ((mover.x - a.x) * (b.x - a.x) + (mover.z - a.z) * (b.z - a.z)) / (tape.length * tape.length);
        const way = Math.hypot(mover.x - last.x, mover.z - last.z) || 1;
        this.circuit.cut(index, Math.min(1, Math.max(0, at)), { x: ((mover.x - last.x) / way) * speed, z: ((mover.z - last.z) / way) * speed });
      }
      if (driving && this.lines) {
        const across = (line: FloorBlock) => {
          const half = line.size[0] / 2;
          const ax = { x: Math.cos(line.yaw), z: -Math.sin(line.yaw) };
          return crosses(last, mover, { x: line.position.x - ax.x * half, z: line.position.z - ax.z * half }, { x: line.position.x + ax.x * half, z: line.position.z + ax.z * half });
        };
        if (across(this.lines.start) && forwardSpeed(state) > 0) {
          this.lap = { start: this.circuitClock, best: this.lap.best };
          this.sound('lap');
        }
        else if (this.lap.start !== undefined && across(this.lines.finish)) {
          const time = this.circuitClock - this.lap.start;
          const best = Math.min(time, this.lap.best ?? Infinity);
          if (best === time) saveBestLap(time);
          this.sound(best === time ? 'best' : 'lap');
          this.lap = { time, best };
        }
      }
    }
    this.circuitLast = mover;
    const running = this.lap.start !== undefined;
    this.circuit.setLap(running ? this.circuitClock - this.lap.start! : this.lap.time, this.lap.best, running);
    const lit = this.circuitClock - this.lightsAt;
    const light = !riding ? -1 : lit < 0.8 ? 0 : lit < 1.6 ? 1 : lit < 4 ? 2 : -1;
    if (light !== this.lastLight && light >= 0) this.sound(light === 2 ? 'beepGo' : 'beep');
    this.lastLight = light;
    this.circuit.setLights(light);
    this.circuit.update(delta, this.reducedMotion);
    const host = this.host.dataset;
    const drive = driving ? 'driving' : riding ? 'seated' : 'none';
    if (host.drive !== drive) host.drive = drive;
    host.chair = `${state.x.toFixed(2)},${state.z.toFixed(2)},${state.yaw.toFixed(2)},${forwardSpeed(state).toFixed(2)},${state.pitch.toFixed(3)}`;
    const tapes = String(this.circuit.cutCount);
    if (host.tapes !== tapes) host.tapes = tapes;
    const broken = String(this.physics?.broken ?? 0);
    if (host.broken !== broken) host.broken = broken;
    const lap = this.lap.time === undefined ? (running ? 'running' : 'none') : this.lap.time.toFixed(1);
    if (host.lap !== lap) host.lap = lap;
  }

  /** The free chair's block round its base, turned with it; out of the way while someone sits on it or walks onto its seat. */
  private placeChairBlock(riding: boolean): void {
    const state = this.chairDrive;
    const phase = this.interaction?.phase;
    const solid = state && !riding && !state.airborne && (phase === 'free' || phase === 'approaching');
    const block = this.chairBlock;
    // Its middle shifted ahead or back along the chair's facing; unturned, x runs across it and z along it.
    const { across, ahead, behind } = this.chairBlock3;
    const shift = (ahead - behind) / 2;
    const x = state ? state.x + Math.sin(state.yaw) * shift : 0;
    const z = state ? state.z + Math.cos(state.yaw) * shift : 0;
    const along = (ahead + behind) / 2;
    block.minX = solid ? x - across : 1e6;
    block.maxX = solid ? x + across : 1e6;
    block.minZ = solid ? z - along : 1e6;
    block.maxZ = solid ? z + along : 1e6;
    block.yaw = solid ? state.yaw : 0;
  }

  /** The circuit's tapes whole again and, unless someone rides it, the chair back by the start. */
  private resetCircuit(): void {
    this.circuit?.reset();
    this.spray?.reset((cap) => {
      const home = this.capHomes.get(cap);
      if (!home) return;
      home.parent.add(cap);
      cap.position.copy(home.position);
      cap.quaternion.copy(home.quaternion);
    });
    this.capsPopped = false;
    if (!this.riding && this.chairRest) {
      this.chairDrive = chairAt(this.chairRest.x, this.chairRest.z, this.chairRest.yaw);
      this.poseChair();
      this.placeChairBlock(false);
    }
    this.lap = { best: this.lap.best };
  }

  /** A sound effect, quieter the further `at` is from the character; `data-sound-last` names the last one heard. */
  /** The experience cube solves itself while the character is near, with a click per turn. */
  private updateRubik(delta: number): void {
    const rubik = this.rubik;
    if (!rubik) return;
    const here = this.ready ? this.model?.position : undefined;
    const { turns, lit } = rubik.update(delta, here, this.reducedMotion);
    const at = rubik.root.position;
    if (turns) this.sound('twist', 0, at);
    if (lit) this.sound('neon', 0, at);
    if (this.host.dataset.rubik !== rubik.phase) this.host.dataset.rubik = rubik.phase;
  }

  private sound(name: SoundName, velocity = 0, at?: { x: number; z: number }): void {
    const sounds = this.options.sounds;
    if (!sounds) return;
    const here = this.model?.position;
    const distance = at && here ? Math.hypot(at.x - here.x, at.z - here.z) : 0;
    if (sounds.play(name, velocity, distance)) this.host.dataset.soundLast = name;
  }

  /**
   * Sounds that follow the state each frame: footsteps on the beats of the walk or run clip (wood in the room,
   * grass on the crossroads green, ground elsewhere), landing, the seat and laptop stages, typing, and the office
   * chair's casters rolling louder and brighter with speed, plus its landing after a ramp.
   */
  private updateSounds(delta: number): void {
    const sounds = this.options.sounds;
    const controller = this.controller;
    if (!sounds || !controller || !this.model) return;
    const airborne = controller.airborne;
    if (this.wasAirborne && !airborne) {
      this.sound(this.stepSound());
      // Christmas: both feet land in the snow, throwing a little of it up.
      if (this.snowGround) {
        this.printStep('left');
        this.printStep('right');
        const { x, z } = this.model.position;
        if (this.snowPlay && !this.reducedMotion && snowAt({ x, z }, this.bare)) this.snowPlay.puff({ x, y: (this.outsideData?.groundY ?? 0) + 0.05, z }, 8, 0.06, { x: 0, y: 0, z: 0 }, 1.4);
      }
    }
    this.wasAirborne = airborne;
    const action = this.actions.get(this.activeClip);
    const locomotion = this.host.dataset.locomotion;
    if (action && !airborne && (locomotion === 'walk' || locomotion === 'run')) {
      // Two steps per loop: on its start and half way.
      const phase = (action.time / action.getClip().duration) % 1;
      const half = phase >= 0.5 ? 1 : 0;
      if (this.stepHalf !== undefined && half !== this.stepHalf) {
        this.sound(this.stepSound());
        // Christmas: a print in the snow under the foot that just came down.
        this.printStep();
      }
      this.stepHalf = half;
    } else this.stepHalf = undefined;
    const stage = this.interaction?.phase === 'seated' ? this.interaction.state.stage : 'idle';
    if (stage !== this.lastStage) {
      if (stage === 'sitting' || stage === 'standing') this.sound('creak');
      else if (stage === 'opening') this.sound('lidOpen');
      else if (stage === 'closing') this.sound('lidClose');
      this.lastStage = stage;
    }
    if (stage === 'typing') {
      this.typingIn -= delta;
      if (this.typingIn <= 0) {
        this.sound('key');
        this.typingIn = 0.07 + Math.random() * 0.16;
      }
    }
    const chair = this.chairDrive;
    if (chair) {
      const speed = Math.hypot(chair.vx, chair.vz);
      // The rumble rises quickly and dies away a little slower; it fades with the chair's distance.
      const target = chair.airborne ? 0 : Math.min(speed / DRIVE.maxSpeed, 1);
      this.rolling += (target - this.rolling) * (1 - Math.exp(-delta * (target > this.rolling ? 10 : 5)));
      const away = distanceGain(Math.hypot(chair.x - this.model.position.x, chair.z - this.model.position.z));
      sounds.loop('rolling', this.rolling < 0.02 ? 0 : this.rolling * away, this.rolling);
      if (this.chairAirborne && !chair.airborne) this.sound('crash', 2.5, chair);
      // Take-offs with someone riding (data-chair-jumps, the album's lift-off sticker).
      if (!this.chairAirborne && chair.airborne && this.riding) this.host.dataset.chairJumps = String(Number(this.host.dataset.chairJumps ?? 0) + 1);
      this.chairAirborne = chair.airborne;
    }
  }

  /**
   * The rider of the office chair over the seated clip: the trunk leans forwards when the chair speeds up, back when it
   * brakes and into the turns, and the hands rest on the arm pads. The pose blends in at the end of sitting down and out
   * as the rider stands up.
   */
  private poseRider(delta: number): void {
    const rig = this.circuit?.chair;
    const chair = this.chairDrive;
    const model = this.model;
    if (!rig || !chair || !model) return;
    const stage = this.riding ? this.interaction!.state.stage : 'idle';
    const action = this.actions.get(this.activeClip);
    const progress = action ? action.time / action.getClip().duration : 0;
    const target = stage === 'seated' || (stage === 'sitting' && progress > 0.6) ? 1 : 0;
    this.riderWeight += (target - this.riderWeight) * (1 - Math.exp(-delta * 8));
    if (target === 0 && this.riderWeight < 0.01) this.riderWeight = 0;
    const forward = forwardSpeed(chair);
    if (this.riderLast && delta > 0) {
      const accel = (forward - this.riderLast.forward) / delta;
      this.riderAccel += (accel - this.riderAccel) * (1 - Math.exp(-delta * 12));
      let turned = chair.yaw - this.riderLast.yaw;
      turned = Math.atan2(Math.sin(turned), Math.cos(turned));
      leanStep(this.riderLean, leanTarget(this.riderAccel, turned / delta, chair.boosting), delta);
    }
    this.riderLast = { forward, yaw: chair.yaw };
    for (const [bone, { clip, posed }] of this.riderBones) if (bone.quaternion.equals(posed)) bone.quaternion.copy(clip);
    this.riderBones.clear();
    const weight = this.riderWeight;
    if (weight <= 0) return;
    const touched = RIDER_BONES.map((name) => model.getObjectByName(name)).filter((bone): bone is Object3D => !!bone);
    for (const bone of touched) this.riderBones.set(bone, { clip: bone.quaternion.clone(), posed: new Quaternion() });
    poseRider(model, rig, this.riderLean, weight);
    for (const [bone, entry] of this.riderBones) entry.posed.copy(bone.quaternion);
  }

  /** Christmas: the hoverboard from christmas.glb, the snowmen to destroy, and whether it is already unlocked this season. */
  private setupBoard(): void {
    const object = this.xmas?.hoverboard;
    const front = object?.getObjectByName('Hoverboard_Foot_front');
    const back = object?.getObjectByName('Hoverboard_Foot_back');
    if (!object || !front || !back) return;
    this.addBoardRig({ kind: 'snow', object, front, back, jets: [], spec: SNOW_BOARD });
    this.hunt = new SnowmenHunt(this.pieceList.flatMap((piece, index) => piece.prop === 'snowman' && piece.joint ? [{ index, joint: piece.joint }] : []));
    this.hunt.onAll = () => this.unlockBoard('snow');
    this.boardUnlocked.snow = readBoardUnlocked(boardStorage());
    this.host.dataset.snowmenDown = `0/${this.hunt.total}`;
    this.refreshBoards();
  }

  /**
   * The silver hoverboard to ride: a copy of the one in easter.glb (that one comes out of the egg), with its own jet
   * lights so they pulse with this one's speed; unlocked for good once the egg has been broken.
   */
  private setupSilverBoard(source: Object3D): void {
    const object = source.clone(true);
    object.position.set(0, 0, 0);
    object.quaternion.identity();
    object.visible = true;
    const jets: MeshStandardMaterial[] = [];
    object.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      const material = child.material as MeshStandardMaterial;
      if (!material.name.startsWith('SilverJet') || material.name.startsWith('SilverJetCup')) return;
      child.material = material.clone();
      jets.push(child.material as MeshStandardMaterial);
    });
    const front = object.getObjectByName('Hoverboard_Foot_front');
    const back = object.getObjectByName('Hoverboard_Foot_back');
    if (!front || !back) return;
    this.addBoardRig({ kind: 'silver', object, front, back, jets, spec: SILVER_BOARD });
    this.boardUnlocked.silver = this.eggHatched;
    this.refreshBoards();
  }

  private addBoardRig(rig: BoardRig): void {
    rig.object.removeFromParent();
    // Kept in the scene, tiny, so its shaders compile with the rest; it grows when it is called.
    rig.object.scale.setScalar(1e-4);
    this.scene.add(rig.object);
    this.boards[rig.kind] = rig;
  }

  /** The board in the slot, if any. */
  private get board(): BoardRig | undefined {
    return this.boardKind ? this.boards[this.boardKind] : undefined;
  }

  private get boardSpec(): BoardSpec {
    return this.board?.spec ?? SNOW_BOARD;
  }

  /** The boards that can be ridden now (the snow one only with Christmas on). */
  get availableBoards(): BoardKind[] {
    return availableBoards({ christmas: !!this.boards.snow, snow: this.boardUnlocked.snow, silver: !!this.boards.silver && this.boardUnlocked.silver });
  }

  /** The board H calls next: the one chosen in the menu, or the last unlocked. */
  get activeBoard(): BoardKind | undefined {
    return pickBoard(this.boardChoice, this.availableBoards);
  }

  /**
   * Choose the board H calls (the menu's «Tabla»). Kept for the next visits; while riding, the board in use stays and the
   * choice takes over at the next jump on.
   */
  setActiveBoard(kind: BoardKind): void {
    if (!this.availableBoards.includes(kind)) return;
    this.boardChoice = kind;
    saveBoardChoice(boardStorage(), kind);
    this.refreshBoards();
  }

  /** After a board is unlocked or chosen: the slot's board and the hooks (data-board, -board-kind, -board-snow, -board-silver). */
  private refreshBoards(): void {
    this.boardChoice ??= readBoardChoice(boardStorage());
    if (!this.onBoard) {
      this.boardKind = this.activeBoard;
      this.setBoardPhase(this.boardKind ? 'ready' : 'locked');
    }
    const data = this.host.dataset;
    const kind = this.boardKind ?? 'none';
    if (data.boardKind !== kind) data.boardKind = kind;
    for (const name of ['snow', 'silver'] as const) {
      const value = this.boardUnlocked[name] ? 'unlocked' : 'locked';
      const key = name === 'snow' ? 'boardSnow' : 'boardSilver';
      if (data[key] !== value) data[key] = value;
    }
  }

  private setBoardPhase(phase: BoardPhase): void {
    this.boardPhase = phase;
    if (this.host.dataset.board !== phase) this.host.dataset.board = phase;
  }

  /** On the board (getting on, riding or getting off): the board, not the keyboard controller, moves the character. */
  private get onBoard(): boolean {
    return this.boardPhase === 'mounting' || this.boardPhase === 'riding' || this.boardPhase === 'dismounting';
  }

  /**
   * A board is unlocked: the last snowman crumbled (the snow board, this season) or the egg broke (the silver one, for
   * good). It becomes the one H calls (the last unlocked), from the next jump on if another is being ridden.
   */
  private unlockBoard(kind: BoardKind): void {
    if (this.boardUnlocked[kind]) return;
    this.boardUnlocked[kind] = true;
    if (kind === 'snow') {
      saveBoardUnlocked(boardStorage());
      this.sound('jingle');
    }
    this.boardChoice = kind;
    saveBoardChoice(boardStorage(), kind);
    this.refreshBoards();
    if (kind === 'snow') this.events.board?.();
  }

  /** Development and recording: unlock a board without hunting the snowmen or breaking the egg. */
  unlockBoardNow(kind: BoardKind = 'snow'): void {
    if (kind === 'silver') this.hatchEggNow();
    else this.unlockBoard('snow');
  }

  /** H: jump onto the board (it appears under the feet in the air) or off it (it shrinks away). */
  private toggleBoard(): void {
    const controller = this.controller;
    const interaction = this.interaction;
    if (!this.board || !controller || !interaction || !this.outsideData) return;
    const jumpClip = this.gaitClip('jump');
    if (this.boardPhase === 'riding') {
      const state = this.boardState!;
      if (state.airborne) return;
      this.boardTime = 0;
      this.boardPopped = false;
      this.setBoardPhase('dismounting');
      this.selectClip(jumpClip, false);
      this.placeOnBoard(1);
      this.sound('whoosh');
      return;
    }
    if (this.boardPhase !== 'ready' || interaction.phase !== 'free' || this.riding || controller.jumping || this.throwing || this.strike) return;
    if (!this.isLocomotion(this.activeClip) || !this.actions.has(jumpClip)) return;
    // The board chosen since the last ride takes the slot now.
    this.refreshBoards();
    if (!this.board) return;
    // The silver board still floating where the egg broke is the one called: it goes from there.
    if (this.boardKind === 'silver') this.easter?.takeBoard();
    this.syncGait();
    const data = this.outsideData;
    const ground = groundAt(controller.position, data) - data.groundY;
    this.boardState = boardAt(controller.position.x, controller.position.z, controller.yaw, controller.speed, ground);
    this.boardTime = 0;
    this.boardPopped = false;
    this.boardFrom = controller.yaw;
    this.boardLean = restLean();
    this.boardTrail = undefined;
    this.board.object.scale.setScalar(1e-4);
    this.ripples?.clear();
    controller.speed = 0;
    this.driving = true;
    if (!this.playing) this.setPlaying(true);
    this.setBoardPhase('mounting');
    this.selectClip(jumpClip, false);
    this.placeOnBoard(0);
    this.sound('cloth');
  }

  /** Off the board at once (Restablecer, the recording mode placing the character): the board goes and the character stands. */
  private endBoard(): void {
    if (!this.onBoard) return;
    this.setBoardPhase('ready');
    this.board?.object.scale.setScalar(1e-4);
    this.boardWeight = 0;
    this.options.sounds?.loop('hover', 0);
    this.options.sounds?.loop('hoverSilver', 0);
    this.ripples?.clear();
    // A board chosen or unlocked meanwhile takes the slot.
    this.refreshBoards();
  }

  /** What the board collides with (the character's own boxes) and the ground under it (ramps, the room's step). */
  private boardWorld(): BoardWorld {
    const data = this.outsideData!;
    return {
      boxes: [...(this.roomData?.boxes ?? []), ...data.boxes, this.chairBlock],
      floor: data.bounds,
      ground: (x: number, z: number) => groundAt({ x, z }, data) - data.groundY,
    };
  }

  /**
   * Every frame on the board. Getting on: the jump clip plays in place, the board grows under the feet at take-off and
   * rises to its hover height, the character turns across it and lands on it. Riding: the camera-relative direction
   * steers it (boardDrive.ts), Space hops. Getting off: the jump clip again, the board shrinks away and the character
   * lands facing where it went, carrying some of the speed.
   */
  private driveBoard(delta: number): void {
    const state = this.boardState;
    const controller = this.controller;
    const board = this.board;
    if (!state || !controller || !board || !this.outsideData || !this.controls) return;
    const world = this.boardWorld();
    this.setMovement('ready', this.noticeText());
    this.host.dataset.interaction = 'free';
    this.host.dataset.prompt = 'none';
    this.nearSeat = false;
    if (this.boardPhase === 'riding') {
      const intent = this.keyboard?.intent ?? { forward: 0, right: 0, run: false };
      const direction = CharacterController.direction(intent, this.controls.getAzimuthalAngle());
      const push = Math.min(Math.hypot(intent.forward, intent.right), 1);
      const impact = boardStep(state, { x: direction.x * push, z: direction.z * push }, delta, world, board.spec);
      riseStep(state, delta, board.spec);
      if (impact > 2) this.sound('crash', impact);
      if (this.boardWasAirborne && !state.airborne) this.sound(board.kind === 'snow' ? 'stepSnow' : 'whum', 3);
      this.boardWasAirborne = state.airborne;
      this.placeOnBoard(1);
      this.host.dataset.locomotion = 'board';
    } else {
      // Getting on or off: the board drifts on with what speed it had and slows down.
      this.boardTime += delta;
      boardStep(state, { x: 0, z: 0 }, delta, world, board.spec);
      const spec = controller.jumpSpec;
      const hop = hopFraction(this.boardTime, spec.duration, spec.air);
      const takeOff = spec.air[0] * spec.duration;
      const landing = spec.air[1] * spec.duration;
      if (this.boardPhase === 'mounting') {
        const grow = Math.min(Math.max((this.boardTime - takeOff * 0.6) / 0.2, 0), 1);
        board.object.scale.setScalar(Math.max(1e-4, grow * (2 - grow)));
        if (grow > 0 && !this.boardPopped) {
          this.boardPopped = true;
          this.sound('whoosh');
          this.boardPuff(10);
        }
        this.placeOnBoard(hop);
        if (this.boardTime >= landing) {
          this.setBoardPhase('riding');
          this.boardWasAirborne = false;
          this.selectClip('idle');
          this.placeOnBoard(1);
          this.sound(board.kind === 'snow' ? 'stepSnow' : 'whum', 3);
        }
      } else {
        const shrink = Math.min(Math.max((this.boardTime - takeOff) / 0.25, 0), 1);
        board.object.scale.setScalar(Math.max(1e-4, 1 - shrink * shrink));
        if (shrink > 0 && !this.boardPopped) {
          this.boardPopped = true;
          this.boardPuff(12);
        }
        this.placeOnBoard(1 - hop);
        if (this.boardTime >= landing) {
          this.endBoard();
          // Back on foot where the board was, facing where it went, keeping a little of its speed.
          controller.position = { x: state.x, z: state.z };
          controller.yaw = state.heading;
          controller.speed = Math.min(boardSpeed(state) * 0.5, RUN_SPEED);
          this.selectClip('idle');
          this.applyController();
          this.driving = true;
          return;
        }
      }
      this.host.dataset.locomotion = 'jump';
    }
    // The character's own controller follows, so signs, zones and getting off start from here.
    controller.position = { x: state.x, z: state.z };
    controller.yaw = state.heading;
    const position = `${state.x.toFixed(2)},${state.z.toFixed(2)}`;
    if (this.host.dataset.position !== position) this.host.dataset.position = position;
    if (board.kind === 'snow') this.boardSnow(state);
    else this.silverEffects(state, delta);
  }

  /**
   * The silver board's levitation: rings spreading on the ground under it (fainter the higher it floats) and its jets
   * pulsing, brighter as it speeds up.
   */
  private silverEffects(state: BoardState, delta: number): void {
    const board = this.board;
    if (!board || !this.outsideData) return;
    const speed = Math.min(boardSpeed(state) / board.spec.maxSpeed, 1);
    const grown = Math.min(board.object.scale.x, 1);
    const pulse = this.reducedMotion ? 0 : Math.sin(state.clock * 7) * 0.35;
    for (const jet of board.jets) jet.emissiveIntensity = (2.2 + speed * 2.6 + pulse + Math.max(0, state.accel) * 0.25) * grown;
    if (!this.ripples) {
      this.ripples = new HoverRipples();
      this.scene.add(this.ripples.mesh);
    }
    const on = this.boardPhase === 'riding' && !this.reducedMotion;
    const at = { x: state.x, y: this.outsideData.groundY + state.y, z: state.z, height: deckHeight(state, true, board.spec) + (state.airborne ? state.y - this.boardWorld().ground(state.x, state.z) : 0), speed };
    this.ripples.update(delta, on ? at : undefined);
  }

  /**
   * Place the board and the character on it: `on` 0 has the feet on the ground and the character facing as it did
   * on foot, 1 has them on the deck, standing across it (left foot towards the nose).
   */
  private placeOnBoard(on: number): void {
    const state = this.boardState;
    const board = this.board;
    const model = this.model;
    if (!state || !board || !model || !this.outsideData) return;
    const ground = this.outsideData.groundY + state.y;
    const deck = ground + deckHeight(state, this.reducedMotion, board.spec);
    board.object.position.set(state.x, deck, state.z);
    // Heading about +Y, then the bank about the nose: the toe side (the rider's front) goes down in a turn to the right.
    board.object.quaternion.setFromAxisAngle(UP, state.heading).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -state.bank));
    // Getting on it turns from the facing on foot to across the board; getting off, from across it to the heading.
    const foot = this.boardPhase === 'dismounting' ? state.heading : this.boardFrom;
    const across = state.heading + STANCE_TURN;
    let turn = across - foot;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    model.position.set(state.x, ground + (deck - ground) * on, state.z);
    model.quaternion.setFromAxisAngle(UP, foot + turn * on);
    this.elevation = model.position.y;
  }

  /** A puff of snow round the snow board as it appears or goes (the silver one only flashes its jets). */
  private boardPuff(count: number): void {
    const state = this.boardState;
    if (!state || !this.snowPlay || this.reducedMotion || !this.outsideData || this.board?.kind !== 'snow') return;
    this.snowPlay.puff({ x: state.x, y: this.outsideData.groundY + state.y + 0.1, z: state.z }, count, 0.08, { x: state.vx * 0.3, y: 0, z: state.vz * 0.3 }, 1.8);
  }

  /** The board leaves one trail in the snow as wide as its deck, and blows a little snow back while it moves over it. */
  private boardSnow(state: BoardState): void {
    const board = this.board;
    if (!board || !this.snowGround || !this.outsideData) return;
    // The trail starts just inside the tail, so it is left behind the board rather than under it.
    const ahead = -Math.max(0, (Number(board.object.userData.length) || 1.4) / 2 - 0.12);
    const tip = new Vector3(state.x + Math.sin(state.heading) * ahead, 0, state.z + Math.cos(state.heading) * ahead);
    const now = [tip];
    const speed = boardSpeed(state);
    if (this.boardPhase === 'riding' && !state.airborne && speed > 0.4 && this.boardTrail?.[0]) {
      const last = this.boardTrail[0];
      const dx = tip.x - last.x;
      const dz = tip.z - last.z;
      const length = Math.hypot(dx, dz);
      const middle = { x: (tip.x + last.x) / 2, z: (tip.z + last.z) / 2 };
      // The stamp's edge is soft over its outer quarter: a little wider than the deck so the solid part matches it.
      const width = (Number(board.object.userData.width) || 0.5) * 1.1;
      if (length >= 0.02 && length <= 3 && snowAt(middle, this.bare)) this.snowGround.stamp('stroke', middle.x, middle.z, Math.atan2(dx, dz), width, length + 0.08);
      // A little snow blown up behind the board at speed.
      if (this.snowPlay && !this.reducedMotion && speed > 3 && snowAt({ x: state.x, z: state.z }, this.bare) && Math.random() < speed / 40) {
        const at = { x: state.x - state.vx * 0.08, y: this.outsideData.groundY + state.y + 0.05, z: state.z - state.vz * 0.08 };
        this.snowPlay.puff(at, 3, 0.05, { x: -state.vx * 0.15, y: 0.6, z: -state.vz * 0.15 }, 1.2);
      }
    }
    this.boardTrail = now;
  }

  /**
   * The rider over the idle clip: standing across the board like a skateboarder (boardPose.ts), leaning over the toes or
   * heels into the turns and towards the nose when speeding up, the knees taking the landings. It blends in once the
   * character lands on the board and out as it jumps off.
   */
  private poseBoardRider(delta: number): void {
    const model = this.model;
    const state = this.boardState;
    for (const [bone, { clip, posed }] of this.boardBones) if (bone.quaternion.equals(posed)) bone.quaternion.copy(clip);
    this.boardBones.clear();
    const pelvis = this.boardPelvis;
    if (pelvis && pelvis.bone.position.equals(pelvis.posed)) pelvis.bone.position.copy(pelvis.clip);
    this.boardPelvis = undefined;
    const target = this.boardPhase === 'riding' ? 1 : 0;
    this.boardWeight += (target - this.boardWeight) * (1 - Math.exp(-delta * (target ? 9 : 16)));
    if (target === 0 && this.boardWeight < 0.01) this.boardWeight = 0;
    if (!model || !state || !this.board || this.boardWeight <= 0) return;
    const speed = boardSpeed(state);
    const clamp = (value: number) => Math.max(-0.3, Math.min(0.3, value));
    // Turning left (towards the rider's heels) leans back; speeding up leans towards the nose (the rider's left).
    leanStep(this.boardLean, { pitch: clamp(-state.turn * speed * 0.05), roll: clamp(state.accel * 0.035) }, delta);
    const touched = BOARD_BONES.map((name) => model.getObjectByName(name)).filter((bone): bone is Object3D => !!bone);
    for (const bone of touched) this.boardBones.set(bone, { clip: bone.quaternion.clone(), posed: new Quaternion() });
    const bone = model.getObjectByName('pelvis');
    if (bone) this.boardPelvis = { bone, clip: bone.position.clone(), posed: new Vector3() };
    this.board.object.updateMatrixWorld(true);
    const forward = new Vector3(Math.sin(state.heading), 0, Math.cos(state.heading));
    poseBoard(model, {
      front: this.board.front.getWorldPosition(new Vector3()),
      back: this.board.back.getWorldPosition(new Vector3()),
      tilt: new Quaternion().setFromAxisAngle(forward, -state.bank),
      lean: this.boardLean,
      dip: Math.max(-0.03, Math.min(0.12, state.dip)),
      weight: this.boardWeight,
    });
    for (const [part, entry] of this.boardBones) entry.posed.copy(part.quaternion);
    if (this.boardPelvis) this.boardPelvis.posed.copy(this.boardPelvis.bone.position);
  }

  /** The hoverboard's hum: louder and higher with speed, quiet in the air. */
  private updateBoardSound(): void {
    const sounds = this.options.sounds;
    const state = this.boardState;
    if (!sounds) return;
    if (!this.onBoard || !state) {
      sounds.loop('hover', 0);
      return;
    }
    const speed = Math.min(boardSpeed(state) / this.boardSpec.maxSpeed, 1);
    // Each board its own hum: the snow one's whirr of air, the silver one's electric whine.
    const [hum, still] = this.board?.kind === 'silver' ? ['hoverSilver', 'hover'] as const : ['hover', 'hoverSilver'] as const;
    sounds.loop(still, 0);
    sounds.loop(hum, this.boardPhase === 'riding' ? 0.25 + speed * 0.5 : 0.15, state.airborne ? 0.8 : speed);
  }

  /** Half the soda drops in low quality or with reduced motion. */
  private nitroDensity(): number {
    return this.quality === 'low' || this.reducedMotion ? 0.5 : 1;
  }

  /**
   * The nitro's show: a pop and a gush when it lights (the caps fly off the first time), the jet and the fizz while it
   * pushes, the bottles emptying with the fuel; `data-nitro` (none | boosting | empty) and `data-fuel`.
   */
  private updateNitro(delta: number): void {
    const rig = this.circuit?.chair;
    const state = this.chairDrive;
    const spray = this.spray;
    if (!rig || !state || !spray || !this.outsideData) return;
    const boosting = state.boosting;
    const back = new Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
    const carried = new Vector3(state.vx, state.vy, state.vz);
    const lit = boosting && !this.wasBoosting;
    if (lit) {
      this.sound('pop');
      if (!this.capsPopped) {
        for (const bottle of rig.bottles) if (bottle.cap) spray.launchCap(bottle.cap, back, carried);
        // The sleigh's thruster has no cap: it only roars into life.
        this.capsPopped = true;
      }
    }
    if (boosting) spray.emit(rig.bottles.map((bottle) => bottle.nozzle.getWorldPosition(new Vector3())), back, carried, delta, lit);
    // Christmas: gifts tumble off the sleigh's sack while the thruster blows.
    if (this.sleigh && boosting) {
      this.giftIn -= delta;
      if (this.giftIn <= 0) {
        this.giftIn = XMAS.every * (0.7 + Math.random() * 0.6);
        this.dropGift(state);
      }
    } else this.giftIn = XMAS.every * 0.3;
    this.wasBoosting = boosting;
    this.options.sounds?.loop('fizz', boosting ? 0.9 : 0, 0.4 + state.fuel * 0.6);
    for (const bottle of rig.bottles) if (bottle.liquid) bottle.liquid.scale.y = Math.max(0.03, state.fuel);
    spray.update(delta, this.outsideData.groundY);
    const nitro = boosting ? 'boosting' : state.fuel < NITRO.restart ? 'empty' : 'none';
    if (this.host.dataset.nitro !== nitro) this.host.dataset.nitro = nitro;
    const fuel = state.fuel.toFixed(2);
    if (this.host.dataset.fuel !== fuel) this.host.dataset.fuel = fuel;
  }

  /** What the feet are on: the room's wooden floor, the crossroads green or the outside ground. */
  private stepSound(): SoundName {
    const position = this.model?.position;
    const data = this.outsideData;
    if (!position || !data) return 'stepWood';
    const { platform } = data;
    if (position.x >= platform.minX && position.x <= platform.maxX && position.z >= platform.minZ && position.z <= platform.maxZ) return 'stepWood';
    const lamp = data.lamppost?.position;
    if (lamp && Math.hypot(position.x - lamp.x, position.z - lamp.z) < CROSSROADS_GREEN) return 'stepGrass';
    // Christmas: crunching snow, the bare road as ever.
    if (this.snowGround && snowAt(position, this.bare)) return 'stepSnow';
    return 'stepGround';
  }

  /** Sign zones: the fence of the zone the character walks into rises; leaving it (or jumping out) lowers it. */
  private checkSign(): void {
    if (!this.outsideData || !this.areas || !this.model || this.controller?.airborne) return;
    const sign = signAt({ x: this.model.position.x, z: this.model.position.z }, this.zones, this.sign);
    if (sign?.id === this.sign) return;
    this.sign = sign?.id;
    if (sign) this.sound('zone');
    this.areas.show(sign?.id);
    this.host.dataset.sign = sign?.id ?? 'none';
    this.emitSign();
  }

  /** The HUD link for the link zone the character stands in (reset zones only need Enter on the ground). */
  private emitSign(): void {
    const sign = this.zones.find((entry) => entry.id === this.sign);
    this.events.sign?.(sign?.kind === 'link' ? { id: sign.id, link: sign.link, label: signText(sign).label } : null);
  }

  /** A link zone opens its site in a new tab; a reset zone puts its pieces back (Enter in the zone, or a click on it or the board). */
  private openSign(id: string | undefined): void {
    const sign = id ? this.zones.find((entry) => entry.id === id) : undefined;
    if (!sign) return;
    this.areas?.pulse(sign.id);
    this.sound(sign.kind === 'reset' ? 'reset' : 'open');
    if (sign.kind === 'reset') {
      if (sign.target === 'targets') this.resetTargets();
      else if (sign.target) this.physics?.reset(sign.target);
      if (sign.target === 'circuit') {
        // The circuit's reset puts back the brick wall at its end too.
        this.physics?.reset('wall');
        this.resetCircuit();
      }
      if (sign.target === 'tech') this.checkTech();
      if (this.physics) this.pieces?.sync(this.physics.bodies, true);
      this.syncFlaps(true);
      this.reportLetters();
      return;
    }
    openLink(sign.link);
  }

  private readonly onLanguage = (): void => {
    if (this.disposed) return;
    this.areas?.setLanguage();
    this.floorTexts?.paint();
    this.countdown?.paint();
    this.signpost?.paint();
    this.about?.paint();
    this.graffiti?.setLanguage(getLanguage());
    this.targetsView?.paint();
    this.likeKey?.view.paint();
    this.bubble?.setLanguage();
    const shouting = this.shout?.current as ShoutId | undefined;
    if (shouting) this.shout?.setWords(this.shoutWords(shouting));
    this.notice = { text: '', until: 0 };
    if (this.sign) this.emitSign();
  };

  /** Screen position (CSS px) of the current sign zone's centre, for tests and tooling. */
  private reportSign(): void {
    const center = this.sign && this.renderer ? this.areas?.center(this.sign) : undefined;
    let value = 'none';
    if (center && this.renderer) {
      const point = center.project(this.view);
      const bounds = this.renderer.domElement.getBoundingClientRect();
      value = `${Math.round(bounds.left + (point.x + 1) / 2 * bounds.width)},${Math.round(bounds.top + (1 - point.y) / 2 * bounds.height)}`;
    }
    if (this.host.dataset.signArea !== value && this.outside) this.host.dataset.signArea = value;
  }

  /** Feet step down onto the outside ground or up onto the room floor over a few frames, not in one jump. */
  private updateElevation(delta: number): void {
    if (!this.model || !this.outsideData) return;
    if (this.riding || this.onBoard) {
      // On the office chair the seat carries the character (over ramps and through the air), on the hoverboard the board.
      this.elevation = this.model.position.y;
      const carried = this.elevation.toFixed(2);
      if (this.host.dataset.elevation !== carried) this.host.dataset.elevation = carried;
      return;
    }
    const target = groundAt({ x: this.model.position.x, z: this.model.position.z }, this.outsideData);
    if (this.reducedMotion || Math.abs(target - this.elevation) < 1e-3) this.elevation = target;
    else this.elevation += (target - this.elevation) * (1 - Math.exp(-delta * STEP_RATE));
    this.model.position.y = this.elevation;
    const value = this.elevation.toFixed(2);
    if (this.host.dataset.elevation !== value) this.host.dataset.elevation = value;
  }

  /** Piece physics, thrown laptops, the character's blob shadow outside the room, and the ground that follows the view. */
  private updateOutside(delta: number): void {
    if (!this.model || !this.outsideData || !this.shadows) return;
    const { x, z } = this.model.position;
    // On the hoverboard the character's pusher sweeps from the ground under the board, so it knocks snowmen over too.
    const ground = this.onBoard && this.boardState ? this.outsideData.groundY + this.boardState.y : undefined;
    const lift = ground === undefined ? this.controller?.lift ?? 0 : Math.max(0, this.elevation - ground);
    if (this.physics && this.physics.step(delta, { x, y: ground ?? this.elevation + lift, z }, this.chairPusher)) {
      this.pieces?.sync(this.physics.bodies);
      this.syncFlaps();
      this.reportLetters();
      this.checkTech();
    }
    this.syncBags();
    if (this.easter) {
      this.wearEgg(delta);
      this.easter.sync(this.physics);
      this.easter.update(delta, { x, z }, this.reducedMotion);
    }
    this.targetsView?.update(delta, this.reducedMotion);
    this.updateReveal(delta);
    if (this.thrown.length || this.physics?.retired.length) this.syncThrown(delta);
    if (this.chickRain && this.physics) {
      this.chickRain.update(delta, this.physics);
      const chicks = String(this.chickRain.count);
      if (this.host.dataset.chicks !== chicks) this.host.dataset.chicks = chicks;
    }
    if (this.sky && this.model) this.sky.update(delta, { x: this.model.position.x, z: this.model.position.z }, this.reducedMotion);
    if (this.candyBurst && this.physics) {
      this.candyBurst.update(delta, this.physics, this.reducedMotion);
      const candies = String(this.candyBurst.candies);
      if (this.host.dataset.candies !== candies) this.host.dataset.candies = candies;
      const smashed = String(this.candyBurst.smashes);
      if (this.host.dataset.smashed !== smashed) this.host.dataset.smashed = smashed;
    }
    this.updateDog(delta);
    if (this.elevation < -1e-3 || groundAt({ x, z }, this.outsideData) < 0) {
      const fade = 1 - lift / 0.8;
      this.shadows.set(CHARACTER_SHADOW, x, z, 0, 0.8 * (1 - lift * 0.4), 0.8 * (1 - lift * 0.4), 0.5 * fade);
    } else {
      this.shadows.hide(CHARACTER_SHADOW);
    }
    this.shadows.flush();
  }

  /**
   * The punching bags turn round their hooks with their bodies (hanging still until the physics is loaded), their blob
   * shadows under the bags' middles; `data-bags` is each bag's swing from the vertical, in degrees.
   */
  private syncBags(): void {
    if (!this.bags.length || !this.shadows) return;
    const swing: string[] = [];
    for (const [index, { bag, rest, block }] of this.bags.entries()) {
      const turn = this.physics?.bags[index]?.quaternion;
      const swung = turn ? new Quaternion(turn.x, turn.y, turn.z, turn.w) : new Quaternion();
      bag.object.quaternion.copy(swung).multiply(rest);
      const down = new Vector3(0, -bag.centre, 0).applyQuaternion(swung);
      // Where the bag's axis crosses the character's chest height; swung up past it, the character walks under.
      const axis = new Vector3(0, -1, 0).applyQuaternion(swung);
      const chest = (this.outsideData?.groundY ?? 0) + BAG_PUSH.chest;
      const along = axis.y < -0.05 ? (chest - bag.pivot.y) / axis.y : Infinity;
      const inside = Math.abs(along - bag.centre) <= bag.length / 2;
      const x = bag.pivot.x + axis.x * along;
      const z = bag.pivot.z + axis.z * along;
      const half = inside ? BAG_PUSH.block : 0;
      block.minX = inside ? x - half : 1e6;
      block.maxX = inside ? x + half : 1e6;
      block.minZ = inside ? z - half : 1e6;
      block.maxZ = inside ? z + half : 1e6;
      this.shadows.set(this.bagShadow + index, bag.pivot.x + down.x, bag.pivot.z + down.z, 0, 0.75, 0.75, 0.4);
      swing.push(`${bag.id}:${Math.round(Math.acos(Math.min(1, -down.y / bag.centre)) * 180 / Math.PI)}`);
    }
    const value = swing.join(',');
    if (value !== this.bagSwing) {
      this.bagSwing = value;
      this.host.dataset.bags = value;
    }
  }

  /** Floor keys go down under the character's feet and spring back up when it steps off (not while airborne). */
  private updateKeys(delta: number): void {
    if (!this.floorKeys.length || !this.model || !this.pieces) return;
    const feet = { x: this.model.position.x, z: this.model.position.z };
    const grounded = !this.controller?.airborne;
    const pressed: string[] = [];
    for (const key of this.floorKeys) {
      const down = grounded && onKey(feet, key.area, FOOT_RADIUS);
      if (down) pressed.push(key.name);
      const depth = pressStep(key.depth, down, delta, this.reducedMotion);
      if (depth === key.depth) continue;
      if (key.depth === 0 && depth > 0) this.sound('floorKey');
      key.depth = depth;
      const { position, quaternion } = key.piece;
      this.pieces.set(key.index, { position: { x: position.x, y: position.y - KEY_SINK * depth, z: position.z }, quaternion });
    }
    const value = pressed.join(',') || 'none';
    if (value !== this.pressedKeys) {
      this.pressedKeys = value;
      this.host.dataset.keys = value;
    }
  }

  /**
   * The like key sinks under the character's feet like the floor keys; pressed all the way, it likes the project
   * once per press (the counter itself allows one like a day). Not before START.
   */
  private updateLikeKey(delta: number): void {
    const key = this.likeKey;
    const counter = this.options.likes;
    if (!key || !counter || !this.model) return;
    key.view.update(delta);
    const feet = { x: this.model.position.x, z: this.model.position.z };
    const down = !this.controller?.airborne && onKey(feet, key.view.area, FOOT_RADIUS);
    const depth = pressStep(key.depth, down, delta, this.reducedMotion);
    if (depth !== key.depth) {
      if (key.depth === 0 && depth > 0) this.sound('floorKey');
      key.depth = depth;
      key.view.setSink(KEY_SINK * depth);
    }
    if (!down) key.counted = false;
    else if (!key.counted && depth > 0.9 && this.keyboard?.enabled) {
      key.counted = true;
      if (!counter.liked) {
        void counter.like().then((counted) => {
          if (!counted || this.disposed) return;
          key.view.burst(this.reducedMotion);
          this.sound('pop');
        });
      }
    }
    const pressed = down ? 'down' : 'up';
    if (this.host.dataset.likeKey !== pressed) this.host.dataset.likeKey = pressed;
  }

  /**
   * Season pins: they bob and turn on the map, and one is picked up when the character (walking, riding or on the
   * board) passes over it, once the keys work (after START). `data-season-pins` lists those still lying there.
   */
  private updatePins(delta: number): void {
    const pins = this.seasonPins;
    if (!pins || !this.model) return;
    pins.update(delta);
    if (!this.keyboard?.enabled) return;
    const { x, z } = this.model.position;
    for (const pin of pins.waiting) {
      if (!pinReached(pin, x, z)) continue;
      pins.take(pin.id, this.reducedMotion);
      this.reportPins();
      this.events.pin?.(pin.id);
    }
  }

  private reportPins(): void {
    const value = this.seasonPins?.waiting.map((pin) => pin.id).join(',') || 'none';
    if (this.host.dataset.seasonPins !== value) this.host.dataset.seasonPins = value;
  }

  /** Toppled name letters and bowling pins (data-letters, data-pins). */
  private reportLetters(): void {
    const fallen = this.physics?.fallen(['name', 'tag']) ?? 0;
    const pins = String(this.physics?.fallen(['bowling']) ?? 0);
    if (this.host.dataset.pins !== pins && this.outside) this.host.dataset.pins = pins;
    // Bricks down in the playground and the circuit's end wall (the album's demolition sticker).
    const bricks = String(this.physics?.fallen(['bricks', 'wall']) ?? 0);
    if (this.host.dataset.bricks !== bricks && this.outside) this.host.dataset.bricks = bricks;
    if (fallen === this.fallenLetters) return;
    this.fallenLetters = fallen;
    this.host.dataset.letters = String(fallen);
  }

  /**
   * The speech bubble over the head: while a seat is in reach (free movement only) it offers sitting down; seated with
   * the laptop put away (not on the office chair, which has none) it offers taking the laptop out. Placed on the
   * screen each frame, over the head bone while seated.
   */
  private updateBubble(): void {
    if (!this.bubble || !this.model || !this.renderer) return;
    const interaction = this.interaction;
    const near = this.nearSeat && !this.throwing && !this.strike && interaction?.phase === 'free' && this.isLocomotion(this.activeClip);
    const seated = !near && interaction?.phase === 'seated' && interaction.state.stage === 'seated' && !!interaction.seat && interaction.seat.seat !== 'office';
    if (!near && !seated) {
      this.bubble.update(false);
      return;
    }
    const point = this.model.position.clone().setY(this.model.position.y + BUBBLE_HEIGHT);
    if (seated) {
      this.headBone ??= this.model.getObjectByName('head') ?? undefined;
      if (this.headBone) point.setY(this.headBone.getWorldPosition(this.bubblePoint).y + SEATED_BUBBLE_LIFT);
    }
    point.project(this.view);
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    this.bubble.update(true, (point.x + 1) / 2 * width, (1 - point.y) / 2 * height, seated ? 'laptop' : 'sit');
  }

  /**
   * The comic burst beside the head while the character walks near a landmark of the about-me plaza (not seated or
   * riding), placed on the screen each frame; it rises over the seat bubble when both show.
   */
  private updateShout(): void {
    if (!this.shout || !this.model) return;
    const { x, z } = this.model.position;
    const free = this.interaction?.phase === 'free' && !this.riding;
    const id = free ? shoutAt({ x, z }, this.shoutSpots, this.shout.current as ShoutId | undefined) : undefined;
    if (!id) {
      this.shout.update(undefined);
      return;
    }
    if (id !== this.shout.current) this.sound('pop');
    const point = this.model.position.clone().setY(this.model.position.y + BUBBLE_HEIGHT).project(this.view);
    const lift = this.host.dataset.bubble === 'shown' ? 44 : 0;
    this.shout.update(id, this.shoutWords(id), (point.x + 1) / 2 * this.host.clientWidth, (1 - point.y) / 2 * this.host.clientHeight - lift);
  }

  /** What the character shouts at a landmark, in the current language (the bust greets differently on Halloween). */
  private shoutWords(id: ShoutId): string {
    const key = id === 'bust' && this.halloween ? 'shout.bustHalloween' : id === 'bust' && this.christmas ? 'shout.bustChristmas' : `shout.${id}` as const;
    return t(key, { years: String(experienceYears()) });
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    this.pointerStart = { x: event.clientX, y: event.clientY };
  };

  /** A click (not a drag of the orbit) on a sign or its floor zone opens its site in a new tab. */
  private readonly onPointerUp = (event: PointerEvent): void => {
    const start = this.pointerStart;
    this.pointerStart = undefined;
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return;
    this.openSign(this.signUnder(event.clientX, event.clientY));
  };

  /** Hover is resolved once per frame at most, however fast pointer events arrive. */
  private readonly onPointerMove = (event: PointerEvent): void => {
    this.hover = { x: event.clientX, y: event.clientY };
  };

  private updateHover(): void {
    if (!this.hover || !this.renderer) return;
    const cursor = this.signUnder(this.hover.x, this.hover.y) ? 'pointer' : '';
    this.hover = undefined;
    if (this.renderer.domElement.style.cursor !== cursor) this.renderer.domElement.style.cursor = cursor;
  }

  private signUnder(clientX: number, clientY: number): string | undefined {
    if (!this.areas || !this.renderer || !this.ready) return undefined;
    const bounds = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set((clientX - bounds.left) / bounds.width * 2 - 1, -((clientY - bounds.top) / bounds.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.view);
    return this.areas.hit(this.raycaster)?.id;
  }

  /** Where the room camera should look: the character (at the room's mid height), or the model centre in the studio. */
  private focusTarget(): Vector3 {
    if (!this.room || !this.model) return this.center.clone();
    return new Vector3(this.model.position.x + this.focusOffset.x, this.center.y, this.model.position.z + this.focusOffset.z);
  }

  /** Recording mode: aim the game camera this far (m, on the ground) from the character; 0, 0 centres it again. */
  setFocusOffset(x: number, z: number): void {
    this.focusOffset = { x, z };
  }

  /** Move camera and orbit target together towards the character, keeping the current angle and zoom. */
  private followCharacter(delta: number): void {
    if (!this.room || !this.model || !this.controls) return;
    const target = this.focusTarget();
    const before = this.focus.clone();
    if (this.reducedMotion) this.focus.copy(target);
    else {
      // On a hoverboard the camera keeps up harder, so the silver one at full speed stays near the middle of the view.
      const speed = this.onBoard && this.boardState ? boardSpeed(this.boardState) : 0;
      const rate = Math.max(FOLLOW_RATE, speed / BOARD_LAG);
      this.focus.lerp(target, 1 - Math.exp(-delta * rate));
    }
    const shift = this.focus.clone().sub(before);
    if (shift.lengthSq() === 0) return;
    this.camera.position.add(shift);
    this.controls.target.add(shift);
  }

  /** The camera that draws the picture: the recording camera while a shot is on, the game camera otherwise. */
  private get view(): Camera {
    return this.cineOn && this.cine ? this.cine.camera : this.camera;
  }

  /** The character's facing as a turn about Y (0 faces +Z). */
  private facing(): number {
    if (!this.model) return 0;
    const direction = this.model.getWorldDirection(new Vector3());
    return Math.atan2(direction.x, direction.z);
  }

  /**
   * Recording shots for promotional videos (room page with `?cine`): a shot draws the picture through a perspective
   * camera round the character while the game camera keeps running underneath, so the keys move the character as
   * always; 'game' goes back to the game camera. Hook `data-cine` (shot name or game).
   */
  setCineShot(shot: CineShot | 'game'): void {
    if (this.disposed || !this.room) return;
    if (shot === 'game') {
      this.cineOn = false;
    } else {
      if (!this.cine) {
        this.cine = new CineCamera();
        this.cine.resize(Math.max(this.host.clientWidth, 1) / Math.max(this.host.clientHeight, 1));
      }
      this.cine.setShot(shot, !this.cineOn, this.facing());
      this.cineOn = true;
    }
    this.host.dataset.cine = this.cineOn ? shot : 'game';
  }

  /** Cut mode (shots jump at once) or glide mode; returns the new mode. */
  toggleCineCut(): boolean {
    if (!this.cine) this.cine = new CineCamera();
    this.cine.cut = !this.cine.cut;
    this.host.dataset.cineCut = String(this.cine.cut);
    return this.cine.cut;
  }

  /** Keep the recording camera where it is, only turning to the character (or let it follow the shot again). */
  toggleCineFreeze(): boolean {
    if (!this.cine || !this.cineOn) return false;
    this.cine.frozen = !this.cine.frozen;
    this.host.dataset.cineFrozen = String(this.cine.frozen);
    return this.cine.frozen;
  }

  /** Fixed isometric camera that follows the character, or the free limited orbit. */
  setCameraMode(mode: CameraMode): void {
    if (this.disposed || !['follow', 'free'].includes(mode)) return;
    this.cameraMode = mode;
    this.applyCameraMode();
    if (mode === 'follow' && this.ready) this.setView('three-quarter');
  }

  private applyCameraMode(): void {
    if (!this.controls) return;
    const locked = this.inRoom && this.cameraMode === 'follow';
    this.controls.enableRotate = !locked;
    this.controls.enableZoom = !locked;
    this.host.dataset.camera = this.inRoom ? this.cameraMode : 'studio';
  }

  private createFloor(y: number): void {
    const radius = Math.max(Math.hypot(this.bounds.x, this.bounds.z) * 0.85, this.bounds.y * 0.48);
    this.floor = new Mesh(
      new CircleGeometry(radius, 96),
      new MeshStandardMaterial({ color: 0x302839, roughness: 0.96, metalness: 0 }),
    );
    this.floor.name = 'PresentationFloor';
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.set(this.center.x, y - 0.008, this.center.z);
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);
  }

  private frameLights(): void {
    const size = Math.max(this.bounds.length(), 1);
    this.key.position.copy(this.center).add(new Vector3(1.2, 2, 1.8).multiplyScalar(size));
    this.fill.position.copy(this.center).add(new Vector3(-1.5, 1, 1.2).multiplyScalar(size));
    this.rim.position.copy(this.center).add(new Vector3(1, 1.6, -1.5).multiplyScalar(size));
    for (const light of [this.key, this.fill, this.rim]) light.target.position.copy(this.center);
    const shadow = this.key.shadow.camera;
    shadow.left = shadow.bottom = -size;
    shadow.right = shadow.top = size;
    shadow.near = 0.1;
    shadow.far = size * 8;
    shadow.updateProjectionMatrix();
  }

  setView(preset: ViewPreset): void {
    const directions: Record<ViewPreset, Vector3> = {
      front: new Vector3(0, 0.04, 1),
      left: new Vector3(1, 0.04, 0),
      right: new Vector3(-1, 0.04, 0),
      back: new Vector3(0, 0.04, -1),
      'three-quarter': new Vector3(0.8, 0.2, 1),
    };
    if (this.inRoom) {
      // Isometric diorama angles; presets that would look through a wall fall back to the corner view.
      directions.front = new Vector3(0.35, 0.95, 1);
      directions.left = new Vector3(1, 0.95, 0.35);
      directions.right = directions.back = directions['three-quarter'] = ROOM_VIEW.clone();
    }
    const damping = this.controls?.enableDamping;
    const center = this.room ? this.focus : this.center;
    if (this.controls) {
      this.controls.enableDamping = false;
      this.controls.update();
      this.controls.target.copy(center);
    }
    this.camera.position.copy(center).add(directions[preset].normalize().multiplyScalar(this.cameraDistance));
    // The fixed room camera starts at the widest zoom of the orbit (a little closer on a touch screen), or the one chosen.
    this.zoomGoal = undefined;
    this.camera.zoom = this.inRoom && this.cameraMode === 'follow' && this.controls ? this.followZoom(this.controls) : 1;
    this.camera.lookAt(center);
    this.camera.updateProjectionMatrix();
    this.controls?.update();
    if (this.controls) this.controls.enableDamping = damping ?? !this.reducedMotion;
  }

  private followZoom(controls: OrbitControls): number {
    const zoom = this.roomZoom ?? (this.options.touch ? TOUCH_ZOOM : controls.minZoom);
    return Math.min(controls.maxZoom, Math.max(controls.minZoom, zoom));
  }

  /** Zoom in (factor > 1) or out within the orbit's limits; in the room it eases there and the follow camera keeps it. */
  zoom(factor: number): void {
    if (!this.ready || this.contextLost || !this.controls) return;
    const { minZoom, maxZoom } = this.controls;
    const goal = Math.min(maxZoom, Math.max(minZoom, (this.zoomGoal ?? this.camera.zoom) * factor));
    if (this.inRoom) this.roomZoom = goal;
    if (!this.inRoom || this.reducedMotion) {
      this.zoomGoal = undefined;
      this.setZoom(goal);
    } else {
      this.zoomGoal = goal;
    }
  }

  private setZoom(zoom: number): void {
    this.camera.zoom = zoom;
    this.camera.updateProjectionMatrix();
    this.controls?.update();
    this.onCameraChange();
  }

  /** Ease the camera towards the zoom the buttons asked for. */
  private easeZoom(delta: number): void {
    if (this.zoomGoal === undefined) return;
    const gap = this.zoomGoal - this.camera.zoom;
    if (Math.abs(gap) < 1e-3) {
      this.setZoom(this.zoomGoal);
      this.zoomGoal = undefined;
      return;
    }
    this.setZoom(this.camera.zoom + gap * (1 - Math.exp(-delta * ZOOM_RATE)));
  }

  setLight(preset: LightPreset): void {
    const violet = preset === 'violet';
    if (this.inRoom) {
      // Night mood comes from the room's own lamp, LED and screen lights; the studio rig only fills in.
      this.key.color.set(violet ? 0x9d82ff : 0xfff0e0);
      this.key.intensity = violet ? 0.55 : 1.8;
      this.fill.color.set(violet ? 0x6f5bd6 : 0xdbe4ff);
      this.fill.intensity = violet ? 0.35 : 1.0;
      this.rim.intensity = 0;
      this.ambient.color.set(violet ? 0x7a5cc4 : 0xf2edff);
      this.ambient.intensity = violet ? 0.45 : 1.2;
      this.ground?.setLight(violet);
      if (this.halloween) {
        // Halloween's moonlit night: a cold blue moon, violet fill and a dim sky; the carved faces and the brew glow.
        this.key.color.set(0xaab8ff);
        this.key.intensity = 1.25;
        this.fill.color.set(0x7a55d8);
        this.fill.intensity = 0.65;
        this.ambient.color.set(0x7262b0);
        this.ambient.intensity = 0.75;
        this.ground?.setNight();
      }
      if (this.christmas) {
        // Christmas' winter dusk: a cool blue key light, lavender fill and a soft blue sky, so the bulbs and the snow glow.
        this.key.color.set(0xc6d6ff);
        this.key.intensity = 1.55;
        this.fill.color.set(0x9a8ce0);
        this.fill.intensity = 0.8;
        this.ambient.color.set(0x9fb0e0);
        this.ambient.intensity = 0.95;
      }
      this.host.dataset.light = preset;
      return;
    }
    this.key.color.set(violet ? 0xc4a2ff : 0xfff2e5);
    this.key.intensity = violet ? 2.6 : 3.4;
    this.fill.color.set(violet ? 0x8c83ff : 0xdbe4ff);
    this.fill.intensity = violet ? 1.7 : 2.3;
    this.rim.color.set(violet ? 0xc244ff : 0xe0d1ff);
    this.rim.intensity = violet ? 5 : 3;
    this.ambient.color.set(violet ? 0x9e7bd4 : 0xf2edff);
    this.ambient.intensity = violet ? 1.1 : 2.2;
    this.host.dataset.light = preset;
    if (this.floor) this.floor.material.color.copy(new Color(violet ? 0x362942 : 0x302839));
  }

  /** Pixel ratio range and shadows for a quality preset; applies live, without reloading the scene. */
  setQuality(quality: QualityId): void {
    if (this.disposed) return;
    this.quality = quality;
    if (this.spray) this.spray.density = this.nitroDensity();
    this.snowFall?.setCount(this.snowCount());
    const profile = QUALITY[quality];
    const range = ratioRange(quality, window.devicePixelRatio);
    this.pixelRatio = Math.min(range.max, Math.max(range.min, quality === 'auto' ? this.pixelRatio : range.max));
    this.framesSinceAdjust = 0;
    // Only the key light casts shadows. Toggling castShadow recompiles the lit materials on the next frame.
    this.key.castShadow = profile.shadows;
    if (this.key.shadow.mapSize.x !== profile.shadowSize) {
      this.key.shadow.mapSize.set(profile.shadowSize, profile.shadowSize);
      this.key.shadow.map?.dispose();
      this.key.shadow.map = null;
    }
    this.host.dataset.quality = quality;
    this.host.dataset.shadows = String(profile.shadows);
    this.resize();
  }

  /** The key the sign zones' labels show: ENTER, a gamepad button, or none on a touch screen. */
  setOpenKey(key: string): void {
    this.openKeyLabel = key;
    this.areas?.setOpenKey(key);
  }

  /** The page's actions: the keyboard, which the touch controls and a gamepad feed too. */
  get input(): KeyboardInput | undefined {
    return this.keyboard;
  }

  /** Keys drive the character only while this is on (the room page holds them until START is pressed). */
  setInputEnabled(enabled: boolean): void {
    if (!this.keyboard) return;
    this.keyboard.enabled = enabled;
    if (!enabled) this.keyboard.clear();
  }

  /**
   * Freeze the world (no simulation, no drawing, no keys) while something covers the whole screen, such as the laptop's
   * desktop; the looping sounds fall silent.
   */
  setPaused(paused: boolean): void {
    if (this.disposed || this.paused === paused) return;
    this.paused = paused;
    this.host.dataset.paused = String(paused);
    this.setInputEnabled(!paused);
    if (paused) {
      this.options.sounds?.loop('rolling', 0);
      this.options.sounds?.loop('fizz', 0);
      this.options.sounds?.loop('hover', 0);
    }
    this.resetDelta();
  }

  get isPaused(): boolean {
    return this.paused;
  }

  /** The outside signs' links (portfolio, GitHub, LinkedIn), for the laptop's desktop shortcuts; empty until loaded. */
  get signLinks(): SignLink[] {
    return (this.outsideData?.signs ?? []).filter((sign) => sign.kind === 'link').map(({ id, link, label }) => ({ id, link, label }));
  }

  /** Close the laptop the character is using (the desktop was shut down); false when there is none open. */
  closeLaptop(): boolean {
    const interaction = this.interaction;
    if (!interaction || interaction.phase !== 'seated' || interaction.state.stage !== 'typing') return false;
    const done = interaction.laptopPress();
    this.host.dataset.interaction = interaction.state.stage;
    return done;
  }

  setReducedMotion(enabled: boolean): void {
    if (this.disposed) return;
    this.reducedMotion = enabled;
    if (this.spray) this.spray.density = this.nitroDensity();
    if (this.controls) this.controls.enableDamping = !enabled;
    this.areas?.setReducedMotion(enabled);
    this.host.dataset.reducedMotion = String(enabled);
  }

  setWireframe(enabled: boolean): void {
    this.wireframe = enabled;
    const apply = (object: Object3D) => {
      if (!(object instanceof Mesh)) return;
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if ('wireframe' in material) material.wireframe = enabled;
      }
    };
    this.model?.traverse(apply);
    this.room?.traverse(apply);
    this.outside?.traverse(apply);
    this.host.dataset.wireframe = String(enabled);
  }

  private isLocomotion(clip: string): boolean {
    return LOCOMOTION.has(clip) || clip in CLIP_ALTERNATIVES;
  }

  /** The clip that plays for a gait: the chosen one when this model has it, else the procedural one (or walk). */
  private gaitClip(gait: Gait): string {
    if (this.actions.has(this.gait[gait])) return this.gait[gait];
    return this.actions.has(gait) ? gait : 'walk';
  }

  /** Clip rates and jump timing follow the clips in use; hooks data-walk-clip/data-run-clip/data-jump-clip. */
  private syncGait(): void {
    const controller = this.controller!;
    const walk = this.gaitClip('walk');
    const run = this.gaitClip('run');
    const jump = this.gaitClip('jump');
    controller.walkClipSpeed = CLIP_ALTERNATIVES[walk]?.speed ?? WALK_CLIP_SPEED;
    controller.runClipSpeed = CLIP_ALTERNATIVES[run]?.speed ?? RUN_CLIP_SPEED;
    if (!controller.jumping) controller.jumpSpec = CLIP_ALTERNATIVES[jump]?.jump ?? JUMP;
    for (const [key, clip] of [['walkClip', walk], ['runClip', run], ['jumpClip', jump]] as const) {
      if (this.host.dataset[key] !== clip) this.host.dataset[key] = clip;
    }
  }

  /** Which clip plays while walking, running or jumping with the keyboard: the procedural one or a matching alternative. */
  setGaitClip(gait: Gait, name: string): void {
    if (this.disposed || (name !== gait && CLIP_ALTERNATIVES[name]?.gait !== gait)) return;
    const previous = this.gaitClip(gait);
    this.gait[gait] = name;
    if (!this.controller) return;
    this.syncGait();
    const next = this.gaitClip(gait);
    if (gait !== 'jump' && this.activeClip === previous && this.driving && next !== previous) this.selectClip(next);
  }

  /** A clip picked by hand in the UI: it takes over from any seat interaction in progress. */
  chooseClip(name: string): void {
    this.throwing = false;
    this.cancelStrike();
    this.dropHeldLaptop();
    if (this.interaction && this.interaction.phase !== 'free') {
      this.interaction.reset();
      this.syncLaptop(0);
    }
    this.selectClip(name);
  }

  selectClip(name: string, loop = true): void {
    const action = this.actions.get(name);
    if (!action || !this.mixer || this.disposed || name === this.activeClip) return;
    action.setLoop(loop ? LoopRepeat : LoopOnce, Infinity);
    action.clampWhenFinished = !loop;
    const previous = this.actions.get(this.activeClip);
    this.finishFade();
    this.activeClip = name;
    const seat = (clip: string) => clip.match(/_(chair|bed)$/)?.[1] ?? 'spawn';
    const moved = !!this.room && seat(name) !== seat(previous?.getClip().name ?? '');
    this.placeForClip(name);
    action.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
    if (previous && this.playing && !moved) {
      action.crossFadeFrom(previous, 0.2, false);
      this.fadeRemaining = 0.2;
    } else {
      previous?.stop();
    }
    this.resetDelta();
    this.mixer.update(0);
    this.emitAnimation();
  }

  setPlaying(playing: boolean): void {
    if (!this.mixer || this.disposed) return;
    this.playing = playing;
    this.resetDelta();
    this.emitAnimation();
  }

  setAnimationSpeed(speed: number): void {
    if (!this.mixer || this.disposed || ![0.25, 0.5, 1].includes(speed)) return;
    this.speed = speed;
    this.mixer.timeScale = speed;
    this.resetDelta();
    this.emitAnimation();
  }

  scrub(progress: number): void {
    const action = this.actions.get(this.activeClip);
    if (!action || !this.mixer || this.disposed || !Number.isFinite(progress)) return;
    this.playing = false;
    this.finishFade();
    action.time = Math.max(0, Math.min(1000, progress)) / 1000 * action.getClip().duration;
    this.resetDelta();
    this.mixer.update(0);
    this.model?.updateMatrixWorld(true);
    this.emitAnimation();
  }

  private finishFade(): void {
    for (const [name, action] of this.actions) {
      action.stopFading().stopWarping();
      if (name !== this.activeClip) action.stop();
      else action.enabled = true;
    }
    this.actions.get(this.activeClip)?.setEffectiveWeight(1).setEffectiveTimeScale(1);
    this.fadeRemaining = 0;
  }

  private emitAnimation(): void {
    const action = this.actions.get(this.activeClip);
    this.events.animation(action ? {
      clips: [...this.actions.keys()], clip: this.activeClip, playing: this.playing,
      speed: this.speed, time: action.time, duration: action.getClip().duration,
    } : null);
  }

  private readonly resetDelta = (): void => {
    this.lastFrame = undefined;
  };

  /** Frame the whole room box as seen from the isometric corner view, with a small margin. */
  private roomSpan(aspect: number): number {
    const view = ROOM_VIEW.clone().normalize();
    const right = new Vector3(0, 1, 0).cross(view).normalize();
    const up = view.clone().cross(right);
    let width = 0;
    let height = 0;
    for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) {
      const corner = new Vector3(sx * this.bounds.x, sy * this.bounds.y, sz * this.bounds.z);
      width = Math.max(width, Math.abs(corner.dot(right)) * 2);
      height = Math.max(height, Math.abs(corner.dot(up)) * 2);
    }
    return Math.max(height, width / aspect, 0.1) * 1.06;
  }

  private readonly resize = (): void => {
    if (this.disposed || !this.renderer) return;
    const width = Math.max(this.host.clientWidth, 1);
    const height = Math.max(this.host.clientHeight, 1);
    const aspect = width / height;
    const span = this.room
      ? this.roomSpan(aspect)
      : Math.max(this.bounds.y * 1.42, Math.hypot(this.bounds.x, this.bounds.z) * 1.45 / aspect, 0.1);
    this.camera.left = -span * aspect / 2;
    this.camera.right = span * aspect / 2;
    this.camera.top = span / 2;
    this.camera.bottom = -span / 2;
    this.camera.updateProjectionMatrix();
    this.cine?.resize(aspect);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.host.dataset.pixelRatio = this.pixelRatio.toFixed(2);
  };

  private readonly animate = (time: number): void => {
    if (this.disposed || this.contextLost || !this.renderer || document.hidden || this.paused) {
      this.resetDelta();
      return;
    }
    const frame = this.lastFrame === undefined ? undefined : time - this.lastFrame;
    const delta = frame === undefined ? 0 : Math.min(Math.max(frame / 1000, 0), 0.05);
    this.lastFrame = time;
    if (this.preparing) {
      this.resetDelta();
      return;
    }
    if (frame !== undefined) this.adaptResolution(frame);
    if (this.ready && this.room) {
      if (this.onBoard) this.driveBoard(delta);
      else if (this.interaction && this.interaction.phase !== 'free') this.driveInteraction(delta);
      else this.drive(delta);
      this.updateCircuit(delta);
      // The chair moved after the rider was placed for this frame: put the rider back on its seat.
      if (this.riding) this.placeForClip(this.activeClip);
      this.syncLaptop(delta);
      this.updateElevation(delta);
      this.updateOutside(delta);
      this.updateChristmas(delta);
      this.updateKeys(delta);
      this.updateLikeKey(delta);
      this.updatePins(delta);
      this.checkSign();
    }
    if (this.ready && this.mixer && this.playing) {
      this.mixer.update(delta);
      this.updateThrow();
      this.updateStrike(delta);
      this.poseRider(delta);
      this.poseBoardRider(delta);
      if (this.fadeRemaining > 0) {
        this.fadeRemaining -= delta * this.speed;
        if (this.fadeRemaining <= 0) this.finishFade();
      }
      this.emitAnimation();
    }
    if (this.ready && this.room) {
      this.followCharacter(delta);
      this.easeZoom(delta);
      if (this.cineOn && this.cine && this.model) this.cine.update(delta, this.model.position, this.facing(), this.reducedMotion);
      this.updateSounds(delta);
      this.updateBoardSound();
    }
    this.controls?.update();
    this.areas?.update(delta);
    this.about?.update(delta, this.reducedMotion);
    this.updateRubik(delta);
    this.updateHover();
    this.reportSign();
    this.updateBubble();
    this.updateShout();
    this.updateChargeMeter();
    if (this.ground && this.model) this.ground.update(this.view, this.model.position);
    this.renderer.render(this.scene, this.view);
    // The shadow pass holds the programs it found ready now (see compileShadowPass).
    if (this.shadowStandIns.length) for (const material of this.shadowStandIns.splice(0)) material.dispose();
    this.sampleRender(frame);
  };

  /** Draw calls and triangles of the last frame plus the average frame time, reported about twice a second. */
  private sampleRender(frame: number | undefined): void {
    if (!this.renderer || frame === undefined || frame > 250) return;
    const sample = this.sample;
    sample.frames += 1;
    sample.time += frame;
    sample.calls = this.renderer.info.render.calls;
    sample.triangles = this.renderer.info.render.triangles;
    if (sample.time < 500) return;
    const frameMs = sample.time / sample.frames;
    const stats: RenderStats = { fps: 1000 / frameMs, frameMs, pixelRatio: this.pixelRatio, drawCalls: sample.calls, triangles: sample.triangles };
    this.sample = { frames: 0, time: 0, calls: 0, triangles: 0 };
    this.host.dataset.drawCalls = String(stats.drawCalls);
    this.host.dataset.frameMs = frameMs.toFixed(1);
    this.events.render?.(stats);
  }

  private adaptResolution(frame: number): void {
    if (frame > 250) return; // a stall (tab switch, GC) is not a steady frame rate
    this.frameAverage += (frame - this.frameAverage) * 0.05;
    if (++this.framesSinceAdjust < 90) return;
    const next = nextPixelRatio(this.pixelRatio, this.frameAverage, ratioRange(this.quality, window.devicePixelRatio));
    this.framesSinceAdjust = 0;
    if (next === this.pixelRatio) return;
    this.pixelRatio = next;
    this.resize();
  }

  /** Camera angle and zoom as azimuth,polar,zoom (test hook; the target may move with the character). */
  private readonly onCameraChange = (): void => {
    if (!this.controls) return;
    const orbit = `${this.controls.getAzimuthalAngle().toFixed(3)},${this.controls.getPolarAngle().toFixed(3)},${this.camera.zoom.toFixed(3)}`;
    if (this.host.dataset.orbit !== orbit) this.host.dataset.orbit = orbit;
  };

  private readonly onOrbit = (): void => {
    // A wheel or pinch in the free camera takes over from the zoom buttons.
    this.zoomGoal = undefined;
    this.events.orbit();
  };

  private readonly onContextLost = (event: Event): void => {
    event.preventDefault();
    if (this.disposed) return;
    this.contextLost = true;
    this.resetDelta();
    this.renderer?.setAnimationLoop(null);
    if (this.controls) this.controls.enabled = false;
    this.events.status({ kind: 'error', title: t('viewer.contextLost'), detail: t('viewer.contextLostDetail') });
  };

  private readonly onContextRestored = (): void => {
    if (this.disposed) return;
    this.contextLost = false;
    this.resetDelta();
    if (this.controls) this.controls.enabled = this.ready;
    this.renderer?.setAnimationLoop(this.animate);
    if (this.ready) this.showReady();
    else this.events.status({ kind: 'loading', title: t('viewer.loading', { label: modelVersions[this.options.modelId].label }), detail: t('viewer.contextBack', { file: modelVersions[this.options.modelId].file }) });
  };

  private showReady(): void {
    const version = modelVersions[this.options.modelId];
    this.events.status({ kind: 'ready', title: version.status, detail: version.copy });
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.abort.abort();
    this.observer?.disconnect();
    this.renderer?.setAnimationLoop(null);
    this.controls?.removeEventListener('start', this.onOrbit);
    this.controls?.removeEventListener('change', this.onCameraChange);
    this.controls?.dispose();
    this.resetDelta();
    this.mixer?.stopAllAction();
    if (this.model) this.mixer?.uncacheRoot(this.model);
    this.actions.clear();
    this.mixer = undefined;
    this.activeClip = '';
    this.events.animation(null);
    this.events.movement?.(null);
    this.events.render?.(null);
    this.areas?.dispose();
    this.floorTexts?.dispose();
    for (const part of [this.snowFall, this.snowGround, this.snowPrints, this.snowPlay, this.lights, this.countdown]) part?.dispose();
    this.signpost?.dispose();
    this.about?.dispose();
    this.rubik?.dispose();
    this.easter?.dispose();
    this.ripples?.dispose();
    this.likeKey?.view.dispose();
    this.seasonPins?.dispose();
    if (this.options.likes) this.options.likes.onChange = undefined;
    this.graffiti?.dispose();
    this.targetsView?.dispose();
    this.bubble?.dispose();
    this.shout?.dispose();
    this.chargeMeter?.dispose();
    this.clearThrown();
    this.chickRain?.dispose();
    this.dogView?.dispose();
    this.baseballs.dispose();
    this.dust.dispose();
    this.candyBurst?.dispose();
    this.sky?.dispose();
    this.ground?.dispose();
    this.shadows?.dispose();
    this.pieces?.dispose();
    this.physics = undefined;
    disposeObjects([...this.assetRoots, this.scene]);
    this.key.shadow.dispose();
    this.fill.shadow.dispose();
    this.rim.shadow.dispose();
    this.scene.clear();
    this.assetRoots = [];
    if (this.renderer) {
      const canvas = this.renderer.domElement;
      canvas.removeEventListener('webglcontextlost', this.onContextLost);
      canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      canvas.remove();
    }
  }
}

/** Whether the step from `from` to `to` crosses the segment a–b. */
function crosses(from: { x: number; z: number }, to: { x: number; z: number }, a: { x: number; z: number }, b: { x: number; z: number }): boolean {
  const side = (p: { x: number; z: number }, q: { x: number; z: number }, r: { x: number; z: number }) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  const d1 = side(a, b, from);
  const d2 = side(a, b, to);
  const d3 = side(from, to, a);
  const d4 = side(from, to, b);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

/** The best lap is kept in this browser (blocked storage just forgets it). */
const BEST_LAP_KEY = 'simulation-3d:best-lap';

/** localStorage when it can be reached (the hoverboard's season mark). */
function boardStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function readBestLap(): number | undefined {
  try {
    const value = Number(window.localStorage.getItem(BEST_LAP_KEY));
    return Number.isFinite(value) && value > 0 ? value : undefined;
  } catch {
    return undefined;
  }
}

function saveBestLap(seconds: number): void {
  try {
    window.localStorage.setItem(BEST_LAP_KEY, seconds.toFixed(2));
  } catch {
    // Storage unavailable: the best lap lasts for this visit only.
  }
}
